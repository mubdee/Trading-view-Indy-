// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 02 · Common ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 177–288) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–01 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Common ─────────
const RING: i32 = 520;
class Ring {
  buf: StaticArray<f64>; n: i32; idx: i32 = 0; cnt: i32 = 0;
  constructor(n: i32) { this.n = n; this.buf = new StaticArray<f64>(n); }
  push(v: f64): void { this.buf[this.idx] = v; this.idx = (this.idx + 1) % this.n; if (this.cnt < this.n) this.cnt += 1; }
  ago(k: i32): f64 { if (k < 0 || k >= this.cnt) return NaN; return this.buf[(this.idx - 1 - k + this.n * 2) % this.n]; }
}
function pivHi(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) >= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) > v) return NaN;
  return v;
}
function pivLo(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) <= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) < v) return NaN;
  return v;
}
function sbFit(): void { if (sb_overflowed()) { sb_clear(); sb_text("…"); } }
function sbP(v: f64): void { if (isNaN(v)) sb_text("-"); else sb_f64(v, pDec); }
function inWin(m: i32, s: i32, e: i32): bool { return s <= e ? (m >= s && m < e) : (m >= s || m < e); }

const bO = new Ring(RING);
const bH = new Ring(RING);
const bL = new Ring(RING);
const bC = new Ring(RING);
const bT = new Ring(RING);
let bi: i32 = -1;
let chSec: f64 = 0.0;
let prevT: f64 = NaN;
let atrV: f64 = NaN;
let atrN: i32 = 0;
let atrS: f64 = 0.0;
let ny = new Clock("America/New_York");
let nyOff: f64 = -18000.0;

// settings
let confClose = false;
let showBullS = true;
let showBearS = true;
let keyOnly = false;
let pivL: i32 = 5;
let pivR: i32 = 2;
let liqAge: i32 = 25;
let liqAgeKey = false;
let maxLv: i32 = 10;
let useEq = true;
let eqTol: f64 = 0.1;
let usePD = true;
let usePW = true;
let useAsia = true;
let useHtfLv = false;
let asiaS: i32 = 0;
let asiaE: i32 = 420;
let rejBody = false;
let sweepMin: f64 = 0.05;
let sweepMax: f64 = 2.0;
let noWickX = true;
let sweepGap: i32 = 2;
let intL: i32 = 3;
let intR: i32 = 1;
let mssSwept = true;
let fullBody = false;
let dispMode: i32 = 0;
let dispAtr: f64 = 0.8;
let confBars: i32 = 20;
let showPending = true;
let reqFvg = true;
let biasMode: i32 = 0;
let htfCode: i32 = 240;
let htfEma: i32 = 50;
let pdLen: i32 = 50;
let useSess = false;
let lonS: i32 = 420;
let lonE: i32 = 600;
let nyS: i32 = 750;
let nyE: i32 = 930;
let zExt: i32 = 10;
let showTP = true;
let keyFirst = true;
let tpInt = true;
let tpMinRR: f64 = 1.0;
let fillBars: i32 = 0;
let slDist: f64 = 10.0;
let ptSize: f64 = 0.01;
let lotSz: f64 = 0.01;
let ctSz: f64 = 100.0;
let capital: f64 = 100.0;
let slWick = true;
let slWBuf: f64 = 0.0;
let maxShow: i32 = 2;
let maxAge: i32 = 150;
let showLbl = true;
let showLn = true;
let showMss = true;
let showHist = true;
let showSwp = false;
let keepDone = true;
let maxDone: i32 = 30;
let txtSz: i32 = 11;
let pDec: i32 = 2;
let showDash = true;
let dashPos: i32 = 0;
let bullCol: i32 = 0;
let bearCol: i32 = 0;
let winC: i32 = 0;
let lossC: i32 = 0;

