// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 24 · Drawing handles (id ทุกชนิดอยู่ในช่วงเดียวกัน → แยกช่วงไม่ให้ชน) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 2358–2832) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–23 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// Drawing handles (id ทุกชนิดอยู่ในช่วงเดียวกัน → แยกช่วงไม่ให้ชน)
// ════════════════════════════════════════════════════════════════
const N_LVH: i32 = 20;
const N_LVL: i32 = 60;
const N_OB: i32 = 40;
const N_EVL: i32 = 200;
const N_EVB: i32 = 150;
const N_ENL: i32 = EN_CAP * 3;
const N_CD: i32 = 40;
const N_CH: i32 = 30;
const N_QTL: i32 = 5;
const N_QTB: i32 = 130;
const N_CB: i32 = 30;
const ID_LVH_LN: i32 = 0;
const ID_LVH_LB: i32 = 20;
const ID_LVL_LN: i32 = 40;
const ID_LVL_LB: i32 = 100;
const ID_OB_BX: i32 = 160;
const ID_OB_LB: i32 = 200;
const ID_EV_LN: i32 = 240;
const ID_EV_LB: i32 = 440;
const ID_EN_LN: i32 = 600;
const ID_EN_LB: i32 = 780;
const ID_CD_LN: i32 = 960;
const ID_CD_LB: i32 = 1000;
const ID_CH_LB: i32 = 1040;
const ID_QT_LN: i32 = 1070;
const ID_QT_LB: i32 = 1075;
const ID_QT_BX: i32 = 1080;
const ID_C_BX: i32 = 1210;
const ID_C_WK: i32 = 1240;
const ID_C_LB: i32 = 1270;
const ID_C_OP: i32 = 1300;
const ID_SM_LN: i32 = 1302;
const ID_SM_LB: i32 = 1308;
const ID_OBB: i32 = 1310;
const N_OBB: i32 = 40;
// SMT ของ TF ใหญ่ (M30 · H1 · H4): ring แยก ไม่ถูกลบตาม 8 ชม. · วาดย้อนหลัง HS_DAYS วัน
const ID_HS_LN: i32 = 1350;
const ID_HS_LB: i32 = 1400;
const N_HS: i32 = 50;
const ID_SS_LN: i32 = 1450;
const ID_SS_LB: i32 = 1475;
const N_SS: i32 = 25;

function mkLines(first: i32, n: i32): LineHandle[] { const o: LineHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.line(first + i)); return o; }
function mkLabels(first: i32, n: i32): LabelHandle[] { const o: LabelHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.label(first + i)); return o; }
function mkBoxes(first: i32, n: i32): BoxHandle[] { const o: BoxHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.box(first + i)); return o; }

const lvhLn = mkLines(ID_LVH_LN, N_LVH);
const lvhLb = mkLabels(ID_LVH_LB, N_LVH);
const lvlLn = mkLines(ID_LVL_LN, N_LVL);
const lvlLb = mkLabels(ID_LVL_LB, N_LVL);
const obBx = mkBoxes(ID_OB_BX, N_OB);
const obLb = mkLabels(ID_OB_LB, N_OB);
const evLn = mkLines(ID_EV_LN, N_EVL);
const evLb = mkLabels(ID_EV_LB, N_EVB);
const enLn = mkLines(ID_EN_LN, N_ENL);
const enLb = mkLabels(ID_EN_LB, N_ENL);
const cdLn = mkLines(ID_CD_LN, N_CD);
const cdLb = mkLabels(ID_CD_LB, N_CD);
const chLb = mkLabels(ID_CH_LB, N_CH);
const qtLn = mkLines(ID_QT_LN, N_QTL);
const qtLb = mkLabels(ID_QT_LB, N_QTL);
const qtBx = mkBoxes(ID_QT_BX, N_QTB);
const cBx = mkBoxes(ID_C_BX, N_CB);
const cWk = mkLines(ID_C_WK, N_CB);
const cLb = mkLabels(ID_C_LB, N_CB);
const cOp = mkLines(ID_C_OP, 2);
const smLn = mkLines(ID_SM_LN, 6);
const smLb = mkLabels(ID_SM_LB, 2);
const obbBx = mkBoxes(ID_OBB, N_OBB);
const obbLive = new StaticArray<bool>(N_OBB);
let obbHead: i32 = 0;
const chLbT = new StaticArray<f64>(N_CH);

