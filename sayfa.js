import { HEDEF, KISILER, TUR_RENK, arkadas, bitti, cevapla, geriAl, hedef, karsilastirma, puanNotlari, sonuc, tercihEt, tercihGerek, tercihOlayi, tercihSatiri, tercihSirasi, verilen, yapim, yeniOyun } from "./oyun.js?v=23031d27";
import { davetKodu, oku, ozelCoz, ozelDavetKodu, ozelSonucKodu, sonucKodu } from "./baglanti.js?v=23031d27";
import { katalog } from "./katalog.js?v=23031d27";
import { say } from "./sayac.js?v=23031d27";
import { secimiBagla, secimiHazirla } from "./secim.js?v=23031d27";
import * as paylasim from "./paylas.js?v=23031d27";
import { cizimleriBagla, gecis, hareketli, kaydir, yumusakAc } from "./hareket.js?v=23031d27";

const sec = (id) => document.getElementById(id);
const alan = sec("oyun");
const ekranlar = { soru: sec("soru"), secim: sec("secim"), yanit: sec("yanit"), tercih: sec("tercih"), sonuc: sec("sonuc") };
const defne = KISILER.find((k) => k.id === "defne");
const pencere = sec("paylasim");
const gonder = sec("gonder");
const PORTRE = { can: "/gorsel/portre-can.webp", defne: "/gorsel/portre-defne.webp", nisan: "/gorsel/portre-nisan.webp", arkadas: "/gorsel/eller.webp" };

// Sonuç ekranının ve kartların görselleri ilk puandan sonra iner; sonuç açılınca boş yer kalmaz.
const inenler = new Map();
function gorselleriIndir() {
  const yollar = [...(oyun.kisi || oyun.ozel ? [PORTRE.arkadas] : [PORTRE.can, PORTRE.defne, PORTRE.nisan]), "/gorsel/afis-kuslar.webp", "/gorsel/afis-kiyi.webp", "/gorsel/kart-logo.webp"];
  for (const yol of yollar) if (!inenler.has(yol)) inenler.set(yol, Object.assign(new Image(), { src: yol }));
}

let oyun = yeniOyun();
let gelenSonuc = false; // arkadaşın geri gönderdiği sonuç açık: puanlama yok, yalnız sonuç
let bozukBaglanti = false;
const SAYI = { 4: "dört", 5: "beş", 6: "altı", 7: "yedi", 8: "sekiz" };
const kendi = () => oyun.ozel && !oyun.kisi; // kendi seçtiği listeyi arkadaşına göndermek için puanlıyor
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
  alan.dataset.renk = TUR_RENK[y.tur];
  sec("oyun-tanitim").textContent = oyun.kisi ? oyun.ozel ? `${oyun.kisi.ad} senin için ${SAYI[hedef(oyun)]} yapım seçti.` : `${oyun.kisi.ad} seni zevk karşılaştırmasına davet etti.`
    : kendi() ? "Önce sen puanla, sonra arkadaşına gönder." : "Dizi, film ve oyun zevkini paylaşan insanlarla tanış.";
  sec("oyun-yonerge").textContent = oyun.kisi ? oyun.ozel ? "Sen de puanla, zevk uyumunuzu gör." : `Aynı ${SAYI[hedef(oyun)]} yapımı puanla, zevk uyumunuzu gör.`
    : kendi() ? "Arkadaşın bu listeyi puanlayınca uyumunuz çıkar."
    : bozukBaglanti ? "Bağlantı eksik ya da hatalı. Arkadaşından yeniden iste veya kendi oyununu başlat."
      : "Beş yapımı puanla, üç örnek profil arasından zevkine en yakın olanı gör.";
  sec("yapim").textContent = y.ad;
  sec("yapim").dataset.boy = y.ad.length > 34 ? "kucuk" : y.ad.length > 18 ? "orta" : "";
  sec("gec").textContent = y.tur === "oyun" ? "Oynamadım" : "İzlemedim";
  sec("soru-ilerleme").textContent = ilerleme();
  sec("gec").hidden = kendi();
  sec("onceki").hidden = oyun.sira === 0;
  sec("kendin-sec").hidden = oyun.sira > 0 || !!oyun.kisi;
  sec("kendin-sec").textContent = kendi() ? "Listeyi değiştir" : "Arkadaşına liste hazırla";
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
  say("basladi");
  if (oyun.kisi) say("davetten");
  if (kendi()) {
    sec("rakamlar").children[puan - 1].classList.add("secili");
    ilerle();
    return;
  }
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
  sec("sonraki").textContent = !bitti(oyun) ? "Sıradaki" : tercihGerek(oyun) ? "Devam et" : "Sonucu gör";
  alan.classList.toggle("esit", puan === onun);
  ekranAc("yanit");
}

function ilerle() {
  if (!bitti(oyun)) soruyuAc();
  else if (tercihGerek(oyun)) tercihiAc();
  else sonucuAc();
}

