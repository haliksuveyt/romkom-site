import { HEDEF, KISILER, arkadas, bitti, cevapla, geriAl, hedef, karsilastirma, puanNotlari, sonuc, verilen, yapim, yeniOyun } from "./oyun.js?v=99e14105";
import { davetKodu, oku, sonucKodu } from "./baglanti.js?v=99e14105";
import * as paylasim from "./paylas.js?v=99e14105";
import { gecis, hareketli, kaydir, yumusakAc } from "./hareket.js?v=99e14105";

const sec = (id) => document.getElementById(id);
const alan = sec("oyun");
const ekranlar = { soru: sec("soru"), yanit: sec("yanit"), sonuc: sec("sonuc") };
const defne = KISILER.find((k) => k.id === "defne");
const pencere = sec("paylasim");
const gonder = sec("gonder");
const PORTRE = { can: "/gorsel/portre-can.webp", defne: "/gorsel/portre-defne.webp", nisan: "/gorsel/portre-nisan.webp", arkadas: "/gorsel/eller.webp" };

// Sonuç ekranının ve kartların görselleri ilk puandan sonra iner; sonuç açılınca boş yer kalmaz.
const inenler = new Map();
function gorselleriIndir() {
  const yollar = [...(oyun.kisi ? [PORTRE.arkadas] : [PORTRE.can, PORTRE.defne, PORTRE.nisan]), "/gorsel/afis-kuslar.webp", "/gorsel/afis-kiyi.webp", "/gorsel/kart-logo.webp"];
  for (const yol of yollar) if (!inenler.has(yol)) inenler.set(yol, Object.assign(new Image(), { src: yol }));
}

let oyun = yeniOyun();
let gelenSonuc = false; // arkadaşın geri gönderdiği sonuç açık: puanlama yok, yalnız sonuç
let bozukBaglanti = false;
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

const ilerleme = () => `${verilen(oyun)} / ${hedef(oyun)} yapım`;

function soruyuAc() {
  yumusak(ekranlar.soru, soruyuYaz);
  basaDon(sec("yapim"));
}

function soruyuYaz() {
  const y = yapim(oyun);
  alan.dataset.renk = y.renk;
  sec("oyun-tanitim").textContent = oyun.kisi ? `${oyun.kisi.ad} seni zevk karşılaştırmasına davet etti.` : "Dizi, film ve oyun zevkini paylaşan insanlarla tanış.";
  sec("oyun-yonerge").textContent = oyun.kisi ? `Aynı ${hedef(oyun) === HEDEF ? "beş" : "dört"} yapımı puanla, zevk uyumunuzu gör.`
    : bozukBaglanti ? "Bağlantı eksik ya da hatalı. Arkadaşından yeniden iste veya kendi oyununu başlat."
      : "Beş yapımı puanla, üç örnek profil arasından zevkine en yakın olanı gör.";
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
  const karsi = oyun.kisi ?? defne;
  const onun = karsi.puanlar[y.id];
  const yorum = karsilastirma(y, puan, karsi);
  sec("rakamlar").children[puan - 1].classList.add("secili"); // sönen ekranda verilen puan görünür kalır
  yumusak(ekranlar.yanit, () => yanitiYaz(y, puan, onun, yorum));
  basaDon(sec("sonraki"));
  sec("duyuru").textContent = `${y.ad}. Sen ${puan}, ${karsi.ad} ${onun}. ${yorum}`;
}

