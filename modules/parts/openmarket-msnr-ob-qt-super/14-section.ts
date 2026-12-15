// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 14 · แท่งของกราฟ + สินทรัพย์เทียบ ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1117–1287) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–13 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── แท่งของกราฟ + สินทรัพย์เทียบ ─────────
let bO = new Ring(RING);
let bH = new Ring(RING);
let bL = new Ring(RING);
let bC = new Ring(RING);
let bT = new Ring(RING);
let xO = new Ring(RING);
let xH = new Ring(RING);
let xL = new Ring(RING);
let eH = new Ring(RING);   // SMT 2 (EUR/USD หรือ DXY กลับด้าน)
let eL = new Ring(RING);
let smt2Mode: i32 = 0;     // 0 ปิด · 1 ทางเดียวกัน · 2 สวนทาง
let pEH: f64 = NaN;
let pEL: f64 = NaN;
// Sweep ต้องลึก SW_MIN..SW_MAX ATR (ตัดไส้แค่แตะเส้น / ทะลุลึกจนเป็นการเปลี่ยนเทรนด์)
const SW_MIN: f64 = 0.05;
const SW_MAX: f64 = 2.0;
// ADR: ระยะวิ่งของวันถึง ADR_LIM ของค่าเฉลี่ย 5 วัน → จุดเข้าตามทิศที่วิ่งมาแล้ว = จาง
const ADR_LIM: f64 = 0.9;
let xC = new Ring(RING);

// TF ใหญ่: 1 ตัวต่อ TF (รับแท่งจริงจาก candles stream · ไม่มีข้อมูล → รวมจากแท่งกราฟ)
let A15 = new Agg();
let A30 = new Agg();
let A1H = new Agg();
let A4H = new Agg();
let A1D = new Agg();
let A1W = new Agg();    // Weekly (CRT อย่างเดียว)
let A4C = new Agg();    // H4 แบบ UTC (CRT อย่างเดียว · ตรงกับแท่ง H4 บนกราฟ OpenMarket)
let crtKeyOnly = true;
let wkFedT: f64 = NaN;  // เวลาแท่ง H1 stream ล่าสุดที่ป้อน Weekly
// ตาราง Weekly จากแท่ง H1 ทุกแท่ง (stream อาจส่งแท่งใหม่ก่อนแท่งเก่า) → W-CRT จาก 2 สัปดาห์ที่ปิดแล้วล่าสุด
const WK_N: i32 = 8;
const wkK = new StaticArray<f64>(WK_N);
const wkH = new StaticArray<f64>(WK_N);
const wkL = new StaticArray<f64>(WK_N);
const wkC = new StaticArray<f64>(WK_N);
const wkT0 = new StaticArray<f64>(WK_N);
const wkT1 = new StaticArray<f64>(WK_N);
let wkInit = false;
let wkLiveK: f64 = NaN;
let wkLiveH: f64 = NaN;
let wkLiveL: f64 = NaN;
function wkIdx(k: f64): i32 {
  for (let j: i32 = 0; j < WK_N; j++) if (wkK[j] == k) return j;
  return -1;
}
function wkAdd(tc: f64, off: f64, o: f64, h: f64, l: f64, c: f64): void {
  if (!wkInit) { for (let j: i32 = 0; j < WK_N; j++) wkK[j] = -1e18; wkInit = true; }
  const k = Math.floor((tc + off + 21600.0 - 345600.0) / 604800.0);
  let i = wkIdx(k);
  if (i < 0) {
    i = 0;
    for (let j: i32 = 1; j < WK_N; j++) if (wkK[j] < wkK[i]) i = j;
    if (wkK[i] > k) return;   // เก่ากว่าทุกสัปดาห์ที่เก็บไว้
    wkK[i] = k; wkH[i] = h; wkL[i] = l; wkC[i] = c; wkT0[i] = tc; wkT1[i] = tc;
    return;
  }
  if (h > wkH[i]) wkH[i] = h;
  if (l < wkL[i]) wkL[i] = l;
  if (tc < wkT0[i]) wkT0[i] = tc;
  if (tc > wkT1[i]) { wkT1[i] = tc; wkC[i] = c; }
}
// W-CRT: แท่ง 1 = สัปดาห์ก่อนหน้า 2 · แท่ง 2 = สัปดาห์ที่แล้ว · สถานะ 50% / เป้า จากสัปดาห์นี้
function wkCrt(): void {
  if (!wkInit || isNaN(wkLiveK)) return;
  const i1 = wkIdx(wkLiveK - 2.0);
  const i2 = wkIdx(wkLiveK - 1.0);
  if (i1 < 0 || i2 < 0) return;
  const ph = wkH[i1];
  const pl = wkL[i1];
  const ch = wkH[i2];
  const cl = wkL[i2];
  const cc = wkC[i2];
  let d: i32 = 0;
  if (cl < pl && ch <= ph && cc > pl && cc < ph) d = 1;
  else if (ch > ph && cl >= pl && cc < ph && cc > pl) d = -1;
  if (d == 0) { A1W.crD = 0; A1W.crSt = 0; return; }
  A1W.crD = d;
  A1W.crH = ph;
  A1W.crL = pl;
  A1W.crX = d == 1 ? cl : ch;
  A1W.crT = wkT0[i1];
  const i3 = wkIdx(wkLiveK);
  const hi = nmax(wkLiveH, i3 >= 0 ? wkH[i3] : NaN);
  const lo = nmin(wkLiveL, i3 >= 0 ? wkL[i3] : NaN);
  const md = (ph + pl) * 0.5;
  let st: i32 = 0;
  if (d == 1) st = hi >= ph ? 2 : hi >= md ? 1 : 0;
  else st = lo <= pl ? 2 : lo <= md ? 1 : 0;
  A1W.crSt = st;
}
let styWick = true;
let styBos = false;
let crtOn = true;
let crtW = true;
let crtDy = true;
let crtH4 = true;
let crtLines = true;
let styCrt = false;     // ทิศหลักมาจาก CRT
let cCRT: i32 = 0;
// บทบาท (ชี้ไปที่ตัวของ TF นั้น)
let aT1: Agg = A1H;     // HTF 1 (เลเวล · OB · Sweep · SMT)
let aT2: Agg = A4H;     // HTF 2 (เลเวล · Storyline · OB · Sweep · SMT)
let aM15: Agg = A15;    // Sweep M15
let aM30: Agg = A30;    // Sweep M30
let aH1: Agg = A1H;     // ATR H1 (ระยะโซน · QT)
let aCA: Agg = A4H;     // แท่งเทียน TF A (PO3 · FVG)
let aCB: Agg = A1H;     // แท่งเทียน TF B (FVG)
let obLd1 = false;
let obLd2 = false;
const stSync = new StaticArray<bool>(4);
let nowT: f64 = NaN;    // เวลาปัจจุบันโดยประมาณ (แท่ง 1 นาทีที่กำลังเดิน)
let lastClosedBar = false;
let inSess = true;
let useSess = false;
let sessMode: i32 = 0; // 0 ปิด · 1 London KZ · 2 NY KZ · 3 ทั้งสอง · 4 London→NY
let dashCompact = true;
let ltfShowN: i32 = 3;
let statDays: i32 = 20;
let obBars = true;

