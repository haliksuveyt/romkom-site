import { HEDEF, KISILER, bitti, cevapla, karsilastirma, sonuc, verilen, yapim, yeniOyun } from "./oyun.js";
import * as paylasim from "./paylas.js";

const sec = (id) => document.getElementById(id);
const alan = sec("oyun");
const ekranlar = { soru: sec("soru"), yanit: sec("yanit"), sonuc: sec("sonuc") };
const defne = KISILER.find((k) => k.id === "defne");
const pencere = sec("paylasim");
const PORTRE = { can: "/gorsel/afis-can.webp", defne: "/gorsel/afis-defne.webp", nisan: "/gorsel/afis-nisan-sonuc.webp" };

// Sonuç ekranının ve kartların görselleri ilk puandan sonra iner; sonuç açılınca boş yer kalmaz.
let onYuklenen = null;
function gorselleriIndir() {
  onYuklenen ??= [...Object.values(PORTRE), "/gorsel/afis-kuslar.webp", "/gorsel/afis-kiyi.webp", "/gorsel/kart-logo.webp"]
    .map((yol) => Object.assign(new Image(), { src: yol }));
}

let oyun = yeniOyun();
let sonSonuc = null;
let bicim = "story";

function ekranAc(ad) {
  for (const [anahtar, oge] of Object.entries(ekranlar)) oge.hidden = anahtar !== ad;
  alan.dataset.ekran = ad;
}

function basaDon(odak) {
  alan.scrollIntoView({ block: "start", behavior: "instant" });
  odak.focus({ preventScroll: true });
}

/** Yapım adını kutusuna sığan en büyük puntoyla, bir ya da birkaç satırda dizer. */
function afiseSigdir(kutu, metin, satirlar) {
  const { width, height } = kutu.getBoundingClientRect();
  if (!width || !height) return;
  const olcum = 100;
  kutu.style.fontSize = `${olcum}px`;
  let enBuyuk = { boyut: 0, satirlar: [] };
  for (const secenek of satirlar.length > 1 ? [[metin], satirlar] : [[metin]]) {
    const ogeler = secenek.map((yazi) => Object.assign(document.createElement("span"), { textContent: yazi }));
    kutu.replaceChildren(...ogeler);
    const enUzun = Math.max(...ogeler.map((o) => o.getBoundingClientRect().width));
    const satirBoyu = ogeler[0].getBoundingClientRect().height / olcum;
    const boyut = Math.floor(Math.min(width * .988 * olcum / enUzun, height / (secenek.length * satirBoyu + .24)));
    const esik = secenek.length > 1 && width > height * 1.6 ? 1.5 : 1;
    if (boyut > enBuyuk.boyut * esik) enBuyuk = { boyut, satirlar: ogeler };
  }
  kutu.replaceChildren(...enBuyuk.satirlar.flatMap((satir, i) => (i ? [" ", satir] : [satir])));
  kutu.style.fontSize = `${enBuyuk.boyut}px`;
}

function basligiSigdir() {
  if (!ekranlar.soru.hidden) afiseSigdir(sec("yapim"), yapim(oyun).ad, yapim(oyun).satir);
}

const ilerleme = () => `${verilen(oyun)} / ${HEDEF} puan`;

function soruyuAc(odakla = true) {
  const y = yapim(oyun);
  alan.dataset.renk = y.renk;
  alan.classList.remove("esit");
  sec("yapim").setAttribute("aria-label", y.ad);
  sec("gec").textContent = y.tur === "oyun" ? "Oynamadım" : "İzlemedim";
  sec("soru-ilerleme").textContent = ilerleme();
  sec("duyuru").textContent = "";
  ekranAc("soru");
  basligiSigdir();
  if (odakla) basaDon(sec("yapim"));
}

function puanVer(puan) {
  if (ekranlar.soru.hidden) return;
  const y = yapim(oyun);
  oyun = cevapla(oyun, puan);
  if (puan === null) {
    ilerle();
    return;
  }
  gorselleriIndir();
  const onun = defne.puanlar[y.id];
  const yorum = karsilastirma(y, puan, defne);
  sec("yanit-baslik").textContent = y.ad;
  sec("yanit-ilerleme").textContent = ilerleme();
  sec("senin-puanin").textContent = puan;
  sec("defnenin-puani").textContent = onun;
  sec("yorum").textContent = yorum;
  sec("sonraki").textContent = bitti(oyun) ? "Sonucu gör" : "Sıradaki";
  alan.classList.toggle("esit", puan === onun);
  ekranAc("yanit");
  basaDon(sec("sonraki"));
  sec("duyuru").textContent = `${y.ad}. Sen ${puan}, Defne ${onun}. ${yorum}`;
}

function ilerle() {
  if (bitti(oyun)) sonucuAc();
  else soruyuAc();
}

