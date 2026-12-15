// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 26 · CISD (Change in State of Delivery) · tCISD บน TF กราฟ · qCISD = ขาทำ High/Low ของ Quarter ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 3108–3435) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–25 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// CISD (Change in State of Delivery) · tCISD บน TF กราฟ · qCISD = ขาทำ High/Low ของ Quarter
// ════════════════════════════════════════════════════════════════
class CisdEv {
  bar: i32 = -100000;
  q: bool = false;
  lv: f64 = NaN;
  t0: f64 = NaN;
  t1: f64 = NaN;
  drawn: bool = false;
  kOb: i32 = -1;      // tf code ของ OB ที่แตะ
  kFv: i32 = -1;      // tf code ของ FVG
  kLvI: i32 = 0;      // เลเวล HTF: tfm*1000 + src*100 (+ tag ใน kLvG)
  kLvG: i32 = 0;
  kLq: i32 = 0;       // Liquidity code
}
let cdU = new CisdEv();
let cdD = new CisdEv();
let cdBuR: f64 = NaN;
let cdBuRT: f64 = NaN;
let cdBuX: f64 = NaN;
let cdBeR: f64 = NaN;
let cdBeRT: f64 = NaN;
let cdBeX: f64 = NaN;
let cdDnN: i32 = 0;
let cdDnO: f64 = NaN;
let cdDnT: f64 = NaN;
let cdDnL: f64 = NaN;
let cdUpN: i32 = 0;
let cdUpO: f64 = NaN;
let cdUpT: f64 = NaN;
let cdUpH: f64 = NaN;
let cdDnI: i32 = 0;
let cdUpI: i32 = 0;
let cdBuB: i32 = -1;
let cdBeB: i32 = -1;
let lqUBar: i32 = -100000;
let lqULo: f64 = NaN;
let lqUTag: i32 = 0;
let lqDBar: i32 = -100000;
let lqDHi: f64 = NaN;
let lqDTag: i32 = 0;
// ผล cdKey (global)
let kyOb: i32 = -1;
let kyFv: i32 = -1;
let kyLvI: i32 = 0;
let kyLvG: i32 = 0;
let kyLq: i32 = 0;

function cdKeyAny(ob: i32, fv: i32, lvI: i32, lq: i32): bool {
  return ob >= 0 || fv >= 0 || lvI != 0 || lq != 0;
}
function sbCdKey(ob: i32, fv: i32, lvI: i32, lvG: i32, lq: i32): void {
  let first = true;
  if (ob >= 0) { sb_text("OB "); sbTfCode(ob); first = false; }
  if (fv >= 0) { if (!first) sb_text("+"); sb_text("FVG "); sbTfCode(fv); first = false; }
  if (lvI != 0) { if (!first) sb_text("+"); sbTfm(lvI / 1000, (lvI / 100) % 10); sb_text(" "); sbTags(lvG); first = false; }
  if (lq != 0) { if (!first) sb_text("+"); sbLiq(lq); }
}

