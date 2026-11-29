//@lang=wrun-ts
// ════════════════════════════════════════════════════════════════
// SFP SBR/RBS — OpenMarket (wrun) · v3 · 2026-11-29
// พอร์ตจาก Pine: tradingview/sfp-sbr-rbs/main (Sweep + MSS → Limit Entry ที่ SBR / RBS)
// repo mubdee/Trading-view-Indy- · ใช้กับ OpenMarket (openmarket.xyz) เท่านั้น
//
// เงื่อนไข: Sweep liquidity → MSS (ปิดเนื้อเทียนทะลุ + แท่ง MSS ต้องสร้าง FVG) → ตั้ง Limit ที่ SBR / RBS ทันที
//   Bear: SBR = ก้น body ของแท่ง swing low ที่ถูกทะลุ → Sell Limit · Bull: RBS = หัว body ของแท่ง swing high ที่ถูกทะลุ → Buy Limit
//   Sweep: ไส้ต้องลึก 0.05–2 ATR (v3) · แท่งหลัง Sweep มีไส้เลยแท่ง Sweep (ก่อน MSS) = ยกเลิก
// SL: 1000 points (XAUUSD 1 point = 0.01 → $10 @ 0.01 lot) · ปลายไส้ sweep ใกล้กว่า → ใช้ปลายไส้
// TP = liquidity ฝั่งตรงข้ามที่ยังไม่ถูกกวาด (ตั้งตอนเข้าออเดอร์)
// ต่างจาก Pine: ไม่มีตัวกรอง Volume LTF (OpenMarket ไม่มีแท่งย่อยโดยไม่ใช้ slot) · ผลแท่งที่แตะทั้ง SL และ TP นับ SL ก่อน
// · คำนวณทุกแท่งที่กราฟโหลด · ใช้ 1 slot · ตั้ง Alert ได้ (Sweep · SFP + MSS · Retest)
// ════════════════════════════════════════════════════════════════

// ───────── Settings ─────────
param.bool("confirm_close", false, { label: "ยืนยันเมื่อแท่งปิด (ปิด = เห็นสัญญาณระหว่างแท่ง)", group: "Setup/General" });
param.bool("show_bull", true, { label: "Bullish SFP", group: "Setup/1) Liquidity", row: "s0" });
param.bool("show_bear", true, { label: "Bearish SFP", group: "Setup/1) Liquidity", row: "s0" });
param.choice("liq_mode", ["All", "Key only"], "All", { label: "ใช้ Liquidity", group: "Setup/1) Liquidity", hint: "Key only = เฉพาะ EQH/EQL · PDH/PDL · PWH/PWL · Asia · HTF" });
param.int("piv_l", 5, { min: 1, max: 20, label: "Swing: Left", group: "Setup/1) Liquidity", row: "p" });
param.int("piv_r", 2, { min: 1, max: 10, label: "Right", group: "Setup/1) Liquidity", row: "p" });
param.int("liq_age", 25, { min: 0, max: 500, label: "Sweep เฉพาะ swing ที่เกิดภายใน (แท่ง · 0 = ไม่จำกัด)", group: "Setup/1) Liquidity" });
param.bool("liq_age_key", false, { label: "ใช้อายุกับ PDH/PDL · PWH/PWL · Asia · HTF ด้วย", group: "Setup/1) Liquidity" });
param.int("max_lv", 10, { min: 1, max: 40, label: "จำนวนระดับที่ติดตาม (ต่อฝั่ง)", group: "Setup/1) Liquidity" });
param.bool("use_eq", true, { label: "Equal Highs/Lows", group: "Setup/1) Liquidity", row: "eq" });
param.number("eq_tol", 0.1, { min: 0.01, max: 2, step: 0.01, label: "Tolerance (x ATR)", group: "Setup/1) Liquidity", row: "eq", when: "use_eq" });
param.bool("use_pd", true, { label: "PDH/PDL", group: "Setup/1) Liquidity", row: "k" });
param.bool("use_pw", true, { label: "PWH/PWL", group: "Setup/1) Liquidity", row: "k" });
param.bool("use_asia", true, { label: "Asia H/L", group: "Setup/1) Liquidity", row: "k2" });
param.bool("use_htf_lv", false, { label: "HTF candle H/L", group: "Setup/1) Liquidity", row: "k2" });
param.session("asia", "00:00-07:00", { tz: "UTC", label: "Asia session", group: "Setup/1) Liquidity", when: "use_asia" });
param.choice("rej_mode", ["Close", "Body"], "Close", { label: "แท่ง Sweep ต้องปิดกลับด้วย", group: "Setup/2) Sweep" });
param.number("sweep_min", 0.05, { min: 0, max: 2, step: 0.05, label: "ลึกอย่างน้อย (x ATR)", group: "Setup/2) Sweep", row: "d" });
param.number("sweep_max", 2.0, { min: 0, max: 10, step: 0.1, label: "ลึกไม่เกิน (x ATR · 0 = ปิด)", group: "Setup/2) Sweep", row: "d" });
param.bool("no_wick_x", true, { label: "ยกเลิกถ้าแท่งหลัง Sweep มีไส้เลยแท่ง Sweep (ก่อน MSS)", group: "Setup/2) Sweep" });
param.int("sweep_gap", 2, { min: 0, max: 20, label: "เว้นแท่งระหว่าง swing กับแท่ง Sweep อย่างน้อย", group: "Setup/2) Sweep" });
param.int("int_l", 3, { min: 1, max: 10, label: "Swing ล่าสุด: Left", group: "Setup/3) MSS", row: "i" });
param.int("int_r", 1, { min: 1, max: 10, label: "Right", group: "Setup/3) MSS", row: "i" });
param.choice("mss_mode", ["Swept swing", "Pullback"], "Swept swing", { label: "ระดับ MSS", group: "Setup/3) MSS", hint: "Swept swing = ต้นขาที่ส่งราคาไปกวาด liquidity · Pullback = pullback ล่าสุด ≥ 1 ATR" });
param.choice("break_mode", ["Close", "Full Body"], "Close", { label: "ทะลุด้วย", group: "Setup/3) MSS" });
param.choice("disp_mode", ["Off", "Body ATR", "FVG", "Body ATR or FVG"], "Off", { label: "Displacement (ตัวกรองเสริม)", group: "Setup/3) MSS" });
param.number("disp_atr", 0.8, { min: 0.1, max: 5, step: 0.1, label: "Body ขั้นต่ำ (x ATR)", group: "Setup/3) MSS" });
param.int("conf_bars", 20, { min: 1, max: 50, label: "ต้องทะลุภายใน (แท่ง)", group: "Setup/3) MSS" });
param.bool("show_pending", true, { label: "แสดง SFP ที่รอ MSS (จาง)", group: "Setup/3) MSS" });
param.bool("req_fvg", true, { label: "แท่ง MSS ต้องสร้าง FVG", group: "Setup/3) MSS" });
param.choice("bias_mode", ["Off", "EMA", "Premium/Discount", "EMA + P/D"], "Off", { label: "HTF Bias filter", group: "Filter/4) HTF Bias" });
param.choice("htf_tf", ["H1", "H4", "D"], "H4", { label: "HTF", group: "Filter/4) HTF Bias" });
param.int("htf_ema", 50, { min: 1, max: 200, label: "EMA length (HTF)", group: "Filter/4) HTF Bias" });
param.int("pd_len", 50, { min: 5, max: 200, label: "P/D range (HTF bars)", group: "Filter/4) HTF Bias" });
param.bool("use_sess", false, { label: "เอาเฉพาะ SFP ใน London / NY", group: "Filter/5) Session" });
param.session("sess_lon", "07:00-10:00", { tz: "UTC", label: "London", group: "Filter/5) Session", when: "use_sess" });
param.session("sess_ny", "12:30-15:30", { tz: "UTC", label: "New York", group: "Filter/5) Session", when: "use_sess" });
param.int("z_ext", 10, { min: 0, max: 100, label: "เส้น Entry ยื่นไปทางขวา (แท่ง)", group: "Trade/6) Entry" });
param.bool("show_tp", true, { label: "แสดง TP / SL", group: "Trade/7) Trade & Risk" });
param.choice("tp_pick", ["Nearest", "Key first"], "Key first", { label: "TP = Liquidity", group: "Trade/7) Trade & Risk" });
param.bool("tp_int", true, { label: "รวม internal swing (iH/iL) เป็นเป้า TP", group: "Trade/7) Trade & Risk" });
param.number("tp_min_rr", 1.0, { min: 0, max: 10, step: 0.1, label: "ข้ามเป้าที่ RR ต่ำกว่า (0 = ไม่กรอง)", group: "Trade/7) Trade & Risk" });
param.int("fill_bars", 0, { min: 0, max: 500, label: "ต้องถึง Entry ภายใน (แท่ง · 0 = ไม่จำกัด)", group: "Trade/7) Trade & Risk" });
param.choice("sl_mode", ["Points", "USD"], "Points", { label: "SL ตั้งจาก", group: "Trade/7) Trade & Risk" });
param.number("sl_pts", 1000, { min: 1, max: 100000, step: 10, label: "SL (points)", group: "Trade/7) Trade & Risk", row: "sl", when: "sl_mode Points" });
param.number("sl_usd", 10, { min: 0.01, max: 100000, step: 1, label: "SL (USD)", group: "Trade/7) Trade & Risk", row: "sl", when: "sl_mode USD" });
param.number("pt_size", 0.01, { min: 0.00001, max: 100, step: 0.001, label: "1 point = ราคาเท่าไร", group: "Trade/7) Trade & Risk" });
param.number("lot", 0.01, { min: 0.01, max: 100, step: 0.01, label: "Lot", group: "Trade/7) Trade & Risk", row: "lt" });
param.number("ct_size", 100, { min: 0.0001, max: 1000000, step: 1, label: "Contract size / lot", group: "Trade/7) Trade & Risk", row: "lt" });
param.number("capital", 100, { min: 1, max: 100000000, step: 1, label: "ทุน (USD) · แสดงใน Dashboard", group: "Trade/7) Trade & Risk", when: "show_dash" });
param.bool("sl_wick", true, { label: "SL ไม่ถึงระยะที่ตั้ง → ใช้ปลายไส้ sweep", group: "Trade/7) Trade & Risk", row: "sw" });
param.number("sl_wbuf", 0, { min: 0, max: 10000, step: 10, label: "buffer (points)", group: "Trade/7) Trade & Risk", row: "sw", when: "sl_wick" });
param.int("max_show", 2, { min: 1, max: 10, label: "แสดง SFP ล่าสุด (ต่อฝั่ง)", group: "แสดงผล/บนกราฟ" });
param.int("max_age", 150, { min: 0, max: 2000, label: "ลบเมื่อเก่าเกิน (แท่ง · 0 = ไม่จำกัด)", group: "แสดงผล/บนกราฟ" });
param.bool("show_lbl", true, { label: "Label SFP", group: "แสดงผล/บนกราฟ", row: "d0" });
param.bool("show_ln", true, { label: "เส้น Liquidity", group: "แสดงผล/บนกราฟ", row: "d0" });
param.bool("show_mss", true, { label: "เส้น MSS", group: "แสดงผล/บนกราฟ", row: "d1" });
param.bool("show_hist", true, { label: "ลูกศรประวัติ SFP + MSS", group: "แสดงผล/บนกราฟ", row: "d1" });
param.bool("show_swp", false, { label: "จุดประวัติ Sweep (รวมที่ไม่เกิด MSS)", group: "แสดงผล/บนกราฟ" });
param.bool("keep_done", true, { label: "เก็บ setup ที่จบแล้ว (จาง + ป้ายผล)", group: "แสดงผล/บนกราฟ" });
param.int("max_done", 30, { min: 1, max: 30, label: "จำนวน setup ที่จบแล้วที่แสดง (ต่อฝั่ง)", group: "แสดงผล/บนกราฟ", when: "keep_done" });
param.int("txt_size", 11, { min: 8, max: 16, label: "ขนาดตัวอักษร (px)", group: "แสดงผล/บนกราฟ", row: "tx" });
param.int("price_dec", 2, { min: 0, max: 6, label: "ทศนิยมราคา", group: "แสดงผล/บนกราฟ", row: "tx" });
param.bool("show_dash", true, { label: "Dashboard", group: "แสดงผล/Dashboard" });
param.choice("dash_pos", ["Top Right", "Bottom Right", "Top Left", "Bottom Left"], "Top Right", { label: "ตำแหน่ง", group: "แสดงผล/Dashboard", when: "show_dash" });
param.color("bull_col", "#089981", { label: "Bull", group: "สี/เส้นและป้าย", row: "c1" });
param.color("bear_col", "#f23645", { label: "Bear", group: "สี/เส้นและป้าย", row: "c1" });
param.color("win_col", "#26a69a", { label: "ผล: TP", group: "สี/เส้นและป้าย", row: "c2", when: "keep_done" });
param.color("loss_col", "#ef5350", { label: "SL", group: "สี/เส้นและป้าย", row: "c2", when: "keep_done" });