/** Sonuçtan önce tek soru: puanları görünen üç adsız profilden hangisiyle konuşurdu? */
let tercihler = [];
let tercihSayildi = false; // sayfa açılışı başına ilk seçim sayılır
function tercihiAc() {
  tercihler = tercihSirasi();
  const hucre = (tur, metin) => Object.assign(document.createElement(tur), { textContent: metin });
  yumusak(ekranlar.tercih, () => {
    sec("tercih-puanlar").replaceChildren(...oyun.yapimlar.filter((y) => y.id in oyun.puanlar).map((y) => {
      const satir = document.createElement("tr");
      const ad = hucre("th", y.ad);
      ad.scope = "row";
      satir.append(ad, hucre("td", oyun.puanlar[y.id]), ...tercihler.map((k) => hucre("td", k.puanlar[y.id])));
      return satir;
    }));
    sec("duyuru").textContent = "";
    ekranAc("tercih");
  });
  basaDon(sec("tercih-baslik"));
}
function tercihVer(id) {
  if (ekranlar.tercih.hidden || oyun.tercih) return;
  oyun = tercihEt(oyun, id);
  const olay = tercihOlayi(oyun);
  if (olay && !tercihSayildi) say(olay);
  tercihSayildi = true;
  sonucuAc();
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
  sonSonuc = kendi() ? null : sonuc(oyun);
  if (!gelenSonuc) say("bitirdi");
  yumusak(ekranlar.sonuc, kendi() ? listeyiYaz : sonucuYaz);
  basaDon(sec("sonuc-baslik"));
}

/** Kendi listesini puanladı; yüzde ancak arkadaşı puanlayınca çıkar. */
function listeyiYaz() {
  alan.dataset.uyum = "arkadas";
  for (const id of ["uyum-ust", "uyum-oran", "uyum-etiket", "uyum-hesap", "uyum-diger", "uyum-eksik", "uyum-kapsam", "uyum-tercih", "ikili", "sonuc-paylas"]) sec(id).hidden = true;
  for (const id of ["uyum-birinci", "uyum-ortak", "sonuc-karsilastir", "sonuc-geri", "sonuc-puan-etiketi", "sonuc-puanlar"]) sec(id).hidden = false;
  sec("uyum-kisi").textContent = "Listen hazır.";
  sec("sonuc-baslik").textContent = "Şimdi sıra arkadaşında.";
  sec("uyum-ortak").textContent = `Seçtiğin ${SAYI[hedef(oyun)]} yapımı o da puanlayınca zevk uyumunuz çıkar.`;
  sec("uyum-portre").src = PORTRE.arkadas;
  sec("sonuc-karsilastir").textContent = "Arkadaşına gönder";
  sec("yeniden-basla").textContent = "Yeniden başla";
  sec("yeniden-basla").classList.remove("birincil");
  sec("yeniden-basla").classList.add("ikincil");
  sec("oyun-notu").textContent = "Puanlar yalnız bağlantıda durur, siteye kaydedilmez.";
  puanlariYaz(oyun.yapimlar.map((y) => ({ ...y, sen: oyun.puanlar[y.id] })));
  sec("duyuru").textContent = "";
  ekranAc("sonuc");
}

function sonucuYaz() {
  const { bilinmiyor, kisiler, puanlar } = sonSonuc;
  const [ilk, ...digerleri] = kisiler;
  alan.dataset.uyum = bilinmiyor ? "yok" : ilk.id;

  sec("sonuc-baslik").textContent = bilinmiyor ? "Zevk uyumunu henüz bilmiyoruz." : ilk.baslik;
  sec("sonuc-ilerleme").textContent = ilerleme();
  sec("uyum-ortak").textContent = ilk.satir;
  sec("uyum-ortak").hidden = bilinmiyor || !ilk.satir || !!oyun.kisi; // iki kişide tablo gösterir
  sec("uyum-tercih").textContent = tercihSatiri(oyun.tercih, kisiler);
  sec("uyum-tercih").hidden = !sec("uyum-tercih").textContent;
  sec("uyum-eksik").hidden = !bilinmiyor;
  sec("uyum-kapsam").hidden = bilinmiyor || verilen(oyun) >= hedef(oyun);
  sec("uyum-kapsam").textContent = `Sırada yapım kalmadı. Sonuç ${SAYI[verilen(oyun)]} yapıma göre hesaplandı.`;
  sec("uyum-hesap").open = false;
  sec("uyum-oran").hidden = sec("uyum-etiket").hidden = false;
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
  sec("eksik-sec").hidden = !kisi;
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
  const { yapimlar } = oyun;
  const kod = oyun.ozel
    ? kisi ? ozelSonucKodu(yapimlar, kisi.puanlar, puanlar, ad) : ozelDavetKodu(yapimlar, puanlar, ad)
    : kisi ? sonucKodu(kisi.puanlar, puanlar, ad) : davetKodu(puanlar, ad);
  gonderi = {
    url: `${location.origin}/${kod}`,
    text: kisi ? `Zevk uyumumuz %${sonSonuc.kisiler[0].yuzde}. Puanlarımızı karşılaştırdım:` : oyun.ozel ? "Senin için bir liste yaptım. Sen kaç verirsin?" : "Dizi, film ve oyun zevkimiz ne kadar uyuyor? Aynı yapımları sen de puanla:",
  };
  sec("gonder-adres").value = gonderi.url;
  sec("gonder-durum").textContent = "";
}

