// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 06 · Trades (สถิติ) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 468–522) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–05 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Trades (สถิติ) ─────────
const N_TR: i32 = 300;
const tBull = new StaticArray<bool>(N_TR);
const tBar = new StaticArray<i32>(N_TR);
const tEntry = new StaticArray<f64>(N_TR);
const tSl = new StaticArray<f64>(N_TR);
const tTp = new StaticArray<f64>(N_TR);
const tFill = new StaticArray<bool>(N_TR);
const tRrv = new StaticArray<f64>(N_TR);
const tExt = new StaticArray<f64>(N_TR);
const tDead = new StaticArray<bool>(N_TR);
let trades: i32[] = [];
let tHead: i32 = 0;

// สถานะ + สถิติ
let lastType: i32 = 0;      // 0 - · 1 Bull · -1 Bear
let lastTag: i32 = -1;
let lastPrice: f64 = NaN;
let lastTrig: f64 = NaN;
let lastEntry: f64 = NaN;
let lastEBull = true;
let lastHasE = false;
let lastValid: i32 = 0;
let nWin: i32 = 0;
let nLoss: i32 = 0;
let nNoTp: i32 = 0;
let sumWinR: f64 = 0.0;
let sumUsd: f64 = 0.0;
let cSweep: i32 = 0;
let cMss: i32 = 0;
let cFilt: i32 = 0;
let cExp: i32 = 0;
let cNoE: i32 = 0;
let nNoFill: i32 = 0;
let cNoFvg: i32 = 0;
let evSwU = false;
let evSwD = false;
let evCfU = false;
let evCfD = false;
let evRtU = false;
let evRtD = false;
function sbValid(v: i32): void {
  if (v == 0) sb_text("-");
  else if (v == 1) sb_text("✔ MSS → ตั้ง Limit ที่ SBR/RBS");
  else if (v == 2) sb_text("✖ ไม่มีจุดเข้า SBR/RBS");
  else if (v == 3) sb_text("✖ แท่ง MSS ไม่มี FVG");
  else if (v == 4) sb_text("✖ ไส้เลยแท่ง Sweep");
  else if (v == 5) sb_text("⏳ MSS · รอ FVG");
  else if (v == 6) sb_text("✖ ไม่เกิด MSS");
  else if (v == 7) sb_text("✖ ปิดด้วยไส้ · ไม่ใช่ MSS");
  else if (v == 8) sb_text("✖ สวน HTF Bias");
  else if (v == 9) sb_text("✖ นอก Session");
  else sb_text("⏳ รอ MSS");
}

