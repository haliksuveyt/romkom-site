import { HEDEF, KISILER, bitti, cevapla, geriAl, karsilastirma, sonuc, verilen, yapim, yeniOyun } from "./oyun.js?v=34872848";
import * as paylasim from "./paylas.js?v=34872848";
import { gecis, hareketli, kaydir, yumusakAc } from "./hareket.js?v=34872848";

const sec = (id) => document.getElementById(id);
const alan = sec("oyun");
const ekranlar = { soru: sec("soru"), yanit: sec("yanit"), sonuc: sec("sonuc") };
const defne = KISILER.find((k) => k.id === "defne");
const pencere = sec("paylasim");
const PORTRE = { can: "/gorsel/portre-can.webp", defne: "/gorsel/portre-defne.webp", nisan: "/gorsel/portre-nisan.webp" };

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

const oyunBasi = () => alan.getBoundingClientRect().top + window.scrollY;

function basaDon(odak) {
  odak.focus({ preventScroll: true });
  kaydir(oyunBasi());
}

/** Ekranlar arası geçiş. Soru soruyu izliyorsa yalnız yapım adı değişir, düğmeler yerinde kalır. */
function yumusak(gelen, degistir) {
  const giden = ekranlar[alan.dataset.ekran];
  const ayni = giden === ekranlar.soru && gelen === ekranlar.soru;
  gecis({
    bolum: alan,
    giden: ayni ? sec("yapim") : giden,
    gelen: ayni ? sec("yapim") : gelen,
    kayanlar: ayni ? [...giden.children].filter((o) => o !== sec("yapim")) : [],
  }, degistir);
}

const ilerleme = () => `${verilen(oyun)} / ${HEDEF} yapım`;

function soruyuAc() {
  yumusak(ekranlar.soru, soruyuYaz);
  basaDon(sec("yapim"));
}

function soruyuYaz() {
  const y = yapim(oyun);
  alan.dataset.renk = y.renk;
  sec("yapim").textContent = y.ad;
  sec("gec").textContent = y.tur === "oyun" ? "Oynamadım" : "İzlemedim";
  sec("soru-ilerleme").textContent = ilerleme();
  sec("onceki").hidden = oyun.sira === 0;
  for (const dugme of sec("rakamlar").children) {
    if (Number(dugme.value) === oyun.eski[y.id]) dugme.setAttribute("aria-current", "true");
    else dugme.removeAttribute("aria-current");
    dugme.classList.remove("secili");
  }
  sec("duyuru").textContent = "";
  ekranAc("soru");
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
  sec("rakamlar").children[puan - 1].classList.add("secili"); // sönen ekranda verilen puan görünür kalır
  yumusak(ekranlar.yanit, () => yanitiYaz(y, puan, onun, yorum));
  basaDon(sec("sonraki"));
  sec("duyuru").textContent = `${y.ad}. Sen ${puan}, Defne ${onun}. ${yorum}`;
}

function yanitiYaz(y, puan, onun, yorum) {
  sec("yanit-baslik").textContent = y.ad;
  sec("yanit-ilerleme").textContent = ilerleme();
  sec("senin-puanin").textContent = puan;
  sec("defnenin-puani").textContent = onun;
  sec("yorum").textContent = yorum;
  sec("sonraki").textContent = bitti(oyun) ? "Sonucu gör" : "Sıradaki";
  alan.classList.toggle("esit", puan === onun);
  ekranAc("yanit");
}

function ilerle() {
  if (bitti(oyun)) sonucuAc();
  else soruyuAc();
}

/** Sonuçtan, karşılaştırmadan ya da sorudan bir önceki yapıma döner. */
function geriDon() {
  oyun = geriAl(oyun);
  sonSonuc = null;
  profilleriYaz(null);
  soruyuAc();
}

function profilleriYaz(kisiler) {
  for (const oge of document.querySelectorAll(".rk-portre-uyum")) {
    oge.textContent = kisiler ? `%${kisiler.find((k) => k.id === oge.dataset.kisi).yuzde} zevk uyumu` : "";
  }
}

function sonucuAc() {
  sonSonuc = sonuc(oyun);
  yumusak(ekranlar.sonuc, sonucuYaz);
  basaDon(sec("sonuc-baslik"));
}