// qCISD: จุดสุดของขาเป็น High/Low ของ Quarter ปัจจุบัน (หรือ Quarter ก่อน) และกวาด Quarter ก่อนหน้ามัน
function cdQ(x: f64, lo: bool): bool {
  if (!(qt90Ok || qtDayOk) || isNaN(x)) return false;
  const c = qt90Ok ? qcS : qcD;
  if (!(c.valid && c.q >= 0)) return false;
  const q = c.q;
  const a0 = lo ? c.ql[q] : c.qh[q];
  const a1 = q > 0 ? (lo ? c.ql[q - 1] : c.qh[q - 1]) : (lo ? c.pL : c.pH);
  const a2 = q > 1 ? (lo ? c.ql[q - 2] : c.qh[q - 2]) : q == 1 ? (lo ? c.pL : c.pH) : NaN;
  const m0 = !isNaN(a0) && (lo ? x <= a0 + tol : x >= a0 - tol);
  const m1 = !isNaN(a1) && (lo ? x <= a1 + tol : x >= a1 - tol);
  const s1 = !isNaN(a1) && (lo ? x < a1 - tol : x > a1 + tol);
  const s2 = !isNaN(a2) && (lo ? x < a2 - tol : x > a2 + tol);
  let ok = (m0 && s1) || (m1 && s2);
  if (ok && cdQSs) {
    const sd = lo ? 1 : -1;
    ok = (qt90Ok && ssmtOf(qcS) == sd) || (qtUOk && ssmtOf(qcU) == sd) || (qtDayOk && ssmtOf(qcD) == sd);
  }
  return ok;
}
// FVG ของแท่ง TF ใหญ่ (แท่งที่ปิดแล้ว 24 แท่งล่าสุด) ที่ยังไม่ถูกปิดทะลุ และไส้ x แตะ
function cdFvg(a: Agg, x: f64, lo: bool, dp: f64): bool {
  if (!a.on || isNaN(x)) return false;
  const m = imin(a.C.cnt, 24);
  if (m < 3) return false;
  // j = ลำดับจากเก่า (0) → ใหม่ (m-1) · ago = m-1-j
  for (let j: i32 = 2; j < m; j++) {
    const top = lo ? a.L.ago(m - 1 - j) : a.L.ago(m - 1 - (j - 2));
    const bot = lo ? a.H.ago(m - 1 - (j - 2)) : a.H.ago(m - 1 - j);
    if (top > bot && (lo ? (x <= top + tol && x >= bot - dp) : (x >= bot - tol && x <= top + dp))) {
      let alive = true;
      for (let k: i32 = j + 1; k < m; k++) {
        const cc = a.C.ago(m - 1 - k);
        if (lo ? cc < bot : cc > top) { alive = false; break; }
      }
      if (alive) return true;
    }
  }
  return false;
}
// Liquidity ที่แท่งนี้กวาด (ไส้ทะลุแล้วปิดกลับ) · ตรวจก่อน Engine ลบ swing ที่ถูกกวาด
function cdLiqNow(lo: bool, h: f64, l: f64, c: f64): i32 {
  if (lo) {
    if (useKey && pdhOn && !isNaN(pdl) && l < pdl && c > pdl) return 1;
    if (useKey && asiaOn && !isNaN(aL) && !inAsia && l < aL && c > aL) return 2;
    for (let i: i32 = 0; i < sLn; i++) {
      const ag = bi - sLB[i];
      if (l < sLP[i] && c > sLP[i] && ag - 1 >= sGap && ag <= liqAge) return sLE[i] ? 3 : 4;
    }
  } else {
    if (useKey && pdhOn && !isNaN(pdh) && h > pdh && c < pdh) return 5;
    if (useKey && asiaOn && !isNaN(aH) && !inAsia && h > aH && c < aH) return 6;
    for (let i: i32 = 0; i < sHn; i++) {
      const ag = bi - sHB[i];
      if (h > sHP[i] && c < sHP[i] && ag - 1 >= sGap && ag <= liqAge) return sHE[i] ? 7 : 8;
    }
  }
  return 0;
}
// จุดสำคัญที่ขาของ CISD แตะ / กวาด (x = ไส้สุดของขา · legB = แท่งเริ่มขา) → ky* · คืน true = แตะ
function cdKey(x: f64, lo: bool, legB: i32, h: f64, l: f64, c: f64): bool {
  kyOb = -1; kyFv = -1; kyLvI = 0; kyLvG = 0; kyLq = 0;
  if (isNaN(x)) return false;
  const dp = zoneSw * zAtr;
  if (cdKOB) {
    let bd: f64 = NaN;
    for (let i: i32 = 0; i < zN; i++) {
      if (zSup[i] == lo) continue;
      const hit = lo ? (x <= zTop[i] + tol && x >= zBot[i] - dp) : (x >= zBot[i] - tol && x <= zTop[i] + dp);
      const d = lo ? Math.abs(x - zTop[i]) : Math.abs(x - zBot[i]);
      if (hit && (isNaN(bd) || d < bd)) { bd = d; kyOb = srcCode(zSrc[i]); }
    }
  }
  if (cdKFvg) {
    if (aCB.on && cBCode * 60 > chSec && cdFvg(aCB, x, lo, dp)) kyFv = cBCode;
    else if (aCA.on && cACode * 60 > chSec && cdFvg(aCA, x, lo, dp)) kyFv = cACode;
  }
  if (cdKLvl) {
    let bd: f64 = NaN;
    for (let i: i32 = 0; i < hN; i++) {
      if (hKind[i] != (lo ? 1 : -1)) continue;
      const d = Math.abs(x - hP[i]);
      if (d <= dp + tol && (isNaN(bd) || d < bd)) { bd = d; kyLvI = hTfm[i] * 1000 + hSrc[i] * 100; kyLvG = hTag[i]; }
    }
  }
  if (cdKLiq) {
    if (lo) {
      if (legB >= 0 && lqUBar >= legB && !isNaN(lqULo) && x >= lqULo - tol) kyLq = lqUTag;
      else if (l <= x + tol) kyLq = cdLiqNow(true, h, l, c);
    } else {
      if (legB >= 0 && lqDBar >= legB && !isNaN(lqDHi) && x <= lqDHi + tol) kyLq = lqDTag;
      else if (h >= x - tol) kyLq = cdLiqNow(false, h, l, c);
    }
  }
  return cdKeyAny(kyOb, kyFv, kyLvI, kyLq);
}
// เส้นสีฟ้า: qCISD ทึบ · tCISD ประ · จาก Open แท่งแรกของชุด → แท่งที่ปิดทะลุ
function cdDraw(e: CisdEv): void {
  if (!showCD || e.drawn || isNaN(e.lv) || isNaN(e.t0)) return;
  const keep = imin(cdKeep, N_CD);
  const id = cdHead % keep;
  cdHead = (id + 1) % keep;
  const col = e.q ? cCD : alpha(cCD, 0.8);
  const h = cdLn[id];
  if (cdLive[id]) { h.delete(); cdLb[id].delete(); }
  h.set(e.t0, e.lv, e.t1, e.lv).color(col).width(lw);
  lnStyle(h, e.q ? 0 : 1);
  sb_clear();
  sb_text(e.q ? "qCISD" : "tCISD");
  if (cdKeyAny(e.kOb, e.kFv, e.kLvI, e.kLq)) { sb_text(" · "); sbCdKey(e.kOb, e.kFv, e.kLvI, e.kLvG, e.kLq); }
  sbFit();
  const lb = cdLb[id];
  lb.set(e.t1, e.lv).text(str_tag_sb);
  lb.color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE);
  cdLive[id] = true;
  cdLvA[id] = e.lv;
  cdT0A[id] = e.t0;
  cdQA[id] = e.q;
  cdObA[id] = e.kOb;
  cdFvA[id] = e.kFv;
  cdLvIA[id] = e.kLvI;
  cdLvGA[id] = e.kLvG;
  cdLqA[id] = e.kLq;
  cdDirA[id] = e == cdU ? 1 : -1;
  cdBarA[id] = bi;
  e.drawn = true;
}
function cdSet(e: CisdEv, lv: f64, t0: f64, t1: f64, q: bool): void {
  e.bar = bi;
  e.lv = lv;
  e.t0 = t0;
  e.t1 = t1;
  e.q = q;
  e.kOb = kyOb;
  e.kFv = kyFv;
  e.kLvI = kyLvI;
  e.kLvG = kyLvG;
  e.kLq = kyLq;
  e.drawn = false;
}
// CISD ยึดขา: swing (pivot ตาม Swing length) ก่อนจุดสุดของขา → เลเวล = ราคาเปิดแท่งแรกที่ปิดสวนทางนับจาก swing นั้น
let lgLv: f64 = NaN;
let lgT: f64 = NaN;
let lgX: f64 = NaN;   // จุดสุดของขานับจาก swing
let lgB: i32 = -1;    // bar index ของ swing
function legAnchor(dn: bool): void {
  lgLv = NaN;
  lgT = NaN;
  lgX = NaN;
  lgB = -1;
  const L = imax(sLen, 1);
  const lim = imin(bH.cnt - L - 1, 120);
  let pk: i32 = -1;
  for (let k: i32 = L; k <= lim; k++) {
    const v = dn ? bH.ago(k) : bL.ago(k);
    if (isNaN(v)) break;
    let ok = true;
    for (let j: i32 = 1; j <= L && ok; j++) {
      const a = dn ? bH.ago(k - j) : bL.ago(k - j);
      const b = dn ? bH.ago(k + j) : bL.ago(k + j);
      if (dn ? a > v : a < v) ok = false;
      if (!isNaN(b) && (dn ? b > v : b < v)) ok = false;
    }
    if (ok) { pk = k; break; }
  }
  if (pk < 0) return;
  for (let k: i32 = pk; k >= 0; k--) lgX = dn ? nmin(lgX, bL.ago(k)) : nmax(lgX, bH.ago(k));
  for (let k: i32 = pk; k >= 0; k--) {
    const o = bO.ago(k);
    const c = bC.ago(k);
    if (dn ? c < o : c > o) { lgLv = o; lgT = bT.ago(pk); lgB = bi - pk; return; }
  }
}
// ยืนยัน CISD + สร้างชุดแท่งสวนทาง (แท่งที่ปิดแล้ว)
function cisdStep(o: f64, h: f64, l: f64, c: f64, t: f64): void {
  if (!isNaN(cdBuR)) {
    cdBuX = nmin(cdBuX, l);
    if (c > cdBuR) {
      const hit = cdKey(cdBuX, true, cdBuB, h, l, c);
      if (!cdKeyOn || hit) {
        cdSet(cdU, cdBuR, cdBuRT, t, cdQ(cdBuX, true));
      }
      cdBuR = NaN;
      cdBuX = NaN;
      cdBuB = -1;
    }
  }
  if (!isNaN(cdBeR)) {
    cdBeX = nmax(cdBeX, h);
    if (c < cdBeR) {
      const hit = cdKey(cdBeX, false, cdBeB, h, l, c);
      if (!cdKeyOn || hit) {
        cdSet(cdD, cdBeR, cdBeRT, t, cdQ(cdBeX, false));
      }
      cdBeR = NaN;
      cdBeX = NaN;
      cdBeB = -1;
    }
  }
  // ชุดแท่งต่อเนื่อง (doji ไม่ตัดชุด)
  if (c < o) {
    if (cdDnN == 0) { cdDnO = o; cdDnT = t; cdDnL = l; cdDnI = bi; }
    cdDnN += 1;
    cdDnL = Math.min(cdDnL, l);
    cdUpN = 0;
    // เลเวลยึด swing ล่าสุดของขา (แท่งแดงตอนเด้งกลับในขาเดิม → swing เดิม → เลเวลไม่ย้าย)
    if (cdDnN >= cdMin) {
      legAnchor(true);
      if (!isNaN(lgLv) && lgLv > lgX) { cdBuR = lgLv; cdBuRT = lgT; cdBuX = lgX; cdBuB = lgB; }
      else { cdBuR = cdDnO; cdBuRT = cdDnT; if (isNaN(cdBuX)) cdBuB = cdDnI; cdBuX = nmin(cdBuX, cdDnL); }
    }
  } else if (c > o) {
    if (cdUpN == 0) { cdUpO = o; cdUpT = t; cdUpH = h; cdUpI = bi; }
    cdUpN += 1;
    cdUpH = Math.max(cdUpH, h);
    cdDnN = 0;
    if (cdUpN >= cdMin) {
      legAnchor(false);
      if (!isNaN(lgLv) && lgLv < lgX) { cdBeR = lgLv; cdBeRT = lgT; cdBeX = lgX; cdBeB = lgB; }
      else { cdBeR = cdUpO; cdBeRT = cdUpT; if (isNaN(cdBeX)) cdBeB = cdUpI; cdBeX = nmax(cdBeX, cdUpH); }
    }
  }
}