let bi: i32 = -1;       // bar index ของกราฟ
let isLastBar = false;
let inHsWin = false;
let inRecent = false;  // 8 ชม. ล่าสุด (SSMT Micro วาดเฉพาะช่วงนี้ กันรก)
let smtUT: f64 = NaN;      // เวลา swing ที่เกิด SMT (TF กราฟ) · ใช้เช็ค SMT ตรงจุด Sweep
let smtDT: f64 = NaN;
let wkO: f64 = NaN;        // ราคาเปิดสัปดาห์ (อาทิตย์ 18:00 NY)
// Breaker (OB TF กราฟที่ถูกปิดทะลุ) · IFVG (FVG ที่ถูกปิดทะลุ) · แสดงใน Dashboard
let brUT: f64 = NaN; let brUB: f64 = NaN;   // Breaker ▲ (เดิม Supply → แนวรับ)
let brDT: f64 = NaN; let brDB: f64 = NaN;   // Breaker ▼
let fvBT: f64 = NaN; let fvBB: f64 = NaN;   // FVG ▲ ล่าสุดที่ยังไม่ถูกปิดทะลุ
let fvST: f64 = NaN; let fvSB: f64 = NaN;   // FVG ▼ ล่าสุด
let ifUT: f64 = NaN; let ifUB: f64 = NaN;   // IFVG ▲ (FVG ▼ ที่ถูกปิดทะลุขึ้น)
let ifDT: f64 = NaN; let ifDB: f64 = NaN;   // IFVG ▼
const ssLast = new StaticArray<f64>(3);   // SMT TF ใหญ่วาดย้อนหลัง HS_DAYS วัน
const HS_DAYS: f64 = 30.0;
let inDraw = false;     // อยู่ในช่วง 'วาดย้อนหลัง'
let inQtWin = false;    // อยู่ในช่วง 'แถบ Quarter: ย้อนหลัง'
let lastT: f64 = NaN;

// ATR TF กราฟ
let atr: f64 = NaN;
let atrPrev: f64 = NaN;
let atrN: i32 = 0;
let atrSum: f64 = 0.0;
let tol: f64 = 0.0;
let qtAtrH1: f64 = NaN;
let zAtr: f64 = NaN;

// PDH/PDL · Asia · KZ
let dayKeyP: i32 = -1;
let dayHi: f64 = NaN;
let dayLo: f64 = NaN;
let pdh: f64 = NaN;
let pdl: f64 = NaN;
let usedPDH: f64 = NaN;
let usedPDL: f64 = NaN;
let inAsia = false;
let inAsiaP = false;
let curAH: f64 = NaN;
let curAL: f64 = NaN;
let aH: f64 = NaN;
let aL: f64 = NaN;
let inKz = false;

// Storyline ที่ใช้
let styG: i32 = 0;
let styTfCode: i32 = 240;