function sonucuYaz() {
  const { bilinmiyor, kisiler, puanlar } = sonSonuc;
  const [ilk, ...digerleri] = kisiler;
  alan.dataset.uyum = bilinmiyor ? "yok" : ilk.id;

  sec("sonuc-baslik").textContent = bilinmiyor ? "Zevk uyumunu henüz bilmiyoruz." : ilk.baslik;
  sec("sonuc-ilerleme").textContent = ilerleme();
  sec("uyum-ortak").textContent = ilk.satir;
  sec("uyum-ortak").hidden = bilinmiyor || !ilk.satir;
  sec("uyum-eksik").hidden = !bilinmiyor;
  sec("uyum-kapsam").hidden = bilinmiyor || verilen(oyun) >= HEDEF;
  sec("uyum-hesap").open = false;
  for (const id of ["uyum-birinci", "uyum-hesap", "uyum-diger", "sonuc-paylas", "sonuc-puan-etiketi", "sonuc-puanlar"]) sec(id).hidden = bilinmiyor;
  sec("yeniden-basla").classList.toggle("birincil", bilinmiyor);
  sec("yeniden-basla").classList.toggle("ikincil", !bilinmiyor);

  if (!bilinmiyor) {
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
  profilleriYaz(bilinmiyor ? null : kisiler);
  sec("duyuru").textContent = "";
  ekranAc("sonuc");
}

function puanlariYaz(puanlar) {
  sec("sonuc-puanlar").replaceChildren(...puanlar.map((y) => {
    const satir = document.createElement("li");
    satir.append(`${y.ad} `, Object.assign(document.createElement("strong"), { textContent: y.sen }));
    return satir;
  }));
}

// Paylaşım: iki kart, sonuç açılır açılmaz çizilir.
const KART_METNI = {
  story: "Hikâye görseli: puanların ve zevk uyumun",
  gonderi: "Gönderi görseli: zevk uyumun ve ortak beğeniniz",
};
let onizlemeler = {};
let hazirlik = Promise.resolve();

function kartlariHazirla() {
  paylasim.temizle();
  onizlemeler = {};
  sec("paylasim-onizleme").replaceChildren();
  const buSonuc = sonSonuc;
  // Çizim ağırdır; ekran geçişi bitmeden başlarsa geçiş takılır.
  const gecisBitince = new Promise((bitti) => setTimeout(bitti, hareketli() ? 520 : 0));
  hazirlik = Promise.all(["story", "gonderi"].map(async (tur) => {
    await gecisBitince;
    if (buSonuc !== sonSonuc) return;
    await paylasim.hazirla(tur, buSonuc);
    if (buSonuc !== sonSonuc) return;
    const img = Object.assign(new Image(), { src: paylasim.adres(tur), alt: KART_METNI[tur] });
    await img.decode();
    if (buSonuc !== sonSonuc) return;
    onizlemeler[tur] = img;
    sec("paylasim-onizleme").append(img);
  }));
  hazirlik.catch(() => {});
}

function bicimSec(yeni) {
  bicim = yeni;
  for (const dugme of sec("paylasim-bicim").querySelectorAll("button")) {
    dugme.setAttribute("aria-pressed", String(dugme.value === bicim));
  }
  const onizleme = onizlemeler[bicim];
  for (const [tur, img] of Object.entries(onizlemeler)) img.classList.toggle("acik", tur === bicim);
  const paylasir = paylasim.paylasilabilir(bicim);
  sec("paylasim-paylas").hidden = !paylasir;
  sec("paylasim-indir").disabled = !onizleme;
  sec("paylasim-indir").classList.toggle("birincil", !paylasir);
  sec("paylasim-indir").classList.toggle("ikincil", paylasir);
  sec("paylasim-durum").textContent = onizleme ? "" : "Görsel hazırlanıyor.";
}

async function pencereyiAc() {
  bicimSec(bicim);
  pencere.showModal();
  pencere.getBoundingClientRect(); // açılış, kapalı hâlin ardından başlasın
  pencere.classList.add("acik");
  try {
    await hazirlik;
    bicimSec(bicim);
  } catch {
    sec("paylasim-durum").textContent = "Görsel hazırlanamadı. Pencereyi kapatıp yeniden aç.";
    kartlariHazirla();
  }
}

function pencereyiKapat() {
  pencere.classList.remove("acik");
  setTimeout(() => pencere.close(), hareketli() ? 220 : 0);
}

const INDI = matchMedia("(pointer: coarse)").matches
  ? "Görsel indirildi. Bulamazsan görsele basılı tutup kaydet."
  : "Görsel indirildi.";

sec("rakamlar").addEventListener("click", (olay) => {
  const dugme = olay.target.closest("button");
  if (dugme) puanVer(Number(dugme.value));
});
sec("gec").addEventListener("click", () => puanVer(null));
sec("sonraki").addEventListener("click", ilerle);
for (const id of ["onceki", "puani-degistir", "sonuc-geri"]) sec(id).addEventListener("click", geriDon);
sec("yeniden-basla").addEventListener("click", () => {
  oyun = yeniOyun();
  sonSonuc = null;
  profilleriYaz(null);
  soruyuAc();
});
sec("sonuc-paylas").addEventListener("click", pencereyiAc);
sec("paylasim-bicim").addEventListener("click", (olay) => {
  const dugme = olay.target.closest("button");
  if (dugme) bicimSec(dugme.value);
});
sec("paylasim-paylas").addEventListener("click", async () => {
  if (await paylasim.paylas(bicim) === "indirildi") sec("paylasim-durum").textContent = INDI;
});
sec("paylasim-indir").addEventListener("click", () => {
  if (paylasim.indir(bicim) === "indirildi") sec("paylasim-durum").textContent = INDI;
});
sec("paylasim-kapat").addEventListener("click", pencereyiKapat);
pencere.addEventListener("cancel", (olay) => {
  olay.preventDefault();
  pencereyiKapat();
});
pencere.addEventListener("close", () => pencere.classList.remove("acik"));
pencere.addEventListener("click", (olay) => {
  if (olay.target === pencere) pencereyiKapat();
});
yumusakAc(sec("uyum-hesap"));
sec("basa-don").addEventListener("click", (olay) => {
  if (olay.ctrlKey || olay.metaKey || olay.shiftKey) return;
  olay.preventDefault();
  kaydir(oyunBasi(), () => ekranlar[alan.dataset.ekran].querySelector("[tabindex]").focus({ preventScroll: true }));
});
document.addEventListener("touchstart", () => {}, { passive: true }); // iOS Safari :active'i ancak böyle uygular

sec("oyun-alani").hidden = false;
sec("oyun-metni").hidden = true;
soruyuYaz();
