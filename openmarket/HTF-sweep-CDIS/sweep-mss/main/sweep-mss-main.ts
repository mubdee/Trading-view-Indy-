//@lang=wrun-ts
// ════════════════════════════════════════════════════════════════
// Sweep + MSS — OpenMarket (wrun) · v3 · 2026-11-29
// พอร์ตจาก Pine: tradingview/sweep-mss/main (v6 + อัปเดต v3)
// repo mubdee/Trading-view-Indy- · ใช้กับ OpenMarket (openmarket.xyz) เท่านั้น
//
// เปิดกราฟเล็ก (เช่น M5) → ตรวจจับโครงสร้างบน TF ใหญ่ 3 ชุด (ค่าเริ่ม M30 · H1 · H4)
//   Sweep = ไส้ของแท่ง TF ใหญ่เลย swing แล้วปิดกลับ (ไส้ต้องลึก 0.05–2 ATR ของ TF นั้น · v3)
//   MSS   = แท่ง TF ใหญ่ปิดด้วยเนื้อทะลุ high/low ต้นขาที่ส่งราคาไป sweep ภายใน N แท่ง
//   ไส้เลยปลายไส้แท่ง Sweep ก่อน MSS = ยกเลิก · ไส้ทะลุระดับ MSS แต่ปิดไม่ผ่าน = รอปิดด้วยเนื้อ
// · ใช้แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น (ไม่ repaint) · เส้น/ป้ายวางที่แท่งจริงบนกราฟเล็ก
// · swing / ระดับ MSS เดียวกันหลาย TF → รวมเป็นป้ายเดียว (TF ใหญ่เป็นเส้นหลัก)
// · ใช้ 1 slot · ตั้ง Alert บน cloud ได้ (Sweep / MSS ทั้งสองทิศ)
// ════════════════════════════════════════════════════════════════

