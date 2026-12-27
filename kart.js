// Paylaşım kartları, Asra çizdi. Ölçüler 1080 piksel tabanında; metinde y taban çizgisidir.
export const KARTLAR = { story: { en: 1080, boy: 1920 }, gonderi: { en: 1080, boy: 1350 } };

const MUREKKEP = "#231531";
const KENAR = 56;
const KISI = {
  can: { zemin: "#afcec2", gorsel: "/gorsel/portre-can.webp", odak: [.72, 0] },
  defne: { zemin: "#e7bfaf", gorsel: "/gorsel/portre-defne.webp", odak: [.5, 0] },
  nisan: { zemin: "#bfd5de", gorsel: "/gorsel/portre-nisan.webp", odak: [.84, 0] },
  arkadas: { zemin: "#f4d79c", gorsel: "/gorsel/eller.webp", odak: [.5, .4] },
};
// Gerçek arkadaşın adı ve puanları görsele yazılmaz; görsel onun haberi olmadan herkese açılabilir.
const uyumBasligi = (kisi) => (kisi.id === "arkadas" ? "Arkadaşımla zevk uyumum" : `${kisi.ad} ile zevk uyumum`);

const gorseller = new Map();
function gorsel(yol) {
  if (!gorseller.has(yol)) {
    const img = new Image();
    img.src = yol;
    const yuk = img.decode().then(() => img);
    yuk.catch(() => gorseller.delete(yol));
    gorseller.set(yol, yuk);
  }
  return gorseller.get(yol);
}

function yazi(c, metin, { x, y, boy, agirlik = 900, aralik = 0, sag = false }) {
  c.font = `${agirlik} ${boy}px Romkom, Georgia, serif`;
  const harfler = [...metin];
  // letterSpacing eski Safari'de yok; harfleri çiftleriyle ölçüp tek tek dizmek her yerde aynı sonucu verir.
  const yerler = [0];
  for (let i = 1; i <= harfler.length; i += 1) yerler.push(c.measureText(harfler.slice(0, i).join("")).width + aralik * i);
  const en = yerler[yerler.length - 1];
  if (y !== undefined) {
    const bas = sag ? x - en : x;
    harfler.forEach((h, i) => c.fillText(h, bas + yerler[i], y));
  }
  return en;
}

