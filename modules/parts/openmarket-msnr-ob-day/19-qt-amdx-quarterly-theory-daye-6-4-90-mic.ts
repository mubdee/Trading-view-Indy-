// ═══ MODULE PART: openmarket-msnr-ob-day · 19 · QT / AMDX: Quarterly Theory (Daye) · วัน (6 ชม. × 4) · 90 นาที · Micro 22.5 นาที ═══
// ที่มา: openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts (บรรทัด 1303–1720) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–18 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// QT / AMDX: Quarterly Theory (Daye) · วัน (6 ชม. × 4) · 90 นาที · Micro 22.5 นาที
// ════════════════════════════════════════════════════════════════
class QtC {
  valid: bool = false;
  q: i32 = -1;
  qh: StaticArray<f64> = new StaticArray<f64>(4);
  ql: StaticArray<f64> = new StaticArray<f64>(4);
  qo: StaticArray<f64> = new StaticArray<f64>(4);
  qc: StaticArray<f64> = new StaticArray<f64>(4);
  qp: StaticArray<f64> = new StaticArray<f64>(4);   // ระยะที่ราคาวิ่งไปมา (Efficiency Ratio)
  xh: StaticArray<f64> = new StaticArray<f64>(4);
  xl: StaticArray<f64> = new StaticArray<f64>(4);
  pH: f64 = NaN;
  pL: f64 = NaN;
  pDir: i32 = 0;
  pxH: f64 = NaN;
  pxL: f64 = NaN;
  hist: StaticArray<f64> = new StaticArray<f64>(16);
  hN: i32 = 0;
  hI: i32 = 0;
  e4H: f64 = NaN;
  e4L: f64 = NaN;
  part: bool = false;
  pPart: bool = false;
  constructor() {
    for (let i: i32 = 0; i < 4; i++) {
      this.qh[i] = NaN; this.ql[i] = NaN; this.qo[i] = NaN; this.qc[i] = NaN;
      this.qp[i] = NaN; this.xh[i] = NaN; this.xl[i] = NaN;
    }
  }
  histPush(v: f64): void {
    this.hist[this.hI] = v;
    this.hI = (this.hI + 1) % 16;
    if (this.hN < 16) this.hN += 1;
  }
  histAvg(): f64 {
    let s: f64 = 0.0;
    for (let i: i32 = 0; i < this.hN; i++) s += this.hist[i];
    return this.hN > 0 ? s / f64(this.hN) : NaN;
  }
  // newCyc = เริ่มรอบใหม่ · seg = ช่วงปัจจุบัน 0..3 · early = อยู่ช่วงแรก 25% ของช่วง
  upd(newCyc: bool, seg: i32, early: bool, o: f64, h: f64, l: f64, c: f64, pc: f64, xh: f64, xl: f64): void {
    if (!this.valid && !newCyc) {
      this.valid = true;
      this.part = true;
      this.q = -1;
    }
    if (newCyc) {
      if (this.valid) {
        if (!this.part) {
          for (let i: i32 = 0; i < 4; i++) if (!isNaN(this.qh[i])) this.histPush(this.qh[i] - this.ql[i]);
        }
        this.pH = this.qh[3];
        this.pL = this.ql[3];
        this.pPart = this.part;
        this.pDir = isNaN(this.qc[3]) ? 0 : this.qc[3] >= this.qo[3] ? 1 : -1;
        this.pxH = this.xh[3];
        this.pxL = this.xl[3];
      }
      for (let i: i32 = 0; i < 4; i++) {
        this.qh[i] = NaN; this.ql[i] = NaN; this.qo[i] = NaN; this.qc[i] = NaN;
        this.qp[i] = NaN; this.xh[i] = NaN; this.xl[i] = NaN;
      }
      this.valid = true;
      this.part = false;
      this.q = -1;
      this.e4H = NaN;
      this.e4L = NaN;
    }
    if (this.valid) {
      if (seg != this.q) {
        this.q = seg;
        this.qo[seg] = o;
        this.qh[seg] = h;
        this.ql[seg] = l;
        this.qp[seg] = Math.abs(c - o);
        this.xh[seg] = xh;
        this.xl[seg] = xl;
      } else {
        this.qh[seg] = Math.max(this.qh[seg], h);
        this.ql[seg] = Math.min(this.ql[seg], l);
        const p0 = isNaN(this.qp[seg]) ? 0.0 : this.qp[seg];
        this.qp[seg] = p0 + Math.abs(c - (isNaN(pc) ? o : pc));
        this.xh[seg] = nmax(this.xh[seg], xh);
        this.xl[seg] = nmin(this.xl[seg], xl);
      }
      this.qc[seg] = c;
      if (seg == 3 && early) {
        this.e4H = nmax(this.e4H, h);
        this.e4L = nmin(this.e4L, l);
      }
    }
  }
}

