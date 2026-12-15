// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 05 · Signals (ชุดเส้น/ป้ายต่อ setup) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 376–467) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–04 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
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