// ───────── Inputs · outputs · alerts ─────────
input("close", ohlcv.close);
const oSwU = output("sweep_up", none, overlay, { description: "1 = Bullish Sweep (รอ MSS)" });
const oSwD = output("sweep_dn", none, overlay, { description: "1 = Bearish Sweep (รอ MSS)" });
const oCfU = output("sfp_up", none, overlay, { description: "1 = Bullish SFP + MSS (ตั้ง Buy Limit)" });
const oCfD = output("sfp_dn", none, overlay, { description: "1 = Bearish SFP + MSS (ตั้ง Sell Limit)" });
const oRtU = output("retest_up", none, overlay, { description: "1 = ราคากลับมาแตะ Entry ฝั่ง Buy" });
const oRtD = output("retest_dn", none, overlay, { description: "1 = ราคากลับมาแตะ Entry ฝั่ง Sell" });
alert("al_sweep_up", { when: oSwU, message: "{{symbol}}: Bullish liquidity sweep — รอ MSS · {{close}}", description: "Bullish Sweep (รอ MSS)" });
alert("al_sweep_dn", { when: oSwD, message: "{{symbol}}: Bearish liquidity sweep — รอ MSS · {{close}}", description: "Bearish Sweep (รอ MSS)" });
alert("al_sfp_up", { when: oCfU, message: "{{symbol}}: Bullish SFP + MSS → Buy Limit ที่ RBS · {{close}}", description: "Bullish SFP + MSS" });
alert("al_sfp_dn", { when: oCfD, message: "{{symbol}}: Bearish SFP + MSS → Sell Limit ที่ SBR · {{close}}", description: "Bearish SFP + MSS" });
alert("al_retest_up", { when: oRtU, message: "{{symbol}}: ราคากลับมาแตะ Entry Buy · {{close}}", description: "Retest Bull Entry" });
alert("al_retest_dn", { when: oRtD, message: "{{symbol}}: ราคากลับมาแตะ Entry Sell · {{close}}", description: "Retest Bear Entry" });

string("tag", { max_bytes: 200 });
string("k0", { max_bytes: 64 });
string("v0", { max_bytes: 64 });
string("k1", { max_bytes: 48 });
string("v1", { max_bytes: 96 });
string("k2", { max_bytes: 48 });
string("v2", { max_bytes: 96 });
string("k3", { max_bytes: 48 });
string("v3", { max_bytes: 96 });
string("k4", { max_bytes: 48 });
string("v4", { max_bytes: 96 });
string("k5", { max_bytes: 48 });
string("v5", { max_bytes: 128 });
string("k6", { max_bytes: 48 });
string("v6", { max_bytes: 128 });
string("k7", { max_bytes: 48 });
string("v7", { max_bytes: 160 });
string("k8", { max_bytes: 48 });
string("v8", { max_bytes: 96 });
string("k9", { max_bytes: 48 });
string("v9", { max_bytes: 96 });
string("k10", { max_bytes: 48 });
string("v10", { max_bytes: 200 });
string("k11", { max_bytes: 48 });
string("v11", { max_bytes: 160 });
string("k12", { max_bytes: 48 });
string("v12", { max_bytes: 200 });
output("dash_pos_i", none, overlay, { description: "ตำแหน่ง Dashboard" });
output("dash_rows", none, overlay, { description: "จำนวนแถว Dashboard" });
output("dc1", none, overlay, { description: "สีแถว HTF Bias" });
output("dc3", none, overlay, { description: "สีแถว Last" });