let qcD = new QtC();   // วัน: Q1 Asia · Q2 London · Q3 NY AM · Q4 NY PM
let qcS = new QtC();   // 90 นาที ในเซสชัน
let qcU = new QtC();   // Micro 22.5 นาที ใน 90 นาที

// เกณฑ์ "กรอบแคบ": ค่าเฉลี่ยกรอบของช่วงก่อน ๆ × qtSideM (ประวัติ < 4 ช่วง → ATR H1 สำรอง)
function qtSide(c: QtC, atrLim: f64): f64 {
  return c.hN >= 4 ? c.histAvg() * qtSideM : atrLim;
}

// ── ผลตัดสินแบบรอบ (global แทน tuple) ──
// prof: 0 ไม่มี · 1 AMDX · 2 AAMD · 3 DMDX · 4 XXMD · 5 XAMD · 6 MDAX
// cand: 0 · 1 "AMDX / AAMD" · 2 "MDAX" · 3 "XAMD / XXMD / DMDX" · 4 "AMDX (Q2 กวาด 2 ฝั่ง · ไม่ชัด)" · 5 "XXMD? (Q2 ยังไม่จบ)" · 6 ไม่ชัด (Q1 หลอกแต่ Q2 ไม่วิ่ง) · 7 "MDAX?"
// q1t: 0 ไม่มี · 1 A · 2 X · 3 M · 4 D
const PROF: string[] = ["", "AMDX", "AAMD", "DMDX", "XXMD", "XAMD", "MDAX"];
let eProf: i32 = 0;
let eCand: i32 = 0;
let eQ1t: i32 = 0;
let eXdir: i32 = 0;
let eMQ: i32 = -1;
let eMDir: i32 = 0;
let eDQ: i32 = -1;
let eDDir: i32 = 0;
let eReX = false;
let eEr: f64 = 0.0;
let eSide = false;
let eR1: f64 = 0.0;
let eLim: f64 = NaN;
let eUpX: f64 = NaN;
let eDnX: f64 = NaN;
let eDep: f64 = 0.0;

function profChar(p: i32, i: i32): i32 {
  if (p <= 0 || i < 0 || i > 3) return 0;
  return PROF[p].charCodeAt(i);
}

