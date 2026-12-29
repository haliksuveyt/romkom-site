// Tanışma denemesi: #c=<çevre> puanlama, #t=<kartlar> seçim. Sunucu yok; cevap, kişinin kendi gönderdiği mesajdaki koddadır.
// Kodları araclar/deneme/deneme.py okur ve yazar. Yapım sırası oradakiyle aynıdır; değişirse iki yerde de sürüm artar.
export const YAPIMLAR = [
  ["Breaking Bad", "dizi"], ["Interstellar", "film"], ["Recep İvedik", "film"], ["Game of Thrones", "dizi"], ["Minecraft", "oyun"],
  ["Titanik", "film"], ["Squid Game", "dizi"], ["Harry Potter ve Felsefe Taşı", "film"], ["Leyla ile Mecnun", "dizi"], ["Among Us", "oyun"],
  ["Joker", "film"], ["Stranger Things", "dizi"], ["Barbie", "film"], ["Kurtlar Vadisi", "dizi"], ["Yüzüklerin Efendisi: Yüzük Kardeşliği", "film"],
  ["Friends", "dizi"], ["Alacakaranlık", "film"], ["La Casa de Papel", "dizi"], ["Avatar", "film"], ["Grand Theft Auto V", "oyun"],
];
const RENK = { dizi: "gul", film: "mavi", oyun: "bal" };