render.table("dash", {
  rows: 13,
  cols: 2,
  cells: ["k0", "v0", "k1", "v1", "k2", "v2", "k3", "v3", "k4", "v4", "k5", "v5", "k6", "v6", "k7", "v7", "k8", "v8", "k9", "v9", "k10", "v10", "k11", "v11", "k12", "v12"],
  position: "top_right",
  position_by: "dash_pos_i",
  positions: ["top_right", "bottom_right", "top_left", "bottom_left"],
  font_size: 11,
  rows_by: "dash_rows",
  cell_padding: 4,
  align: "right",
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
    { cell: "k0", align: "left", text_color: "#5b8cff" },
    { cell: "k1", align: "left", text_color: "theme.muted" },
    { cell: "v1", text_color_by: "dc1", text_colors: ["theme.text", "#089981", "#f23645"] },
    { cell: "k2", align: "left", text_color: "theme.muted" },
    { cell: "k3", align: "left", text_color: "theme.muted" },
    { cell: "v3", text_color_by: "dc3", text_colors: ["theme.text", "#089981", "#f23645"] },
    { cell: "k4", align: "left", text_color: "theme.muted" },
    { cell: "k5", align: "left", text_color: "theme.muted" },
    { cell: "k6", align: "left", text_color: "theme.muted" },
    { cell: "k7", align: "left", text_color: "theme.muted" },
    { cell: "k8", align: "left", text_color: "theme.muted" },
    { cell: "k9", align: "left", text_color: "theme.muted" },
    { cell: "k10", align: "left", text_color: "theme.muted" },
    { cell: "k11", align: "left", text_color: "theme.muted" },
    { cell: "k12", align: "left", text_color: "theme.muted" },
  ],
});

handles.line({ color: "#787b86", width: 1 });
handles.label({ text: "tag", color: "#d1d4dc", size: 11, style: "plain" });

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

// ───────── Liquidity levels (tag: 0 Swing · 1 EQ · 2 PD · 3 PW · 4 HTF · 5 Asia) ─────────
const LV_CAP: i32 = 40;
const hiP = new StaticArray<f64>(LV_CAP);
const hiB = new StaticArray<i32>(LV_CAP);
const hiG = new StaticArray<i32>(LV_CAP);
let hiN: i32 = 0;
const loP = new StaticArray<f64>(LV_CAP);
const loB = new StaticArray<i32>(LV_CAP);
const loG = new StaticArray<i32>(LV_CAP);
let loN: i32 = 0;
function lvPush(hi: bool, p: f64, b: i32, g: i32): void {
  if (hi) {
    if (hiN >= maxLv) lvRm(true, 0);
    hiP[hiN] = p; hiB[hiN] = b; hiG[hiN] = g; hiN++;
  } else {
    if (loN >= maxLv) lvRm(false, 0);
    loP[loN] = p; loB[loN] = b; loG[loN] = g; loN++;
  }
}
function lvRm(hi: bool, i: i32): void {
  if (hi) { for (let j: i32 = i; j < hiN - 1; j++) { hiP[j] = hiP[j + 1]; hiB[j] = hiB[j + 1]; hiG[j] = hiG[j + 1]; } if (hiN > 0) hiN--; }
  else { for (let j: i32 = i; j < loN - 1; j++) { loP[j] = loP[j + 1]; loB[j] = loB[j + 1]; loG[j] = loG[j + 1]; } if (loN > 0) loN--; }
}
function sbTag(g: i32, hi: bool): void {
  if (g == 0) sb_text(hi ? "Swing H" : "Swing L");
  else if (g == 1) sb_text(hi ? "EQH" : "EQL");
  else if (g == 2) sb_text(hi ? "PDH" : "PDL");
  else if (g == 3) sb_text(hi ? "PWH" : "PWL");
  else if (g == 4) sb_text(hi ? "HTF H" : "HTF L");
  else sb_text(hi ? "Asia H" : "Asia L");
}
// internal swings (MSS · TP iH/iL)
const IN_CAP: i32 = 30;
const ihP = new StaticArray<f64>(IN_CAP);
const ihB = new StaticArray<i32>(IN_CAP);
let ihN: i32 = 0;
const ilP = new StaticArray<f64>(IN_CAP);
const ilB = new StaticArray<i32>(IN_CAP);
let ilN: i32 = 0;
function inPush(hi: bool, p: f64, b: i32): void {
  if (hi) { if (ihN >= IN_CAP) { for (let j: i32 = 0; j < ihN - 1; j++) { ihP[j] = ihP[j + 1]; ihB[j] = ihB[j + 1]; } ihN--; } ihP[ihN] = p; ihB[ihN] = b; ihN++; }
  else { if (ilN >= IN_CAP) { for (let j: i32 = 0; j < ilN - 1; j++) { ilP[j] = ilP[j + 1]; ilB[j] = ilB[j + 1]; } ilN--; } ilP[ilN] = p; ilB[ilN] = b; ilN++; }
}

// ───────── HTF / day / week (สร้างจากแท่งกราฟ) ─────────
let hKey: f64 = NaN;
let hCur: f64 = NaN; let hHiC: f64 = NaN; let hLoC: f64 = NaN;
let hClose: f64 = NaN; let hEma: f64 = NaN; let hEmaN: i32 = 0; let hH1: f64 = NaN; let hL1: f64 = NaN;
const hHr = new Ring(210);
const hLr = new Ring(210);
let newHtf = false;
let dKey: f64 = NaN; let dHi: f64 = NaN; let dLo: f64 = NaN; let pdh: f64 = NaN; let pdl: f64 = NaN; let newDay = false;
let wKey: f64 = NaN; let wHi: f64 = NaN; let wLo: f64 = NaN; let pwh: f64 = NaN; let pwl: f64 = NaN; let newWk = false;
function htfFeed(t: f64, h: f64, l: f64, c: f64): void {
  const P = f64(htfCode) * 60.0;
  const k = Math.floor((t + nyOff + 21600.0) / P);
  newHtf = false;
  if (k != hKey) {
    if (!isNaN(hKey)) {
      hClose = hCur; hH1 = hHiC; hL1 = hLoC; hHr.push(hHiC); hLr.push(hLoC);
      const a = 2.0 / f64(htfEma + 1);
      hEma = hEmaN == 0 ? hCur : hEma + a * (hCur - hEma); hEmaN++;
      newHtf = true;
    }
    hKey = k; hHiC = h; hLoC = l;
  } else { if (h > hHiC) hHiC = h; if (l < hLoC) hLoC = l; }
  hCur = c;
  // วัน (17:00 NY) · สัปดาห์ (อาทิตย์ 17:00 NY)
  const sd = t + nyOff + 25200.0;
  const dk = Math.floor(sd / 86400.0);
  newDay = false; newWk = false;
  if (dk != dKey) {
    if (!isNaN(dKey)) { pdh = dHi; pdl = dLo; newDay = true; }
    dKey = dk; dHi = h; dLo = l;
  } else { if (h > dHi) dHi = h; if (l < dLo) dLo = l; }
  const wk = Math.floor((dk + 3.0) / 7.0);   // วันที่ 0 (1970-01-01) = พฤหัส → สัปดาห์เริ่มจันทร์ (วันเทรดจันทร์เริ่มอาทิตย์ 17:00)
  if (wk != wKey) {
    if (!isNaN(wKey)) { pwh = wHi; pwl = wLo; newWk = true; }
    wKey = wk; wHi = h; wLo = l;
  } else { if (h > wHi) wHi = h; if (l < wLo) wLo = l; }
}
function pdMid(): f64 {
  let hi: f64 = NaN; let lo: f64 = NaN;
  for (let k: i32 = 0; k < pdLen; k++) { const a = hHr.ago(k); const b = hLr.ago(k); if (isNaN(a)) break; hi = isNaN(hi) ? a : Math.max(hi, a); lo = isNaN(lo) ? b : Math.min(lo, b); }
  return isNaN(hi) ? NaN : (hi + lo) / 2.0;
}

// ───────── Signals (ชุดเส้น/ป้ายต่อ setup) ─────────
const N_SIG: i32 = 90;
const ID_LN: i32 = 0;      // 5 เส้น/setup: 0 liquidity · 1 MSS · 2 Entry · 3 TP · 4 SL
const ID_LB: i32 = 450;    // 6 ป้าย/setup: 0 SFP · 1 MSS · 2 Entry · 3 TP · 4 SL · 5 ผล
const ID_HB: i32 = 1000;   // ลูกศรประวัติ
const N_HB: i32 = 120;
const sLn: LineHandle[] = [];
const sLb: LabelHandle[] = [];
for (let i: i32 = 0; i < N_SIG * 5; i++) sLn.push(draw.line(ID_LN + i));
for (let i: i32 = 0; i < N_SIG * 6; i++) sLb.push(draw.label(ID_LB + i));
const hLb: LabelHandle[] = [];
for (let i: i32 = 0; i < N_HB; i++) hLb.push(draw.label(ID_HB + i));
let hHead: i32 = 0;
const hLive = new StaticArray<bool>(N_HB);

