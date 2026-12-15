// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 07 · Logic helpers ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 523–623) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–06 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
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

