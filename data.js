// =====================================================================
// FOCUS GÜNEŞLİ · PROJE VERİLERİ
// Bu dosyadaki kat dağılımı, daire numaraları ve m² değerleri ÖRNEKTİR.
// Gerçek bilgiler geldiğinde sadece bu dosya güncellenir.
// Görsel yolları (img: ...) boş (null) olanlar için sitede çizim gösterilir.
// =====================================================================

const PROJECT = {
  name: "Focus Güneşli",
  phone: "0850 303 43 44",
  phoneHref: "tel:+908503034344",
  mail: "info@focusprojeler.com",
  partners: [
    { name: "İZYAP İnşaat A.Ş.", logo: "img/logo-izyap.png" },
    { name: "Barışan İnşaat A.Ş.", logo: "img/logo-barisan.png" },
  ],
  partnerLine: "iş ortaklığıyla",
  // Ana ekran: gündüz / gece render. Bloklar resim üzerindeki alanlarla seçilir
  // (koordinatlar 2400 x 1018 piksellik resme göredir).
  exterior: {
    day: "img/exterior-day.jpg",
    night: "img/exterior-night.jpg",
    width: 2400,
    height: 1018,
    areas: {
      A: "811,177 950,7 1346,261 1323,280 1323,839 852,839 852,242",
      B: "1321,498 1421,445 1616,526 1602,540 1602,843 1328,843 1328,508",
    },
    labels: { A: [1085, 330], B: [1468, 610] },
  },
};

// ---------------------------------------------------------------------
// Daire tipleri. Oda konumları kat planı çizimi içindir (100 x 70 birim).
// img: o odanın render dosyası (yoksa null)
// ---------------------------------------------------------------------
const TYPES = {
  "2+1": {
    net: 85, brut: 110,
    plan: null, // gerçek daire planı görseli gelince: "img/plan-2+1.png"
    rooms: [
      { name: "Salon", m2: 26, x: 0, y: 0, w: 56, h: 36, img: null },
      { name: "Mutfak", m2: 10, x: 56, y: 0, w: 26, h: 20, img: null },
      { name: "Balkon", m2: 6, x: 82, y: 0, w: 18, h: 20, img: null },
      { name: "Antre", m2: 6, x: 56, y: 20, w: 26, h: 16, img: null },
      { name: "Banyo", m2: 5, x: 82, y: 20, w: 18, h: 16, img: null },
      { name: "Ebeveyn Yatak Odası", m2: 14, x: 0, y: 36, w: 50, h: 34, img: null },
      { name: "Yatak Odası", m2: 11, x: 50, y: 36, w: 50, h: 34, img: null },
    ],
  },
  "3+1": {
    net: 125, brut: 160,
    plan: null,
    rooms: [
      { name: "Salon", m2: 32, x: 0, y: 0, w: 50, h: 34, img: null },
      { name: "Mutfak", m2: 12, x: 50, y: 0, w: 28, h: 20, img: null },
      { name: "Balkon", m2: 8, x: 78, y: 0, w: 22, h: 20, img: null },
      { name: "Antre", m2: 7, x: 50, y: 20, w: 28, h: 14, img: null },
      { name: "Banyo", m2: 5, x: 78, y: 20, w: 22, h: 14, img: null },
      { name: "Ebeveyn Yatak Odası", m2: 16, x: 0, y: 34, w: 36, h: 36, img: null },
      { name: "Ebeveyn Banyosu", m2: 4, x: 36, y: 34, w: 14, h: 18, img: null },
      { name: "Giyinme Odası", m2: 4, x: 36, y: 52, w: 14, h: 18, img: null },
      { name: "Yatak Odası 1", m2: 12, x: 50, y: 34, w: 25, h: 36, img: null },
      { name: "Yatak Odası 2", m2: 11, x: 75, y: 34, w: 25, h: 36, img: null },
    ],
  },
  "Loft": {
    net: 150, brut: 190,
    plan: null,
    rooms: [
      { name: "Salon (çift yükseklik)", m2: 38, x: 0, y: 0, w: 58, h: 40, img: null },
      { name: "Mutfak", m2: 14, x: 58, y: 0, w: 24, h: 22, img: null },
      { name: "Teras", m2: 20, x: 82, y: 0, w: 18, h: 40, img: null },
      { name: "Antre", m2: 7, x: 58, y: 22, w: 24, h: 18, img: null },
      { name: "Ebeveyn Yatak Odası", m2: 18, x: 0, y: 40, w: 40, h: 30, img: null },
      { name: "Ebeveyn Banyosu", m2: 5, x: 40, y: 40, w: 16, h: 30, img: null },
      { name: "Yatak Odası", m2: 12, x: 56, y: 40, w: 28, h: 30, img: null },
      { name: "Banyo", m2: 6, x: 84, y: 40, w: 16, h: 30, img: null },
    ],
  },
};

