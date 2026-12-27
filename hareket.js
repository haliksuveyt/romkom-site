// Sitenin hareket dili. Süreler ve eğri burada ve ana.css :root'ta. Hareket azaltma açıksa her şey anında olur.
const EGRI = "cubic-bezier(.22, 1, .36, 1)"; // yer ve boy
const AKIS = "cubic-bezier(.4, 0, .2, 1)"; // solma ve renk: EGRI değişimin çoğunu ilk karelere yığar, solma sert görünür
const azaltma = matchMedia("(prefers-reduced-motion: reduce)");
export const hareketli = () => !azaltma.matches && typeof Element.prototype.animate === "function";

const oynat = (oge, kareler, duration, delay = 0, easing = EGRI) => oge.animate(kareler, { duration, delay, easing, fill: "backwards" });
const sinirla = (x, enAz, enCok) => Math.min(enCok, Math.max(enAz, x));

let suren = [];
function toparla() {
  suren.forEach((bitir) => bitir());
  suren = [];
}

/** Boy değişimini yumuşatır; altındaki bölümler sıçramaz. */
function boyuOynat(oge, eski, yeni, sure, egri, bitince) {
  oge.style.overflow = "hidden";
  const oynatma = oynat(oge, [{ height: `${eski}px` }, { height: `${yeni}px` }], sure, 0, egri);
  const bitir = () => {
    oynatma.cancel();
    oge.style.overflow = "";
    bitince?.();
  };
  oynatma.onfinish = bitir;
  return bitir;
}

/** Sönecek içeriğin görüntüsü: tıklanamaz, okunmaz, kimlik taşımaz. */
function kopyala(oge) {
  const kopya = oge.cloneNode(true);
  // offsetWidth tam sayıya yuvarlar; bir pikselin altındaki eksik bile son harfi alt satıra düşürür.
  const { width, height } = oge.getBoundingClientRect();
  for (const o of [kopya, ...kopya.querySelectorAll("[id]")]) o.removeAttribute("id");
  kopya.inert = true;
  kopya.setAttribute("aria-hidden", "true");
  Object.assign(kopya.style, {
    position: "absolute", margin: "0", pointerEvents: "none",
    left: `${oge.offsetLeft}px`, top: `${oge.offsetTop}px`, width: `${width + .05}px`, height: `${height}px`,
  });
  return kopya;
}

/**
 * degistir() hemen çalışır, yeni düğmeler geçişi beklemeden kullanılır; eskinin kopyası sönerken yenisi açılır.
 * giden ile gelen aynı öğeyse yalnız o öğe değişir, kayanlar yeni yerlerine süzülür.
 */
export function gecis({ bolum, giden, gelen, kayanlar = [] }, degistir) {
  if (!hareketli()) {
    toparla();
    degistir();
    return;
  }
  const boy = bolum.getBoundingClientRect().height;
  const opaklik = getComputedStyle(giden).opacity;
  const yerler = kayanlar.map((o) => o.getBoundingClientRect().top - bolum.getBoundingClientRect().top);
  const kap = giden.parentElement;
  const kopya = kopyala(giden);
  toparla();
  degistir();

  kap.append(kopya);
  const sonme = oynat(kopya, [{ opacity: opaklik }, { opacity: 0 }], 200, 0, AKIS);
  kopya.style.opacity = "0";
  sonme.onfinish = () => kopya.remove();
  const acilma = oynat(gelen, [{ opacity: 0 }, { opacity: 1 }], 340, 140, AKIS);
  const yukselme = oynat(gelen, [{ transform: "translateY(12px)" }, { transform: "none" }], 360, 140);
  suren.push(() => kopya.remove(), () => acilma.cancel(), () => yukselme.cancel());

  kayanlar.forEach((o, i) => {
    const fark = yerler[i] - (o.getBoundingClientRect().top - bolum.getBoundingClientRect().top);
    if (Math.abs(fark) < 1) return;
    const kayma = oynat(o, [{ transform: `translateY(${fark}px)` }, { transform: "none" }], 420);
    suren.push(() => kayma.cancel());
  });
  const yeniBoy = bolum.getBoundingClientRect().height;
  if (Math.abs(yeniBoy - boy) >= 1) suren.push(boyuOynat(bolum, boy, yeniBoy, 480, AKIS));
}

