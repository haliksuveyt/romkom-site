// Arkadaşla karşılaştırma bağlantısı. Puanlar adresin # sonrasında durur; tarayıcı o kısmı sunucuya göndermez.
// Biçim: #k=3<puanlar> davet, #k=3<alıcının puanları>-<gönderenin puanları> sonuç. Her yapım bir hane: 0 yok, 1-9, a = 10.
// Sonda isteğe bağlı &ad=<ad> olur; yalnız gönderen yazarsa eklenir.
// Haneler YAPIMLAR'ın sırasını izler: liste ya da sıra değişirse baştaki sürüm (3) artar, yoksa eski bağlantılar yanlış okunur. 1, 29 Ara 2026'ya kadarki listeydi; artık açılmaz.
// Katalogdan seçilen liste: #k=2d<yapım><puan>.… davet, #k=2s<yapım><alıcı><gönderen>.… sonuç. Yapım, Wikidata numarası (36 tabanında).
import { EN_AZ_ORTAK } from "./uyum.js?v=23031d27";
import { HEDEF, YAPIMLAR } from "./oyun.js?v=23031d27";

const KOD = /^#k=3([0-9a]{15})(?:-([0-9a]{15}))?(?![0-9a-z-])(?:&ad=([^&\s]*))?/;

const kodla = (puanlar) => YAPIMLAR.map((y) => (puanlar[y.id] ?? 0).toString(11)).join("");
const coz = (kod) => Object.fromEntries(YAPIMLAR.map((y, i) => [y.id, parseInt(kod[i], 11)]).filter(([, p]) => p));
const yeterli = (n) => n >= EN_AZ_ORTAK && n <= HEDEF;

/** Yalnız harf, boşluk, nokta, kesme ve kısa çizgi; en çok 20 harf. Uymayan ad yok sayılır. */
export const adiDuzelt = (ad) => ad.normalize("NFC").replace(/[^\p{L}\p{M} .'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 20).trim();
const adEki = (ad) => (adiDuzelt(ad) ? `&ad=${encodeURIComponent(adiDuzelt(ad)).replace(/'/g, "%27")}` : "");
function adiCoz(ek = "") {
  try {
    return adiDuzelt(decodeURIComponent(ek)).replace(/[.\s]+$/, "");
  } catch {
    return "";
  }
}

export const davetKodu = (benim, ad = "") => `#k=3${kodla(benim)}${adEki(ad)}`;
/** Sonucu alan kişi açınca "sen" o olur. */
export const sonucKodu = (onun, benim, ad = "") => `#k=3${kodla(onun)}-${kodla(benim)}${adEki(ad)}`;

const OZEL = /^#k=2([ds])([0-9a-z]+(?:\.[0-9a-z]+)*)(?![0-9a-z])(?:&ad=([^&\s]*))?/;
const EN_AZ_SECIM = 5, EN_COK_SECIM = 8;
const hane = (p) => (p ?? 0).toString(11);

export const ozelDavetKodu = (yapimlar, benim, ad = "") =>
  `#k=2d${yapimlar.map((y) => y.no.toString(36) + hane(benim[y.id])).join(".")}${adEki(ad)}`;
export const ozelSonucKodu = (yapimlar, onun, benim, ad = "") =>
  `#k=2s${yapimlar.map((y) => y.no.toString(36) + hane(onun[y.id]) + hane(benim[y.id])).join(".")}${adEki(ad)}`;

function ozelOku(adres) {
  const [, tur, govde, ek] = OZEL.exec(adres) ?? [];
  if (!tur) return { bozuk: true };
  const kalemler = govde.split(".").map((k) => {
    const [, no, ...p] = (tur === "d" ? /^([1-9a-z][0-9a-z]{0,7})([1-9a])$/ : /^([1-9a-z][0-9a-z]{0,7})([1-9a])([0-9a])$/).exec(k) ?? [];
    const [ilk, ikinci] = p.map((x) => parseInt(x, 11));
    return no && { no: parseInt(no, 36), sen: tur === "s" ? ilk : 0, onun: tur === "s" ? ikinci : ilk };
  });
  const gecerli = kalemler.every(Boolean) && new Set(kalemler.map((k) => k.no)).size === kalemler.length
    && kalemler.length >= EN_AZ_SECIM && kalemler.length <= EN_COK_SECIM && kalemler.filter((k) => k.onun).length >= EN_AZ_ORTAK;
  return gecerli ? { kalemler, sonuc: tur === "s", ad: adiCoz(ek) } : { bozuk: true };
}

/** Katalog inince numaralar yapıma çevrilir. Biri katalogda yoksa bağlantı bozuk sayılır. */
export function ozelCoz({ kalemler, sonuc, ad }, bul) {
  const secilen = kalemler.map((k) => bul(k.no));
  if (!secilen.every(Boolean)) return { bozuk: true };
  const puanlar = (alan) => Object.fromEntries(kalemler.map((k, i) => [secilen[i].id, k[alan]]).filter(([, p]) => p));
  return { secilen, arkadas: puanlar("onun"), ad, ...(sonuc && { sen: puanlar("sen") }) };
}

/** Bağlantı yoksa null, bozuksa { bozuk }, davetse { arkadas, ad }, sonuçsa { sen, arkadas, ad }. { kalemler } ise ozelCoz gerekir. */
export function oku(adres) {
  if (!adres.startsWith("#k=")) return null;
  if (adres.startsWith("#k=2")) return ozelOku(adres);
  const [, ilk, ikinci, ek] = KOD.exec(adres) ?? [];
  const ad = adiCoz(ek);
  if (!ilk) return { bozuk: true };
  const a = coz(ilk);
  if (!yeterli(Object.keys(a).length)) return { bozuk: true };
  if (!ikinci) return { arkadas: a, ad };
  const b = coz(ikinci);
  const ortak = Object.keys(b).filter((k) => k in a).length;
  return ortak === Object.keys(b).length && yeterli(ortak) ? { sen: a, arkadas: b, ad } : { bozuk: true };
}
