// Oyunun kuralları ve metinleri; ekrana dokunmaz. Testi: node --test araclar/
import { EN_AZ_ORTAK, uyum } from "./uyum.js?v=23031d27";

export const HEDEF = 5;
// Her türün rengi sitenin her yerinde aynıdır (ana.css [data-tur]).
export const TUR_RENK = { dizi: "gul", film: "mavi", oyun: "bal" };

// Listeyi Halik seçti (29 Ara 2026); adlar İngilizce. İlk beşi herkese, kalanı izlenmeyenin yerine sorulur.
// adI / adE: adın belirtme ve yönelme hâli.
export const YAPIMLAR = [
  { id: "stranger-things", ad: "Stranger Things", tur: "dizi", adI: "Stranger Things’i", adE: "Stranger Things’e" },
  { id: "interstellar", ad: "Interstellar", tur: "film", adI: "Interstellar’ı", adE: "Interstellar’a" },
  { id: "red-dead-redemption-2", ad: "Red Dead Redemption 2", tur: "oyun", adI: "Red Dead Redemption 2’yi", adE: "Red Dead Redemption 2’ye" },
  { id: "lost", ad: "Lost", tur: "dizi", adI: "Lost’u", adE: "Lost’a" },
  { id: "shawshank", ad: "The Shawshank Redemption", tur: "film", adI: "The Shawshank Redemption’ı", adE: "The Shawshank Redemption’a" },
  { id: "gta-v", ad: "GTA V", tur: "oyun", adI: "GTA V’i", adE: "GTA V’e" },
  { id: "dexter", ad: "Dexter", tur: "dizi", adI: "Dexter’ı", adE: "Dexter’a" },
  { id: "seven", ad: "Seven", tur: "film", adI: "Seven’ı", adE: "Seven’a" },
  { id: "league-of-legends", ad: "League of Legends", tur: "oyun", adI: "League of Legends’ı", adE: "League of Legends’a" },
  { id: "the-avengers", ad: "The Avengers", tur: "film", adI: "The Avengers’ı", adE: "The Avengers’a" },
  { id: "the-witcher-3", ad: "The Witcher 3: Wild Hunt", tur: "oyun", adI: "The Witcher 3: Wild Hunt’ı", adE: "The Witcher 3: Wild Hunt’a" },
  { id: "person-of-interest", ad: "Person of Interest", tur: "dizi", adI: "Person of Interest’i", adE: "Person of Interest’e" },
  { id: "infinity-war", ad: "Avengers: Infinity War", tur: "film", adI: "Avengers: Infinity War’u", adE: "Avengers: Infinity War’a" },
  { id: "counter-strike-2", ad: "Counter-Strike 2", tur: "oyun", adI: "Counter-Strike 2’yi", adE: "Counter-Strike 2’ye" },
  { id: "the-wire", ad: "The Wire", tur: "dizi", adI: "The Wire’ı", adE: "The Wire’a" },
];

const puanla = (...p) => Object.fromEntries(YAPIMLAR.map((y, i) => [y.id, p[i]]));

// Örnek kişiler: Defne dizici, Can filmci, Nisan oyuncu. Puanları, ziyaretçilerin sonucu üçü arasında dağılsın diye seçildi.
export const KISILER = [
  { id: "defne", ad: "Defne", adDen: "Defne’den", puanlar: puanla(9, 7, 5, 10, 7, 6, 8, 8, 7, 6, 9, 8, 9, 6, 7) },
  { id: "can", ad: "Can", adDen: "Can’dan", puanlar: puanla(6, 10, 5, 5, 10, 6, 9, 9, 4, 9, 5, 4, 10, 8, 9) },
  { id: "nisan", ad: "Nisan", adDen: "Nisan’dan", puanlar: puanla(8, 4, 10, 5, 9, 10, 5, 5, 9, 6, 9, 8, 8, 7, 7) },
];

/** Bağlantıyla gelen gerçek arkadaş. Ad yazmadıysa "Arkadaşın" denir. Serbest ada Türkçe ek getirilmez. */
export const arkadas = (puanlar, ad = "") => ({ id: "arkadas", ad: ad || "Arkadaşın", ikiniz: ad ? `${ad} ve sen` : "Arkadaşın ve sen", puanlar });