const sUsed = new StaticArray<bool>(N_SIG);
const sBull = new StaticArray<bool>(N_SIG);
const sLvl = new StaticArray<f64>(N_SIG);
const sLvlT = new StaticArray<f64>(N_SIG);
const sTag = new StaticArray<i32>(N_SIG);
const sBar = new StaticArray<i32>(N_SIG);
const sT = new StaticArray<f64>(N_SIG);
const sExt = new StaticArray<f64>(N_SIG);
const sTrig = new StaticArray<f64>(N_SIG);
const sTrigT = new StaticArray<f64>(N_SIG);
const sTrigBar = new StaticArray<i32>(N_SIG);
const sExpire = new StaticArray<i32>(N_SIG);
const sEntry = new StaticArray<f64>(N_SIG);
const sSl = new StaticArray<f64>(N_SIG);
const sTp = new StaticArray<f64>(N_SIG);
const sRrv = new StaticArray<f64>(N_SIG);
const sFilled = new StaticArray<bool>(N_SIG);
const sFresh = new StaticArray<bool>(N_SIG);
const sBorn = new StaticArray<i32>(N_SIG);
const sMssBar = new StaticArray<i32>(N_SIG);
const sFvgRef = new StaticArray<f64>(N_SIG);
const sTr = new StaticArray<i32>(N_SIG);
const sLive = new StaticArray<i32>(N_SIG);   // bit 0-4 เส้น · 8-13 ป้าย
const sDone = new StaticArray<bool>(N_SIG);
let sHead: i32 = 0;
let actBull: i32[] = [];
let actBear: i32[] = [];
let doneBull: i32[] = [];
let doneBear: i32[] = [];
let pBull: i32 = -1;
let pBear: i32 = -1;

function L(s: i32, k: i32): LineHandle { return sLn[s * 5 + k]; }
function B(s: i32, k: i32): LabelHandle { return sLb[s * 6 + k]; }
function lnOn(s: i32, k: i32): bool { return (sLive[s] & (1 << k)) != 0; }
function lbOn(s: i32, k: i32): bool { return (sLive[s] & (1 << (8 + k))) != 0; }
function setLn(s: i32, k: i32): void { sLive[s] = sLive[s] | (1 << k); }
function setLb(s: i32, k: i32): void { sLive[s] = sLive[s] | (1 << (8 + k)); }
function delLn(s: i32, k: i32): void { if (lnOn(s, k)) { L(s, k).delete(); sLive[s] = sLive[s] & ~(1 << k); } }
function delLb(s: i32, k: i32): void { if (lbOn(s, k)) { B(s, k).delete(); sLive[s] = sLive[s] & ~(1 << (8 + k)); } }
function delSig(s: i32): void {
  if (s < 0) return;
  for (let k: i32 = 0; k < 5; k++) delLn(s, k);
  for (let k: i32 = 0; k < 6; k++) delLb(s, k);
  sUsed[s] = false;
}
function newSig(): i32 {
  for (let q: i32 = 0; q < N_SIG; q++) {
    const s = (sHead + q) % N_SIG;
    if (!sUsed[s]) { sHead = (s + 1) % N_SIG; sUsed[s] = true; sLive[s] = 0; sDone[s] = false; return s; }
  }
  // เต็ม → ใช้ setup ที่จบแล้วเก่าสุด
  let s = -1;
  if (doneBull.length > 0) s = doneBull.shift(); else if (doneBear.length > 0) s = doneBear.shift();
  if (s < 0) s = sHead;
  delSig(s); sUsed[s] = true; sLive[s] = 0; sDone[s] = false;
  return s;
}
function tAt(bar: i32): f64 { const k = bi - bar; const v = bT.ago(k); return isNaN(v) ? bT.ago(0) - f64(k) * chSec : v; }
function tFwd(n: i32): f64 { return bT.ago(0) + f64(n) * chSec; }
function sfpText(s: i32, pend: bool): void {
  sb_clear(); sb_text(pend ? "SFP ?" : "SFP");
  if (sTag[s] != 0) { sb_text(" · "); sbTag(sTag[s], !sBull[s]); }
  sbFit();
}
function drawSig(s: i32, pend: bool): void {
  const col = sBull[s] ? bullCol : bearCol;
  const c = pend ? alpha(col, 0.4) : col;
  if (showLbl) {
    sfpText(s, pend);
    B(s, 0).set(sT[s], sExt[s]).text(str_tag_sb).color(c).size(txtSz).align(ALIGN_DEFAULT).valign(sBull[s] ? VALIGN_TOP : VALIGN_BOTTOM);
    setLb(s, 0);
  }
  if (showLn) { L(s, 0).set(sLvlT[s], sLvl[s], sT[s], sLvl[s]).color(pend ? alpha(col, 0.5) : col).width(1).style(LineStyle.Dashed); setLn(s, 0); }
  if (showMss) { L(s, 1).set(sTrigT[s], sTrig[s], tFwd(1), sTrig[s]).color(alpha(col, 0.5)).width(1).style(LineStyle.Dotted); setLn(s, 1); }
}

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

// ───────── Logic helpers ─────────
function dispOk(bull: bool, o: f64, h: f64, l: f64, c: f64): bool {
  if (dispMode == 0) return true;
  const body = Math.abs(c - o);
  const bodyOk = bull ? (c > o && body >= dispAtr * atrV) : (c < o && body >= dispAtr * atrV);
  const f0 = bull ? bH.ago(2) < l : bL.ago(2) > h;
  const f1 = bull ? bH.ago(3) < bL.ago(1) : bL.ago(3) > bH.ago(1);
  const fvg = f0 || f1;
  return dispMode == 1 ? bodyOk : dispMode == 2 ? fvg : (bodyOk || fvg);
}
function broke(s: i32, o: f64, h: f64, l: f64, c: f64): bool {
  const bt = Math.max(o, c); const bb = Math.min(o, c);
  return sBull[s] ? ((fullBody ? bb > sTrig[s] : c > sTrig[s]) && dispOk(true, o, h, l, c)) : ((fullBody ? bt < sTrig[s] : c < sTrig[s]) && dispOk(false, o, h, l, c));
}
function reach(s: i32, h: f64, l: f64): bool { return sBull[s] ? h > sTrig[s] : l < sTrig[s]; }
function fvgOk(s: i32, h: f64, l: f64): bool { return sBull[s] ? l > sFvgRef[s] : h < sFvgRef[s]; }
// ระดับ MSS = สุดขั้วระหว่างแท่ง liquidity ที่ถูก sweep กับแท่ง sweep
let oP: f64 = NaN;
let oB: i32 = -1;
function mssFromLiq(bull: bool, lvl: f64, lvBar: i32, tag: i32): void {
  oP = NaN; oB = -1;
  const hasBar = tag == 0 || tag == 1 || tag == 5;
  let sb: i32 = -1;
  if (hasBar) sb = lvBar;
  else {
    const e = 1e-9 + 0.0000001;
    for (let k: i32 = 1; k <= 400; k++) {
      const v = bull ? bL.ago(k) : bH.ago(k);
      if (isNaN(v)) break;
      if (bull ? v <= lvl + e : v >= lvl - e) { sb = bi - k; break; }
    }
  }
  if (sb < 0) return;
  const n = bi - sb;
  if (n < 2 || n > 400) return;
  for (let k: i32 = 1; k < n; k++) {
    const v = bull ? bH.ago(k) : bL.ago(k);
    if (isNaN(oP) || (bull ? v > oP : v < oP)) { oP = v; oB = bi - k; }
  }
}
function legOrigin(bull: bool, ext: f64): void {
  oP = NaN; oB = -1;
  const n0 = bull ? ilN : ihN;
  if (n0 == 0) return;
  for (let j: i32 = n0 - 1; j >= imax(0, n0 - 10); j--) {
    const b0 = bull ? ilB[j] : ihB[j];
    const n = imin(bi - b0, 300);
    if (n < 2) continue;
    let ep: f64 = NaN; let eb: i32 = -1;
    for (let k: i32 = 1; k < n; k++) { const v = bull ? bH.ago(k) : bL.ago(k); if (isNaN(ep) || (bull ? v > ep : v < ep)) { ep = v; eb = bi - k; } }
    if (!isNaN(ep)) { oP = ep; oB = eb; if (Math.abs(ext - ep) >= atrV) break; }
  }
}
function imax(a: i32, b: i32): i32 { return a > b ? a : b; }
function imin(a: i32, b: i32): i32 { return a < b ? a : b; }
// TP: liquidity ฝั่งตรงข้ามที่ยังไม่ถูกกวาด (RR ≥ tp_min_rr) · Key ก่อน (ตั้งค่า)
let tpP: f64 = NaN;
let tpG: i32 = -1;   // -1 iH/iL
function findTp(bull: bool, en: f64, sl: f64, c: f64): void {
  tpP = NaN; tpG = -1;
  let tpK: f64 = NaN; let tpKG: i32 = -1;
  const risk = Math.abs(en - sl);
  const lim = bull ? Math.max(en, c) : Math.min(en, c);
  if (risk <= 0.0) return;
  const n = bull ? hiN : loN;
  for (let i: i32 = 0; i < n; i++) {
    const p = bull ? hiP[i] : loP[i]; const g = bull ? hiG[i] : loG[i];
    if ((bull ? p > lim : p < lim) && Math.abs(p - en) / risk >= tpMinRR) {
      if (isNaN(tpP) || (bull ? p < tpP : p > tpP)) { tpP = p; tpG = g; }
      if (g != 0 && (isNaN(tpK) || (bull ? p < tpK : p > tpK))) { tpK = p; tpKG = g; }
    }
  }
  if (tpInt) {
    const m = bull ? ihN : ilN;
    for (let i: i32 = 0; i < m; i++) {
      const p = bull ? ihP[i] : ilP[i];
      if ((bull ? p > lim : p < lim) && Math.abs(p - en) / risk >= tpMinRR && (isNaN(tpP) || (bull ? p < tpP : p > tpP))) {
        const kb = bi - (bull ? ihB[i] : ilB[i]);
        let taken = false;
        for (let k: i32 = 0; k < imin(kb, 300); k++) { if (bull ? bH.ago(k) > p : bL.ago(k) < p) { taken = true; break; } }
        if (!taken) { tpP = p; tpG = 100; }
      }
    }
  }
  if (keyFirst && !isNaN(tpK)) { tpP = tpK; tpG = tpKG; }
}
function sbTpTag(bull: bool): void { if (tpG == 100) sb_text(bull ? "iH" : "iL"); else sbTag(tpG, bull); }
// ผลของแท่งนี้ต่อ Limit order: [filled, newFill, res] (แท่งที่แตะทั้ง SL และ TP → SL ก่อน)
let rF = false;
let rNF = false;
let rRes: i32 = 0;
function resolve(bull: bool, en: f64, sl: f64, tp: f64, was: bool, h: f64, l: f64): void {
  rF = was; rNF = false; rRes = 0;
  if (!rF) {
    if (bull ? l <= en : h >= en) { rF = true; rNF = true; if (bull ? l <= sl : h >= sl) rRes = -1; }
  } else {
    if (bull ? l <= sl : h >= sl) rRes = -1;
    else if (!isNaN(tp) && (bull ? h >= tp : l <= tp)) rRes = 1;
  }
}