// สถานะ live ของแต่ละ handle (เผื่อ delete)
const lvhLive = new StaticArray<bool>(N_LVH);
const lvlLive = new StaticArray<bool>(N_LVL);
const obLive = new StaticArray<bool>(N_OB);
const evLnLive = new StaticArray<bool>(N_EVL);
const evLbLive = new StaticArray<bool>(N_EVB);
const elMute = new StaticArray<bool>(N_EVB);
const enLnLive = new StaticArray<bool>(N_ENL);
const enLbLive = new StaticArray<bool>(N_ENL);
const cdLive = new StaticArray<bool>(N_CD);
const cdLvA = new StaticArray<f64>(N_CD);
const cdDirA = new StaticArray<i32>(N_CD);
const cdBarA = new StaticArray<i32>(N_CD);
const cdT0A = new StaticArray<f64>(N_CD);
const cdQA = new StaticArray<bool>(N_CD);
const cdObA = new StaticArray<i32>(N_CD);
const cdFvA = new StaticArray<i32>(N_CD);
const cdLvIA = new StaticArray<i32>(N_CD);
const cdLvGA = new StaticArray<i32>(N_CD);
const cdLqA = new StaticArray<i32>(N_CD);
// เส้น CISD ที่ยังไม่ถูกใช้ ยืดไปทางขวาถึงแท่งล่าสุด (ลบแล้ววาดใหม่ · handle ต้อง delete ก่อน set)
function cdExtend(xR: f64): void {
  if (!showCD) return;
  for (let i: i32 = 0; i < N_CD; i++) {
    if (!cdLive[i] || isNaN(cdT0A[i])) continue;
    const col = cdQA[i] ? cCD : alpha(cCD, 0.8);
    const h = cdLn[i];
    h.delete();
    h.set(cdT0A[i], cdLvA[i], xR, cdLvA[i]).color(col).width(lw);
    lnStyle(h, cdQA[i] ? 0 : 1);
    sb_clear();
    sb_text(cdQA[i] ? "qCISD" : "tCISD");
    if (cdKeyAny(cdObA[i], cdFvA[i], cdLvIA[i], cdLqA[i])) { sb_text(" · "); sbCdKey(cdObA[i], cdFvA[i], cdLvIA[i], cdLvGA[i], cdLqA[i]); }
    sbFit();
    const lb = cdLb[i];
    lb.delete();
    lb.set(xR, cdLvA[i]).text(str_tag_sb);
    lb.color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE);
  }
}
// CISD ที่ราคากลับมาแตะเลเวลแล้ว (ใช้แล้ว) → ลบ · เหลือเฉพาะโซนปัจจุบัน / ยังไม่ถูกใช้
function cdPrune(h: f64, l: f64): void {
  for (let i: i32 = 0; i < N_CD; i++) {
    if (!cdLive[i] || bi <= cdBarA[i] + 1) continue;
    if ((cdDirA[i] == 1 && l <= cdLvA[i]) || (cdDirA[i] == -1 && h >= cdLvA[i])) { cdLn[i].delete(); cdLb[i].delete(); cdLive[i] = false; }
  }
}
const chLive = new StaticArray<bool>(N_CH);
const qtLnLive = new StaticArray<bool>(N_QTL);
const qtLbLive = new StaticArray<bool>(N_QTL);
const qtBxLive = new StaticArray<bool>(N_QTB);
const cBxLive = new StaticArray<bool>(N_CB);
const cWkLive = new StaticArray<bool>(N_CB);
const cLbLive = new StaticArray<bool>(N_CB);
const cOpLive = new StaticArray<bool>(2);
const smLnLive = new StaticArray<bool>(6);
const smLbLive = new StaticArray<bool>(2);
let evLnHead: i32 = 0;
let evLbHead: i32 = 0;
let cdHead: i32 = 0;
let chHead: i32 = 0;

function lnStyle(h: LineHandle, st: i32): void {
  if (st == 1) h.style(LineStyle.Dashed);
  else if (st == 2) h.style(LineStyle.Dotted);
  else h.style(LineStyle.Solid);
}
// สีตามทิศ: 1 = แนวรับ/Buy · -1 = แนวต้าน/Sell · 0 = Sweep · 2 = SMT · 3 = CISD · 4 = ตัวอักษร
function colOf(kind: i32): i32 {
  if (kind == 1) return cS;
  if (kind == -1) return cR;
  if (kind == 2) return cSMT;
  if (kind == 3) return cCD;
  if (kind == 4) return cTx;
  return cSw;
}
// สีของเลเวลตามชนิดหลัก (QM / OCL มีสีของตัวเอง)
function lvCol(base: i32, kind: i32): i32 {
  if (base == T_QM) return cQM;
  if (base == T_OCL) return cOCL;
  return kind == 1 ? cS : cR;
}

