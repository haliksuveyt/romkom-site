// Yapım kataloğu ve arama. Veri: uret.py, Ortak/Resources/katalog.json'dan /katalog.json'u yazar; yalnız gerekince iner.
// Arama kuralı uygulamayla aynı: OrtakCore Catalog.swift. Ek kuralı: InflectedName.swift.
const TUR = { d: "dizi", f: "film", o: "oyun" };
const RENKLER = ["gul", "bal", "leylak", "adacayi", "mavi"];
const YONELME = { ı: "a", u: "a", i: "e", ü: "e", yı: "ya", yu: "ya", yi: "ye", yü: "ye", nı: "na", nu: "na", ni: "ne", nü: "ne" };

/** Büyük küçük harf, Türkçe harf ve noktalama farkını yok sayar: "aski memnu" → Aşk-ı Memnu. */
export const sadelestir = (s) => s.normalize("NFD").replace(/[ıIİ]/g, "i").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** satır: [numara, tür, ad, yıl, belirtme eki, ...takma adlar]; popülerlik sırasında, ilk 20 karışık seçki. */
export function katalogKur(satirlar) {
  const yapimlar = satirlar.map(([no, tur, ad, yil, ek]) => ({
    id: `q${no}`, no, ad, tur: TUR[tur], yil,
    ...(YONELME[ek] && { adI: `${ad}’${ek}`, adE: `${ad}’${YONELME[ek]}` }),
  }));
  const yerler = new Map(yapimlar.map((y, i) => [y.no, i]));
  let sade = null;
  return {
    bul: (no) => yapimlar[yerler.get(no)],
    /** Tam ad, baştan eşleşme, içinde geçen; eşitlikte popüler olan önce. Metin yoksa en bilinenler. */
    ara(metin, tur = "", enCok = 20) {
      const q = sadelestir(metin);
      const uygun = (y) => !tur || y.tur === tur;
      if (!q) return metin.trim() ? [] : yapimlar.filter(uygun).slice(0, enCok);
      sade ??= satirlar.map(([, , ad, , , ...takma]) => [ad, ...takma].map(sadelestir));
      const bulunan = [[], [], []];
      yapimlar.forEach((y, i) => {
        if (!uygun(y)) return;
        const sira = Math.min(...sade[i].map((s) => (s === q ? 0 : s.startsWith(q) ? 1 : s.includes(q) ? 2 : 3)));
        if (sira < 3) bulunan[sira].push(y);
      });
      return bulunan.flat().slice(0, enCok);
    },
  };
}

/** Oyunda sorulacak sıra; zemin rengi sıradan gelir. */
export const siraya = (yapimlar) => yapimlar.map((y, i) => ({ ...y, renk: RENKLER[i % RENKLER.length] }));

let inen = null;
export function katalog() {
  inen ??= fetch("/katalog.json").then((c) => {
    if (!c.ok) throw new Error(`katalog ${c.status}`);
    return c.json();
  }).then(katalogKur);
  inen.catch(() => { inen = null; }); // bağlantı gelince yeniden denenebilsin
  return inen;
}
