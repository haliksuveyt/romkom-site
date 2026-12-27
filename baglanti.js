// Arkadaşla karşılaştırma bağlantısı. Puanlar adresin # sonrasında durur; tarayıcı o kısmı sunucuya göndermez.
// Biçim: #k=1<puanlar> davet, #k=1<alıcının puanları>-<gönderenin puanları> sonuç. Her yapım bir hane: 0 yok, 1-9, a = 10.
// Sonda isteğe bağlı &ad=<ad> olur; yalnız gönderen yazarsa eklenir.
// Haneler YAPIMLAR'ın sırasını izler: liste ya da sıra değişirse baştaki sürüm (1) artar, yoksa eski bağlantılar yanlış okunur.
import { EN_AZ_ORTAK } from "./uyum.js?v=99e14105";
import { HEDEF, YAPIMLAR } from "./oyun.js?v=99e14105";

const KOD = /^#k=1([0-9a]{9})(?:-([0-9a]{9}))?(?![0-9a-z-])(?:&ad=([^&\s]*))?/;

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

export const davetKodu = (benim, ad = "") => `#k=1${kodla(benim)}${adEki(ad)}`;
/** Sonucu alan kişi açınca "sen" o olur. */
export const sonucKodu = (onun, benim, ad = "") => `#k=1${kodla(onun)}-${kodla(benim)}${adEki(ad)}`;

/** Bağlantı yoksa null, bozuksa { bozuk }, davetse { arkadas, ad }, sonuçsa { sen, arkadas, ad }. */
export function oku(adres) {
  if (!adres.startsWith("#k=")) return null;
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
