// Yapım seçme ekranı: arama, tür, seçilenler. Seçim bitince bitince(yapimlar) çağrılır.
import { katalog } from "./katalog.js?v=23031d27";

export const EN_AZ = 5;
export const EN_COK = 8;
const TUR_ADI = { dizi: "Dizi", film: "Film", oyun: "Oyun" };
const sec = (id) => document.getElementById(id);
const ara = sec("secim-ara");
const liste = sec("secim-liste");
let secilen = [];
let tur = "";
let kat = null;

const secili = (no) => secilen.some((s) => s.no === no);
const ipucu = () => (secilen.length >= EN_AZ && secilen.length < EN_COK ? "Arkadaşın bazılarını bilmeyebilir. Bir iki yapım daha ekleyebilirsin." : "");
const kur = (etiket, ozellik, ...cocuk) => {
  const oge = Object.assign(document.createElement(etiket), ozellik);
  oge.append(...cocuk);
  return oge;
};

function satir(y) {
  const dugme = kur("button", { type: "button", value: y.no },
    kur("span", { className: "secim-ad", textContent: y.ad }),
    kur("span", { className: "secim-bilgi", textContent: [TUR_ADI[y.tur], y.yil || ""].filter(Boolean).join(", ") }));
  dugme.dataset.tur = y.tur;
  dugme.setAttribute("aria-pressed", String(secili(y.no)));
  return kur("li", {}, dugme);
}

function secilenleriYaz() {
  const n = secilen.length;
  sec("secim-sayac").textContent = n < EN_AZ ? `${n} / ${EN_AZ} yapım` : `${n} yapım`;
  sec("secim-bitti").disabled = n < EN_AZ;
  sec("secilenler").replaceChildren(...secilen.map((y) => {
    const dugme = kur("button", { type: "button", value: y.no }, y.ad, kur("span", { textContent: "×" }));
    dugme.lastChild.setAttribute("aria-hidden", "true");
    dugme.setAttribute("aria-label", `${y.ad}, listeden çıkar`);
    return kur("li", {}, dugme);
  }));
  sec("secilenler-bos").hidden = n > 0;
  for (const dugme of liste.querySelectorAll("button[aria-pressed]")) dugme.setAttribute("aria-pressed", String(secili(Number(dugme.value))));
}

function listeyiYaz() {
  if (!kat) return;
  const bulunan = kat.ara(ara.value, tur);
  liste.replaceChildren(...bulunan.map(satir));
  liste.scrollTop = 0;
  sec("secim-durum").textContent = bulunan.length ? ipucu() : `Aradığın ${tur || "yapım"}${{ dizi: "yi", film: "i", oyun: "u" }[tur] ?? "ı"} bulamadık.`;
}

async function yukle() {
  if (kat) return listeyiYaz();
  sec("secim-durum").textContent = "Liste yükleniyor.";
  liste.replaceChildren();
  try {
    kat = await katalog();
    listeyiYaz();
  } catch {
    sec("secim-durum").textContent = "Liste yüklenemedi. İnternetini kontrol et.";
    liste.replaceChildren(kur("li", {}, kur("button", { type: "button", id: "secim-yeniden", textContent: "Yeniden dene" })));
  }
}

function degistir(no) {
  const vardi = secili(no);
  if (!vardi && secilen.length >= EN_COK) {
    sec("secim-durum").textContent = "En fazla sekiz yapım seçebilirsin.";
    return;
  }
  const y = kat.bul(no);
  secilen = vardi ? secilen.filter((s) => s.no !== no) : [...secilen, y];
  secilenleriYaz();
  sec("secim-durum").textContent = ipucu();
  sec("duyuru").textContent = `${y.ad} ${vardi ? "çıkarıldı" : "seçildi"}. ${secilen.length} yapım.`;
  if (vardi) return;
  const yer = sec("secilenler");
  yer.scrollLeft = yer.scrollWidth;
  if (!ara.value) return;
  ara.value = "";
  listeyiYaz();
  if (secilen.length < EN_AZ) ara.focus({ preventScroll: true }); // klavye kapanmadan sıradakini yazsın
}

/** Ekran her açıldığında çağrılır. bosalt: önceki seçim silinir. */
export function secimiHazirla(bosalt) {
  if (bosalt) secilen = [];
  ara.value = "";
  secilenleriYaz();
  yukle();
}

export function secimiBagla({ bitince, vazgecince }) {
  let bekleyen = 0;
  ara.addEventListener("input", () => {
    clearTimeout(bekleyen);
    bekleyen = setTimeout(yukle, 80);
  });
  ara.addEventListener("keydown", (olay) => {
    if (olay.key === "Enter") ara.blur();
  });
  sec("secim-tur").addEventListener("click", (olay) => {
    const dugme = olay.target.closest("button");
    if (!dugme) return;
    tur = dugme.value;
    for (const d of sec("secim-tur").children) d.setAttribute("aria-pressed", String(d === dugme));
    yukle();
  });
  liste.addEventListener("click", (olay) => {
    const dugme = olay.target.closest("button");
    if (dugme?.id === "secim-yeniden") yukle();
    else if (dugme) degistir(Number(dugme.value));
  });
  sec("secilenler").addEventListener("click", (olay) => {
    const dugme = olay.target.closest("button");
    if (dugme) degistir(Number(dugme.value));
  });
  sec("secim-bitti").addEventListener("click", () => bitince(secilen));
  sec("secim-vazgec").addEventListener("click", vazgecince);
}