// ระบายแท่ง OB (TF กราฟ): กรอบโปร่งรอบแท่ง OB (แท่ง [2] ตอนแท่ง 3 ปิดยืนยัน)
function obBarMark(isSup: bool): void {
  if (!obBars || !inDraw) return;
  const t0 = bT.ago(2);
  if (isNaN(t0)) return;
  const id = obbHead;
  obbHead = (obbHead + 1) % N_OBB;
  const b = obbBx[id];
  if (obbLive[id]) b.delete();
  const col = isSup ? obCs : obCd;
  b.set(t0 - iv * 0.15, bH.ago(2), t0 + iv * 0.85, bL.ago(2)).fill(col).opacity(0.28).color(col).border(1.0);
  obbLive[id] = true;
}

// PSP: แท่งเดียวกัน (±1 แท่งรอบจุด Sweep) ทองกับเงินปิดคนละสี
function pspAt(off: i32): bool {
  const o = imin(imax(off, 1), 400);
  for (let k: i32 = o - 1; k <= o + 1; k++) {
    const xo = xO.ago(k);
    const xc = xC.ago(k);
    const go = bO.ago(k);
    const gc = bC.ago(k);
    if (!isNaN(xo) && !isNaN(xc) && !isNaN(go) && gc != go && xc != xo) {
      if ((gc > go) != (xc > xo)) return true;
    }
  }
  return false;
}

// ADR: วันนี้วิ่งครบ ADR_LIM ของค่าเฉลี่ย 5 วันแล้ว และจุดเข้าไปทางเดียวกับที่วิ่งมา → จาง
function adrOut(d: i32, c: f64): bool {
  if (!A1D.on || isNaN(dayHi) || isNaN(dayLo)) return false;
  let sm: f64 = 0.0;
  let n: i32 = 0;
  for (let k: i32 = 0; k < 5; k++) {
    const r = A1D.H.ago(k) - A1D.L.ago(k);
    if (!isNaN(r)) { sm += r; n++; }
  }
  if (n < 3) return false;
  const adr = sm / f64(n);
  if (dayHi - dayLo < ADR_LIM * adr) return false;
  const up = c > (dayHi + dayLo) * 0.5;
  return d == 1 ? up : !up;
}
