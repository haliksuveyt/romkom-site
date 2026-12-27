// İki kişinin aynı yapımlara verdiği puanları doğrudan karşılaştırır.
// Uygulamadaki motor (OrtakCore Affinity.swift) burada kullanılmaz: o, çok puanla yabancıları sıralamak içindir ve
// az yapımda sonucu %50'ye çeker; beş yapımda birebir aynı puanlar %62 çıkıyordu (28 Ara 2026).
// his() ise uygulamayla aynıdır (MatchLine.swift); araclar/site-uyum.test.mjs ortak örneklerle karşılaştırır.
export const EN_AZ_ORTAK = 4;

/** Puan farkının (0-9) karşılığı. Oran, yapımların ortalamasıdır; yalnız bütün puanlar aynıysa 100 olur. */
const BENZERLIK = [100, 90, 75, 55, 35, 20, 10, 5, 0, 0];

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
    yuzde: ortak.length >= EN_AZ_ORTAK ? Math.round(ortak.reduce((t, o) => t + BENZERLIK[o.fark], 0) / ortak.length) : null,
    toplam: ortak.length,
    ayni: ortak.filter((o) => o.ayni).length,
    ortak,
  };
}