function qtEval(c: QtC, sideLim: f64): void {
  eProf = 0; eCand = 0; eQ1t = 0; eXdir = 0; eMQ = -1; eMDir = 0; eDQ = -1; eDDir = 0; eReX = false;
  if (!(c.valid && c.q >= 0 && !isNaN(c.qh[0]))) return;
  const h0 = c.qh[0];
  const l0 = c.ql[0];
  const c0 = c.qc[0];
  const o0 = c.qo[0];
  const p0 = c.qp[0];
  const r1 = h0 - l0;
  const wide = isNaN(sideLim) ? NaN : sideLim * 1.25;
  // Efficiency Ratio ของ Q1: ต่ำ = วนไปมา (สะสม) · สูง = วิ่งทางเดียว
  const er0 = !isNaN(p0) && p0 > 0.0 ? Math.abs(c0 - o0) / p0 : 0.0;
  const dep = Math.max(qtSwD * (isNaN(sideLim) ? r1 : sideLim), mint);
  const nar = !isNaN(sideLim) && r1 <= sideLim;
  const side = nar || er0 < qtErA;
  const upX = isNaN(c.pH) ? NaN : h0 - c.pH;
  const dnX = isNaN(c.pL) ? NaN : c.pL - l0;
  // X: ปิดทะลุกรอบเก่า (Q1 ไซด์เวย์ต้องปิดเกินอย่างน้อย dep) · M: ไส้กวาดลึกอย่างน้อย dep แล้วปิดกลับ
  const brkU = !isNaN(c.pH) && c0 > c.pH && (!side || c0 - c.pH >= dep);
  const brkD = !isNaN(c.pL) && c0 < c.pL && (!side || c.pL - c0 >= dep);
  const swU = !isNaN(upX) && upX >= dep && c0 <= c.pH;
  const swD = !isNaN(dnX) && dnX >= dep && c0 >= c.pL;
  const pos = r1 > 0.0 ? (c0 - l0) / r1 : 0.5;
  if (brkU || brkD) { eQ1t = 2; eXdir = brkU ? 1 : -1; }
  else if (swU != swD) { eQ1t = 3; eXdir = swU ? 1 : -1; }
  else if (!side && !isNaN(wide) && r1 > wide && (pos >= 0.75 || pos <= 0.25) && er0 >= qtErT) { eQ1t = 4; eXdir = pos >= 0.75 ? 1 : -1; }
  else eQ1t = 1;
  // Q1 หลอก แต่ Q2 ปิดทะลุต่อไปทางเดียวกับที่กวาด → นับเป็น X
  if (eQ1t == 3 && c.q >= 1 && !isNaN(c.qc[1])) {
    const c1x = c.qc[1];
    if ((eXdir == 1 && c1x > h0) || (eXdir == -1 && c1x < l0)) { eQ1t = 2; eReX = true; }
  }
  eEr = er0; eSide = side; eR1 = r1; eLim = sideLim; eUpX = upX; eDnX = dnX; eDep = dep;
  if (c.q == 0) {
    eCand = eQ1t == 1 ? 1 : eQ1t == 3 ? 2 : 3;
  } else if (!isNaN(c.qh[1])) {
    const h1 = c.qh[1];
    const l1 = c.ql[1];
    const c1 = c.qc[1];
    const q2end = c.q >= 2;
    if (eQ1t == 1) {
      const sU = h1 - h0 >= dep;
      const sD = l0 - l1 >= dep;
      if (sU != sD) { eProf = 1; eMQ = 1; eMDir = sU ? 1 : -1; eDQ = 2; eDDir = -eMDir; }
      else if (sU && sD) eCand = 4;
      else if (q2end) { eProf = 2; eMQ = 2; eDQ = 3; }
      else eCand = 1;
    } else if (eQ1t == 2 || eQ1t == 4) {
      const deep = eXdir == 1 ? (l1 < l0 && c1 > l0) : (h1 > h0 && c1 < h0);
      const ext = eXdir == 1 ? (h1 > h0 && c1 > h0) : (l1 < l0 && c1 < l0);
      if (deep) { eProf = 3; eMQ = 1; eMDir = -eXdir; eDQ = 2; eDDir = eXdir; }
      else if (ext && q2end) { eProf = 4; eMQ = 2; eMDir = -eXdir; eDQ = 3; eDDir = eXdir; }
      else if (q2end) { eProf = 5; eMQ = 2; eDQ = 3; }
      else eCand = ext ? 5 : 3;
    } else {
      const opp = eXdir == 1 ? c1 < l0 : c1 > h0;
      if (opp) { eProf = 6; eMQ = 0; eMDir = eXdir; eDQ = 1; eDDir = -eXdir; }
      else eCand = q2end ? 6 : 7;
    }
    // AAMD / XAMD: ช่วงหลอก = Q3 → ทิศหลอกจากการกวาดกรอบสะสมก่อนหน้า
    if ((eProf == 2 || eProf == 5) && c.q >= 2 && !isNaN(c.qh[2])) {
      const rH = eProf == 2 ? Math.max(h0, h1) : h1;
      const rL = eProf == 2 ? Math.min(l0, l1) : l1;
      const u3 = c.qh[2] > rH;
      const d3 = c.ql[2] < rL;
      if (u3 != d3) { eMDir = u3 ? 1 : -1; eDDir = -eMDir; }
    }
  }
}

