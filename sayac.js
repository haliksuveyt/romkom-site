// Ziyaret sayacı: yalnız "başladı", "bitirdi", "davet etti", "davetten geldi" ve sorulan profil seçiminin yakınlığı sayılır. Puan, ad, çerez ve kimlik gönderilmez.
// Adres ve anahtar site/ayar.json "sayac" doluysa uret.py ile yazılır; boşken ve yerelde hiçbir istek çıkmaz.
export const ADRES = "https://qxirydiaiooykiitofjr.supabase.co";
export const ANAHTAR = "sb_publishable_euwehWxaTxqkIV0CRowPzA_jhs3E-ch";
const sayilan = new Set(); // sayfa açılışı başına her olay bir kez

export function say(olay, { adres = ADRES, anahtar = ANAHTAR, yer = globalThis.location?.hostname, istek = globalThis.fetch } = {}) {
  if (!adres || yer !== "romkom.app" || sayilan.has(olay)) return false;
  sayilan.add(olay);
  istek(`${adres}/rest/v1/rpc/site_say`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: anahtar },
    body: JSON.stringify({ p_olay: olay }),
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  }).catch(() => {}); // sayaç oyunu hiçbir zaman durdurmaz
  return true;
}
