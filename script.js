// ===== SOZLAMALAR (faqat shu qismni o'zgartiring) =====
const RASM = "portrait.png";          // rasm fayli nomi
const MATN = "";    // bo'sh ("") bo'lsa tasodifiy belgilar
const USTUNLAR = 170;                 // bir qatordagi belgilar soni
const RANG = [235, 235, 235];         // oq-kulrang. Yashil: [60, 255, 120]
const YIGILISH = 4;                   // portret yig'ilish vaqti (soniya)
const ZOOM = 1.12;                    // oxirgi kattalashish (1 = zoom yo'q)
const ZOOM_VAQTI = 8;                 // zoom davomiyligi (soniya)
const BORON_KUCHI = 60;               // to'daning burilib to'lqinlanish kuchi
const TODA = 0.18;                    // to'da kattaligi (kichik = zichroq uyum)
const CHET = 0;                     // chetlarni qoraytirish (0 = yo'q, 1 = to'liq)
// ======================================================

const ekran = document.getElementById("ekran");
const ctx = ekran.getContext("2d");
const xabar = document.getElementById("xabar");
const TASODIFIY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=?";
const HARFLAR = MATN.trim() ? Array.from(MATN.trim().replace(/\s+/g, "-") + "-") : [];

let belgilar = [];
let eni, boyi, katakEni, shrift, zichlik, chapdan, tepadan;
let boshlanish = null;
const tayyorHarflar = new Map();      // har bir harf bir marta chizib olinadi (tezlik uchun)

// Markaz atrofida zichroq tarqalgan tasodifiy son
const uyum = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

const tasodifiyHarf = () => TASODIFIY[Math.floor(Math.random() * TASODIFIY.length)];

function harfRasmi(harf) {
  let r = tayyorHarflar.get(harf);
  if (!r) {
    r = document.createElement("canvas");
    const k = zichlik * ZOOM;
    r.width = Math.ceil(katakEni * 1.4 * k);
    r.height = Math.ceil(shrift * 1.4 * k);
    const c = r.getContext("2d");
    c.scale(k, k);
    c.font = "bold " + shrift + "px Consolas, monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = `rgb(${RANG.join(",")})`;
    c.fillText(harf, katakEni * 0.7, shrift * 0.7);
    tayyorHarflar.set(harf, r);
  }
  return r;
}

// Portretdagi har bir belgining joyi va yorqinligini tayyorlaydi
function tayyorla() {
  const masshtab = Math.min(innerWidth / rasm.width, innerHeight / rasm.height);
  eni = rasm.width * masshtab;
  boyi = rasm.height * masshtab;
  katakEni = eni / USTUNLAR;
  shrift = katakEni / 0.6;
  const qatorlar = Math.floor(boyi / shrift);

  zichlik = Math.min(window.devicePixelRatio || 1, 1.5);
  // Ekran butun oynani egallaydi, portret o'rtada turadi
  ekran.width = innerWidth * zichlik;
  ekran.height = innerHeight * zichlik;
  ekran.style.width = innerWidth + "px";
  ekran.style.height = innerHeight + "px";
  chapdan = (innerWidth - eni) / 2;
  tepadan = (innerHeight - boyi) / 2;
  tayyorHarflar.clear();

  const kichik = document.createElement("canvas");
  kichik.width = USTUNLAR;
  kichik.height = qatorlar;
  const k = kichik.getContext("2d");
  k.drawImage(rasm, 0, 0, USTUNLAR, qatorlar);
  const p = k.getImageData(0, 0, USTUNLAR, qatorlar).data;

  const qiymatlar = [];
  for (let i = 0; i < p.length; i += 4) {
    qiymatlar.push(0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]);
  }
  // Kontrast faqat shaffof bo'lmagan nuqtalar bo'yicha hisoblanadi
  const korinadigan = qiymatlar.filter((v, i) => p[i * 4 + 3] > 128);
  const min = Math.min(...korinadigan);
  const max = Math.max(...korinadigan);

  belgilar = [];
  qiymatlar.forEach((v, i) => {
    let y = (v - min) / (max - min || 1);
    y = Math.min(Math.max(y, 0), 1);
    y = y * y * (3 - 2 * y);
    y *= p[i * 4 + 3] / 255;          // shaffof fon ko'rinmaydi

    // Oval bo'ylab chetlarni asta qoraytirish (markazga tegmaydi)
    const dx = (i % USTUNLAR + 0.5) / USTUNLAR * 2 - 1;
    const dy = (Math.floor(i / USTUNLAR) + 0.5) / qatorlar * 2 - 1;
    let c = Math.min(Math.max((Math.hypot(dx, dy) - 0.7) / 0.4, 0), 1);
    y *= 1 - CHET * c * c * (3 - 2 * c);
    if (y < 0.05) return;             // qop-qora joylar chizilmaydi
    const ustun = i % USTUNLAR;
    const joyX = chapdan + (ustun + 0.5) * katakEni;
    const joyY = tepadan + (Math.floor(i / USTUNLAR) + 0.5) * shrift;
    belgilar.push({
      x: joyX,
      y: joyY,
      // to'da chap yuqoridan chiqadi, qo'shni belgilar birga uchadi
      boshX: -innerWidth * 0.25 + (joyX - innerWidth / 2) * 0.3 + uyum() * innerHeight * TODA * 1.6,
      boshY: innerHeight * 0.15 + (joyY - innerHeight / 2) * 0.3 + uyum() * innerHeight * TODA,
      // yo'lning burilish nuqtasi (pastga egilib o'tadi)
      burX: innerWidth * 0.35 + uyum() * innerHeight * TODA * 2,
      burY: innerHeight * 0.75 + uyum() * innerHeight * TODA,
      kechikish: (1 - ustun / (USTUNLAR - 1)) * 0.25 + Math.random() * 0.15,
      yorqinlik: y,
      harf: HARFLAR.length ? HARFLAR[i % HARFLAR.length] : tasodifiyHarf()
    });
  });
}