// SSMT ช่วงปัจจุบัน: ทองทะลุ High/Low ช่วงก่อน แต่เงินไม่ทะลุของตัวเอง · 1 = ขาขึ้น · -1 = ขาลง
function ssmtOf(c: QtC): i32 {
  if (!(useSMT && c.valid && c.q >= 0)) return 0;
  const q = c.q;
  const gH = c.qh[q];
  const gL = c.ql[q];
  const xH2 = c.xh[q];
  const xL2 = c.xl[q];
  const pgH = q > 0 ? c.qh[q - 1] : c.pH;
  const pgL = q > 0 ? c.ql[q - 1] : c.pL;
  const pxH = q > 0 ? c.xh[q - 1] : c.pxH;
  const pxL = q > 0 ? c.xl[q - 1] : c.pxL;
  const bear = !isNaN(gH) && !isNaN(pgH) && !isNaN(xH2) && !isNaN(pxH) && gH > pgH && xH2 <= pxH;
  const bull = !isNaN(gL) && !isNaN(pgL) && !isNaN(xL2) && !isNaN(pxL) && gL < pgL && xL2 >= pxL;
  return bear && !bull ? -1 : bull && !bear ? 1 : 0;
}

// ── Key Level TF ใหญ่ (MSNR HTF + OB TF ใหญ่) ที่แตะแล้ว ระหว่าง fromP → ext ในทิศ d ──
let ktFound = false;
let ktPrice: f64 = NaN;
let ktIsOb = false;
let ktTf: i32 = 0;     // เลเวล: tf mask (ตำแหน่ง hSrc) · OB: tf code
let ktTag: i32 = 0;
let ktIdx: i32 = -1;
let qtCmp = false;   // ข้อความแบบย่อ (Dashboard แบบย่อ)
function keyTouch(d: i32, fromP: f64, ext: f64): void {
  ktFound = false;
  ktIdx = -1;
  if (d == 0 || isNaN(ext) || isNaN(fromP)) return;
  let bd: f64 = NaN;
  for (let i: i32 = 0; i < hN; i++) {
    if (hKind[i] != -d) continue;
    const p = hP[i];
    const hit = d == 1 ? (p > fromP && p <= ext + tol) : (p < fromP && p >= ext - tol);
    if (hit && (isNaN(bd) || Math.abs(p - fromP) < bd)) {
      bd = Math.abs(p - fromP);
      ktFound = true; ktPrice = p; ktIsOb = false; ktIdx = i; ktTag = hTag[i];
    }
  }
  for (let i: i32 = 0; i < zN; i++) {
    if (zSrc[i] <= 0 || zSup[i] != (d == 1)) continue;
    const e = d == 1 ? zBot[i] : zTop[i];
    const hit = d == 1 ? (e > fromP && e <= ext + tol) : (e < fromP && e >= ext - tol);
    if (hit && (isNaN(bd) || Math.abs(e - fromP) < bd)) {
      bd = Math.abs(e - fromP);
      ktFound = true; ktPrice = e; ktIsOb = true; ktTf = zSrc[i] == 1 ? tf1Code : tf2Code; ktIdx = -1;
    }
  }
}