// ── เส้นเหตุการณ์ (Sweep · SMT · MSS · Sweep TF ใหญ่): ring · คืน id
const evLnT = new StaticArray<f64>(N_EVL);
// v3: ลบ Sweep / SMT / MSS ที่ผ่านไปแล้ว (เก่ากว่า EV_KEEP) → เหลือเฉพาะที่ใช้วิเคราะห์ Setup ตอนนี้
const EV_KEEP: f64 = 8.0 * 3600.0;
function evPrune(t: f64): void {
  const lim = t - EV_KEEP;
  for (let i: i32 = 0; i < N_EVL; i++) {
    if (evLnLive[i] && evLnT[i] < lim) { evLn[i].delete(); evLnLive[i] = false; }
  }
  for (let i: i32 = 0; i < N_EVB; i++) {
    if (evLbLive[i] && elT[i] < lim) { evLb[i].delete(); evLbLive[i] = false; }
  }
}
function evLine(x1: f64, y1: f64, x2: f64, y2: f64, col: i32, st: i32): i32 {
  const id = evLnHead;
  evLnT[id] = Math.max(x1, x2);
  evLnHead = (evLnHead + 1) % N_EVL;
  const h = evLn[id];
  if (evLnLive[id]) h.delete();
  h.set(x1, y1, x2, y2).color(col).width(lw);
  lnStyle(h, st);
  evLnLive[id] = true;
  return id;
}
const hsLn = mkLines(ID_HS_LN, N_HS);
const hsLb = mkLabels(ID_HS_LB, N_HS);
const hsLive = new StaticArray<bool>(N_HS);
const hsT = new StaticArray<f64>(N_HS);
const hsP = new StaticArray<f64>(N_HS);
const hsB = new StaticArray<i32>(N_HS);
const hsUp = new StaticArray<bool>(N_HS);
const hsMute = new StaticArray<bool>(N_HS);
function hsTrim(): void {
  if (labKeep <= 0) return;
  let n: i32 = 0;
  for (let k: i32 = 1; k <= N_HS; k++) {
    const i = (hsHead - k + N_HS * 2) % N_HS;
    if (!hsLive[i]) continue;
    n++;
    if (n > labKeep && !hsMute[i]) { sb_clear(); hsLb[i].text(str_tag_sb); hsMute[i] = true; }
  }
}
let hsHead: i32 = 0;
function hsText(i: i32): void {
  sb_clear();
  sb_text("SMT");
  if (hasBit(hsB[i], 3)) sb_text(" M30");
  if (hasBit(hsB[i], 1)) { sb_text(" "); sbTfCode(tf1Code); }
  if (hasBit(hsB[i], 2)) { sb_text(" "); sbTfCode(tf2Code); }
  sbFit();
}
function hsMark(t1: f64, p1: f64, t2: f64, p2: f64, s: i32, up: bool): void {
  const tl = Math.max(atr * 0.3, mint);
  for (let k: i32 = 1; k <= 6; k++) {
    const i = (hsHead - k + N_HS * 2) % N_HS;
    if (hsLive[i] && hsUp[i] == up && Math.abs(hsT[i] - t2) <= 3600.0 && Math.abs(hsP[i] - p2) <= tl) {
      hsB[i] = hsB[i] | (1 << s);
      hsText(i);
      hsLb[i].text(str_tag_sb);
      hsMute[i] = false;
      return;
    }
  }
  const i = hsHead;
  hsHead = (hsHead + 1) % N_HS;
  if (hsLive[i]) { hsLn[i].delete(); hsLb[i].delete(); }
  hsT[i] = t2; hsP[i] = p2; hsB[i] = 1 << s; hsUp[i] = up;
  const h = hsLn[i];
  h.set(t1, p1, t2, p2).color(cSMT).width(lw);
  lnStyle(h, 1);
  hsText(i);
  hsLb[i].set(labMid ? (t1 + t2) * 0.5 : t2, labMid ? (p1 + p2) * 0.5 : p2).text(str_tag_sb).color(cSMT).size(txtSz).align(ALIGN_DEFAULT).valign(up ? VALIGN_TOP : VALIGN_BOTTOM);
  hsLive[i] = true;
  hsMute[i] = false;
  hsTrim();
}
const ssLn = mkLines(ID_SS_LN, N_SS);
const ssLb = mkLabels(ID_SS_LB, N_SS);
const ssLive = new StaticArray<bool>(N_SS);
let ssHead: i32 = 0;
// SSMT: แสดงเฉพาะของ Quarter ปัจจุบัน (ระดับละ 1 เส้น) · ขึ้น Quarter ใหม่ = ลบ
const ssQ = new StaticArray<f64>(3);
function ssmtDraw(c: QtC, k: i32, qLen: f64, t: f64): void {
  const key = Math.floor((t + nyOff + 21600.0) / qLen);
  if (key != ssQ[k]) {
    ssQ[k] = key;
    ssLast[k] = NaN;
    if (ssLive[k]) { ssLn[k].delete(); ssLb[k].delete(); ssLive[k] = false; }
  }
  const s = ssmtOf(c);
  if (s == 0 || f64(s) == ssLast[k]) return;
  ssLast[k] = f64(s);
  const q = c.q;
  const lv = s == 1 ? (q > 0 ? c.ql[q - 1] : c.pL) : (q > 0 ? c.qh[q - 1] : c.pH);
  if (isNaN(lv)) return;
  if (ssLive[k]) { ssLn[k].delete(); ssLb[k].delete(); }
  const h = ssLn[k];
  h.set(key * qLen - nyOff - 21600.0, lv, t, lv).color(cSMT).width(lw);
  lnStyle(h, 2);
  sb_clear();
  sb_text("SSMT ");
  sb_text(k == 0 ? "วัน" : k == 1 ? "90m" : "Micro");
  sb_text(s == 1 ? " ▲" : " ▼");
  sbFit();
  const x0 = key * qLen - nyOff - 21600.0;
  ssLb[k].set(labMid ? (x0 + t) * 0.5 : t, lv).text(str_tag_sb).color(cSMT).size(txtSz).align(labMid ? ALIGN_DEFAULT : ALIGN_LEFT).valign(s == 1 ? VALIGN_TOP : VALIGN_BOTTOM);
  ssLive[k] = true;
}
function evLineDel(id: i32): void {
  if (id >= 0 && evLnLive[id]) {
    evLn[id].delete();
    evLnLive[id] = false;
  }
}