// kisi varsa yalnız onun puanladığı yapımlar sorulur ve sonuç yalnız onunla çıkar.
// secilen: ziyaretçinin ya da arkadaşının katalogdan seçtikleri; hepsi sorulur. Yoksa hazır liste.
// eski: geri dönülen yapımların önceki puanı; yalnız düğmede işaretlenir, hesaba girmez.
export function yeniOyun(kisi = null, secilen = null) {
  const yapimlar = secilen ?? (kisi ? YAPIMLAR.filter((y) => y.id in kisi.puanlar) : YAPIMLAR);
  return { sira: 0, puanlar: {}, eski: {}, kisi, ozel: !!secilen, yapimlar };
}
const liste = (o) => o.yapimlar;
export const hedef = (o) => (o.ozel ? liste(o).length : Math.min(HEDEF, liste(o).length));
export const verilen = (o) => Object.keys(o.puanlar).length;
export const bitti = (o) => verilen(o) >= hedef(o) || o.sira >= liste(o).length;
export const yapim = (o) => liste(o)[o.sira];

/** puan null ise yapım geçilir, yerine sıradaki gelir. */
export function cevapla(o, puan) {
  if (bitti(o)) return o;
  if (puan !== null && !(Number.isInteger(puan) && puan >= 1 && puan <= 10)) throw new RangeError(`geçersiz puan: ${puan}`);
  const { [yapim(o).id]: _, ...eski } = o.eski;
  return { ...o, sira: o.sira + 1, puanlar: puan === null ? o.puanlar : { ...o.puanlar, [yapim(o).id]: puan }, eski };
}

/** "Hangisiyle konuşurdun?": üç örnek profil adsız ve karışık sırada. Bağlantılı oyunda ve az puanda sorulmaz, bir oyunda bir kez sorulur. */
export const tercihGerek = (o) => !o.kisi && !o.ozel && !o.tercih && verilen(o) >= EN_AZ_ORTAK;
export function tercihSirasi(rastgele = Math.random) {
  const sira = [...KISILER];
  for (let i = sira.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [sira[i], sira[j]] = [sira[j], sira[i]];
  }
  return sira;
}
/** id null ise "Hiçbiri". */
export const tercihEt = (o, id) => ({ ...o, tercih: { id } });

/** Sayaca giden tek bilgi: seçilen profil zevke yakın mı, orta mı, uzak mı. Profiller birbirine yakınsa seçim bir şey anlatmaz, sayılmaz. */
export function tercihOlayi(o) {
  const yuzdeler = KISILER.map((k) => [k.id, uyum(o.puanlar, k.puanlar).yuzde]).sort((a, b) => b[1] - a[1]);
  if (yuzdeler[0][1] - yuzdeler[2][1] < 20) return null;
  if (o.tercih.id === null) return "secti_hicbiri";
  const yer = yuzdeler.findIndex(([id]) => id === o.tercih.id);
  return yuzdeler.filter(([, y]) => y === yuzdeler[yer][1]).length > 1 ? null : ["secti_yakin", "secti_orta", "secti_uzak"][yer];
}

/** Sonuç ekranında seçilen profilin kim olduğu. */
export function tercihSatiri(tercih, kisiler) {
  const k = kisiler.find((x) => x.id === tercih?.id);
  if (!k || k.yuzde === null) return "";
  return k === kisiler[0] ? "Seçtiğin profil en yakın çıktı." : `Seçtiğin profil ${k.ad}, zevk uyumunuz %${k.yuzde}.`;
}

/** Bir önceki yapıma döner. Puanı sayılmaz, yeniden verilince bir kez sayılır. */
export function geriAl(o) {
  if (o.sira === 0) return o;
  const { id } = liste(o)[o.sira - 1];
  const { [id]: puan, ...puanlar } = o.puanlar;
  return { ...o, sira: o.sira - 1, puanlar, eski: puan === undefined ? o.eski : { ...o.eski, [id]: puan } };
}

/** Tek yapımda iki puanın karşılaştırması. */
export function karsilastirma(y, sen, kisi) {
  const fark = sen - kisi.puanlar[y.id];
  if (!y.adI && Math.abs(fark) !== 1) { // eki bilinmeyen ad çekimlenmez; ad zaten başlıkta
    if (fark === 0) return `İkiniz de ${sen} vermişsiniz.`;
    return fark > 0 ? "Sen daha çok beğenmişsin." : `${kisi.ad} senden daha çok beğenmiş.`;
  }
  if (fark === 0) return `İkiniz de ${y.adE} ${sen} vermişsiniz.`;
  if (Math.abs(fark) === 1) return "Puanlarınız birbirine çok yakın.";
  if (fark > 0 && !kisi.adDen) return `${y.adI} sen daha çok beğenmişsin.`;
  return fark > 0 ? `${y.adI} ${kisi.adDen} daha çok beğenmişsin.` : `${kisi.ad} ${y.adI} senden daha çok beğenmiş.`;
}

/** "4’ünde", "10’unda": MatchLine.swift TurkishNumber.among ile aynı. */
export function arasinda(n) {
  const bir = ["", "inde", "sinde", "ünde", "ünde", "inde", "sında", "sinde", "inde", "unda"];
  return `${n}’${n % 10 ? bir[n % 10] : n === 10 ? "unda" : "ında"}`;
}