// ───────── Settings ─────────
param.bool("u1", true, { label: "TF 1", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t1" });
param.choice("tf1", ["M15", "M30", "H1", "H4", "D"], "M30", { label: "", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t1", when: "u1" });
param.bool("u2", true, { label: "TF 2", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t2" });
param.choice("tf2", ["M15", "M30", "H1", "H4", "D"], "H1", { label: "", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t2", when: "u2" });
param.bool("u3", true, { label: "TF 3", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t3" });
param.choice("tf3", ["M15", "M30", "H1", "H4", "D"], "H4", { label: "", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t3", when: "u3" });
param.int("piv_len", 3, { min: 1, max: 10, label: "Swing length", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.int("liq_age", 60, { min: 5, max: 300, label: "กวาดเฉพาะ swing ที่เกิดภายใน (แท่ง)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.int("gap", 2, { min: 1, max: 20, label: "แท่ง Sweep ต้องห่างจากแท่ง swing อย่างน้อย (แท่ง)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.int("mss_win", 20, { min: 2, max: 200, label: "MSS ต้องเกิดภายใน (แท่งหลัง Sweep)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.number("sw_min", 0.05, { min: 0, max: 2, step: 0.05, label: "ไส้ Sweep ลึกอย่างน้อย (x ATR)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)", row: "dp" });
param.number("sw_max", 2.0, { min: 0, max: 10, step: 0.1, label: "ลึกไม่เกิน (x ATR · 0 = ไม่จำกัด)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)", row: "dp" });
param.number("mrg_k", 0.5, { min: 0, max: 3, step: 0.1, label: "รวมเส้นที่ซ้อนกันระหว่าง TF ถ้าห่างไม่เกิน (x ATR กราฟ)", group: "แสดงผล/บนกราฟ" });
param.bool("show_pend", true, { label: "แสดงระดับ MSS ระหว่างรอ (เส้นประ)", group: "แสดงผล/บนกราฟ" });
param.bool("show_fail", false, { label: "แสดง Sweep ที่ไม่เกิด MSS (จาง)", group: "แสดงผล/บนกราฟ" });
param.int("keep_h", 0, { min: 0, max: 720, label: "ลบเส้นที่เก่ากว่า (ชั่วโมง · 0 = เก็บทั้งหมด)", group: "แสดงผล/บนกราฟ" });
param.int("txt_size", 11, { min: 8, max: 16, label: "ขนาดตัวอักษรป้าย (px)", group: "แสดงผล/บนกราฟ" });
param.bool("show_dash", true, { label: "Dashboard", group: "แสดงผล/Dashboard" });
param.choice("dash_pos", ["บนขวา", "ล่างขวา", "บนซ้าย", "ล่างซ้าย"], "บนขวา", { label: "ตำแหน่ง", group: "แสดงผล/Dashboard", when: "show_dash" });
param.color("c_bull", "#2962ff", { label: "Bullish (Sweep low → MSS ขึ้น)", group: "สี/เส้นและป้าย" });
param.color("c_bear", "#e91e63", { label: "Bearish (Sweep high → MSS ลง)", group: "สี/เส้นและป้าย" });
param.color("c_wait", "#787b86", { label: "Sweep ที่รอ MSS", group: "สี/เส้นและป้าย" });

// ───────── Inputs · outputs · alerts ─────────
input("close", ohlcv.close);
const sigSwU = output("sw_bull", none, overlay, { description: "1 = Bullish Sweep (TF ใหญ่ปิด)" });
const sigSwD = output("sw_bear", none, overlay, { description: "1 = Bearish Sweep (TF ใหญ่ปิด)" });
const sigMsU = output("mss_bull", none, overlay, { description: "1 = Bullish MSS ✓" });
const sigMsD = output("mss_bear", none, overlay, { description: "1 = Bearish MSS ✓" });
alert("al_sweep_bull", { when: sigSwU, message: "{{symbol}}: Bullish Sweep (TF ใหญ่) · รอ MSS · {{close}}", description: "Bullish Sweep" });
alert("al_sweep_bear", { when: sigSwD, message: "{{symbol}}: Bearish Sweep (TF ใหญ่) · รอ MSS · {{close}}", description: "Bearish Sweep" });
alert("al_mss_bull", { when: sigMsU, message: "{{symbol}}: Bullish MSS ✓ (TF ใหญ่) · {{close}}", description: "Bullish MSS" });
alert("al_mss_bear", { when: sigMsD, message: "{{symbol}}: Bearish MSS ✓ (TF ใหญ่) · {{close}}", description: "Bearish MSS" });

string("tag", { max_bytes: 160 });
string("h0", { max_bytes: 32 });
string("h1", { max_bytes: 48 });
string("h2", { max_bytes: 32 });
string("h3", { max_bytes: 32 });
string("a0", { max_bytes: 32 });
string("a1", { max_bytes: 96 });
string("a2", { max_bytes: 48 });
string("a3", { max_bytes: 48 });
string("b0", { max_bytes: 32 });
string("b1", { max_bytes: 96 });
string("b2", { max_bytes: 48 });
string("b3", { max_bytes: 48 });
string("c0", { max_bytes: 32 });
string("c1", { max_bytes: 96 });
string("c2", { max_bytes: 48 });
string("c3", { max_bytes: 48 });
output("dash_pos_i", none, overlay, { description: "ตำแหน่ง Dashboard" });
output("dash_rows", none, overlay, { description: "จำนวนแถว Dashboard" });
output("ca", none, overlay, { description: "สีแถว TF 1" });
output("cb", none, overlay, { description: "สีแถว TF 2" });
output("cc", none, overlay, { description: "สีแถว TF 3" });

render.table("dash", {
  rows: 4,
  cols: 4,
  cells: ["h0", "h1", "h2", "h3", "a0", "a1", "a2", "a3", "b0", "b1", "b2", "b3", "c0", "c1", "c2", "c3"],
  position: "top_right",
  position_by: "dash_pos_i",
  positions: ["top_right", "bottom_right", "top_left", "bottom_left"],
  font_size: 11,
  rows_by: "dash_rows",
  cell_padding: 4,
  align: "left",
  valign: "middle",
  text_color: "theme.text",
  background_color: "theme.bg",
  background_opacity: 0.94,
  border_color: "theme.grid",
  border_width: 1,
  corner_radius: 6,
  grid_color: "theme.grid",
  grid_width: 1,
  grid_lines: "rows",
  styles: [
    { cell: "h0", text_color: "theme.muted" }, { cell: "h1", text_color: "theme.muted" },
    { cell: "h2", text_color: "theme.muted", align: "right" }, { cell: "h3", text_color: "theme.muted" },
    { cell: "a1", text_color_by: "ca", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"] },
    { cell: "a2", text_color_by: "ca", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"], align: "right" },
    { cell: "a3", text_color: "theme.muted" },
    { cell: "b1", text_color_by: "cb", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"] },
    { cell: "b2", text_color_by: "cb", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"], align: "right" },
    { cell: "b3", text_color: "theme.muted" },
    { cell: "c1", text_color_by: "cc", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"] },
    { cell: "c2", text_color_by: "cc", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"], align: "right" },
    { cell: "c3", text_color: "theme.muted" },
  ],
});

handles.line({ color: "#787b86", width: 1 });
handles.label({ text: "tag", color: "#d1d4dc", size: 11, style: "plain" });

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

// ───────── Drawing pools ─────────
const N_SW: i32 = 150;   // เส้น + ป้าย Sweep
const N_MS: i32 = 100;   // เส้น + ป้าย MSS
const ID_SWL: i32 = 0;
const ID_SWB: i32 = 150;
const ID_MSL: i32 = 300;
const ID_MSB: i32 = 400;
const ID_PND: i32 = 500; // เส้นประระดับ MSS ระหว่างรอ (6 ชุด)
function mkL(f: i32, n: i32): LineHandle[] { const o: LineHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.line(f + i)); return o; }
function mkB(f: i32, n: i32): LabelHandle[] { const o: LabelHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.label(f + i)); return o; }
const swL = mkL(ID_SWL, N_SW);
const swB = mkB(ID_SWB, N_SW);
const msL = mkL(ID_MSL, N_MS);
const msB = mkB(ID_MSB, N_MS);
const pnL = mkL(ID_PND, 6);
const swLive = new StaticArray<bool>(N_SW);
const swT2 = new StaticArray<f64>(N_SW);
const swUp = new StaticArray<bool>(N_SW);
const swP = new StaticArray<f64>(N_SW);
const swW = new StaticArray<f64>(N_SW);   // ราคาที่ป้ายวาง (ไส้)
const swTf = new StaticArray<i32>(N_SW);  // bit ของ TF ที่กวาด swing นี้
const swFail = new StaticArray<bool>(N_SW);
let swHead: i32 = 0;
const msLive = new StaticArray<bool>(N_MS);
const msP = new StaticArray<f64>(N_MS);
const msT = new StaticArray<f64>(N_MS);
const msUp = new StaticArray<bool>(N_MS);
const msTf = new StaticArray<i32>(N_MS);
const msBar = new StaticArray<i32>(N_MS);
let msHead: i32 = 0;
let tfCode = new StaticArray<i32>(3);

function tfList(mask: i32): void {
  let first = true;
  for (let k: i32 = 2; k >= 0; k--) {
    if ((mask & (1 << k)) == 0) continue;
    if (!first) sb_text(" · ");
    tfName(tfCode[k]);
    first = false;
  }
}
function swText(i: i32): void {
  sb_clear(); sb_text("Sweep "); tfList(swTf[i]); if (swFail[i]) sb_text(" ✗"); sbFit();
}
function msText(i: i32): void {
  sb_clear(); sb_text("MSS "); tfList(msTf[i]); sbFit();
}

// ───────── Engine ต่อ TF ใหญ่ (รวมแท่งจากกราฟ · ใช้แท่งที่ปิดแล้วเท่านั้น) ─────────
class Eng {
  on: bool = false; k: i32 = 0; code: i32 = 60; P: f64 = 3600.0; key: f64 = NaN;
  co: f64 = NaN; ch: f64 = NaN; cl: f64 = NaN; cc: f64 = NaN; ct: f64 = NaN; cht: f64 = NaN; clt: f64 = NaN;
  H: Ring = new Ring(RN); L: Ring = new Ring(RN); C: Ring = new Ring(RN); T: Ring = new Ring(RN); HT: Ring = new Ring(RN); LT: Ring = new Ring(RN);
  n: i32 = 0; atr: f64 = NaN; atrN: i32 = 0; atrS: f64 = 0.0;
  // liquidity
  hP: StaticArray<f64> = new StaticArray<f64>(100); hB: StaticArray<i32> = new StaticArray<i32>(100); hX: StaticArray<f64> = new StaticArray<f64>(100); hT0: StaticArray<f64> = new StaticArray<f64>(100); hN: i32 = 0;
  lP: StaticArray<f64> = new StaticArray<f64>(100); lB: StaticArray<i32> = new StaticArray<i32>(100); lX: StaticArray<f64> = new StaticArray<f64>(100); lT0: StaticArray<f64> = new StaticArray<f64>(100); lN: i32 = 0;
  // setup ▲ (u) / ▼ (d)
  uSt: i32 = 0; uWick: f64 = NaN; uSBar: i32 = 0; uMss: f64 = NaN; uMX: f64 = NaN; uIsw: bool = false;
  dSt: i32 = 0; dWick: f64 = NaN; dSBar: i32 = 0; dMss: f64 = NaN; dMX: f64 = NaN; dIsw: bool = false;
  // ภาพบนกราฟของแต่ละฝั่ง
  uSw: i32 = -1; dSw: i32 = -1; uSwP: f64 = NaN; dSwP: f64 = NaN; uMP: f64 = NaN; dMP: f64 = NaN; uPend: bool = false; dPend: bool = false;
  // สถานะล่าสุด (Dashboard)
  stCode: i32 = 0; stBull: bool = true; stLv: f64 = NaN; stT: f64 = NaN;
  setup(k: i32, code: i32): void { this.on = true; this.k = k; this.code = code; this.P = f64(code) * 60.0; }
  feed(t: f64, o: f64, h: f64, l: f64, c: f64): void {
    if (!this.on) return;
    const kk = Math.floor((t + nyOff + 21600.0) / this.P);
    if (kk != this.key) {
      if (!isNaN(this.key)) this.close(t);
      this.key = kk; this.co = o; this.ch = h; this.cl = l; this.ct = t; this.cht = t; this.clt = t;
    } else {
      if (h > this.ch) { this.ch = h; this.cht = t; }
      if (l < this.cl) { this.cl = l; this.clt = t; }
    }
    this.cc = c;
  }
  close(tNow: f64): void {
    const pcl = this.C.ago(0);
    this.H.push(this.ch); this.L.push(this.cl); this.C.push(this.cc); this.T.push(this.ct); this.HT.push(this.cht); this.LT.push(this.clt);
    const tr = isNaN(pcl) ? this.ch - this.cl : Math.max(this.ch - this.cl, Math.max(Math.abs(this.ch - pcl), Math.abs(this.cl - pcl)));
    if (this.atrN < 14) { this.atrS += tr; this.atrN++; this.atr = this.atrS / f64(this.atrN); }
    else this.atr = (this.atr * 13.0 + tr) / 14.0;
    this.n++;
    this.step(tNow);
  }
  step(tNow: f64): void {
    const h = this.ch; const l = this.cl; const c = this.cc; const now = this.n - 1;
    const len = pivLen;
    // swing (pivot len · len) ของแท่งที่ปิด len แท่งก่อน
    if (this.H.cnt >= 2 * len + 1) {
      const vh = this.H.ago(len); const vl = this.L.ago(len);
      let isH = true; let isL = true;
      for (let j: i32 = 0; j <= 2 * len; j++) {
        if (j == len) continue;
        const hj = this.H.ago(j); const lj = this.L.ago(j);
        if (j < len ? hj >= vh : hj > vh) isH = false;
        if (j < len ? lj <= vl : lj < vl) isL = false;
      }
      if (isH) this.addH(vh, now - len, this.HT.ago(len), this.T.ago(len));
      if (isL) this.addL(vl, now - len, this.LT.ago(len), this.T.ago(len));
    }
    let uOk = false; let uFail = false; let uOkM: f64 = NaN; let uOkX: f64 = NaN; let uOkI = false;
    let dOk = false; let dFail = false; let dOkM: f64 = NaN; let dOkX: f64 = NaN; let dOkI = false;
    // ── เดิน setup เดิม
    if (this.uSt == 1 && now > this.uSBar) {
      if (l < this.uWick) { this.uSt = 0; uFail = true; }
      else if (c > this.uMss) { this.uSt = 0; uOk = true; uOkM = this.uMss; uOkX = this.uMX; uOkI = this.uIsw; }
      else { if (h > this.uMss) this.uIsw = true; if (now - this.uSBar > mssWin) { this.uSt = 0; uFail = true; } }
    }
    if (this.dSt == 1 && now > this.dSBar) {
      if (h > this.dWick) { this.dSt = 0; dFail = true; }
      else if (c < this.dMss) { this.dSt = 0; dOk = true; dOkM = this.dMss; dOkX = this.dMX; dOkI = this.dIsw; }
      else { if (l < this.dMss) this.dIsw = true; if (now - this.dSBar > mssWin) { this.dSt = 0; dFail = true; } }
    }
    // ── หา Sweep ใหม่ (v3: ไส้ต้องลึก sw_min..sw_max ATR)
    const a = isNaN(this.atr) ? h - l : this.atr;
    let uP: f64 = NaN; let uT: f64 = NaN; let uX: f64 = NaN;
    for (let i: i32 = this.lN - 1; i >= 0; i--) {
      const p = this.lP[i];
      if (now - this.lB[i] > liqAge) { this.rmL(i); continue; }
      if (l < p) {
        const dp = p - l;
        if (c > p && now - this.lB[i] >= gapN && dp >= swMin * a && (swMax <= 0.0 || dp <= swMax * a) && (isNaN(uP) || p < uP)) { uP = p; uT = this.lT0[i]; uX = this.lX[i]; }
        this.rmL(i);
      }
    }
    let dP: f64 = NaN; let dT: f64 = NaN; let dX: f64 = NaN;
    for (let i: i32 = this.hN - 1; i >= 0; i--) {
      const p = this.hP[i];
      if (now - this.hB[i] > liqAge) { this.rmH(i); continue; }
      if (h > p) {
        const dp = h - p;
        if (c < p && now - this.hB[i] >= gapN && dp >= swMin * a && (swMax <= 0.0 || dp <= swMax * a) && (isNaN(dP) || p > dP)) { dP = p; dT = this.hT0[i]; dX = this.hX[i]; }
        this.rmH(i);
      }
    }
    // ── ผลของ setup เดิม → วาด
    if (uFail) this.onFail(true);
    if (dFail) this.onFail(false);
    if (uOk) this.onOk(true, uOkM, uOkX, uOkI, tNow);
    if (dOk) this.onOk(false, dOkM, dOkX, dOkI, tNow);
    // ── Sweep ใหม่ → ระดับ MSS = สุดขั้วของขาที่ส่งราคาไป sweep (ตั้งแต่ swing ถึงแท่งก่อน sweep)
    if (!isNaN(uP)) {
      let m: f64 = NaN; let mx: f64 = NaN;
      for (let j: i32 = 1; j < 300; j++) { const tj = this.T.ago(j); if (isNaN(tj) || tj < uT) break; const hj = this.H.ago(j); if (isNaN(m) || hj > m) { m = hj; mx = this.HT.ago(j); } }
      if (!isNaN(m)) {
        if (this.uSt == 1) this.onFail(true);
        this.uSt = 1; this.uWick = l; this.uSBar = now; this.uMss = m; this.uMX = mx; this.uIsw = false;
        this.onSweep(true, uP, uX, this.clt, l, m, mx, tNow);
      }
    }
    if (!isNaN(dP)) {
      let m: f64 = NaN; let mx: f64 = NaN;
      for (let j: i32 = 1; j < 300; j++) { const tj = this.T.ago(j); if (isNaN(tj) || tj < dT) break; const lj = this.L.ago(j); if (isNaN(m) || lj < m) { m = lj; mx = this.LT.ago(j); } }
      if (!isNaN(m)) {
        if (this.dSt == 1) this.onFail(false);
        this.dSt = 1; this.dWick = h; this.dSBar = now; this.dMss = m; this.dMX = mx; this.dIsw = false;
        this.onSweep(false, dP, dX, this.cht, h, m, mx, tNow);
      }
    }
    // ไส้ทะลุระดับ MSS แต่ยังไม่ปิดผ่าน
    if (this.uSt == 1 && this.uIsw && this.stBull && this.stCode == 1) this.stCode = 2;
    if (this.dSt == 1 && this.dIsw && !this.stBull && this.stCode == 1) this.stCode = 2;
  }
  addH(p: f64, b: i32, x: f64, t0: f64): void {
    if (this.hN >= 100) this.rmH(0);
    this.hP[this.hN] = p; this.hB[this.hN] = b; this.hX[this.hN] = x; this.hT0[this.hN] = t0; this.hN++;
  }
  addL(p: f64, b: i32, x: f64, t0: f64): void {
    if (this.lN >= 100) this.rmL(0);
    this.lP[this.lN] = p; this.lB[this.lN] = b; this.lX[this.lN] = x; this.lT0[this.lN] = t0; this.lN++;
  }
  rmH(i: i32): void { for (let j: i32 = i; j < this.hN - 1; j++) { this.hP[j] = this.hP[j + 1]; this.hB[j] = this.hB[j + 1]; this.hX[j] = this.hX[j + 1]; this.hT0[j] = this.hT0[j + 1]; } if (this.hN > 0) this.hN--; }
  rmL(i: i32): void { for (let j: i32 = i; j < this.lN - 1; j++) { this.lP[j] = this.lP[j + 1]; this.lB[j] = this.lB[j + 1]; this.lX[j] = this.lX[j + 1]; this.lT0[j] = this.lT0[j + 1]; } if (this.lN > 0) this.lN--; }
  setSt(code: i32, bull: bool, lv: f64, t: f64): void { this.stCode = code; this.stBull = bull; this.stLv = lv; this.stT = t; }
  onFail(bull: bool): void {
    const pi = this.k * 2 + (bull ? 0 : 1);
    if (bull ? this.uPend : this.dPend) { pnL[pi].delete(); if (bull) this.uPend = false; else this.dPend = false; }
    const i = bull ? this.uSw : this.dSw;
    if (i >= 0 && swLive[i]) {
      if (showFail) { swFail[i] = true; swL[i].color(alpha(cWait, 0.3)); swText(i); swB[i].text(str_tag_sb).color(alpha(cWait, 0.4)); }
      else { swTf[i] = swTf[i] & ~(1 << this.k); if (swTf[i] == 0) { swL[i].delete(); swB[i].delete(); swLive[i] = false; } else { swText(i); swB[i].text(str_tag_sb); } }
    }
    if (bull) this.uSw = -1; else this.dSw = -1;
    if ((this.stCode == 1 || this.stCode == 2) && this.stBull == bull) this.stCode = 5;
  }
  onOk(bull: bool, m: f64, x: f64, isw: bool, tNow: f64): void {
    const pi = this.k * 2 + (bull ? 0 : 1);
    if (bull ? this.uPend : this.dPend) { pnL[pi].delete(); if (bull) this.uPend = false; else this.dPend = false; }
    const col = bull ? cBull : cBear;
    const i = bull ? this.uSw : this.dSw;
    if (i >= 0 && swLive[i]) { swL[i].color(alpha(col, 0.7)); swB[i].color(alpha(col, 0.9)); }
    if (bull) this.uSw = -1; else this.dSw = -1;
    const tol = mrgK * (isNaN(atrC) ? 0.0 : atrC);
    let merged = false;
    for (let q: i32 = 1; q <= 40; q++) {
      const j = (msHead - q + N_MS * 2) % N_MS;
      if (msLive[j] && msUp[j] == bull && Math.abs(msP[j] - m) <= tol && bi - msBar[j] <= 500) {
        msTf[j] = msTf[j] | (1 << this.k); msText(j); msB[j].text(str_tag_sb); merged = true; break;
      }
    }
    if (!merged) {
      const j = msHead; msHead = (msHead + 1) % N_MS;
      if (msLive[j]) { msL[j].delete(); msB[j].delete(); }
      msP[j] = m; msT[j] = this.cht; msUp[j] = bull; msTf[j] = 1 << this.k; msBar[j] = bi;
      const bx = bull ? this.cht : this.clt;
      msL[j].set(x, m, bx, m).color(col).width(this.k == 0 ? 2 : 3).style(LineStyle.Solid);
      msText(j);
      msB[j].set(bx, m).text(str_tag_sb).color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE);
      msLive[j] = true;
    }
    this.setSt(isw ? 4 : 3, bull, m, tNow);
    if (bull) evMsU = true; else evMsD = true;
  }
  onSweep(bull: bool, p: f64, swX: f64, wkX: f64, wick: f64, m: f64, mx: f64, tNow: f64): void {
    const tol = mrgK * (isNaN(atrC) ? 0.0 : atrC);
    // swing เดียวกันถูกกวาดใน TF อื่นแล้ว → ต่อชื่อ TF ในป้ายเดิม
    let host: i32 = -1;
    for (let q: i32 = 1; q <= 30; q++) {
      const j = (swHead - q + N_SW * 2) % N_SW;
      if (swLive[j] && !swFail[j] && swUp[j] == bull && Math.abs(swP[j] - p) <= tol) { host = j; break; }
    }
    if (host >= 0) {
      swTf[host] = swTf[host] | (1 << this.k); swText(host); swB[host].text(str_tag_sb);
      if (bull) this.uSw = host; else this.dSw = host;
    } else {
      const j = swHead; swHead = (swHead + 1) % N_SW;
      if (swLive[j]) { swL[j].delete(); swB[j].delete(); }
      swP[j] = p; swT2[j] = wkX; swUp[j] = bull; swW[j] = wick; swTf[j] = 1 << this.k; swFail[j] = false;
      swL[j].set(swX, p, wkX, p).color(cWait).width(this.k == 0 ? 1 : 2).style(LineStyle.Solid);
      swText(j);
      swB[j].set(wkX, wick).text(str_tag_sb).color(cWait).size(txtSz).align(ALIGN_DEFAULT).valign(bull ? VALIGN_TOP : VALIGN_BOTTOM);
      swLive[j] = true;
      if (bull) this.uSw = j; else this.dSw = j;
    }
    // เส้นประระดับ MSS ระหว่างรอ (ถ้า TF อื่นรอระดับเดียวกันอยู่แล้ว ไม่วาดซ้ำ)
    if (showPend && !samePend(this.k, bull, m, tol)) {
      const pi = this.k * 2 + (bull ? 0 : 1);
      pnL[pi].set(mx, m, tNow, m).color(alpha(bull ? cBull : cBear, 0.6)).width(1).style(LineStyle.Dashed);
      if (bull) { this.uPend = true; this.uMP = m; } else { this.dPend = true; this.dMP = m; }
    }
    if (bull) this.uSwP = p; else this.dSwP = p;
    this.setSt(1, bull, m, tNow);
    if (bull) evSwU = true; else evSwD = true;
  }
  extendPend(t: f64): void {
    if (this.uPend) pnL[this.k * 2].setXy2(t, this.uMP);
    if (this.dPend) pnL[this.k * 2 + 1].setXy2(t, this.dMP);
  }
}
const E = [new Eng(), new Eng(), new Eng()];
function samePend(k: i32, bull: bool, m: f64, tol: f64): bool {
  for (let q: i32 = 0; q < 3; q++) {
    if (q == k) continue;
    const e = E[q];
    if (bull && e.uPend && Math.abs(e.uMP - m) <= tol) return true;
    if (!bull && e.dPend && Math.abs(e.dMP - m) <= tol) return true;
  }
  return false;
}
function codeOf(v: f64, pfx: i32): i32 {
  const i = i32(v);
  if (pfx == 1) return i == i32(pc_tf1_m15) ? 15 : i == i32(pc_tf1_m30) ? 30 : i == i32(pc_tf1_h1) ? 60 : i == i32(pc_tf1_h4) ? 240 : 1440;
  if (pfx == 2) return i == i32(pc_tf2_m15) ? 15 : i == i32(pc_tf2_m30) ? 30 : i == i32(pc_tf2_h1) ? 60 : i == i32(pc_tf2_h4) ? 240 : 1440;
  return i == i32(pc_tf3_m15) ? 15 : i == i32(pc_tf3_m30) ? 30 : i == i32(pc_tf3_h1) ? 60 : i == i32(pc_tf3_h4) ? 240 : 1440;
}
let uOn = new StaticArray<bool>(3);
let configured = false;

function onStart(): void {
  uOn[0] = pb_u1(); uOn[1] = pb_u2(); uOn[2] = pb_u3();
  tfCode[0] = codeOf(p_tf1(), 1); tfCode[1] = codeOf(p_tf2(), 2); tfCode[2] = codeOf(p_tf3(), 3);
  pivLen = i32(p_piv_len()); liqAge = i32(p_liq_age()); gapN = i32(p_gap()); mssWin = i32(p_mss_win());
  swMin = p_sw_min(); swMax = p_sw_max(); mrgK = p_mrg_k();
  showPend = pb_show_pend(); showFail = pb_show_fail(); keepS = f64(p_keep_h()) * 3600.0;
  txtSz = i32(p_txt_size());
  showDash = pb_show_dash();
  dashPos = i32(p_dash_pos());   // ลำดับเดียวกับ positions ของตาราง
  cBull = fromPacked(p_c_bull()); cBear = fromPacked(p_c_bear()); cWait = fromPacked(p_c_wait());
}
function configure(): void {
  configured = true;
  for (let k: i32 = 0; k < 3; k++) if (uOn[k] && f64(tfCode[k]) * 60.0 > chSec) E[k].setup(k, tfCode[k]);
}
function prune(t: f64): void {
  if (keepS <= 0.0) return;
  const lim = t - keepS;
  for (let i: i32 = 0; i < N_SW; i++) if (swLive[i] && swT2[i] < lim) { swL[i].delete(); swB[i].delete(); swLive[i] = false; }
  for (let i: i32 = 0; i < N_MS; i++) if (msLive[i] && msT[i] < lim) { msL[i].delete(); msB[i].delete(); msLive[i] = false; }
}
function row(k: i32): void {
  const e = E[k];
  sb_clear(); tfName(tfCode[k]); sbFit();
  if (k == 0) str_a0_sb(); else if (k == 1) str_b0_sb(); else str_c0_sb();
  sb_clear();
  let col: f64 = 0.0;
  if (!e.on) sb_text(uOn[k] ? "ต้องใหญ่กว่ากราฟ" : "ปิด");
  else if (e.stCode == 0) sb_text("—");
  else {
    sb_text(e.stBull ? "▲ " : "▼ ");
    const s = e.stCode;
    sb_text(s == 1 ? "Sweep · รอ MSS" : s == 2 ? "ไส้ทะลุ · รอปิดด้วยเนื้อ" : s == 3 ? "MSS ✓" : s == 4 ? "MSS ✓ หลัง sweep" : "ไม่เกิด MSS");
    col = s == 1 || s == 2 ? 1.0 : s == 5 ? 0.0 : (e.stBull ? 2.0 : 3.0);
  }
  sbFit();
  if (k == 0) str_a1_sb(); else if (k == 1) str_b1_sb(); else str_c1_sb();
  sb_clear(); if (e.on && e.stCode != 0 && !isNaN(e.stLv)) sb_f64(e.stLv, 2); sbFit();
  if (k == 0) str_a2_sb(); else if (k == 1) str_b2_sb(); else str_c2_sb();
  sb_clear(); if (e.on && e.stCode != 0) sb_time(e.stT, "dd/MM HH:mm", 25200); sbFit();
  if (k == 0) str_a3_sb(); else if (k == 1) str_b3_sb(); else str_c3_sb();
  if (k == 0) out_ca(col); else if (k == 1) out_cb(col); else out_cc(col);
}

function onBar(): void {
  const t = bar.time();
  const o = bar.open();
  const h = bar.high();
  const l = bar.low();
  const c = bar.close();
  if (isNaN(t) || isNaN(c)) return;
  evSwU = false; evSwD = false; evMsU = false; evMsD = false;
  ny.update(t);
  nyOff = f64(ny.offsetSec());
  if (!isNaN(prevT) && t > prevT && (chSec == 0.0 || t - prevT < chSec)) chSec = t - prevT;
  prevT = t;
  bi++;
  // ATR 14 ของกราฟ (ใช้รวมเส้นที่ซ้อนกัน)
  const tr = isNaN(pc) ? h - l : Math.max(h - l, Math.max(Math.abs(h - pc), Math.abs(l - pc)));
  if (atrN < 14) { atrS += tr; atrN++; atrC = atrS / f64(atrN); } else atrC = (atrC * 13.0 + tr) / 14.0;
  pc = c;
  if (!configured && bi >= 3 && chSec > 0.0) configure();
  // แท่ง TF ใหญ่ปิด → คำนวณตอนแท่งแรกของแท่ง TF ใหม่ (ไม่ repaint) · ไม่คำนวณบนแท่งที่กำลังเดิน
  if (configured && !bar.isLast()) {
    for (let k: i32 = 2; k >= 0; k--) E[k].feed(t, o, h, l, c);
  }
  if (configured) for (let k: i32 = 0; k < 3; k++) E[k].extendPend(t);
  prune(t);
  out_sw_bull(evSwU ? 1.0 : 0.0);
  out_sw_bear(evSwD ? 1.0 : 0.0);
  out_mss_bull(evMsU ? 1.0 : 0.0);
  out_mss_bear(evMsD ? 1.0 : 0.0);
  out_dash_pos_i(f64(dashPos));
  out_dash_rows(showDash ? 4.0 : 0.0);
  if (showDash && bar.isLast()) {
    str_h0("TF"); str_h1("สถานะล่าสุด"); str_h2("ระดับ"); str_h3("เวลา (ไทย)");
    row(0); row(1); row(2);
  }
}