// ── ป้ายเหตุการณ์: Sweep / SMT / Sweep TF ใหญ่ ที่จุดเดียวกันรวมเป็นป้ายเดียว (Pine f_smtMark / f_sweepMark / f_hswMark)
const elP = new StaticArray<f64>(N_EVB);
const elT = new StaticArray<f64>(N_EVB);
const elW = new StaticArray<f64>(N_EVB);
const elLx = new StaticArray<f64>(N_EVB);
const elLy = new StaticArray<f64>(N_EVB);
// ตำแหน่งข้อความ: กลางเส้น (labMid) · ไม่มีเส้น = ที่จุด Sweep
function elAnchor(i: i32, x1: f64, y1: f64, x2: f64, y2: f64): void {
  if (!labMid || isNaN(x1) || isNaN(y1)) return;
  elLx[i] = (x1 + x2) * 0.5;
  elLy[i] = (y1 + y2) * 0.5;
}
const elUp = new StaticArray<bool>(N_EVB);
const elKind = new StaticArray<i32>(N_EVB);   // 0 = Sweep/SMT · 1 = MSS
const elSw = new StaticArray<i32>(N_EVB);     // -1 = ไม่มี Sweep TF กราฟ · 0..6 = tag
const elSwSmt = new StaticArray<bool>(N_EVB);
const elHsw = new StaticArray<i32>(N_EVB);    // bit: tf code ของ Sweep TF ใหญ่ (0 M15 · 1 M30 · 2 HTF1 · 3 HTF2)
const elSmt = new StaticArray<i32>(N_EVB);    // bit 0 TF กราฟ · 1 HTF 1 · 2 HTF 2
const elDir = new StaticArray<i32>(N_EVB);    // ทิศของ MSS
let labSep: f64 = 0.0;
let labSepBar: i32 = -1;
// ระยะห่างขั้นต่ำของป้าย (กันป้ายทับกัน) · อิงกรอบราคา 300 แท่งล่าสุด
function getLabSep(): f64 {
  if (labSepBar != bi) {
    const rg = bH.highest(300, 0) - bL.lowest(300, 0);
    labSep = Math.max(atr * 0.6, (isNaN(rg) ? 0.0 : rg) * labPct / 100.0);
    labSepBar = bi;
  }
  return labSep;
}