// ───────── Activate: MSS ยืนยัน → Limit ที่ SBR / RBS ─────────
function activate(s: i32, o: f64, h: f64, l: f64, c: f64): i32 {
  const bull = sBull[s];
  const col = bull ? bullCol : bearCol;
  const t = bT.ago(0);
  const nx = tFwd(zExt);
  if ((sLive[s] & 1) == 0 && !lbOn(s, 0)) drawSig(s, false);
  else {
    if (lbOn(s, 0)) { sfpText(s, false); B(s, 0).text(str_tag_sb).color(col); }
    if (lnOn(s, 0)) L(s, 0).color(col);
  }
  if (showMss && lnOn(s, 1)) {
    L(s, 1).setXy2(t, sTrig[s]).color(col).width(2).style(LineStyle.Solid);
    sb_clear(); sb_text("MSS"); sbFit();
    B(s, 1).set((sTrigT[s] + t) / 2.0, sTrig[s]).text(str_tag_sb).color(col).size(txtSz).align(ALIGN_DEFAULT).valign(bull ? VALIGN_BOTTOM : VALIGN_TOP);
    setLb(s, 1);
  }
  // SBR / RBS = body ของแท่ง swing ที่เป็นระดับ MSS
  let entryP: f64 = NaN;
  const kS = bi - sTrigBar[s];
  if (kS >= 0 && kS < 400) {
    const sp = bull ? Math.max(bO.ago(kS), bC.ago(kS)) : Math.min(bO.ago(kS), bC.ago(kS));
    if (bull ? (sp < c && sp > sExt[s]) : (sp > c && sp < sExt[s])) entryP = sp;
  }
  if (isNaN(entryP)) { delSig(s); return 2; }
  sEntry[s] = entryP;
  const slFix = bull ? entryP - slDist : entryP + slDist;
  const slWk = bull ? sExt[s] - slWBuf * ptSize : sExt[s] + slWBuf * ptSize;
  const wkDist = bull ? entryP - slWk : slWk - entryP;
  const useWk = slWick && wkDist > 0.0 && wkDist < slDist;
  sSl[s] = useWk ? slWk : slFix;
  sFresh[s] = true;
  L(s, 2).set(sTrigT[s], entryP, nx, entryP).color(col).width(2).style(LineStyle.Solid); setLn(s, 2);
  entryText(s, " · Fresh");
  B(s, 2).set(nx, entryP).text(str_tag_sb).color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE); setLb(s, 2);
  sFilled[s] = false; sTp[s] = NaN;
  const tr = tHead; tHead = (tHead + 1) % N_TR;
  tBull[tr] = bull; tBar[tr] = bi; tEntry[tr] = entryP; tSl[tr] = sSl[s]; tTp[tr] = NaN; tFill[tr] = false; tRrv[tr] = NaN; tExt[tr] = sExt[s]; tDead[tr] = false;
  trades.push(tr); if (trades.length > N_TR) trades.shift();
  sTr[s] = tr; sBorn[s] = bi;
  if (bull) { actBull.push(s); if (actBull.length > maxShow) { const od = actBull.shift(); if (!sFilled[od] && sTr[od] >= 0) tDead[sTr[od]] = true; delSig(od); } }
  else { actBear.push(s); if (actBear.length > maxShow) { const od = actBear.shift(); if (!sFilled[od] && sTr[od] >= 0) tDead[sTr[od]] = true; delSig(od); } }
  if (showHist) histMark(t, bull ? l : h, bull, true);
  if (bull) evCfU = true; else evCfD = true;
  return 0;
}
function entryText(s: i32, st: string): void {
  sb_clear(); sb_text("Entry · "); sb_text(sBull[s] ? "RBS · Buy Limit" : "SBR · Sell Limit"); sb_text(" "); sbP(sEntry[s]); sb_text(st); sbFit();
}
function onFill(s: i32, tp: f64, bull: bool): void {
  const col = bull ? bullCol : bearCol;
  const t = bT.ago(0); const nx = tFwd(zExt);
  const risk = Math.abs(sEntry[s] - sSl[s]);
  sTp[s] = tp; sRrv[s] = risk > 0.0 ? Math.abs(tp - sEntry[s]) / risk : 0.0;
  if (showTP) {
    L(s, 3).set(t, tp, nx, tp).color(col).width(1).style(LineStyle.Dashed); setLn(s, 3);
    L(s, 4).set(t, sSl[s], nx, sSl[s]).color(alpha(ink.GRAY, 0.8)).width(1).style(LineStyle.Dashed); setLn(s, 4);
    sb_clear(); sb_text("TP "); sbTpTag(bull); sb_text(" · "); sb_f64(sRrv[s], 1); sb_text("R"); sbFit();
    B(s, 3).set(nx, tp).text(str_tag_sb).color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE); setLb(s, 3);
    sb_clear(); sb_text("SL · "); sb_f64(risk / ptSize, 0); sb_text(" pts · -$"); sb_f64(risk * lotSz * ctSz, 2); sbFit();
    B(s, 4).set(nx, sSl[s]).text(str_tag_sb).color(ink.GRAY).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE); setLb(s, 4);
  }
  if (lbOn(s, 2)) { entryText(s, " · Filled"); B(s, 2).text(str_tag_sb); }
}
function finish(s: i32, res: i32, ry: f64, bull: bool): void {
  // res: 1 TP · -1 SL · 2 ไม่มีเป้า · 3 ปิดเลยไส้ · 4 หมดเวลา · 5 หมดอายุ
  if (!keepDone) { delSig(s); return; }
  const t = bT.ago(0);
  const gc = alpha(ink.GRAY, 0.45);
  if (lbOn(s, 0)) B(s, 0).color(alpha(ink.GRAY, 0.5));
  if (lnOn(s, 0)) L(s, 0).color(gc);
  if (lnOn(s, 1)) L(s, 1).color(gc);
  if (lbOn(s, 1)) B(s, 1).color(gc);
  if (lnOn(s, 2)) L(s, 2).setXy2(t, sEntry[s]).color(gc);
  if (lnOn(s, 3)) L(s, 3).setXy2(t, sTp[s]).color(gc);
  if (lnOn(s, 4)) L(s, 4).setXy2(t, sSl[s]).color(gc);
  delLb(s, 2); delLb(s, 3); delLb(s, 4);
  const rc = res == 1 ? winC : res == -1 ? lossC : ink.GRAY;
  sb_clear();
  const risk = Math.abs(sEntry[s] - sSl[s]);
  if (res == -1) { sb_text("SL ✖ -1R · -$"); sb_f64(risk * lotSz * ctSz, 2); }
  else if (res == 1) { sb_text("TP ✔ +"); sb_f64(sRrv[s], 1); sb_text("R · +$"); sb_f64(Math.abs(sTp[s] - sEntry[s]) * lotSz * ctSz, 2); }
  else if (res == 2) sb_text("ยกเลิก · ไม่มีเป้า TP ตอนเข้า");
  else if (res == 3) sb_text("ไม่ได้เข้า · ปิดเลยไส้");
  else if (res == 4) sb_text("ไม่ได้เข้า · หมดเวลา");
  else sb_text("หมดอายุ");
  sbFit();
  B(s, 5).set(t, ry).text(str_tag_sb).color(rc).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE); setLb(s, 5);
  sDone[s] = true;
  if (bull) { doneBull.push(s); if (doneBull.length > maxDone) delSig(doneBull.shift()); }
  else { doneBear.push(s); if (doneBear.length > maxDone) delSig(doneBear.shift()); }
}
function updActive(bull: bool, canAct: bool, h: f64, l: f64, c: f64): bool {
  let touched = false;
  const arr = bull ? actBull : actBear;
  const nx = tFwd(zExt);
  for (let i: i32 = arr.length - 1; i >= 0; i--) {
    const s = arr[i];
    const live = bi > sBorn[s];
    let res: i32 = 0; let ry = c;
    if (canAct && live) {
      resolve(bull, sEntry[s], sSl[s], sTp[s], sFilled[s], h, l);
      sFilled[s] = rF;
      if (rRes == -1) { res = -1; ry = sSl[s]; }
      else if (rRes == 1) { res = 1; ry = sTp[s]; }
      else if (rNF) { findTp(bull, sEntry[s], sSl[s], c); if (isNaN(tpP)) { res = 2; ry = sEntry[s]; } else onFill(s, tpP, bull); }
      else if (!sFilled[s] && (bull ? c < sExt[s] : c > sExt[s])) { res = 3; ry = sExt[s]; }
      else if (!sFilled[s] && fillBars > 0 && bi - sBorn[s] >= fillBars) { res = 4; ry = sEntry[s]; }
      else if (maxAge > 0 && bi - sBar[s] > maxAge) { res = 5; if (!sFilled[s] && sTr[s] >= 0) tDead[sTr[s]] = true; }
    }
    if (res != 0) { finish(s, res, ry, bull); arr.splice(i, 1); }
    else {
      if (lnOn(s, 2)) {
        if (live && sFresh[s] && (bull ? l <= sEntry[s] : h >= sEntry[s])) {
          sFresh[s] = false; touched = true;
          L(s, 2).style(LineStyle.Dotted);
          entryText(s, sFilled[s] ? " · Filled" : " · Tested"); B(s, 2).text(str_tag_sb);
        }
        L(s, 2).setXy2(nx, sEntry[s]);
        if (lbOn(s, 2)) B(s, 2).set(nx, sEntry[s]);
      }
      if (lnOn(s, 3)) { L(s, 3).setXy2(nx, sTp[s]); if (lbOn(s, 3)) B(s, 3).set(nx, sTp[s]); }
      if (lnOn(s, 4)) { L(s, 4).setXy2(nx, sSl[s]); if (lbOn(s, 4)) B(s, 4).set(nx, sSl[s]); }
    }
  }
  return touched;
}
function histMark(t: f64, y: f64, bull: bool, conf: bool): void {
  const i = hHead; hHead = (hHead + 1) % N_HB;
  if (hLive[i]) hLb[i].delete();
  sb_clear(); sb_text(conf ? (bull ? "▲" : "▼") : "•"); sbFit();
  hLb[i].set(t, y).text(str_tag_sb).color(conf ? (bull ? bullCol : bearCol) : alpha(bull ? bullCol : bearCol, 0.5)).size(txtSz).align(ALIGN_DEFAULT).valign(bull ? VALIGN_TOP : VALIGN_BOTTOM);
  hLive[i] = true;
}
// สถานะ pending ของฝั่งหนึ่ง (รอ MSS / รอ FVG)
function stepPend(bull: bool, isConf: bool, o: f64, h: f64, l: f64, c: f64): void {
  const s = bull ? pBull : pBear;
  if (s < 0) return;
  let clear = false;
  if (sMssBar[s] >= 0) {
    if (!fvgOk(s, h, l)) { delSig(s); cNoFvg++; lastValid = 3; clear = true; }
    else if (isConf) { act(s, o, h, l, c); clear = true; }
  } else if (noWickX && bi > sBar[s] && (bull ? l < sExt[s] : h > sExt[s])) { delSig(s); cExp++; lastValid = 4; clear = true; }
  else if (bi > sBar[s] && broke(s, o, h, l, c)) {
    if (reqFvg) { sMssBar[s] = bi; sFvgRef[s] = bull ? bH.ago(1) : bL.ago(1); lastValid = 5; }
    else { act(s, o, h, l, c); clear = true; }
  } else if ((bull ? c < sExt[s] : c > sExt[s]) || bi >= sExpire[s]) { delSig(s); cExp++; lastValid = 6; clear = true; }
  else if (bi > sBar[s] && reach(s, h, l)) { delSig(s); cExp++; lastValid = 7; clear = true; }
  if (clear) { if (bull) pBull = -1; else pBear = -1; }
}
function act(s: i32, o: f64, h: f64, l: f64, c: f64): void {
  const r = activate(s, o, h, l, c);
  if (r == 0) { cMss++; lastValid = 1; lastEntry = sEntry[s]; lastEBull = sBull[s]; lastHasE = true; }
  else { cNoE++; lastValid = 2; }
}
function newSweep(bull: bool, lvl: f64, lvBar: i32, tag: i32, o: f64, h: f64, l: f64, c: f64, bullOk: bool, bearOk: bool, sessOk: bool): void {
  cSweep++;
  lastType = bull ? 1 : -1; lastTag = tag; lastPrice = lvl;
  if (!(bull ? bullOk : bearOk)) { cFilt++; lastValid = 8; return; }
  if (!sessOk) { cFilt++; lastValid = 9; return; }
  if (bull) evSwU = true; else evSwD = true;
  if (showSwp) histMark(bT.ago(0), bull ? l : h, bull, false);
  const old = bull ? pBull : pBear;
  if (old >= 0) { delSig(old); if (bull) pBull = -1; else pBear = -1; }
  // ระดับ MSS
  let trig: f64 = NaN; let trigBar: i32 = -1;
  if (mssSwept) { mssFromLiq(bull, lvl, lvBar, tag); trig = oP; trigBar = oB; }
  if (isNaN(trig)) {
    legOrigin(bull, bull ? l : h);
    if (!isNaN(oP)) { trig = oP; trigBar = oB; }
    else {
      // fallback: สุดขั้วของ intL+intR+1 แท่งก่อนหน้า
      const n = intL + intR + 1;
      for (let k: i32 = 1; k <= n; k++) { const v = bull ? bH.ago(k) : bL.ago(k); if (isNaN(trig) || (bull ? v > trig : v < trig)) { trig = v; trigBar = bi - k; } }
    }
  }
  lastTrig = trig;
  if (isNaN(trig)) return;
  const s = newSig();
  sBull[s] = bull; sLvl[s] = lvl; sLvlT[s] = tAt(lvBar); sTag[s] = tag; sBar[s] = bi; sT[s] = bT.ago(0); sExt[s] = bull ? l : h;
  sTrig[s] = trig; sTrigBar[s] = trigBar; sTrigT[s] = tAt(trigBar); sExpire[s] = bi + confBars;
  sMssBar[s] = -1; sFvgRef[s] = NaN; sTr[s] = -1; sFilled[s] = false; sEntry[s] = NaN; sTp[s] = NaN;
  if (broke(s, o, h, l, c) && reqFvg) {
    sMssBar[s] = bi; sFvgRef[s] = bull ? bH.ago(1) : bL.ago(1);
    if (showPending) drawSig(s, true);
    if (bull) pBull = s; else pBear = s;
    lastValid = 5;
  } else if (broke(s, o, h, l, c)) { act(s, o, h, l, c); }
  else if (reach(s, h, l)) { cExp++; lastValid = 7; sUsed[s] = false; }
  else {
    if (showPending) drawSig(s, true);
    if (bull) pBull = s; else pBear = s;
    lastValid = 10;
  }
}