// ── ข้อความ / ทิศ QT (Pine f_qtText) · คืนทิศที่คาด · wantTx = สร้างข้อความลง sb ──
// bias = Storyline · rP/sP = เป้า (Next R / S) สำหรับ Q4 (ใช้กับ QT Micro)
function qtText(c: QtC, sideLim: f64, bias: i32, wantTx: bool, rP: f64, rIdx: i32, sP: f64, sIdx: i32): i32 {
  qtEval(c, sideLim);
  let out: i32 = 0;
  if (!c.valid || c.q < 0) {
    if (wantTx) sb_text("รอเริ่มรอบใหม่");
  } else if (eProf == 0) {
    if (wantTx) {
      if (eCand == 6) {
        sbQ1s();
        sb_text(" · ไม่ชัด → ข้ามรอบนี้ (Q1 หลอกแต่ Q2 ไม่วิ่ง)");
      } else {
        if (c.q == 0) sb_text("กำลัง ");
        sbQ1s();
        if (c.q == 0) sb_text("?");
        sb_text(" · ลุ้น ");
        sbCand(eCand);
      }
    }
  } else {
    const mQ = eMQ;
    const mDir = eMDir;
    const dQ = eDQ;
    const dDir = eDDir;
    // สถานะช่วง D: ผิดคาด / ตามคาด / กำลังไป
    let aHx: f64 = NaN;
    let aLx: f64 = NaN;
    if (mQ >= 0 && mQ < c.q) {
      for (let i: i32 = mQ + 1; i <= c.q; i++) { aHx = nmax(aHx, c.qh[i]); aLx = nmin(aLx, c.ql[i]); }
    }
    let rfH = c.pH;
    let rfL = c.pL;
    if (mQ > 0) {
      rfH = c.qh[0];
      rfL = c.ql[0];
      for (let i: i32 = 0; i < mQ; i++) { rfH = Math.max(rfH, c.qh[i]); rfL = Math.min(rfL, c.ql[i]); }
    }
    const mx = mQ >= 0 ? (mDir == 1 ? c.qh[mQ] : c.ql[mQ]) : NaN;
    const tOp = c.qo[1];
    const fail = dDir != 0 && mDir != 0 && !isNaN(aHx) && (mDir == 1 ? aHx > mx : aLx < mx);
    const done = dDir != 0 && !isNaN(aHx) && (dDir == 1 ? aHx > rfH : aLx < rfL);
    const cl = bC.ago(0);
    const go = dDir != 0 && !isNaN(tOp) && (dDir == 1 ? cl > tOp : cl < tOp);
    const eff = fail ? -dDir : dDir;
    // กฎ Q4: แตะ Key Level TF ใหญ่ระหว่าง D ถึงต้น Q4 → กลับตัว · ยังไม่แตะ → วิ่งต่อไปหาเป้า
    let q4: i32 = 0;      // 0 ไม่มี · 1 คาดกลับตัว · 2 คาดวิ่งต่อ / วิ่งจริง
    let q4d = eff;
    let xQ4 = false;
    let ktF = false;
    let ktP: f64 = NaN;
    let ktO = false;
    let ktT: i32 = 0;
    let ktG: i32 = 0;
    let ktI: i32 = -1;
    if (c.q == 3 && eff != 0) {
      let ext = eff == 1 ? c.e4H : c.e4L;
      const ds = imax(dQ, 0);
      if (ds <= 2) {
        for (let i: i32 = ds; i <= 2; i++) {
          if (!isNaN(c.qh[i])) ext = isNaN(ext) ? (eff == 1 ? c.qh[i] : c.ql[i]) : eff == 1 ? Math.max(ext, c.qh[i]) : Math.min(ext, c.ql[i]);
        }
      }
      keyTouch(eff, c.qo[imax(dQ, 0)], ext);
      ktF = ktFound; ktP = ktPrice; ktO = ktIsOb; ktT = ktTf; ktG = ktTag; ktI = ktIdx;
      xQ4 = profChar(eProf, 3) == 88; // 'X'
      if (ktF) { q4 = 1; q4d = xQ4 ? -eff : eff; }
      else q4 = 2;
    }
    if (wantTx) {
      sb_text(PROF[eProf]);
      sb_text(" · ");
      for (let i: i32 = 0; i <= c.q; i++) {
        if (qtCmp && i != c.q) continue;
        if (qtCmp) { sb_text("Q"); sb_int(i64(i + 1)); sb_text(" "); }
        else if (i > 0) sb_text(" → ");
        const ch = profChar(eProf, i);
        if (i == mQ) {
          sb_text("M ");
          if (mDir == 0) sb_text(i < c.q ? "ไม่ชัด" : "รอหลอก");
          else { sbArw(mDir); sb_text("หลอก"); }
        } else if (i == dQ) {
          sb_text("D ");
          if (dDir == 0) sb_text(mQ >= 0 && c.q > mQ ? "ไม่ชัด → ข้ามรอบนี้" : "รอทิศ");
          else if (fail) { sbArw(dDir); sb_text(" ผิดคาด ✗ → Inversion "); sbArw(eff); }
          else if (done) { sbArw(dDir); sb_text(" ตามคาด ✓"); }
          else if (go) { sbArw(dDir); sb_text(" กำลังไป"); }
          else { sbArw(dDir); sb_text(" (ยังไม่ไป)"); }
        } else if (ch == 65) {
          sb_text("A ↔");
        } else if (i == 3 && ch == 88) {
          sb_text("X");
        } else {
          sb_char(ch);
          sb_text(" ");
          sbArw(eXdir);
        }
      }
      if (c.q < 3 && !qtCmp) {
        const nq = c.q + 1;
        if (nq == mQ) { sb_text(" → คาด Q"); sb_int(i64(nq + 1)); sb_text(" หลอก"); }
        else if (nq == dQ) { sb_text(" → คาด D "); if (dDir == 0) sb_text("รอทิศ"); else sbArw(dDir); }
        else if (profChar(eProf, nq) == 88) sb_text(" → Q4 ต่อ/กลับ");
        else sb_text(" → คาด A ↔");
      }
      if (qtCmp && q4 == 1) sb_text(" · Q4 กลับตัว");
      else if (qtCmp && q4 == 2) sb_text(xQ4 ? " · Q4 ต่อ" : " · Q4 วิ่งจริง");
      else if (qtCmp) {
        if (eff != 0 && !fail && !isNaN(tOp) && c.q <= dQ) { sb_text(eff == -1 ? " · SELL เหนือ TO " : " · BUY ใต้ TO "); sbPrice(tOp); }
      }
      else if (q4 == 1) {
        sb_text(" · Q4 คาดกลับตัว (แตะ ");
        sbPrice(ktP);
        sb_text(" ");
        if (ktO) { sbTfCode(ktT); sb_text(" OB"); }
        else if (ktI >= 0) { sbLvTf(ktI); sb_text(" "); sbTags(ktG); }
        sb_text(" แล้ว)");
      } else if (q4 == 2) {
        sb_text(xQ4 ? " · Q4 คาดวิ่งต่อ" : " · Q4 วิ่งจริง");
        const tp = eff == 1 ? rP : sP;
        const ti = eff == 1 ? rIdx : sIdx;
        if (!isNaN(tp)) {
          sb_text(" → เป้า ");
          sbPrice(tp);
          if (ti >= 0) { sb_text(" "); sbLvTf(ti); sb_text(" "); sbTags(hTag[ti]); }
        }
      } else if (eff != 0 && !fail && !isNaN(tOp) && c.q <= dQ) {
        sb_text(eff == -1 ? " · หา SELL เหนือ TO " : " · หา BUY ใต้ TO ");
        sbPrice(tOp);
      }
    }
    out = c.q == 3 ? q4d : eff;
    if (wantTx && !qtCmp && out != 0 && bias != 0) {
      if (bias == out) { sb_text(" · ตรง "); sbTfCode(styTfCode); sb_text(" ✓"); }
      else { sb_text(" · สวน "); sbTfCode(styTfCode); sb_text(" ⚠"); }
    }
  }
  if (wantTx) {
    const s = ssmtOf(c);
    if (s != 0) sb_text(s == 1 ? " · SSMT ▲" : " · SSMT ▼");
  }
  return out;
}

// เหตุผลที่ตัดสิน Q1 (tooltip ของแถว QT) · ต้องเรียก qtEval ก่อน
function sbQtDbg(): void {
  if (eQ1t == 0) { sb_text("ข้อมูลยังไม่พอ"); return; }
  sb_text("Q1 ");
  sbQ1Ch(eQ1t);
  if (eReX) sb_text(" (กวาดแล้ว Q2 วิ่งต่อ → นับเป็น X)");
  sb_text(" · ER ");
  sb_f64(eEr, 2);
  if (eSide) sb_text(" ไซด์เวย์");
  sb_text(" · กรอบ ");
  sbPrice(eR1);
  sb_text(" / แคบ ≤ ");
  sbPrice(eLim);
  sb_text(" · ไส้เกินกรอบเก่า ↑");
  sbPrice(isNaN(eUpX) ? 0.0 : eUpX);
  sb_text(" ↓");
  sbPrice(isNaN(eDnX) ? 0.0 : eDnX);
  sb_text(" (นับกวาด ≥ ");
  sbPrice(eDep);
  sb_text(")");
}