/** Aynı bulgunun iki söylenişi: ekranda ziyaretçiye, paylaşım kartında onun ağzından. */
function bulgu(ortak, yapimlar) {
  const ad = (o) => yapimlar.find((y) => y.id === o.yapim);
  const eksiz = (o, ekranda, kartta) => !ad(o).adI && [`${ekranda}: ${ad(o).ad}`, `${kartta}: ${ad(o).ad}`];
  const enYuksek = [...ortak].sort((x, y) => y.a + y.b - x.a - x.b).find((o) => Math.min(o.a, o.b) >= 8);
  if (enYuksek) return eksiz(enYuksek, "İkinizin favorisi", "İkimizin favorisi") || [`İkiniz de ${ad(enYuksek).adI} çok beğenmişsiniz.`, `${ad(enYuksek).adI} ikimiz de çok beğendik.`];
  const enDusuk = [...ortak].sort((x, y) => x.a + x.b - y.a - y.b).find((o) => Math.max(o.a, o.b) <= 4);
  if (enDusuk) return eksiz(enDusuk, "İkiniz de beğenmemişsiniz", "İkimiz de beğenmedik") || [`İkiniz de ${ad(enDusuk).adI} beğenmemişsiniz.`, `${ad(enDusuk).adI} ikimiz de beğenmedik.`];
  const enYakin = [...ortak].sort((x, y) => x.fark - y.fark)[0];
  return enYakin?.fark <= 1
    ? eksiz(enYakin, "En yakın puanınız", "En yakın puanımız") || [`En yakın puanları ${ad(enYakin).adE} vermişsiniz.`, `En yakın puanları ${ad(enYakin).adE} verdik.`]
    : ["Zevkleriniz birbirinden farklı.", "Zevklerimiz birbirinden farklı."];
}

/** Ortak fikir satırı: ekrandaki ve karttaki söylenişi. Bütün puanlar birebir aynıysa bunu söyler. */
function ortakSatir(u) {
  if (u.yuzde === null) return ["", ""];
  if (u.ortak.every((o) => o.fark === 0)) {
    const hepsi = `${u.toplam} yapımın ${{ 4: "4’üne", 5: "5’ine", 6: "6’sına", 7: "7’sine", 8: "8’ine" }[u.toplam]} de aynı puanı`;
    return [`${hepsi} verdiniz.`, `${hepsi} verdik.`];
  }
  // Uygulamadaki kural: düşük yüzde "çoğunda aynı fikirdesiniz" ile çelişmesin (MatchLine.make). Sitede azınlık da yazılmaz.
  const celisir = u.yuzde <= 55 && u.ayni * 10 >= u.toplam * 7;
  if (celisir || u.ayni * 2 < u.toplam) return ["", ""];
  const cogu = `${u.toplam} yapımın ${arasinda(u.ayni)} aynı`;
  return [`${cogu} fikirdesiniz.`, `${cogu} fikirdeyiz.`];
}

/** Ortak sonuç tablosunun satır notları: aynı puanlar ve belirgin en büyük ayrılık. */
export function puanNotlari(puanlar) {
  const fark = (y) => Math.abs(y.sen - y.o);
  const enCok = puanlar.reduce((a, b) => (fark(b) > fark(a) ? b : a));
  return puanlar.map((y) => (fark(y) === 0 ? "Aynı puan" : y === enCok && fark(y) >= 3 ? "En büyük fark" : ""));
}

/** Kişiler en uyumlu önce. Yüzde için yeterli puan yoksa yuzde null, sıra KISILER sırasıdır. */
export function sonuc(o) {
  const adaylar = o.kisi ? [o.kisi] : KISILER;
  const kisiler = adaylar.map((k) => {
    const u = uyum(o.puanlar, k.puanlar);
    const [satir, kartSatiri] = ortakSatir(u);
    const [baslik, kartBasligi] = bulgu(u.ortak, o.yapimlar);
    return { id: k.id, ad: k.ad, yuzde: u.yuzde, toplam: u.toplam, ayni: u.ayni, baslik, kartBasligi, satir, kartSatiri };
  }).sort((x, y) => (y.yuzde ?? 0) - (x.yuzde ?? 0));
  const enYakin = adaylar.find((k) => k.id === kisiler[0].id);
  return {
    bilinmiyor: kisiler[0].yuzde === null,
    kisiler,
    puanlar: o.yapimlar.filter((y) => y.id in o.puanlar && y.id in enYakin.puanlar).map((y) => ({ ...y, sen: o.puanlar[y.id], o: enYakin.puanlar[y.id] })),
  };
}