export const kodla = (veri) => "ROMKOM1." + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(veri)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function coz(kod) {
  try {
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(kod.replace(/^ROMKOM1\./, "").replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
    return v?.v === 1 ? v : null;
  } catch {
    return null;
  }
}
/** Kart bağlantısı elle bozulmuş olabilir; yalnız beklenen biçim açılır. */
export const kartlarGecerli = (v) => v?.t === "k" && typeof v.k === "string" && Array.isArray(v.d) && v.d.length > 0 && v.d.every((tur) => Array.isArray(tur) && tur.length === 3
  && tur.every((k) => typeof k.r === "string" && Array.isArray(k.y) && k.y.every(([y, a, b]) => YAPIMLAR[y] && [a, b].every((p) => Number.isInteger(p) && p >= 1 && p <= 10))));

if (typeof document !== "undefined") {
  const sec = (id) => document.getElementById(id);
  const ADIMLAR = ["giris", "puanla", "kartlar", "tahmin", "son-soru", "gonder", "hata"];
  const ac = (ad) => {
    for (const a of ADIMLAR) sec(a).hidden = a !== ad;
    scrollTo(0, 0);
    sec(ad).querySelector("h1").focus({ preventScroll: true });
  };
  const oge = (tur, ozellik = {}, ...cocuk) => {
    const o = Object.assign(document.createElement(tur), ozellik);
    o.append(...cocuk);
    return o;
  };
  const kimlik = () => [...crypto.getRandomValues(new Uint8Array(5))].map((x) => (x % 36).toString(36)).join("");

  let sonKod = "";
  const gonderAc = (veri, rumuz, metin) => {
    sonKod = `Romkom denemesi cevabım (${rumuz}): ${kodla(veri)}`;
    sec("kod").value = sonKod;
    sec("gonder-metni").textContent = metin;
    sec("ilerleme").textContent = "";
    const paylasir = typeof navigator.share === "function";
    sec("paylas").hidden = !paylasir;
    sec("kopyala").classList.toggle("birincil", !paylasir);
    sec("kopyala").classList.toggle("ikincil", paylasir);
    ac("gonder");
  };
  sec("paylas").addEventListener("click", async () => {
    try {
      await navigator.share({ text: sonKod });
    } catch (hata) {
      if (hata.name !== "AbortError") sec("durum").textContent = "Açılamadı. Kopyalayıp gönder.";
    }
  });
  sec("kopyala").addEventListener("click", async () => {
    let oldu = false;
    try {
      await navigator.clipboard.writeText(sonKod);
      oldu = true;
    } catch { // uygulama içi tarayıcı izin vermeyebilir
      sec("kod").select();
      oldu = document.execCommand("copy");
    }
    sec("durum").textContent = oldu ? "Kopyalandı. Seni davet eden kişiye gönder." : "Kopyalanamadı. Metne basılı tutup kopyala.";
  });

  // Puanlama ---------------------------------------------------------------------------------------------------
  function puanlamayiKur(cevre) {
    const YER = `romkom-deneme-${cevre}`;
    let d = { k: kimlik(), r: "", p: [] };
    try { d = JSON.parse(sessionStorage.getItem(YER)) ?? d; } catch { /* kapalıysa yarım kalan puanlama saklanmaz */ }
    const sakla = () => { try { sessionStorage.setItem(YER, JSON.stringify(d)); } catch { /* aynı */ } };
    sec("rumuz").value = d.r;
    sec("giris").addEventListener("input", () => { sec("eksik").textContent = ""; });
    const bitir = () => gonderAc({ v: 1, t: "p", k: d.k, r: d.r, c: cevre, p: d.p.map((x) => x.toString(11)).join("") }, d.r,
      "Aşağıdaki metin puanlarını taşır. Seni davet eden kişiye gönder; kartların ondan gelecek.");
    const yaz = () => {
      if (d.p.length === YAPIMLAR.length) return bitir();
      const [ad, tur] = YAPIMLAR[d.p.length];
      sec("deneme").dataset.renk = RENK[tur];
      sec("yapim").textContent = ad;
      sec("yapim").dataset.boy = ad.length > 34 ? "kucuk" : ad.length > 18 ? "orta" : "";
      sec("ilerleme").textContent = `${d.p.length + 1} / ${YAPIMLAR.length}`;
      sec("geri").hidden = !d.p.length;
      ac("puanla");
    };
    const ver = (p) => { d.p.push(p); sakla(); yaz(); };
    sec("rakamlar").append(...Array.from({ length: 10 }, (_, i) => oge("button", { type: "button", value: i + 1, textContent: i + 1 })));
    sec("rakamlar").addEventListener("click", (o) => { const b = o.target.closest("button"); if (b) ver(Number(b.value)); });
    sec("bilmiyorum").addEventListener("click", () => ver(0));
    sec("geri").addEventListener("click", () => { d.p.pop(); sakla(); yaz(); });
    sec("basla").addEventListener("click", () => {
      // Düğme soluk durmaz; eksik olanı söyler ve oraya götürür.
      const eksik = !/[\p{L}\p{N}]/u.test(sec("rumuz").value) ? ["rumuz", "Önce bir rumuz yaz."] : !sec("onay").checked ? ["onay", "Devam etmek için kutuyu işaretle."] : null;
      if (eksik) {
        sec("eksik").textContent = eksik[1];
        return sec(eksik[0]).focus();
      }
      d.r = sec("rumuz").value.replace(/[^\p{L}\p{M}\p{N} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16);
      sakla();
      yaz();
    });
    ac("giris");
  }

  // Kart seçimi ------------------------------------------------------------------------------------------------
  function kartlariKur(veri) {
    const secimler = [];
    const secili = (ad) => document.querySelector(`input[name="${ad}"]:checked`)?.value;
    const soruBosalt = () => {
      for (const r of document.querySelectorAll('input[name="yazar"]')) r.checked = false;
      sec("mesaj").value = "";
    };
    const denetle = () => {
      sec("sorular").hidden = secili("kisi") === undefined;
      sec("tur-bitti").disabled = secili("kisi") === undefined || secili("yazar") === undefined;
    };
    const yaz = () => {
      const tur = veri.d[secimler.length];
      sec("deneme").dataset.renk = ["adacayi", "leylak"][secimler.length % 2];
      sec("tur-baslik").textContent = `${veri.r}, bu üç kişi seninle aynı yapımları puanladı.`;
      sec("ilerleme").textContent = `${secimler.length + 1} / ${veri.d.length}`;
      sec("kisiler").replaceChildren(...tur.map((kisi, i) => oge("div", { className: "kisi" },
        oge("label", { className: "sec" }, oge("input", { type: "radio", name: "kisi", value: i }), kisi.r),
        oge("table", {}, oge("thead", {}, oge("tr", {}, oge("td"), oge("th", { scope: "col", textContent: "Sen" }), oge("th", { scope: "col", textContent: "O" }))),
          oge("tbody", {}, ...kisi.y.map(([y, sen, o]) => oge("tr", {}, oge("th", { scope: "row", textContent: YAPIMLAR[y][0] }), oge("td", { textContent: sen }), oge("td", { textContent: o }))))),
        oge("label", { className: "tanidik" }, oge("input", { type: "checkbox", name: "tanidik", value: i }), "Bu kişiyi tanıyorum"))));
      soruBosalt();
      denetle();
      ac("kartlar");
    };
    sec("kartlar").addEventListener("change", (o) => {
      if (o.target.name === "kisi") soruBosalt(); // önceki kişiye verilen cevap yenisine geçmesin
      denetle();
    });
    sec("tur-bitti").addEventListener("click", () => {
      secimler.push({ i: Number(secili("kisi")), y: Number(secili("yazar")), m: sec("mesaj").value.trim(), u: null,
        b: [...document.querySelectorAll('input[name="tanidik"]:checked')].map((x) => Number(x.value)) });
      if (secimler.length < veri.d.length) return yaz();
      sec("ilerleme").textContent = "";
      // Yüzde en sonda sorulur; ilk turda sorulsa ikinci turda benzer puan aramaya iterdi.
      sec("tahminler").replaceChildren(...secimler.flatMap((s, i) => {
        const kart = veri.d[i][s.i];
        const yazi = oge("output", { textContent: "Seçilmedi" });
        const kaydirici = oge("input", { type: "range", id: `tahmin-${i}`, min: 0, max: 100, step: 5, value: 50 });
        kaydirici.addEventListener("input", () => { s.u = Number(kaydirici.value); yazi.textContent = `%${s.u}`; });
        const benzer = kart.y.map(([y, sen, o]) => `${YAPIMLAR[y][0]} ${sen}-${o}`).join(", ");
        return [oge("label", { className: "alan-adi", htmlFor: kaydirici.id }, `${kart.r}: `, yazi), oge("p", { className: "tanidik", textContent: `Sen ve o: ${benzer}` }), kaydirici];
      }));
      ac("tahmin");
    });
    sec("tahmin-bitti").addEventListener("click", () => ac("son-soru"));
    sec("son-soru").addEventListener("click", (o) => {
      const b = o.target.closest("button");
      if (b) gonderAc({ v: 1, t: "s", k: veri.k, s: secimler, g: Number(b.value), h: Number(sec("haber").checked) }, veri.r, "Aşağıdaki metin seçimlerini taşır. Kartları sana gönderen kişiye yolla.");
    });
    yaz();
  }

  const h = location.hash;
  const cevre = /^#c=([a-z0-9]{1,8})$/.exec(h)?.[1];
  const kartlar = h.startsWith("#t=") ? coz(h.slice(3)) : null;
  if (cevre) puanlamayiKur(cevre);
  else if (kartlarGecerli(kartlar)) kartlariKur(kartlar);
  else ac("hata");
  addEventListener("hashchange", () => location.reload());
}