function yanitiYaz(y, puan, onun, yorum) {
  sec("yanit-baslik").textContent = y.ad;
  sec("yanit-ilerleme").textContent = ilerleme();
  sec("senin-puanin").textContent = puan;
  sec("defnenin-puani").textContent = onun;
  sec("karsi-ad").textContent = oyun.kisi ? oyun.kisi.ad : "Defne · Örnek profil";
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
  sec("uyum-ortak").hidden = bilinmiyor || !ilk.satir || !!oyun.kisi; // iki kişide tablo gösterir
  sec("uyum-eksik").hidden = !bilinmiyor;
  sec("uyum-kapsam").hidden = bilinmiyor || verilen(oyun) >= hedef(oyun);
  sec("uyum-hesap").open = false;
  for (const id of ["uyum-birinci", "uyum-hesap", "sonuc-puan-etiketi", "sonuc-puanlar"]) sec(id).hidden = bilinmiyor;
  const { kisi } = oyun;
  sec("sonuc-paylas").hidden = bilinmiyor;
  sec("uyum-diger").hidden = bilinmiyor || !!kisi;
  sec("ikili").hidden = bilinmiyor || !kisi;
  if (kisi) sec("sonuc-puanlar").hidden = sec("sonuc-puan-etiketi").hidden = true; // tabloda zaten var
  sec("sonuc-paylas").classList.toggle("birincil", gelenSonuc);
  sec("sonuc-paylas").classList.toggle("ikincil", !gelenSonuc);
  sec("uyum-ust").hidden = !!kisi;
  sec("sonuc-karsilastir").hidden = bilinmiyor || gelenSonuc;
  sec("sonuc-karsilastir").textContent = kisi ? "Arkadaşına gönder" : "Arkadaşınla karşılaştır";
  sec("sonuc-geri").hidden = gelenSonuc;
  sec("yeniden-basla").textContent = kisi ? "Yeni oyun" : "Yeniden başla";
  sec("yeniden-basla").classList.toggle("birincil", bilinmiyor);
  sec("yeniden-basla").classList.toggle("ikincil", !bilinmiyor);
  sec("eksik-metni").textContent = `Sırada yapım kalmadı. Zevk uyumu için en az dört ${kisi ? "ortak yapım" : "yapımı puanlaman"} gerekir.`;
  sec("oyun-notu").textContent = kisi ? "Puanlar yalnız bağlantıda durur, siteye kaydedilmez." : "Defne, Can ve Nisan örnek profillerdir. Puanların kaydedilmez.";

  if (!bilinmiyor) {
    sec("uyum-kisi").textContent = kisi ? kisi.ikiniz : ilk.ad;
    sec("uyum-yuzde").textContent = ilk.yuzde;
    sec("uyum-portre").loading = "eager";
    sec("uyum-portre").src = PORTRE[ilk.id];
    if (kisi) ikiliyiYaz(puanlar);
    else puanlariYaz(puanlar);
    kartlariHazirla();
  }
  if (!bilinmiyor && !kisi) {
    ["ikinci", "ucuncu"].forEach((yer, i) => {
      sec(`uyum-${yer}-kisi`).textContent = digerleri[i].ad;
      sec(`uyum-${yer}-yuzde`).textContent = `%${digerleri[i].yuzde}`;
    });
  }
  profilleriYaz(bilinmiyor || kisi ? null : kisiler);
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

function ikiliyiYaz(puanlar) {
  const hucre = (tur, metin) => Object.assign(document.createElement(tur), { textContent: metin });
  const notlar = puanNotlari(puanlar);
  sec("ikili-ad").textContent = oyun.kisi.ad;
  sec("ikili-puanlar").replaceChildren(...puanlar.map((y, i) => {
    const satir = document.createElement("tr");
    const ad = hucre("th", y.ad);
    ad.scope = "row";
    if (notlar[i]) ad.append(hucre("small", notlar[i]));
    satir.append(ad, hucre("td", y.sen), hucre("td", y.o));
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

function pencereyiAc(p) {
  p.showModal();
  p.getBoundingClientRect(); // açılış, kapalı hâlin ardından başlasın
  p.classList.add("acik");
}

async function paylasimiAc() {
  bicimSec(bicim);
  pencereyiAc(pencere);
  try {
    await hazirlik;
    bicimSec(bicim);
  } catch {
    sec("paylasim-durum").textContent = "Görsel hazırlanamadı. Pencereyi kapatıp yeniden aç.";
    kartlariHazirla();
  }
}

function pencereyiKapat(p) {
  p.classList.remove("acik");
  setTimeout(() => p.close(), hareketli() ? 220 : 0);
}

/** Davet ya da sonuç bağlantısı. Arkadaşın gördüğü metin de buradan gider. */
let gonderi = null;
function gonderiyiYaz() {
  const { kisi, puanlar } = oyun;
  const ad = sec("gonder-ad").value;
  const kod = kisi ? sonucKodu(kisi.puanlar, puanlar, ad) : davetKodu(puanlar, ad);
  gonderi = {
    url: `${location.origin}/${kod}`,
    text: kisi ? `Zevk uyumumuz %${sonSonuc.kisiler[0].yuzde}. Puanlarımızı karşılaştırdım:` : "Dizi, film ve oyun zevkimiz ne kadar uyuyor? Aynı yapımları sen de puanla:",
  };
  sec("gonder-adres").value = gonderi.url;
  sec("gonder-durum").textContent = "";
}

function gonderiyiAc() {
  const { kisi } = oyun;
  gonderiyiYaz();
  sec("gonder-baslik").textContent = kisi ? "Arkadaşına gönder" : "Arkadaşınla karşılaştır";
  sec("gonder-metni").textContent = kisi ? "Arkadaşın bu bağlantıyı açınca ikinizin puanlarını ve zevk uyumunuzu görür."
    : "Bağlantıyı arkadaşına gönder. Aynı yapımları puanlayınca zevk uyumunuzu görür.";
  const paylasir = typeof navigator.share === "function";
  sec("gonder-paylas").hidden = !paylasir;
  sec("gonder-kopyala").classList.toggle("birincil", !paylasir);
  sec("gonder-kopyala").classList.toggle("ikincil", paylasir);
  pencereyiAc(gonder);
}

async function baglantiyiKopyala() {
  let oldu = false;
  try {
    await navigator.clipboard.writeText(gonderi.url);
    oldu = true;
  } catch { // uygulama içi tarayıcı izin vermeyebilir
    sec("gonder-adres").select();
    oldu = document.execCommand("copy");
  }
  sec("gonder-durum").textContent = oldu ? "Bağlantı kopyalandı." : "Kopyalanamadı. Bağlantıya basılı tutup kopyala.";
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
  if (location.hash) history.replaceState(null, "", location.pathname);
  oyunuKur();
  profilleriYaz(null);
  soruyuAc();
});
sec("sonuc-karsilastir").addEventListener("click", gonderiyiAc);
sec("gonder-ad").addEventListener("input", gonderiyiYaz);
sec("gonder-ad").addEventListener("keydown", (olay) => {
  if (olay.key === "Enter") olay.target.blur(); // telefonda klavye kapanır, düğmeler görünür
});
sec("gonder-adres").addEventListener("click", (olay) => olay.target.select());
sec("gonder-kopyala").addEventListener("click", baglantiyiKopyala);
sec("gonder-paylas").addEventListener("click", async () => {
  try {
    await navigator.share(gonderi);
  } catch (hata) {
    if (hata.name !== "AbortError") baglantiyiKopyala();
  }
});
sec("sonuc-paylas").addEventListener("click", paylasimiAc);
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
for (const p of [pencere, gonder]) {
  p.querySelector(".paylasim-kapat").addEventListener("click", () => pencereyiKapat(p));
  p.addEventListener("cancel", (olay) => {
    olay.preventDefault();
    pencereyiKapat(p);
  });
  p.addEventListener("close", () => p.classList.remove("acik"));
  p.addEventListener("click", (olay) => {
    if (olay.target === p) pencereyiKapat(p);
  });
}
yumusakAc(sec("uyum-hesap"));
sec("basa-don").addEventListener("click", (olay) => {
  if (olay.ctrlKey || olay.metaKey || olay.shiftKey) return;
  olay.preventDefault();
  kaydir(oyunBasi(), () => ekranlar[alan.dataset.ekran].querySelector("[tabindex]").focus({ preventScroll: true }));
});
document.addEventListener("touchstart", () => {}, { passive: true }); // iOS Safari :active'i ancak böyle uygular

/** Adresteki bağlantıya göre başlar: davet, gelen sonuç ya da örnek profillerle oyun. */
function oyunuKur() {
  const gelen = oku(location.hash);
  bozukBaglanti = !!gelen?.bozuk;
  gelenSonuc = !!gelen?.sen;
  oyun = yeniOyun(gelen?.arkadas ? arkadas(gelen.arkadas, gelen.ad) : null);
  sonSonuc = null;
  if (!gelenSonuc) return;
  oyun = { ...oyun, puanlar: gelen.sen, sira: hedef(oyun) };
  sonSonuc = sonuc(oyun);
}
// Sayfa açıkken yeni bağlantıya dokunulursa tarayıcı sayfayı yeniden yüklemez.
window.addEventListener("hashchange", () => {
  if (!oku(location.hash)) return;
  for (const p of [pencere, gonder]) if (p.open) p.close();
  oyunuKur();
  profilleriYaz(null);
  if (gelenSonuc) sonucuAc();
  else soruyuAc();
});

sec("oyun-alani").hidden = false;
sec("oyun-metni").hidden = true;
oyunuKur();
if (gelenSonuc) sonucuYaz();
else soruyuYaz();
