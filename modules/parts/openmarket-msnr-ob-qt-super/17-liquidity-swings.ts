// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 17 · Liquidity swings (ไส้) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1337–1380) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–16 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Liquidity swings (ไส้) ─────────
const sHP = new StaticArray<f64>(LQ_CAP);
const sHB = new StaticArray<i32>(LQ_CAP);
const sHT = new StaticArray<f64>(LQ_CAP);
const sHE = new StaticArray<bool>(LQ_CAP);
const sHX = new StaticArray<f64>(LQ_CAP);
let sHn: i32 = 0;
const sLP = new StaticArray<f64>(LQ_CAP);
const sLB = new StaticArray<i32>(LQ_CAP);
const sLT = new StaticArray<f64>(LQ_CAP);
const sLE = new StaticArray<bool>(LQ_CAP);
const sLX = new StaticArray<f64>(LQ_CAP);
let sLn: i32 = 0;
let lsHT: f64 = NaN;
let lsLT: f64 = NaN;

// SMT แบบ swing ของ TF กราฟ
let pGL: f64 = NaN;
let pGT: f64 = NaN;
let pXL: f64 = NaN;
let pGH: f64 = NaN;
let pHT: f64 = NaN;
let pXH: f64 = NaN;
let smtUBar: i32 = -100000;
let smtDBar: i32 = -100000;

// SMT ของ TF ใหญ่ (0 = TF กราฟ เรียลไทม์ · 1 = HTF 1 · 2 = HTF 2)
const stGl = new StaticArray<f64>(4);
const stGlt = new StaticArray<f64>(4);
const stXl = new StaticArray<f64>(4);
const stGh = new StaticArray<f64>(4);
const stGht = new StaticArray<f64>(4);
const stXh = new StaticArray<f64>(4);
const stUb = new StaticArray<i32>(4);
const stDb = new StaticArray<i32>(4);
const stRgl = new StaticArray<f64>(4);
const stRglt = new StaticArray<f64>(4);
const stRxl = new StaticArray<f64>(4);
const stRgh = new StaticArray<f64>(4);
const stRght = new StaticArray<f64>(4);
const stRxh = new StaticArray<f64>(4);
const stLU = new StaticArray<bool>(4);   // ผล SMT เรียลไทม์ ▲ ของแท่งนี้
const stLD = new StaticArray<bool>(4);