// ───────── Asia session ─────────
let inAsiaP = false;
let asH: f64 = NaN;
let asL: f64 = NaN;
let asHB: i32 = -1;
let asLB: i32 = -1;

function onStart(): void {
  confClose = pb_confirm_close();
  showBullS = pb_show_bull(); showBearS = pb_show_bear();
  keyOnly = p_liq_mode() == pc_liq_mode_key_only;
  pivL = i32(p_piv_l()); pivR = i32(p_piv_r());
  liqAge = i32(p_liq_age()); liqAgeKey = pb_liq_age_key();
  maxLv = imin(i32(p_max_lv()), LV_CAP);
  useEq = pb_use_eq(); eqTol = p_eq_tol();
  usePD = pb_use_pd(); usePW = pb_use_pw(); useAsia = pb_use_asia(); useHtfLv = pb_use_htf_lv();
  asiaS = i32(p_asia_start()); asiaE = i32(p_asia_end());
  rejBody = p_rej_mode() == pc_rej_mode_body;
  sweepMin = p_sweep_min(); sweepMax = p_sweep_max();
  noWickX = pb_no_wick_x(); sweepGap = i32(p_sweep_gap());
  intL = i32(p_int_l()); intR = i32(p_int_r());
  mssSwept = p_mss_mode() == pc_mss_mode_swept_swing;
  fullBody = p_break_mode() == pc_break_mode_full_body;
  const dm = p_disp_mode();
  dispMode = dm == pc_disp_mode_off ? 0 : dm == pc_disp_mode_body_atr ? 1 : dm == pc_disp_mode_fvg ? 2 : 3;
  dispAtr = p_disp_atr(); confBars = i32(p_conf_bars()); showPending = pb_show_pending(); reqFvg = pb_req_fvg();
  const bm = p_bias_mode();
  biasMode = bm == pc_bias_mode_off ? 0 : bm == pc_bias_mode_ema ? 1 : bm == pc_bias_mode_premium_discount ? 2 : 3;
  const ht = p_htf_tf();
  htfCode = ht == pc_htf_tf_h1 ? 60 : ht == pc_htf_tf_h4 ? 240 : 1440;
  htfEma = i32(p_htf_ema()); pdLen = i32(p_pd_len());
  useSess = pb_use_sess();
  lonS = i32(p_sess_lon_start()); lonE = i32(p_sess_lon_end()); nyS = i32(p_sess_ny_start()); nyE = i32(p_sess_ny_end());
  zExt = i32(p_z_ext()); showTP = pb_show_tp();
  keyFirst = p_tp_pick() == pc_tp_pick_key_first;
  tpInt = pb_tp_int(); tpMinRR = p_tp_min_rr(); fillBars = i32(p_fill_bars());
  ptSize = p_pt_size(); lotSz = p_lot(); ctSz = p_ct_size(); capital = p_capital();
  slDist = p_sl_mode() == pc_sl_mode_points ? p_sl_pts() * ptSize : p_sl_usd() / (lotSz * ctSz);
  slWick = pb_sl_wick(); slWBuf = p_sl_wbuf();
  maxShow = i32(p_max_show()); maxAge = i32(p_max_age());
  showLbl = pb_show_lbl(); showLn = pb_show_ln(); showMss = pb_show_mss(); showHist = pb_show_hist(); showSwp = pb_show_swp();
  keepDone = pb_keep_done(); maxDone = i32(p_max_done());
  txtSz = i32(p_txt_size()); pDec = i32(p_price_dec());
  showDash = pb_show_dash(); dashPos = i32(p_dash_pos());
  bullCol = fromPacked(p_bull_col()); bearCol = fromPacked(p_bear_col()); winC = fromPacked(p_win_col()); lossC = fromPacked(p_loss_col());
  for (let i: i32 = 0; i < N_SIG; i++) sTr[i] = -1;
}

