const sec = (id) => document.getElementById(id);
const oyun = sec("oyun");
const oyunAlani = sec("oyun-alani");
const oyunMetni = sec("oyun-metni");
const soru = sec("soru");
const yapimBasligi = sec("yapim");
const rakamlar = sec("rakamlar");
const gec = sec("gec");
const yanit = sec("yanit");
const karsilastir = sec("karsilastir");
const yorumAlani = sec("yorum");
const sonraki = sec("sonraki");
const defneMesaji = sec("defne-baslik");
const puanDuvari = sec("puan-duvari");

const yapimlar = Array.from(oyunMetni.querySelectorAll("article"), (ornek) => ({
  ad: ornek.querySelector("h2").textContent,
  defne: Number(ornek.querySelector("strong").textContent),
  yakin: ornek.querySelector("p").textContent,
  atla: ornek.hasAttribute("data-oyun") ? "Oynamadım" : "İzlemedim",
  ...ornek.dataset,
}));

const puanlar = [];
const ziyaretciSatirlari = [];
let sira = 0;

function afiseSigdir(alan, metin, satirlar) {
  const { width, height } = alan.getBoundingClientRect();
  if (!width || !height) return;

  const olcumBoyutu = 100;
  alan.style.fontSize = `${olcumBoyutu}px`;
  const secenekler = satirlar.length > 1 ? [[metin], satirlar] : [[metin]];
  let enBuyuk = { boyut: 0, satirlar: [] };
  for (const secenek of secenekler) {
    const satirOgeleri = secenek.map((satirMetni) => {
      const satir = document.createElement("span");
      satir.textContent = satirMetni;
      return satir;
    });
    alan.replaceChildren(...satirOgeleri);
    const enUzun = Math.max(...satirOgeleri.map((satir) => satir.getBoundingClientRect().width));
    const satirYuksekligi = satirOgeleri[0].getBoundingClientRect().height / olcumBoyutu;
    const boyut = Math.floor(Math.min(
      width * .988 * olcumBoyutu / enUzun,
      height / (secenek.length * satirYuksekligi + .24),
    ));
    const esik = secenek.length > 1 && width > height * 1.6 ? 1.5 : 1;
    if (boyut > enBuyuk.boyut * esik) enBuyuk = { boyut, satirlar: satirOgeleri };
  }

  alan.replaceChildren(...enBuyuk.satirlar.flatMap((satir, i) => i ? [" ", satir] : [satir]));
  alan.style.fontSize = `${enBuyuk.boyut}px`;
}

function boyutlariGuncelle() {
  if (!soru.hidden) {
    const yapim = yapimlar[sira];
    afiseSigdir(yapimBasligi, yapim.ad, yapim.satir.split("|"));
  } else if (!yanit.hidden && karsilastir.hidden) {
    const [ilk, son] = atlaYorumu(yapimlar[sira]).split(" ");
    afiseSigdir(yorumAlani, `${ilk} ${son}`, [ilk, son]);
  }
}

function soruyuAc(odakla = false) {
  const yapim = yapimlar[sira];
  oyun.dataset.renk = yapim.renk;
  oyun.classList.remove("puanlandi", "esit");
  yapimBasligi.setAttribute("aria-label", yapim.ad);
  gec.textContent = yapim.atla;
  sec("duyuru").textContent = "";
  yanit.hidden = true;
  soru.hidden = false;
  boyutlariGuncelle();

  if (odakla) {
    oyun.scrollIntoView({ block: "start", behavior: "instant" });
    yapimBasligi.focus({ preventScroll: true });
  }
}

function atlaYorumu(yapim) {
  return yapim.atla === "Oynamadım" ? "Birlikte oynayın." : "Birlikte izleyin.";
}

function yorumuSec(yapim, puan) {
  if (puan === null) return atlaYorumu(yapim);

  const fark = puan - yapim.defne;
  if (Math.abs(fark) <= 1) return yapim.yakin;
  if (Math.abs(fark) <= 3) return yapim.orta;
  return fark > 0 ? yapim.yuksek : yapim.dusuk;
}

function mesajiGuncelle(tamamlandi = false) {
  if (puanlar.length === 0) {
    if (tamamlandi) {
      defneMesaji.textContent = "Hangi dizileri seversin?";
      sec("cevabin").textContent = "Daha çok komedi izlerim.";
    }
    return;
  }

  const enFarkli = puanlar.reduce((enBuyuk, kayit) =>
    kayit.fark > enBuyuk.fark ? kayit : enBuyuk,
  );
  defneMesaji.textContent = enFarkli.fark <= 1
    ? "Zevklerimiz çok benziyor."
    : enFarkli.yapim.mesaj.replace("{n}", enFarkli.puan);
  sec("cevabin").textContent = enFarkli.fark <= 1 ? "Evet, ben de fark ettim." : "Buluştuğumuzda anlatırım.";
}

function duvaraEkle(yapim, puan) {
  const satir = document.createElement("li");
  const ad = document.createElement("span");
  const puanMetni = document.createElement("strong");
  ad.textContent = yapim.ad;
  puanMetni.textContent = puan;
  puanMetni.dataset.puan = puan;
  satir.append(ad, " ", puanMetni);

  const onceki = ziyaretciSatirlari.at(-1);
  if (onceki) onceki.after(satir);
  else puanDuvari.prepend(satir);
  ziyaretciSatirlari.push(satir);
}

function cevapla(puan) {
  if (soru.hidden) return;

  const yapim = yapimlar[sira];
  const yorum = yorumuSec(yapim, puan);
  if (puan !== null) {
    puanlar.push({ yapim, puan, fark: Math.abs(puan - yapim.defne) });
    duvaraEkle(yapim, puan);
  }

  mesajiGuncelle(sira === yapimlar.length - 1);
  karsilastir.hidden = puan === null;
  sec("senin-puanin").textContent = puan ?? "";
  sec("defnenin-puani").textContent = yapim.defne;
  yorumAlani.textContent = yorum;
  yorumAlani.style.fontSize = "";
  yanit.classList.toggle("atlandi", puan === null);
  oyun.classList.toggle("puanlandi", puan !== null);
  oyun.classList.toggle("esit", puan === yapim.defne);
  soru.hidden = true;
  yanit.hidden = false;
  boyutlariGuncelle();
  sonraki.focus({ preventScroll: true });
  sec("duyuru").textContent = puan === null
    ? yorum
    : `${yapim.ad}. Sen ${puan}, Defne ${yapim.defne}. ${yorum}`;
}

rakamlar.addEventListener("click", (olay) => {
  const dugme = olay.target.closest("button");
  if (dugme) cevapla(Number(dugme.value));
});

gec.addEventListener("click", () => cevapla(null));

sonraki.addEventListener("click", () => {
  if (sira < yapimlar.length - 1) {
    sira += 1;
    soruyuAc(true);
    return;
  }

  defneMesaji.focus({ preventScroll: true });
  defneMesaji.scrollIntoView({ block: "start" });
});

oyun.classList.add("etkin");
oyunAlani.hidden = false;
oyunMetni.hidden = true;
soruyuAc();
window.addEventListener("resize", boyutlariGuncelle);
document.fonts.ready.then(boyutlariGuncelle);