function gonderiyiAc() {
  const { kisi } = oyun;
  gonderiyiYaz();
  sec("gonder-baslik").textContent = kisi || oyun.ozel ? "Arkadaşına gönder" : "Arkadaşınla karşılaştır";
  sec("gonder-sec").hidden = !!kisi || oyun.ozel;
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
  if (oldu && !oyun.kisi) say("davet");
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
sec("tercih-dugmeler").addEventListener("click", (olay) => {
  const dugme = olay.target.closest("button");
  if (dugme) tercihVer(tercihler[Number(dugme.value)].id);
});
sec("tercih-hicbiri").addEventListener("click", () => tercihVer(null));
for (const id of ["onceki", "puani-degistir", "sonuc-geri"]) sec(id).addEventListener("click", geriDon);
sec("yeniden-basla").addEventListener("click", () => {
  if (location.hash) history.replaceState(null, "", location.pathname);
  oyunuKur(null);
  profilleriYaz(null);
  soruyuAc();
});
function secimiAc(bosalt) {
  secimiHazirla(bosalt);
  yumusak(ekranlar.secim, () => ekranAc("secim"));
  basaDon(sec("secim-baslik"));
}
sec("kendin-sec").addEventListener("click", () => secimiAc(!kendi()));
sec("eksik-sec").addEventListener("click", () => secimiAc(true));
sec("gonder-sec").addEventListener("click", () => {
  pencereyiKapat(gonder);
  secimiAc(true);
});
secimiBagla({
  bitince(yapimlar) {
    if (location.hash) history.replaceState(null, "", location.pathname);
    oyunuKur(null, yapimlar);
    profilleriYaz(null);
    soruyuAc();
  },
  vazgecince() {
    ilerle();
  },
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
    if (!oyun.kisi) say("davet");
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
cizimleriBagla();
sec("basa-don").addEventListener("click", (olay) => {
  if (olay.ctrlKey || olay.metaKey || olay.shiftKey) return;
  olay.preventDefault();
  kaydir(oyunBasi(), () => ekranlar[alan.dataset.ekran].querySelector("[tabindex]").focus({ preventScroll: true }));
});
document.addEventListener("touchstart", () => {}, { passive: true }); // iOS Safari :active'i ancak böyle uygular

/** Adresteki bağlantı; katalogdan seçilmiş liste varsa önce katalog iner. */
async function gelenBaglanti() {
  const gelen = oku(location.hash);
  if (!gelen?.kalemler) return gelen;
  return ozelCoz(gelen, (await katalog()).bul);
}

/** Davet, gelen sonuç, kendi listesi ya da örnek profillerle oyun. */
function oyunuKur(gelen, secilen = gelen?.secilen ?? null) {
  bozukBaglanti = !!gelen?.bozuk;
  gelenSonuc = !!gelen?.sen;
  oyun = yeniOyun(gelen?.arkadas ? arkadas(gelen.arkadas, gelen.ad) : null, secilen);
  sonSonuc = null;
  if (!gelenSonuc) return;
  oyun = { ...oyun, puanlar: gelen.sen, sira: hedef(oyun) };
  sonSonuc = sonuc(oyun);
}
// Sayfa açıkken yeni bağlantıya dokunulursa tarayıcı sayfayı yeniden yüklemez.
window.addEventListener("hashchange", async () => {
  if (!oku(location.hash)) return;
  for (const p of [pencere, gonder]) if (p.open) p.close();
  oyunuKur(await gelenBaglanti().catch(() => ({ bozuk: true })));
  profilleriYaz(null);
  if (gelenSonuc) sonucuAc();
  else soruyuAc();
});

async function basla() {
  sec("oyun-metni").hidden = true;
  let gelen;
  try {
    const bekleyen = gelenBaglanti();
    if (oku(location.hash)?.kalemler) sec("yukleniyor").hidden = false;
    gelen = await bekleyen;
  } catch {
    sec("yukleniyor").textContent = "Liste yüklenemedi. İnternetini kontrol edip sayfayı yenile.";
    return;
  }
  sec("yukleniyor").hidden = true;
  oyunuKur(gelen);
  if (gelenSonuc) sonucuYaz();
  else soruyuYaz();
  sec("oyun-alani").hidden = false;
}
basla();