/** details, tarayıcıda bir anda açılır; burada boyu yumuşar. */
export function yumusakAc(ayrinti) {
  const baslik = ayrinti.querySelector("summary");
  let bitir = null;
  baslik.addEventListener("click", (olay) => {
    if (!hareketli()) return;
    olay.preventDefault();
    const eski = ayrinti.getBoundingClientRect().height;
    const aciliyor = !ayrinti.open || ayrinti.classList.contains("kapaniyor");
    bitir?.();
    ayrinti.open = aciliyor;
    const yeni = ayrinti.getBoundingClientRect().height;
    ayrinti.open = true;
    ayrinti.classList.toggle("kapaniyor", !aciliyor);
    bitir = boyuOynat(ayrinti, eski, yeni, 280, EGRI, () => {
      bitir = null;
      ayrinti.open = aciliyor;
      ayrinti.classList.remove("kapaniyor");
    });
  });
}

/** Sitenin eğrisi, ilk anı yumuşatılmış: uzun yolda ilk karede sıçramaz. */
function yol(zaman) {
  const x = zaman * zaman * (2 - zaman);
  let [alt, ust] = [0, 1];
  for (let i = 0; i < 20; i += 1) {
    const s = (alt + ust) / 2;
    if (3 * (1 - s) ** 2 * s * .22 + 3 * (1 - s) * s * s * .36 + s ** 3 < x) alt = s;
    else ust = s;
  }
  return 1 - (1 - alt) ** 3;
}

let kaydirmayiKes = () => {};

/** Yumuşak kaydırma. Kullanıcı tekerleğe, ekrana ya da tuşa dokununca bırakır. */
export function kaydir(hedef, bitince) {
  kaydirmayiKes();
  const bas = window.scrollY;
  const fark = hedef - bas;
  if (Math.abs(fark) < 1 || !hareketli()) {
    window.scrollTo(0, hedef);
    bitince?.();
    return;
  }
  const sure = sinirla(350 + 300 * Math.abs(fark) / window.innerHeight, 350, 900);
  const kesenler = ["wheel", "touchstart", "pointerdown", "keydown"];
  let kare = 0;
  let ilk = null;
  kaydirmayiKes = () => {
    cancelAnimationFrame(kare);
    for (const ad of kesenler) window.removeEventListener(ad, kaydirmayiKes);
    kaydirmayiKes = () => {};
  };
  for (const ad of kesenler) window.addEventListener(ad, kaydirmayiKes, { passive: true });
  const adim = (an) => {
    ilk ??= an;
    const zaman = Math.min(1, (an - ilk) / sure);
    window.scrollTo(0, bas + fark * yol(zaman));
    if (zaman < 1) {
      kare = requestAnimationFrame(adim);
      return;
    }
    kaydirmayiKes();
    bitince?.();
  };
  kare = requestAnimationFrame(adim);
}

/** Piksel çizimler: üstüne gelince, dokununca ve ilk göründüğünde bir tur oynar. */
function cizimiOynat(kap) {
  if (hareketli()) kap.classList.add("oynuyor");
}
export function cizimleriBagla() {
  const kaplar = document.querySelectorAll("[data-oynat]");
  const gozcu = new IntersectionObserver((girisler) => {
    for (const { isIntersecting, target } of girisler) {
      if (!isIntersecting) continue;
      gozcu.unobserve(target);
      cizimiOynat(target);
    }
  }, { threshold: .8 });
  for (const kap of kaplar) {
    kap.addEventListener("pointerenter", () => cizimiOynat(kap));
    kap.addEventListener("animationend", () => kap.classList.remove("oynuyor"));
    gozcu.observe(kap);
  }
  const besli = document.querySelector(".rk-besli-resim");
  for (const oge of document.querySelectorAll(".rk-besli-tur input")) oge.addEventListener("change", () => cizimiOynat(besli));
  for (const etiket of document.querySelectorAll(".rk-besli-tur label")) etiket.addEventListener("pointerenter", () => {
    if (document.getElementById(etiket.htmlFor).checked) cizimiOynat(besli);
  });
}
