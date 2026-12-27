// Uygulamadaki uyum hesabının aynısı: OrtakCore Affinity.swift, Matching.swift, Compatibility.swift, MatchLine.swift.
// Sayılar orada değişirse burada da değişir; araclar/site-uyum.test.mjs ikisini aynı örneklerle karşılaştırır.
const AGIRLIK = { ortak: 8, yayilim: 2, kisi: 6 };
export const EN_AZ_ORTAK = 4;

// Swift .rounded() yarımı sıfırdan uzağa yuvarlar; bu değerler hiç eksi olmaz.
const yuzde = (v) => Math.floor(50 + 50 * Math.tanh(2.5 * v) + 0.5);
const sinirla = (x, alt, ust) => Math.min(Math.max(x, alt), ust);

/** Puanları kişinin kendi ortalamasından sapmaya çevirir. puanlar: { yapim: 1-10 }, fark: yapımın genel farkı. */
export function sapmalar(puanlar, fark = () => 0) {
  const ham = Object.entries(puanlar).map(([k, p]) => [k, p - fark(k)]);
  if (!ham.length) return {};
  const n = ham.length;
  const ort = (ham.reduce((t, [, x]) => t + x, 0) + 3 * 6.5) / (n + 3);
  const varyans = (ham.reduce((t, [, x]) => t + (x - ort) ** 2, 0) + AGIRLIK.kisi * AGIRLIK.yayilim ** 2) / (n + AGIRLIK.kisi);
  return Object.fromEntries(ham.map(([k, x]) => [k, sinirla((x - ort) / Math.sqrt(varyans), -2.5, 2.5)]));
}

/** onsel: ortak yapım azken zevk (tür, oyuncu) payı; sitede bilinmediği için 0. */
export function deger(a, b, onsel = 0) {
  const ortak = Object.keys(a).filter((k) => k in b);
  return sinirla((ortak.reduce((t, k) => t + a[k] * b[k], 0) + onsel) / (ortak.length + AGIRLIK.ortak), -1, 1);
}

/** Ekrandaki değer: ortak yapımlar birer kez çıkarılır, en düşük sonuç alınır. */
export function temkinli(a, b, onsel = 0) {
  return Object.keys(a).filter((k) => k in b).reduce((enAz, k) => {
    const { [k]: _, ...kalan } = a;
    return Math.min(enAz, deger(kalan, b, onsel));
  }, deger(a, b, onsel));
}

const ortalama = (puanlar) => {
  const p = Object.values(puanlar);
  return p.length ? p.reduce((t, x) => t + x, 0) / p.length : 6.5;
};

/** Bir puanın o kişi için anlamı: "sever", "sevmez" ya da "orta". */
export function his(puan, ort) {
  if (puan >= 8 || (puan >= 7 && puan >= ort + 1.5)) return "sever";
  if (puan <= 4 || (puan <= 5 && puan <= ort - 2)) return "sevmez";
  return "orta";
}

/** İki kişinin sonucu. yuzde, en az dört ortak yapım yoksa null. */
export function uyum(a, b) {
  const ortA = ortalama(a), ortB = ortalama(b);
  const ortak = Object.keys(a).filter((k) => k in b).map((k) => {
    const x = his(a[k], ortA), y = his(b[k], ortB);
    return { yapim: k, a: a[k], b: b[k], fark: Math.abs(a[k] - b[k]), ayni: x === y && x !== "orta", ters: x !== y && x !== "orta" && y !== "orta" };
  });
  return {
    yuzde: ortak.length >= EN_AZ_ORTAK ? yuzde(temkinli(sapmalar(a), sapmalar(b))) : null,
    toplam: ortak.length,
    ayni: ortak.filter((o) => o.ayni).length,
    ortak,
  };
}
export const _yuzde = yuzde;