/** Metin sığana kadar küçülür; en küçükte de sığmazsa üç noktayla biter. */
function sigdir(c, metin, bicim, enCok, enKucuk) {
  const oran = bicim.aralik / bicim.boy;
  let boy = bicim.boy;
  const olc = (m) => yazi(c, m, { boy, agirlik: bicim.agirlik, aralik: oran * boy });
  while (boy > enKucuk && olc(metin) > enCok) boy -= 1;
  let son = metin;
  while (son.length > 1 && olc(son) > enCok) son = `${son.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
  yazi(c, son, { ...bicim, boy, aralik: oran * boy });
}

function kaplat(c, img, x, y, en, boy, [ox, oy] = [.5, .5]) {
  const olcek = Math.max(en / img.naturalWidth, boy / img.naturalHeight);
  const [sw, sh] = [en / olcek, boy / olcek];
  c.drawImage(img, (img.naturalWidth - sw) * ox, (img.naturalHeight - sh) * oy, sw, sh, x, y, en, boy);
}

function yuzde(c, deger, { x, y, boy, aralik }) {
  const isaret = boy * .36;
  const sayi = String(deger);
  const isaretBicimi = { boy: isaret, aralik: isaret * -.04 };
  const en = yazi(c, "%", isaretBicimi);
  yazi(c, "%", { ...isaretBicimi, x, y });
  yazi(c, sayi, { x: x + en + 4, y, boy, aralik });
}

function imza(c, y) {
  yazi(c, "Sen kaç verirsin?", { x: KENAR, y, boy: 56, aralik: -2.2 });
  yazi(c, "romkom.app", { x: 1080 - KENAR, y, boy: 56, aralik: -.6, sag: true });
}

async function story(c, s) {
  const [kisi] = s.kisiler;
  const [kuslar, kiyi, portre] = await Promise.all([gorsel("/gorsel/afis-kuslar.webp"), gorsel("/gorsel/afis-kiyi.webp"), gorsel(KISI[kisi.id].gorsel)]);
  c.drawImage(kuslar, -60, -64, 1200, 415.38);
  c.drawImage(kiyi, -36, 1590, 1152, 493.29);
  c.fillStyle = MUREKKEP;
  yazi(c, "Puanlarım", { x: KENAR, y: 294, boy: 56, aralik: -1.8 });
  const puanlar = s.puanlar.slice(0, 5);
  const satirAdimi = 640 / Math.max(1, puanlar.length - 1);
  puanlar.forEach((yapim, i) => {
    const y = 445 + satirAdimi * i;
    sigdir(c, yapim.ad, { x: KENAR, y, boy: 120, agirlik: 900, aralik: -4.2 }, 762, 34);
    yazi(c, String(yapim.sen), { x: 1080 - KENAR, y, boy: 168, aralik: -6.7, sag: true });
  });
  kaplat(c, portre, KENAR, 1140, 320, 320, [.5, .4]);
  sigdir(c, uyumBasligi(kisi), { x: 408, y: 1236, boy: 60, agirlik: 600, aralik: -1.8 }, 616, 34);
  yuzde(c, kisi.yuzde, { x: 408, y: 1440, boy: 200, aralik: -8.7 });
  imza(c, 1548);
}

/** Tek satıra sığmıyorsa enleri birbirine en yakın iki satıra böler. */
function bolunmus(c, metin, bicim, enCok) {
  const en = (m) => yazi(c, m, { boy: bicim.boy, agirlik: bicim.agirlik, aralik: bicim.aralik });
  if (en(metin) <= enCok) return [metin];
  const kelimeler = metin.split(" ");
  return kelimeler.slice(1)
    .map((_, i) => [kelimeler.slice(0, i + 1).join(" "), kelimeler.slice(i + 1).join(" ")])
    .filter((satirlar) => satirlar.every((m) => en(m) <= enCok))
    .sort((a, b) => Math.abs(en(a[0]) - en(a[1])) - Math.abs(en(b[0]) - en(b[1])))[0];
}

async function gonderi(c, s) {
  const [kisi] = s.kisiler;
  const [logo, portre] = await Promise.all([gorsel("/gorsel/kart-logo.webp"), gorsel(KISI[kisi.id].gorsel)]);
  kaplat(c, portre, 500, 0, 580, 815, KISI[kisi.id].odak);
  c.drawImage(logo, KENAR, 56, 180, 36.71);
  c.fillStyle = MUREKKEP;
  sigdir(c, uyumBasligi(kisi), { x: KENAR, y: 302, boy: 43, agirlik: 600, aralik: -1.2 }, kisi.id === "arkadas" ? 400 : 430, 34);
  yuzde(c, kisi.yuzde, { x: KENAR, y: 598, boy: 300, aralik: -20 });
  let boy = 84;
  let satirlar;
  do {
    satirlar = bolunmus(c, kisi.kartBasligi, { boy, agirlik: 900, aralik: boy * -.045 }, 968);
    if (!satirlar) boy -= 1;
  } while (!satirlar && boy >= 52);
  (satirlar ?? [kisi.kartBasligi]).forEach((m, i) => sigdir(c, m, { x: KENAR, y: 926 + 86 * i, boy, agirlik: 900, aralik: boy * -.045 }, 968, 52));
  if (kisi.kartSatiri) yazi(c, kisi.kartSatiri, { x: KENAR, y: 1118, boy: 40, agirlik: 600 });
  imza(c, 1250);
}

export async function kartiCiz(c, tur, s) {
  await Promise.all([document.fonts.load("900 84px Romkom", "Aşğ"), document.fonts.load("600 43px Romkom", "Aşğ")]);
  c.imageSmoothingQuality = "high";
  c.textBaseline = "alphabetic";
  c.fontKerning = "normal";
  c.fillStyle = KISI[s.kisiler[0].id].zemin;
  c.fillRect(0, 0, KARTLAR[tur].en, KARTLAR[tur].boy);
  await (tur === "story" ? story : gonderi)(c, s);
}