function hswCode(bit: i32): i32 {
  if (bit == 0) return 15;
  if (bit == 1) return 30;
  if (bit == 2) return tf1Code;
  return tf2Code;
}
function elText(i: i32): void {
  sb_clear();
  if (elKind[i] == 1) { sb_text("MSS"); return; }
  let first = true;
  for (let b: i32 = 3; b >= 0; b--) {
    if (!hasBit(elHsw[i], b)) continue;
    if (labShort) { sb_text(first ? "Sw " : "·"); }
    else { if (!first) sb_text(" · "); sb_text("Sweep "); }
    sbTfCode(hswCode(b));
    first = false;
  }
  if (elSw[i] >= 0) {
    if (!first) sb_text(labShort ? "·" : " · ");
    sb_text(labShort ? "Sw" : "Sweep");
    if (elSw[i] > 0) { sb_text(" "); sbSwTag(elSw[i]); }
    first = false;
  }
  if (elSmt[i] != 0 || elSwSmt[i]) {
    if (!first) sb_text(labShort ? " | " : " · ");
    sb_text("SMT");
    if (hasBit(elSmt[i], 0)) { sb_text(" "); sbTfCode(chartCode()); }
    if (hasBit(elSmt[i], 3)) sb_text(" M30");
    if (hasBit(elSmt[i], 1)) { sb_text(" "); sbTfCode(tf1Code); }
    if (hasBit(elSmt[i], 2)) { sb_text(" "); sbTfCode(tf2Code); }
    if (hasBit(elSmt[i], 4)) sb_text(smt2Mode == 2 ? " DXY" : " EU");
  }
}
function elDraw(i: i32): void {
  elText(i);
  sbFit();
  const h = evLb[i];
  if (evLbLive[i]) h.delete();
  h.set(elLx[i], elLy[i]).text(str_tag_sb);
  let col = cSw;
  if (elKind[i] == 1) col = elDir[i] == 1 ? cS : cR;
  else if (elSmt[i] != 0 || elSwSmt[i]) col = cSMT;
  h.color(col).size(txtSz);
  if (elKind[i] == 1) h.align(ALIGN_RIGHT).valign(VALIGN_BOTTOM);
  else h.align(ALIGN_DEFAULT).valign(elUp[i] ? VALIGN_TOP : VALIGN_BOTTOM);
  evLbLive[i] = true;
  elMute[i] = false;
  evTrim();
}
// ป้าย Sweep/SMT เก่ากว่า labKeep อัน → ลบข้อความ (เส้นยังอยู่) กันป้ายทับกัน
function evTrim(): void {
  if (labKeep <= 0) return;
  let n: i32 = 0;
  for (let k: i32 = 1; k <= N_EVB; k++) {
    const i = (evLbHead - k + N_EVB * 2) % N_EVB;
    if (!evLbLive[i] || elKind[i] != 0) continue;
    n++;
    if (n > labKeep && !elMute[i]) { sb_clear(); evLb[i].text(str_tag_sb); elMute[i] = true; }
  }
}
function elNew(t: f64, p: f64, up: bool, w: f64): i32 {
  const id = evLbHead;
  evLbHead = (evLbHead + 1) % N_EVB;
  elP[id] = p;
  elT[id] = t;
  elLx[id] = t;
  elLy[id] = p;
  elW[id] = w;
  elUp[id] = up;
  elKind[id] = 0;
  elSw[id] = -1;
  elSwSmt[id] = false;
  elHsw[id] = 0;
  elSmt[id] = 0;
  elDir[id] = 0;
  return id;
}
// หาป้าย Sweep/SMT เดิมที่จุดใกล้กัน (ราคาใกล้ + เวลาอยู่ในช่วง) · -1 = ไม่มี
function elFind(t: f64, p: f64, w: f64): i32 {
  const tl = Math.max(getLabSep(), mint);
  const lw8 = f64(chSec) * 8.0;
  for (let k: i32 = 1; k <= 40; k++) {
    const i = (evLbHead - k + N_EVB * 2) % N_EVB;
    if (!evLbLive[i] || elKind[i] != 0) continue;
    if (Math.abs(elP[i] - p) <= tl && Math.abs(elT[i] - t) <= Math.max(w, Math.max(elW[i], lw8))) return i;
  }
  return -1;
}
// SMT: bit 0 TF กราฟ · 1 HTF 1 · 2 HTF 2
function smtMark(t1: f64, p1: f64, t2: f64, p2: f64, bit: i32, up: bool, win: f64, htf: bool): void {
  let i = elFind(t2, p2, win);
  if (i < 0) {
    evLine(t1, p1, t2, p2, cSMT, htf ? 1 : 2);
    i = elNew(t2, p2, up, win);
    elAnchor(i, t1, p1, t2, p2);
  }
  elSmt[i] = elSmt[i] | (1 << bit);
  elDraw(i);
}
function sweepMark(t: f64, p: f64, tag: i32, smt: bool, up: bool, x1: f64 = NaN, y1: f64 = NaN): void {
  const w = f64(chSec) * f64(sLen + 1);
  let i = elFind(t, p, w);
  if (i < 0) { i = elNew(t, p, up, w); elAnchor(i, x1, y1, t, y1); }
  if (elSw[i] < 0) {
    elSw[i] = tag;
    elSwSmt[i] = smt;
  }
  elDraw(i);
}
function hswMark(t: f64, p: f64, bit: i32, up: bool, win: f64, x1: f64 = NaN, y1: f64 = NaN): void {
  let i = elFind(t, p, win);
  if (i < 0) { i = elNew(t, p, up, win); elAnchor(i, x1, y1, t, y1); }
  elHsw[i] = elHsw[i] | (1 << bit);
  elDraw(i);
}
function mssMark(t: f64, p: f64, d: i32): void {
  const i = elNew(t, p, d == 1, 0.0);
  elKind[i] = 1;
  elDir[i] = d;
  elDraw(i);
}