function kadr(vaqt) {
  if (boshlanish === null) boshlanish = vaqt;
  const t = (vaqt - boshlanish) / 1000;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000";   // har kadrda to'liq tozalanadi, iz qolmaydi
  ctx.fillRect(0, 0, ekran.width, ekran.height);

  // Zoom yig'ilish tugagach boshlanadi
  const z = Math.min(Math.max((t - YIGILISH) / ZOOM_VAQTI, 0), 1);
  const kattalik = 1 + (ZOOM - 1) * z * z * (3 - 2 * z);
  ctx.setTransform(zichlik * kattalik, 0, 0, zichlik * kattalik,
    ekran.width * (1 - kattalik) / 2, ekran.height * (1 - kattalik) / 2);

  for (const b of belgilar) {
    let p = (t / YIGILISH - b.kechikish) / 0.6;
    p = Math.min(Math.max(p, 0), 1);
    const s = p * p * (3 - 2 * p);       // ohista boshlab, ohista to'xtaydi
    const q = 1 - s;

    // egri chiziq (Bezier): boshlanish -> burilish -> o'z joyi
    const toLqin = BORON_KUCHI * Math.sin(Math.PI * s);
    const x = q * q * b.boshX + 2 * q * s * b.burX + s * s * b.x
      + Math.cos(b.y * 0.02 + t * 3) * toLqin;
    const y = q * q * b.boshY + 2 * q * s * b.burY + s * s * b.y
      + Math.sin(b.x * 0.02 + t * 4) * toLqin;
    let harf = b.harf;
    let alfa = b.yorqinlik * (0.7 + 0.3 * s); // uchishda xiraroq

    if (p < 1) {
      if (Math.random() < 0.3) harf = tasodifiyHarf();
    } else {
      alfa *= 0.85 + Math.random() * 0.15;   // miltillash
      if (!HARFLAR.length && Math.random() < 0.01) b.harf = tasodifiyHarf();
    }

    ctx.globalAlpha = alfa;
    ctx.drawImage(harfRasmi(harf), x - katakEni * 0.7, y - shrift * 0.7,
      katakEni * 1.4, shrift * 1.4);
  }
  requestAnimationFrame(kadr);
}

const rasm = new Image();
rasm.onload = () => {
  try {
    tayyorla();
    requestAnimationFrame(kadr);
  } catch (xato) {
    xabar.textContent = "Sahifani Live Server orqali oching.";
  }
};
rasm.onerror = () => {
  xabar.textContent = RASM + " topilmadi. Rasmni index.html yoniga qo'ying.";
};
rasm.src = RASM;

window.addEventListener("resize", () => {
  if (belgilar.length) tayyorla();
});