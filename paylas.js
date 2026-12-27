// Paylaşım kartının PNG'si tarayıcıda çizilir; puanlar hiçbir yere gönderilmez.
import { kartiCiz, KARTLAR } from "./kart.js";

const hazir = new Map();
let surum = 0; // puan değişince yarım kalan eski çizim yeni görselin yerine geçmesin

/** Kartı önceden hazırlar: iOS paylaşım menüsü yalnız dokunuşun hemen ardından açılır, çizimi beklemez. */
export async function hazirla(tur, sonuc) {
  const buSurum = surum;
  const { en, boy } = KARTLAR[tur];
  const tuval = document.createElement("canvas");
  tuval.width = en;
  tuval.height = boy;
  await kartiCiz(tuval.getContext("2d"), tur, sonuc);
  const blob = await new Promise((bitti, hata) =>
    tuval.toBlob((b) => (b ? bitti(b) : hata(new Error("Görsel oluşturulamadı"))), "image/png"));
  const dosya = new File([blob], `romkom-${tur}.png`, { type: "image/png" });
  if (buSurum === surum) hazir.set(tur, dosya);
  return tuval;
}

export function temizle() {
  surum += 1;
  hazir.clear();
}
export const dosya = (tur) => hazir.get(tur);

export function paylasilabilir(tur) {
  const d = dosya(tur);
  return !!d && typeof navigator.share === "function" && !!navigator.canShare?.({ files: [d] });
}

/** "paylasildi", "vazgecildi" ya da "indirildi" döner. */
export async function paylas(tur) {
  if (!paylasilabilir(tur)) return indir(tur);
  try {
    await navigator.share({ files: [dosya(tur)] });
    return "paylasildi";
  } catch (hata) {
    if (hata.name === "AbortError") return "vazgecildi";
    return indir(tur);
  }
}

export function indir(tur) {
  const d = dosya(tur);
  if (!d) return "hazir-degil";
  const adres = URL.createObjectURL(d);
  const bag = document.createElement("a");
  bag.href = adres;
  bag.download = d.name;
  document.body.append(bag);
  bag.click();
  bag.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 60_000);
  return "indirildi";
}
