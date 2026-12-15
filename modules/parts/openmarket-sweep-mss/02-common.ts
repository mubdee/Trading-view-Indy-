// ═══ MODULE PART: openmarket-sweep-mss · 02 · Common ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sweep-mss/main/sweep-mss-main.ts (บรรทัด 113–156) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–01 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Common ─────────
const RN: i32 = 400;
class Ring {
  buf: StaticArray<f64>; n: i32; idx: i32 = 0; cnt: i32 = 0;
  constructor(n: i32) { this.n = n; this.buf = new StaticArray<f64>(n); }
  push(v: f64): void { this.buf[this.idx] = v; this.idx = (this.idx + 1) % this.n; if (this.cnt < this.n) this.cnt += 1; }
  ago(k: i32): f64 { if (k < 0 || k >= this.cnt) return NaN; return this.buf[(this.idx - 1 - k + this.n * 2) % this.n]; }
}
function sbFit(): void { if (sb_overflowed()) { sb_clear(); sb_text("…"); } }
function tfName(code: i32): void {
  if (code < 60) { sb_text("M"); sb_int(i64(code)); }
  else if (code < 1440) { sb_text("H"); sb_int(i64(code / 60)); }
  else sb_text("D");
}
let ny = new Clock("America/New_York");
let nyOff: f64 = -18000.0;
let chSec: f64 = 0.0;
let prevT: f64 = NaN;
let bi: i32 = 0;
let atrC: f64 = NaN;
let atrN: i32 = 0;
let atrS: f64 = 0.0;
let pc: f64 = NaN;
let cBull: i32 = 0;
let cBear: i32 = 0;
let cWait: i32 = 0;
let txtSz: i32 = 11;
let pivLen: i32 = 3;
let liqAge: i32 = 60;
let gapN: i32 = 2;
let mssWin: i32 = 20;
let swMin: f64 = 0.05;
let swMax: f64 = 2.0;
let mrgK: f64 = 0.5;
let showPend = true;
let showFail = false;
let keepS: f64 = 0.0;
let showDash = true;
let dashPos: i32 = 0;
let evSwU = false;
let evSwD = false;
let evMsU = false;
let evMsD = false;

