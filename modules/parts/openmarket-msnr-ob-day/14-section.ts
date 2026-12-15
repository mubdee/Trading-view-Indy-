// ═══ MODULE PART: openmarket-msnr-ob-day · 14 · แท่งของกราฟ + สินทรัพย์เทียบ ═══
// ที่มา: openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts (บรรทัด 1035–1131) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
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