function sonucuAc() {
  sonSonuc = sonuc(oyun);
  const { bilinmiyor, kisiler, puanlar } = sonSonuc;
  const [ilk, ...digerleri] = kisiler;
  alan.classList.remove("esit");

  sec("sonuc-baslik").textContent = bilinmiyor ? "Zevk uyumunu henüz bilmiyoruz." : ilk.baslik;
  sec("sonuc-ilerleme").textContent = ilerleme();
  sec("uyum-ortak").textContent = ilk.satir;
  sec("uyum-ortak").hidden = bilinmiyor || !ilk.satir;
  sec("uyum-eksik").hidden = !bilinmiyor;
  for (const id of ["uyum-birinci", "uyum-diger", "sonuc-paylas", "sonuc-puan-etiketi", "sonuc-puanlar"]) sec(id).hidden = bilinmiyor;
  sec("yeniden-basla").classList.toggle("birincil", bilinmiyor);
  sec("yeniden-basla").classList.toggle("ikincil", !bilinmiyor);

  if (!bilinmiyor) {
    sec("uyum-birinci").dataset.kisi = ilk.id;
    sec("uyum-kisi").textContent = ilk.ad;
    sec("uyum-yuzde").textContent = ilk.yuzde;
    sec("uyum-portre").loading = "eager";
    sec("uyum-portre").src = PORTRE[ilk.id];
    ["ikinci", "ucuncu"].forEach((yer, i) => {
      sec(`uyum-${yer}-kisi`).textContent = digerleri[i].ad;
      sec(`uyum-${yer}-yuzde`).textContent = `%${digerleri[i].yuzde}`;
    });
    puanlariYaz(puanlar);
    kartlariHazirla();
  }
  for (const oge of document.querySelectorAll(".rk-portre-uyum")) {
    oge.textContent = bilinmiyor ? "" : `%${kisiler.find((k) => k.id === oge.dataset.kisi).yuzde} zevk uyumu`;
  }
  sec("duyuru").textContent = "";
  ekranAc("sonuc");
  basaDon(sec("sonuc-baslik"));
}

function puanlariYaz(puanlar) {
  sec("sonuc-puanlar").replaceChildren(...puanlar.map((y) => {
    const satir = document.createElement("li");
    satir.append(`${y.ad} `, Object.assign(document.createElement("strong"), { textContent: y.sen }));
    return satir;
  }));
}

// Paylaşım: iki kart, sonuç açılır açılmaz çizilir.
let tuvaller = {};
let hazirlik = Promise.resolve();

function kartlariHazirla() {
  paylasim.temizle();
  tuvaller = {};
  const buSonuc = sonSonuc;
  hazirlik = Promise.all(["story", "gonderi"].map(async (tur) => {
    const tuval = await paylasim.hazirla(tur, buSonuc);
    if (buSonuc === sonSonuc) tuvaller[tur] = tuval;
  }));
  hazirlik.catch(() => {});
}

function bicimSec(yeni) {
  bicim = yeni;
  for (const dugme of sec("paylasim-bicim").querySelectorAll("button")) {
    dugme.setAttribute("aria-pressed", String(dugme.value === bicim));
  }
  const tuval = tuvaller[bicim];
  sec("paylasim-onizleme").dataset.bicim = bicim;
  if (tuval) {
    tuval.setAttribute("role", "img");
    tuval.setAttribute("aria-label", bicim === "story" ? "Hikâye görseli: puanların ve zevk uyumun" : "Gönderi görseli: zevk uyumun ve ortak beğeniniz");
    sec("paylasim-onizleme").replaceChildren(tuval);
  } else {
    sec("paylasim-onizleme").replaceChildren();
  }
  const paylasir = paylasim.paylasilabilir(bicim);
  sec("paylasim-paylas").hidden = !paylasir;
  sec("paylasim-indir").disabled = !tuval;
  sec("paylasim-indir").classList.toggle("birincil", !paylasir);
  sec("paylasim-indir").classList.toggle("ikincil", paylasir);
  sec("paylasim-durum").textContent = tuval ? "" : "Görsel hazırlanıyor.";
}

async function pencereyiAc() {
  bicimSec(bicim);
  pencere.showModal();
  try {
    await hazirlik;
    bicimSec(bicim);
  } catch {
    sec("paylasim-durum").textContent = "Görsel hazırlanamadı. Pencereyi kapatıp yeniden aç.";
    kartlariHazirla();
  }
}

sec("rakamlar").addEventListener("click", (olay) => {
  const dugme = olay.target.closest("button");
  if (dugme) puanVer(Number(dugme.value));
});
sec("gec").addEventListener("click", () => puanVer(null));
sec("sonraki").addEventListener("click", ilerle);
sec("yeniden-basla").addEventListener("click", () => {
  oyun = yeniOyun();
  sonSonuc = null;
  soruyuAc();
});
sec("sonuc-paylas").addEventListener("click", pencereyiAc);
sec("paylasim-bicim").addEventListener("click", (olay) => {
  const dugme = olay.target.closest("button");
  if (dugme) bicimSec(dugme.value);
});
sec("paylasim-paylas").addEventListener("click", async () => {
  if (await paylasim.paylas(bicim) === "indirildi") sec("paylasim-durum").textContent = "Görsel indirildi.";
});
sec("paylasim-indir").addEventListener("click", () => {
  if (paylasim.indir(bicim) === "indirildi") sec("paylasim-durum").textContent = "Görsel indirildi.";
});
sec("paylasim-kapat").addEventListener("click", () => pencere.close());
pencere.addEventListener("click", (olay) => {
  if (olay.target === pencere) pencere.close();
});

sec("oyun-alani").hidden = false;
sec("oyun-metni").hidden = true;
soruyuAc(false);
alan.dataset.hareket = "";
window.addEventListener("resize", basligiSigdir);
document.fonts.ready.then(basligiSigdir);