// ---------------------------------------------------------------------
// Bloklar. Kat planı çizimi 1000 x 620 birimdir; her katta 4 daire yeri var.
// ---------------------------------------------------------------------
const SLOTS = [
  { x: 40, y: 40, w: 420, h: 240, facade: "Kuzey-Batı" },
  { x: 540, y: 40, w: 420, h: 240, facade: "Kuzey-Doğu" },
  { x: 40, y: 340, w: 420, h: 240, facade: "Güney-Batı" },
  { x: 540, y: 340, w: 420, h: 240, facade: "Güney-Doğu" },
];

function buildBlock(id, floors, ground, loftFloor) {
  const list = [];
  for (let f = 1; f <= floors; f++) {
    const units = SLOTS.map((s, i) => {
      const no = (f - 1) * 4 + i + 1;
      const type = f === loftFloor ? "Loft" : i === 0 || i === 3 ? "3+1" : "2+1";
      return { no, type, slot: i, facade: s.facade };
    });
    list.push({ floor: f, units });
  }
  return { id, name: id + " Blok", floors, ground, floorList: list, front: null };
}

const BLOCKS = {
  A: buildBlock("A", 12, {
    label: "Zemin kat · 2 ticari alan",
    units: [
      { name: "Ticari Alan 1", m2: 140, x: 40, y: 40, w: 440, h: 540 },
      { name: "Ticari Alan 2", m2: 140, x: 520, y: 40, w: 440, h: 540 },
    ],
  }, 12),
  B: buildBlock("B", 10, { label: "Zemin kat · giriş holü", units: [] }, null),
};

// ---------------------------------------------------------------------
// Blokların karşıdan görünüşleri (Higgsfield ile üretildi, gündüz + gece).
// Koordinatlar 1200 x 1607 piksellik görsele göredir:
// left/right: cephenin sol-sağ kenarı, roofTop: en üst katın üst çizgisi,
// groundTop: zemin katın üst çizgisi, groundBottom: zemin katın alt çizgisi.
// ---------------------------------------------------------------------
const HF = "https://d2ol7oe51mr4n9.cloudfront.net/user_3MlHSdBv5tLabTZYUUS2JGqlMFo/";
BLOCKS.A.front = {
  day: HF + "6e6d8008-002d-4598-b60b-a7db91c5d8b1.jpg",
  night: HF + "ddaefa58-42c5-4449-ae45-f9e5d13a89d3.jpg",
  width: 1200, height: 1607,
  left: 210, right: 990, roofTop: 297, groundTop: 1316, groundBottom: 1455,
};
BLOCKS.B.front = {
  day: HF + "13b57e38-8aa0-4f39-a263-e82c4d245cfd.jpg",
  night: HF + "1b9712d1-2e11-409d-a414-7046ecdff8e5.jpg",
  width: 1200, height: 1607,
  left: 234, right: 966, roofTop: 387, groundTop: 1350, groundBottom: 1455,
};