function onBar(): void {
  const t = bar.time();
  const o = bar.open();
  const h = bar.high();
  const l = bar.low();
  const c = bar.close();
  if (isNaN(t) || isNaN(c)) return;
  const isLast = bar.isLast();
  const isConf = !isLast;
  const conf = confClose ? isConf : true;
  evSwU = false; evSwD = false; evCfU = false; evCfD = false; evRtU = false; evRtD = false;
  ny.update(t);
  nyOff = f64(ny.offsetSec());
  if (!isNaN(prevT) && t > prevT && (chSec == 0.0 || t - prevT < chSec)) chSec = t - prevT;
  prevT = t;
  bi++;
  bO.push(o); bH.push(h); bL.push(l); bC.push(c); bT.push(t);
  const pc = bC.ago(1);
  const tr = isNaN(pc) ? h - l : Math.max(h - l, Math.max(Math.abs(h - pc), Math.abs(l - pc)));
  if (atrN < 14) { atrS += tr; atrN++; atrV = atrS / f64(atrN); } else atrV = (atrV * 13.0 + tr) / 14.0;
  htfFeed(t, h, l, c);
  const um = i32(Math.floor((t % 86400.0) / 60.0));
  const inAsia = inWin(um, asiaS, asiaE);
  const inLon = inWin(um, lonS, lonE);
  const inNy = inWin(um, nyS, nyE);
  const sessOk = !useSess || inLon || inNy;
  // HTF bias
  const mid = pdMid();
  const emaBull = !isNaN(hEma) && hClose > hEma;
  const emaBear = !isNaN(hEma) && hClose < hEma;
  const inPrem = !isNaN(mid) && c > mid;
  const inDisc = !isNaN(mid) && c < mid;
  const bullOk = biasMode == 0 ? true : biasMode == 1 ? emaBull : biasMode == 2 ? inDisc : (emaBull && inDisc);
  const bearOk = biasMode == 0 ? true : biasMode == 1 ? emaBear : biasMode == 2 ? inPrem : (emaBear && inPrem);
  // internal swings
  const iph = pivHi(bH, intL, intR);
  const ipl = pivLo(bL, intL, intR);
  if (!isNaN(iph)) inPush(true, iph, bi - intR);
  if (!isNaN(ipl)) inPush(false, ipl, bi - intR);

  // 1) สถิติ (Limit order ที่ระดับ Entry)
  if (conf) {
    for (let i: i32 = trades.length - 1; i >= 0; i--) {
      const k = trades[i];
      if (tDead[k] && !tFill[k]) { nNoFill++; trades.splice(i, 1); continue; }
      if (bi <= tBar[k]) continue;
      resolve(tBull[k], tEntry[k], tSl[k], tTp[k], tFill[k], h, l);
      tFill[k] = rF;
      if (rRes == 1) { nWin++; sumWinR += tRrv[k]; sumUsd += Math.abs(tTp[k] - tEntry[k]) * lotSz * ctSz; trades.splice(i, 1); }
      else if (rRes == -1) { nLoss++; sumUsd -= Math.abs(tEntry[k] - tSl[k]) * lotSz * ctSz; trades.splice(i, 1); }
      else if (rNF) {
        findTp(tBull[k], tEntry[k], tSl[k], c);
        if (isNaN(tpP)) { nNoTp++; trades.splice(i, 1); }
        else { const rk = Math.abs(tEntry[k] - tSl[k]); tTp[k] = tpP; tRrv[k] = rk > 0.0 ? Math.abs(tpP - tEntry[k]) / rk : 0.0; }
      } else if (!tFill[k] && ((tBull[k] ? c < tExt[k] : c > tExt[k]) || (fillBars > 0 && bi - tBar[k] >= fillBars))) { nNoFill++; trades.splice(i, 1); }
    }
  }
  // 2) setup ที่ตั้ง Limit แล้ว
  evRtU = updActive(true, conf, h, l, c) && conf;
  evRtD = updActive(false, conf, h, l, c) && conf;
  // 3) pending → MSS / ลบ
  if (pBear >= 0 && lnOn(pBear, 1)) L(pBear, 1).setXy2(tFwd(1), sTrig[pBear]);
  if (pBull >= 0 && lnOn(pBull, 1)) L(pBull, 1).setXy2(tFwd(1), sTrig[pBull]);
  if (conf) { stepPend(false, isConf, o, h, l, c); stepPend(true, isConf, o, h, l, c); }

  // 4) Liquidity levels
  const ph = pivHi(bH, pivL, pivR);
  const pl = pivLo(bL, pivL, pivR);
  if (conf && !isNaN(ph)) {
    let g: i32 = 0;
    if (useEq) for (let i: i32 = 0; i < hiN; i++) if (Math.abs(hiP[i] - ph) <= eqTol * atrV) { g = 1; if (hiG[i] == 0) hiG[i] = 1; }
    lvPush(true, ph, bi - pivR, g);
  }
  if (conf && !isNaN(pl)) {
    let g: i32 = 0;
    if (useEq) for (let i: i32 = 0; i < loN; i++) if (Math.abs(loP[i] - pl) <= eqTol * atrV) { g = 1; if (loG[i] == 0) loG[i] = 1; }
    lvPush(false, pl, bi - pivR, g);
  }
  if (conf && usePD && newDay && !isNaN(pdh)) { lvPush(true, pdh, bi, 2); lvPush(false, pdl, bi, 2); }
  if (conf && usePW && newWk && !isNaN(pwh)) { lvPush(true, pwh, bi, 3); lvPush(false, pwl, bi, 3); }
  if (conf && useHtfLv && newHtf && !isNaN(hH1)) { lvPush(true, hH1, bi, 4); lvPush(false, hL1, bi, 4); }
  if (inAsia && !inAsiaP) { asH = h; asL = l; asHB = bi; asLB = bi; }
  else if (inAsia) { if (h > asH) { asH = h; asHB = bi; } if (l < asL) { asL = l; asLB = bi; } }
  if (conf && useAsia && inAsiaP && !inAsia && !isNaN(asH)) { lvPush(true, asH, asHB, 5); lvPush(false, asL, asLB, 5); }
  inAsiaP = inAsia;

  // 5) Sweep detection (v3: ไส้ลึก sweep_min..sweep_max ATR)
  const minD = sweepMin * atrV;
  const maxD = sweepMax * atrV;
  const bt = Math.max(o, c); const bb = Math.min(o, c);
  let bearSw: f64 = NaN; let bearB: i32 = -1; let bearG: i32 = 0;
  let bullSw: f64 = NaN; let bullB: i32 = -1; let bullG: i32 = 0;
  if (conf) {
    for (let i: i32 = hiN - 1; i >= 0; i--) {
      const p = hiP[i];
      if (c > p) { lvRm(true, i); continue; }
      if (h > p && h - p >= minD) {
        const depthOk = sweepMax == 0.0 || h - p <= maxD;
        const rej = rejBody ? bt < p : c < p;
        if (depthOk && rej && keyOk(hiG[i], hiB[i]) && (isNaN(bearSw) || p > bearSw)) { bearSw = p; bearB = hiB[i]; bearG = hiG[i]; }
        lvRm(true, i);
      }
    }
    for (let i: i32 = loN - 1; i >= 0; i--) {
      const p = loP[i];
      if (c < p) { lvRm(false, i); continue; }
      if (l < p && p - l >= minD) {
        const depthOk = sweepMax == 0.0 || p - l <= maxD;
        const rej = rejBody ? bb > p : c > p;
        if (depthOk && rej && keyOk(loG[i], loB[i]) && (isNaN(bullSw) || p < bullSw)) { bullSw = p; bullB = loB[i]; bullG = loG[i]; }
        lvRm(false, i);
      }
    }
  }
  // 6) Create SFP (รอ MSS)
  if (showBearS && !isNaN(bearSw) && (pBear < 0 || h > sExt[pBear])) newSweep(false, bearSw, bearB, bearG, o, h, l, c, bullOk, bearOk, sessOk);
  if (showBullS && !isNaN(bullSw) && (pBull < 0 || l < sExt[pBull])) newSweep(true, bullSw, bullB, bullG, o, h, l, c, bullOk, bearOk, sessOk);

  out_sweep_up(evSwU ? 1.0 : 0.0);
  out_sweep_dn(evSwD ? 1.0 : 0.0);
  out_sfp_up(evCfU ? 1.0 : 0.0);
  out_sfp_dn(evCfD ? 1.0 : 0.0);
  out_retest_up(evRtU ? 1.0 : 0.0);
  out_retest_dn(evRtD ? 1.0 : 0.0);
  out_dash_pos_i(f64(dashPos));
  out_dash_rows(showDash ? 13.0 : 0.0);
  if (showDash && isLast) drawDash(inAsia, inLon, inNy, emaBull, emaBear, inPrem);
}
function keyOk(g: i32, b: i32): bool {
  if (keyOnly && g == 0) return false;
  const isSwing = g == 0 || g == 1;
  const fresh = liqAge == 0 || (!isSwing && !liqAgeKey) || bi - b <= liqAge;
  const hasBar = g == 0 || g == 1 || g == 5;
  const gapOk = sweepGap == 0 || !hasBar || bi - b - 1 >= sweepGap;
  return fresh && gapOk;
}
function drawDash(inAsia: bool, inLon: bool, inNy: bool, emaBull: bool, emaBear: bool, inPrem: bool): void {
  str_k0("SFP SBR/RBS · Sweep + MSS"); str_v0("");
  str_k1("HTF Bias");
  sb_clear();
  if (biasMode == 0) sb_text("Off");
  else {
    if (biasMode != 2) sb_text(emaBull ? "▲ Bull" : emaBear ? "▼ Bear" : "-");
    if (biasMode == 3) sb_text(" · ");
    if (biasMode >= 2) sb_text(inPrem ? "Premium" : "Discount");
    sb_text(htfCode == 60 ? "  (H1)" : htfCode == 240 ? "  (H4)" : "  (D)");
  }
  sbFit(); str_v1_sb();
  out_dc1(biasMode == 0 ? 0.0 : emaBull ? 1.0 : emaBear ? 2.0 : 0.0);
  str_k2("Session");
  sb_clear(); sb_text(inLon ? "London ●" : inNy ? "New York ●" : inAsia ? "Asia ●" : "-"); if (useSess) sb_text("  · filter on"); sbFit(); str_v2_sb();
  str_k3("Last");
  sb_clear(); sb_text(lastType == 1 ? "Bullish SFP" : lastType == -1 ? "Bearish SFP" : "-");
  if (lastType != 0 && lastTag > 0) { sb_text(" · "); sbTag(lastTag, lastType == -1); }
  sbFit(); str_v3_sb();
  out_dc3(lastType == 1 ? 1.0 : lastType == -1 ? 2.0 : 0.0);
  str_k4("Liq / MSS");
  sb_clear(); sbP(lastPrice); sb_text("  /  "); sbP(lastTrig); sbFit(); str_v4_sb();
  str_k5("Entry");
  sb_clear(); sbP(lastEntry); if (lastHasE) sb_text(lastEBull ? "  · RBS · Buy Limit" : "  · SBR · Sell Limit"); sbFit(); str_v5_sb();
  str_k6("Status");
  sb_clear(); sbValid(lastValid); sbFit(); str_v6_sb();
  str_k7("Stats (เข้าแล้ว)");
  const total = nWin + nLoss;
  sb_clear(); sb_text("W "); sb_int(i64(nWin)); sb_text(" / L "); sb_int(i64(nLoss));
  if (total > 0) { sb_text("  · "); sb_f64(f64(nWin) * 100.0 / f64(total), 0); sb_text("%"); }
  sb_text("  · "); sb_f64(sumWinR - f64(nLoss), 1); sb_text("R ($"); sb_f64(sumUsd, 2); sb_text(")"); sbFit(); str_v7_sb();
  str_k8("Active");
  sb_clear(); sb_text("▲ "); sb_int(i64(actBull.length)); sb_text("   ▼ "); sb_int(i64(actBear.length)); sbFit(); str_v8_sb();
  str_k9("Funnel");
  sb_clear(); sb_text("Sweep "); sb_int(i64(cSweep)); sb_text(" → MSS "); sb_int(i64(cMss)); sbFit(); str_v9_sb();
  str_k10("ตกเงื่อนไข");
  sb_clear(); sb_text("ไม่เกิด MSS "); sb_int(i64(cExp)); sb_text(" · ตัวกรอง "); sb_int(i64(cFilt)); sb_text(" · ไม่มี SBR/RBS "); sb_int(i64(cNoE));
  if (reqFvg) { sb_text(" · ไม่มี FVG "); sb_int(i64(cNoFvg)); }
  sbFit(); str_v10_sb();
  str_k11("ไม่ได้เข้า");
  sb_clear(); sb_text("ไม่ถึง Entry "); sb_int(i64(nNoFill)); sb_text(" · ไม่มีเป้า TP ตอนเข้า "); sb_int(i64(nNoTp)); sbFit(); str_v11_sb();
  str_k12("Risk / ออเดอร์");
  const riskUsd = slDist * lotSz * ctSz;
  sb_clear(); sb_text("Lot "); sb_f64(lotSz, 2); sb_text(" · SL สูงสุด "); sb_f64(slDist / ptSize, 0); sb_text(" pts = $"); sb_f64(riskUsd, 2);
  sb_text(" ("); sb_f64(riskUsd / capital * 100.0, 1); sb_text("% ของทุน)"); sbFit(); str_v12_sb();
}