// หาแท่งบนกราฟที่ทำ High/Low จริงภายในแท่ง TF ใหญ่ (เปิดที่ t ยาว ms วินาที) → เวลาแท่งนั้น
function exactT(t: f64, ms: f64, lo: bool, p: f64): f64 {
  let r = t;
  const e = mint / 2.0;
  for (let j: i32 = 0; j < 640; j++) {
    const tj = bT.ago(j);
    if (isNaN(tj) || tj < t) break;
    if (tj < t + ms && (lo ? bL.ago(j) <= p + e : bH.ago(j) >= p - e)) r = tj;
  }
  return r;
}
// เวลาแท่งบนกราฟที่ทำราคาปิด p (แท่งสุดท้ายในช่วงที่ปิดใกล้ p) · ใช้กับเลเวล OCL ของ TF ใหญ่
function exactTC(t: f64, ms: f64, p: f64): f64 {
  let r = t;
  let best: f64 = Infinity;
  for (let j: i32 = 0; j < 640; j++) {
    const tj = bT.ago(j);
    if (isNaN(tj) || tj < t) break;
    if (tj >= t + ms) continue;
    const d = Math.abs(bC.ago(j) - p);
    if (d < best - mint * 0.5) { best = d; r = tj; }
  }
  return r;
}
// เลเวลของ TF ใหญ่: เวลาเริ่มเส้น = แท่งบนกราฟที่ทำราคานั้นจริง (กราฟเล็กกว่า TF นั้น)
function lvT(t: f64, ms: f64, lo: bool, p: f64): f64 {
  if (isNaN(t) || f64(chSec) >= ms) return t;
  return exactT(t, ms, lo, p);
}
// Sweep ของ TF ใหญ่บนกราฟเล็ก: เส้นประจาก swing → แท่งที่ไส้ทะลุ
function hswDraw(a: Agg, bit: i32): void {
  if (!a.on || a.code * 60 <= chSec) return;
  const ms = a.P;
  if (!isNaN(a.swH) && !isNaN(a.swHT)) {
    const x1 = exactT(a.swHT, ms, false, a.swH);
    const x2 = exactT(a.swT, ms, false, a.swWH);
    evLine(x1, a.swH, x2, a.swH, cSw, 1);
    hswMark(x2, a.swWH, bit, false, ms, x1, a.swH);
  }
  if (!isNaN(a.swL) && !isNaN(a.swLT)) {
    const x1 = exactT(a.swLT, ms, true, a.swL);
    const x2 = exactT(a.swT, ms, true, a.swWL);
    evLine(x1, a.swL, x2, a.swL, cSw, 1);
    hswMark(x2, a.swWL, bit, true, ms, x1, a.swL);
  }
}

