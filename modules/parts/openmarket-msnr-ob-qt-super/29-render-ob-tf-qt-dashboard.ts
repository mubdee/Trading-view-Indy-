// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 29 · Render (แท่งล่าสุด): เลเวล · OB · แท่งเทียน TF ใหญ่ · QT · Dashboard ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 4092–4677) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–28 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// Render (แท่งล่าสุด): เลเวล · OB · แท่งเทียน TF ใหญ่ · QT · Dashboard
// ════════════════════════════════════════════════════════════════
// คอลัมน์ป้ายขอบขวา: เก็บก่อน แล้วจัดไม่ให้ทับกันก่อนวาด
const COL_CAP: i32 = 140;
const colY = new StaticArray<f64>(COL_CAP);
const colNY = new StaticArray<f64>(COL_CAP);
const colTy = new StaticArray<i32>(COL_CAP);   // 1 HTF · 2 LTF · 3 OB · 4 QT
const colIx = new StaticArray<i32>(COL_CAP);
const colOrd = new StaticArray<i32>(COL_CAP);
const colHide = new StaticArray<bool>(COL_CAP);
let colN: i32 = 0;
function colAdd(ty: i32, ix: i32, y: f64): void {
  if (colN >= COL_CAP || isNaN(y)) return;
  colTy[colN] = ty;
  colIx[colN] = ix;
  colY[colN] = y;
  colNY[colN] = y;
  colHide[colN] = false;
  colN += 1;
}
// เรียงตามราคา → ป้ายที่ห่างกันไม่ถึง labSep ดันขึ้น → กลุ่มที่ติดกันเลื่อนลงให้กึ่งกลางตรงเส้นจริง
function colArrange(sep: f64): void {
  for (let i: i32 = 0; i < colN; i++) colOrd[i] = i;
  for (let i: i32 = 1; i < colN; i++) {
    const v = colOrd[i];
    let j = i - 1;
    while (j >= 0 && colY[colOrd[j]] > colY[v]) { colOrd[j + 1] = colOrd[j]; j--; }
    colOrd[j + 1] = v;
  }
  let prev: f64 = NaN;
  let prevTy: i32 = 0;
  let prevIx: i32 = -1;
  for (let k: i32 = 0; k < colN; k++) {
    const i = colOrd[k];
    const y = colY[i];
    // โซน OB ซ้อนกัน (TF เดียวกัน ฝั่งเดียวกัน) → แสดงป้ายเดียว
    if (!isNaN(prev) && colTy[i] == 3 && prevTy == 3 && prevIx >= 0 && zSrc[colIx[i]] == zSrc[prevIx] && zSup[colIx[i]] == zSup[prevIx] && y < prev + sep) {
      colHide[i] = true;
      continue;
    }
    const y2 = isNaN(prev) ? y : Math.max(y, prev + sep);
    colNY[i] = y2;
    prev = y2;
    prevTy = colTy[i];
    prevIx = colTy[i] == 3 ? colIx[i] : -1;
  }
  let a: i32 = 0;
  let pE: f64 = NaN;
  while (a < colN) {
    // ข้ามที่ซ่อน
    while (a < colN && colHide[colOrd[a]]) a++;
    if (a >= colN) break;
    let b = a;
    let nb = a + 1;
    while (true) {
      while (nb < colN && colHide[colOrd[nb]]) nb++;
      if (nb >= colN) break;
      if (colNY[colOrd[nb]] - colNY[colOrd[b]] <= sep * 1.001) { b = nb; nb = nb + 1; }
      else break;
    }
    let dy: f64 = 0.0;
    let cnt: i32 = 0;
    for (let k: i32 = a; k <= b; k++) {
      const i = colOrd[k];
      if (colHide[i]) continue;
      dy += colNY[i] - colY[i];
      cnt++;
    }
    let sh = Math.max(cnt > 0 ? dy / f64(cnt) : 0.0, 0.0);
    if (!isNaN(pE)) sh = Math.max(Math.min(sh, colNY[colOrd[a]] - (pE + sep)), 0.0);
    for (let k: i32 = a; k <= b; k++) {
      const i = colOrd[k];
      if (colHide[i]) continue;
      colNY[i] = colNY[i] - sh;
      pE = colNY[i];
    }
    a = b + 1;
  }
}

// ผลของ Render ที่ Dashboard ใช้
let nR: f64 = NaN;
let nRi: i32 = -1;
let nS: f64 = NaN;
let nSi: i32 = -1;
const vpP = new StaticArray<f64>(N_LVH);
const vpK = new StaticArray<i32>(N_LVH);
let vpN: i32 = 0;
const lhShow = new StaticArray<bool>(LH_CAP);
const lhAct = new StaticArray<bool>(LH_CAP);
const lhConf = new StaticArray<i32>(LH_CAP);
const llShow = new StaticArray<bool>(LV_CAP);
const llKeep = new StaticArray<bool>(LV_CAP);
const zShow = new StaticArray<bool>(ZN_CAP);
let lblMax: i32 = 6;

function tagLen(m: i32): i32 {
  let n: i32 = 0;
  let k: i32 = 0;
  if ((m & T_A) != 0) { n += 1; k++; }
  if ((m & T_V) != 0) { n += 1; k++; }
  if ((m & T_RBS) != 0) { n += 3; k++; }
  if ((m & T_SBR) != 0) { n += 3; k++; }
  if ((m & T_QM) != 0) { n += 2; k++; }
  if ((m & T_OCL) != 0) { n += 3; k++; }
  return n + imax(k - 1, 0);
}

function drawLevels(t: f64, c: f64, xR: f64): void {
  nR = NaN; nRi = -1; nS = NaN; nSi = -1;
  vpN = 0;
  const actOn = ss >= 1 && ss <= 3 && zKind == 0;
  for (let i: i32 = 0; i < hN; i++) {
    lhShow[i] = false;
    lhAct[i] = false;
    const up = hP[i] >= c;
    const ok = hFresh[i] || !freshOnly;
    let rank: i32 = 0;
    if (ok) {
      const d = Math.abs(hP[i] - c);
      for (let j: i32 = 0; j < hN; j++) {
        if (j == i) continue;
        if ((hFresh[j] || !freshOnly) && (hP[j] >= c) == up && Math.abs(hP[j] - c) < d) rank++;
      }
    }
    if (hFresh[i] && up && hKind[i] == -1 && (isNaN(nR) || hP[i] < nR)) { nR = hP[i]; nRi = i; }
    if (hFresh[i] && !up && hKind[i] == 1 && (isNaN(nS) || hP[i] > nS)) { nS = hP[i]; nSi = i; }
    // โซนที่กำลังรอ Sweep / MSS แสดงเสมอ (แม้เลเวลถูกแตะแล้ว)
    const act = actOn && Math.abs(hP[i] - zP) <= mint;
    if (((ok && rank < showN) || act) && vpN < N_LVH) {
      lhShow[i] = true;
      lhAct[i] = act;
      lhConf[i] = confOf(hKind[i], hP[i]);
      vpP[vpN] = hP[i];
      vpK[vpN] = hKind[i];
      vpN++;
    }
  }
  // LTF: แสดงเฉพาะที่ไม่ทับเส้น HTF และอยู่ในโซนรอบเลเวล HTF
  const ct = Math.max(atr * confA, mint);
  for (let i: i32 = 0; i < lvL.n; i++) {
    const ok = lvL.fresh[i] || !freshOnly;
    let merged = false;
    let near = !ltfNear;
    for (let k: i32 = 0; k < vpN; k++) {
      const d = Math.abs(lvL.p[i] - vpP[k]);
      if (vpK[k] == lvL.kind[i] && d <= ct) merged = true;
      if (d <= ZONE_A * atr) near = true;
    }
    llShow[i] = ok && !merged && near;
  }
  // จำกัดเส้น TF กราฟ: ใกล้ราคาที่สุด ltf_show_n เส้นต่อฝั่ง (กันเส้นรก)
  for (let i: i32 = 0; i < lvL.n; i++) llKeep[i] = false;
  for (let i: i32 = 0; i < lvL.n; i++) {
    if (!llShow[i]) continue;
    const up = lvL.p[i] >= c;
    const d = Math.abs(lvL.p[i] - c);
    let rank: i32 = 0;
    for (let j: i32 = 0; j < lvL.n; j++) {
      if (j == i || !llShow[j] || (lvL.p[j] >= c) != up) continue;
      const dj = Math.abs(lvL.p[j] - c);
      if (dj < d || (dj == d && j < i)) rank++;
    }
    llKeep[i] = rank < ltfShowN;
  }
  for (let i: i32 = 0; i < lvL.n; i++) llShow[i] = llKeep[i];
  // เส้น
  let n: i32 = 0;
  for (let i: i32 = 0; i < hN && n < N_LVH; i++) {
    if (!lhShow[i]) continue;
    const col = lvCol(hBase[i], hKind[i]);
    const cc = hFresh[i] ? col : alpha(col, 0.5);
    const h = lvhLn[n];
    if (lvhLive[n]) { h.delete(); lvhLb[n].delete(); }
    h.set(hT0[i], hP[i], xR, hP[i]).color(cc).width(lw);
    lnStyle(h, hFresh[i] ? 0 : 2);
    lvhLive[n] = true;
    colAdd(1, i, hP[i]);
    let ln = (hTfm[i] == 3 ? 5 : 2) + 1 + tagLen(hTag[i]);
    if (lhConf[i] != 0) ln += 4 + tagLen(lhConf[i]);
    if (lhAct[i]) ln += 7;
    lblMax = imax(lblMax, ln);
    n++;
  }
  for (let i: i32 = n; i < N_LVH; i++) if (lvhLive[i]) { lvhLn[i].delete(); lvhLb[i].delete(); lvhLive[i] = false; }
  let m: i32 = 0;
  for (let i: i32 = 0; i < lvL.n && m < N_LVL; i++) {
    if (!llShow[i]) continue;
    const col = lvCol(lvL.base[i], lvL.kind[i]);
    const cc = lvL.fresh[i] ? col : alpha(col, 0.5);
    const h = lvlLn[m];
    if (lvlLive[m]) { h.delete(); lvlLb[m].delete(); }
    h.set(lvL.t0[i], lvL.p[i], xR, lvL.p[i]).color(cc).width(lw);
    lnStyle(h, lvL.fresh[i] ? 0 : 2);
    lvlLive[m] = true;
    colAdd(2, i, lvL.p[i]);
    lblMax = imax(lblMax, tagLen(lvL.tags[i]));
    m++;
  }
  for (let i: i32 = m; i < N_LVL; i++) if (lvlLive[i]) { lvlLn[i].delete(); lvlLb[i].delete(); lvlLive[i] = false; }
}

function obColor(i: i32): i32 {
  if (zMit[i]) return obMitC;
  if (zSrc[i] > 0) return zSup[i] ? obHs : obHd;
  return zSup[i] ? obCs : obCd;
}
function obTfShow(i: i32): bool {
  return obShowTf == 0 || (obShowTf == 1 && zSrc[i] == 0) || (obShowTf == 2 && zSrc[i] > 0);
}
// ซ่อนบนกราฟ (Engine ยังใช้): โซน TF ใหญ่ที่ Mitigated แล้ว
function obHidden(i: i32): bool { return zSrc[i] > 0 && zMit[i]; }
function obDist(i: i32, c: f64): f64 { return c > zTop[i] ? c - zTop[i] : c < zBot[i] ? zBot[i] - c : 0.0; }

function drawOB(t: f64, c: f64): void {
  let n: i32 = 0;
  if (obOn) {
    const right = t + f64(obExt) * iv;
    for (let i: i32 = 0; i < zN; i++) {
      zShow[i] = false;
      if (!obTfShow(i) || obHidden(i)) continue;
      if (obNearN > 0) {
        const d = obDist(i, c);
        let rank: i32 = 0;
        for (let j: i32 = 0; j < zN; j++) {
          if (j == i || zSup[j] != zSup[i] || !obTfShow(j) || obHidden(j)) continue;
          if (obDist(j, c) < d) rank++;
        }
        if (rank >= obNearN) continue;
      }
      if (n >= N_OB) break;
      zShow[i] = true;
      const bx = obBx[n];
      if (obLive[n]) { bx.delete(); obLb[n].delete(); }
      const col = obColor(i);
      bx.set(zT1[i], zTop[i], right, zBot[i]).fill(col).opacity(obOp).color(col).border(0.0);
      obLive[n] = true;
      if (obShowLbl) { colAdd(3, i, zSup[i] ? zBot[i] : zTop[i]); lblMax = imax(lblMax, 13); }
      n++;
    }
  }
  for (let i: i32 = n; i < N_OB; i++) if (obLive[i]) { obBx[i].delete(); obLb[i].delete(); obLive[i] = false; }
}

// เส้น TDO · TO 90m · Q1 H/L · TO Micro
const qlP = new StaticArray<f64>(N_QTL);
const qlT = new StaticArray<f64>(N_QTL);
const qlK = new StaticArray<i32>(N_QTL);   // 0 TDO · 1 TO 90m · 2 Q1 H · 3 Q1 L · 4 TO Micro
let qlN: i32 = 0;
function qlAdd(p: f64, t0: f64, k: i32): void {
  if (isNaN(p) || isNaN(t0) || qlN >= N_QTL) return;
  qlP[qlN] = p;
  qlT[qlN] = t0;
  qlK[qlN] = k;
  qlN++;
}
function drawQtLines(t: f64): void {
  qlN = 0;
  if (qtLines) {
    if (qtDayOk) qlAdd(qdTO, qdTOT, 0);
    if (qt90Ok) {
      qlAdd(qsTO, qsTOT, 1);
      if (qtMQ > 0) { qlAdd(qsH, qsHT, 2); qlAdd(qsL, qsLT, 3); }
    }
    if (qtUOk && qtUQ >= 1) qlAdd(quTO, quTOT, 4);
  }
  const x2 = t + f64(offs) * iv;
  for (let i: i32 = 0; i < N_QTL; i++) {
    if (i >= qlN) {
      if (qtLnLive[i]) { qtLn[i].delete(); qtLnLive[i] = false; }
      if (qtLbLive[i]) { qtLb[i].delete(); qtLbLive[i] = false; }
      continue;
    }
    const k = qlK[i];
    const col = k == 2 ? alpha(cR, 0.7) : k == 3 ? alpha(cS, 0.7) : k == 4 ? alpha(cTx, 0.45) : alpha(cTx, 0.65);
    const h = qtLn[i];
    if (qtLnLive[i]) h.delete();
    h.set(qlT[i], qlP[i], x2, qlP[i]).color(col).width(1);
    lnStyle(h, k == 0 ? 1 : 2);
    qtLnLive[i] = true;
    colAdd(4, i, qlP[i]);
    lblMax = imax(lblMax, k == 2 || k == 3 ? 10 : 8);
  }
}
function qlText(i: i32): void {
  const k = qlK[i];
  if (k == 0) sb_text("TDO");
  else if (k == 1) sb_text("TO 90m");
  else if (k == 2) { sb_text("Q1 H"); if (qsMH) sb_text(" ✓กวาด"); }
  else if (k == 3) { sb_text("Q1 L"); if (qsML) sb_text(" ✓กวาด"); }
  else sb_text("TO Micro");
}
function qlCol(i: i32): i32 {
  const k = qlK[i];
  return k == 2 ? alpha(cR, 0.7) : k == 3 ? alpha(cS, 0.7) : k == 4 ? alpha(cTx, 0.45) : alpha(cTx, 0.65);
}

// วาดป้ายคอลัมน์ขวา (หลังจัดตำแหน่ง)
function drawColumn(xT: f64): void {
  colArrange(getLabSep());
  for (let k: i32 = 0; k < colN; k++) {
    const ty = colTy[k];
    const i = colIx[k];
    const y = colNY[k];
    let lb: LabelHandle = lvhLb[0];
    let col: i32 = cTx;
    sb_clear();
    if (ty == 1) {
      // หา slot ของเส้น HTF นี้ (ลำดับเดียวกับตอนวาดเส้น)
      let slot: i32 = 0;
      for (let j: i32 = 0; j < i; j++) if (lhShow[j]) slot++;
      if (slot >= N_LVH) continue;
      lb = lvhLb[slot];
      const c0 = lvCol(hBase[i], hKind[i]);
      col = hFresh[i] ? c0 : alpha(c0, 0.5);
      sbLvTf(i);
      sb_text(" ");
      sbTags(hTag[i]);
      if (lhConf[i] != 0) { sb_text("  ✦ "); sbTags(lhConf[i]); }
      if (lhAct[i]) sb_text("  ◎ โซน");
    } else if (ty == 2) {
      let slot: i32 = 0;
      for (let j: i32 = 0; j < i; j++) if (llShow[j]) slot++;
      if (slot >= N_LVL) continue;
      lb = lvlLb[slot];
      const c0 = lvCol(lvL.base[i], lvL.kind[i]);
      col = lvL.fresh[i] ? c0 : alpha(c0, 0.5);
      sbTags(lvL.tags[i]);
    } else if (ty == 3) {
      let slot: i32 = 0;
      for (let j: i32 = 0; j < i; j++) if (zShow[j]) slot++;
      if (slot >= N_OB) continue;
      lb = obLb[slot];
      if (colHide[k]) continue;
      col = zSup[i] ? cR : cS;
      sbTfCode(srcCode(zSrc[i]));
      sb_text(zSup[i] ? " Supply OB" : " Demand OB");
    } else {
      lb = qtLb[i];
      col = qlCol(i);
      qlText(i);
      if (qtLbLive[i]) lb.delete();
      qtLbLive[i] = true;
    }
    sbFit();
    lb.set(xT, y).text(str_tag_sb);
    lb.color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE);
  }
}

// ── แท่งเทียน TF ใหญ่ทางขวา · คืนตำแหน่ง x ถัดไป (หน่วยแท่ง) · ระดับหัวกลุ่ม → cdYH
let cdYH: f64 = NaN;
let cbN: i32 = 0;
let cwN: i32 = 0;
let clN: i32 = 0;
let coN: i32 = 0;
function drawCandles(a: Agg, nShow: i32, x0: i32, t: f64, yMin: f64): i32 {
  let x = x0;
  cdYH = yMin;
  if (!a.on || nShow <= 0 || a.code * 60 <= chSec) return x;
  const k = a.C.cnt + 1; // ปิดแล้ว + แท่งที่กำลังเดิน
  const cnt = imin(nShow, k);
  let top: f64 = NaN;
  for (let r: i32 = cnt - 1; r >= 0; r--) {
    // r = 0 แท่งที่กำลังเดิน · r ≥ 1 แท่งที่ปิดแล้ว ago(r-1)
    const o = r == 0 ? a.co : a.O.ago(r - 1);
    const h = r == 0 ? a.ch : a.H.ago(r - 1);
    const l = r == 0 ? a.cl : a.L.ago(r - 1);
    const c = r == 0 ? a.cc : a.C.ago(r - 1);
    if (isNaN(o)) continue;
    const col = c >= o ? cS : cR;
    const xl = t + f64(x) * iv;
    const xr = t + f64(x + C_W - 1) * iv;
    const xc = t + f64(x + (C_W - 1) / 2) * iv;
    if (cwN < N_CB) {
      const w = cWk[cwN];
      if (cWkLive[cwN]) w.delete();
      w.set(xc, h, xc, l).color(col).width(1);
      cWkLive[cwN] = true;
      cwN++;
    }
    if (cbN < N_CB) {
      const b = cBx[cbN];
      if (cBxLive[cbN]) b.delete();
      b.set(xl, Math.max(o, c), xr, Math.min(o, c)).fill(col).opacity(1.0).color(col).border(1.0);
      cBxLive[cbN] = true;
      cbN++;
    }
    // Sweep บนแท่ง TF ใหญ่ (ไส้เลยแท่งก่อนแล้วปิดกลับ)
    if (cSwp) {
      const hp = a.H.ago(r);
      const lp = a.L.ago(r);
      if (!isNaN(hp) && h > hp && c < hp && clN < N_CB) {
        const lb = cLb[clN];
        if (cLbLive[clN]) lb.delete();
        sb_clear(); sb_text("S");
        lb.set(xc, h).text(str_tag_sb);
        lb.color(cR).size(txtSz).align(ALIGN_DEFAULT).valign(VALIGN_BOTTOM);
        cLbLive[clN] = true;
        clN++;
      }
      if (!isNaN(lp) && l < lp && c > lp && clN < N_CB) {
        const lb = cLb[clN];
        if (cLbLive[clN]) lb.delete();
        sb_clear(); sb_text("S");
        lb.set(xc, l).text(str_tag_sb);
        lb.color(cS).size(txtSz).align(ALIGN_DEFAULT).valign(VALIGN_TOP);
        cLbLive[clN] = true;
        clN++;
      }
    }
    top = nmax(top, h);
    x += C_W + 1;
  }
  // หัวกลุ่ม: ชื่อ TF + เวลาที่เหลือ
  if (!isNaN(top) && clN < N_CB) {
    const yH = isNaN(yMin) ? top + atr : Math.max(top + atr, yMin + getLabSep());
    cdYH = yH;
    const lb = cLb[clN];
    if (cLbLive[clN]) lb.delete();
    sb_clear();
    sbTfCode(a.code);
    if (cTime) {
      const rem = a.endTime(nyOff) - nowT;
      if (rem > 0.0) {
        sb_text("  ");
        if (rem >= 3600.0) { sb_int(i64(Math.floor(rem / 3600.0))); sb_text("h"); }
        sb_int(i64(Math.floor((rem % 3600.0) / 60.0)));
        sb_text("m");
      }
    }
    lb.set(t + f64(x0) * iv, yH).text(str_tag_sb);
    lb.color(alpha(cTx, 0.7)).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_BOTTOM);
    cLbLive[clN] = true;
    clN++;
  }
  // เส้น Open ของแท่ง TF ใหญ่ปัจจุบัน
  if (cOpen && coN < 2 && !isNaN(a.co)) {
    const ol = cOp[coN];
    if (cOpLive[coN]) ol.delete();
    ol.set(a.ct, a.co, t + f64(x - 1) * iv, a.co).color(alpha(cTx, 0.4)).width(1);
    lnStyle(ol, 2);
    cOpLive[coN] = true;
    coN++;
  }
  return x + 3;
}

// ── แถบ Quarter ใต้กราฟ (90 นาที + วัน + Micro) ──
function drawQtBand(t: f64, c: f64): void {
  let n: i32 = 0;
  if (qtShow && qtDayOk) {
    const nbq = imin(imin(bi, i32(f64(qtDays) * 86400.0 / f64(imax(chSec, 1)))), 480);
    // ช่วงราคาอิงจำนวนแท่งที่มักเห็นบนจอ (150-300 แท่งล่าสุด) → แถบอยู่ใกล้ราคาล่าสุดทุก TF ไม่หลุดจอ
    const nbr = imin(bi, imax(150, imin(nbq, 300)));
    const qlo = bL.lowest(nbr + 1, 0);
    const qhi = bH.highest(nbr + 1, 0);
    const qrg = Math.max(qhi - qlo, atr);
    const qh = qrg * 0.035;
    const top = qtPos == 1 || (qtPos == 2 && (dashPos == 0 || dashPos == 2));
    const uRow = qtShowU && qtUOk;
    const yUa = top ? qhi + qrg * 0.06 : qlo - qrg * 0.03;
    const yUb = top ? yUa + qh * 0.7 : yUa - qh * 0.7;
    const y9a = uRow ? yUb : yUa;
    const y9b = top ? y9a + qh : y9a - qh;
    const yDb = top ? y9b + qh : y9b - qh;
    const tCyc = t - f64(qtMin) * 60.0 - f64(ny.second());
    const bpq = 21600 / imax(chSec, 1);
    for (let k: i32 = -(qtDays * 4); k <= qtDQ; k++) {
      const t0 = tCyc + f64(k) * 21600.0;
      const qi = ((k % 4) + 4) % 4;
      const cur = k == qtDQ;
      if (n < N_QTB) {
        const b = qtBx[n];
        if (qtBxLive[n]) b.delete();
        b.set(t0, Math.max(y9b, yDb), t0 + 21600.0, Math.min(y9b, yDb)).fill(qFill(qi)).opacity(0.3);
        b.color(cur ? cTx : alpha(cTx, 0.4)).border(cur ? 2.0 : 1.0);
        sb_clear();
        if (bpq >= 24) {
          if (qi == 0) sb_text("Q1 A · Asia");
          else if (qi == 1) sb_text("Q2 M · London");
          else if (qi == 2) sb_text("Q3 D · NY AM");
          else sb_text("Q4 X · NY PM");
        } else if (bpq >= 6) { sb_text("Q"); sb_int(i64(qi + 1)); }
        b.text(str_tag_sb).textColor(alpha(cTx, 0.8)).fontSize(10);
        qtBxLive[n] = true;
        n++;
      }
      if (qt90Ok) {
        for (let m: i32 = 0; m < 4; m++) {
          if (n >= N_QTB) break;
          const t1 = t0 + f64(m) * 5400.0;
          const c2 = cur && m == qtMQ;
          const b = qtBx[n];
          if (qtBxLive[n]) b.delete();
          b.set(t1, Math.max(y9a, y9b), t1 + 5400.0, Math.min(y9a, y9b)).fill(qFill(m)).opacity(0.3);
          b.color(c2 ? cTx : alpha(cTx, 0.4)).border(c2 ? 2.0 : 1.0);
          qtBxLive[n] = true;
          n++;
        }
      }
    }
    // แถว Micro: 4 ช่อง 22.5 นาทีของ 90 นาทีปัจจุบัน
    if (uRow) {
      const tU0 = tCyc + f64(qtB90) * 5400.0;
      for (let u: i32 = 0; u < 4; u++) {
        if (n >= N_QTB) break;
        const t2 = tU0 + f64(u) * 1350.0;
        const c3 = u == qtUQ;
        const b = qtBx[n];
        if (qtBxLive[n]) b.delete();
        b.set(t2, Math.max(yUa, yUb), t2 + 1350.0, Math.min(yUa, yUb)).fill(qFill(u)).opacity(0.3);
        b.color(c3 ? cTx : alpha(cTx, 0.4)).border(c3 ? 2.0 : 1.0);
        qtBxLive[n] = true;
        n++;
      }
    }
  }
  for (let i: i32 = n; i < N_QTB; i++) if (qtBxLive[i]) { qtBx[i].delete(); qtBxLive[i] = false; }
}
function qFill(qi: i32): i32 {
  if (qi == 0) return ink.GRAY;
  if (qi == 1) return cR;
  if (qi == 2) return cS;
  return cQ4;
}

// ── ป้าย SMT? เรียลไทม์ (ป้ายเดียวต่อฝั่ง รวมชื่อ TF) ──
function drawSmtLive(): void {
  let pu: f64 = NaN;
  let tu: f64 = NaN;
  let pd: f64 = NaN;
  let td: f64 = NaN;
  for (let s: i32 = 0; s < 3; s++) {
    if (stLU[s] && !isNaN(stRgl[s]) && (isNaN(pu) || stRgl[s] < pu)) { pu = stRgl[s]; tu = stRglt[s]; }
    if (stLD[s] && !isNaN(stRgh[s]) && (isNaN(pd) || stRgh[s] > pd)) { pd = stRgh[s]; td = stRght[s]; }
  }
  const lc = alpha(cSMT, 0.75);
  for (let side: i32 = 0; side < 2; side++) {
    const p = side == 0 ? pu : pd;
    const tt = side == 0 ? tu : td;
    const lb = smLb[side];
    if (smtRT && showSMT && !isNaN(p) && !isNaN(tt)) {
      if (smLbLive[side]) lb.delete();
      sb_clear();
      sb_text("SMT?");
      for (let s: i32 = 0; s < 3; s++) {
        if (side == 0 ? stLU[s] : stLD[s]) { sb_text(" "); sbTfCode(s == 0 ? chartCode() : s == 1 ? tf1Code : tf2Code); }
      }
      const y = side == 0 ? p - 0.6 * atr : p + 0.6 * atr;
      lb.set(tt, y).text(str_tag_sb);
      lb.color(lc).size(txtSz).align(ALIGN_DEFAULT).valign(side == 0 ? VALIGN_TOP : VALIGN_BOTTOM);
      smLbLive[side] = true;
    } else if (smLbLive[side]) { lb.delete(); smLbLive[side] = false; }
  }
}

function drawLast(t: f64, c: f64): void {
  const xR = t + f64(offs) * iv;
  const xT = t + 2.0 * iv;
  colN = 0;
  lblMax = 6;
  drawLevels(t, c, xR);
  drawOB(t, c);
  drawQtLines(t);
  drawColumn(xT);
  // แท่งเทียน TF ใหญ่ (เว้นระยะตามป้ายขอบขวาที่ยาวที่สุด)
  cbN = 0; cwN = 0; clN = 0; coN = 0;
  if (showC) {
    const gap = imax(C_GAP, 4 + i32(Math.ceil(f64(lblMax) * C_CHAR)));
    const xN = drawCandles(aCB, cNB, gap, t, NaN);
    const yB = cdYH;
    drawCandles(aCA, cNA, xN, t, yB);
  }
  for (let i: i32 = cbN; i < N_CB; i++) if (cBxLive[i]) { cBx[i].delete(); cBxLive[i] = false; }
  for (let i: i32 = cwN; i < N_CB; i++) if (cWkLive[i]) { cWk[i].delete(); cWkLive[i] = false; }
  for (let i: i32 = clN; i < N_CB; i++) if (cLbLive[i]) { cLb[i].delete(); cLbLive[i] = false; }
  for (let i: i32 = coN; i < 2; i++) if (cOpLive[i]) { cOp[i].delete(); cOpLive[i] = false; }
  drawQtBand(t, c);
  drawSmtLive();
  drawCrt(xR);
  cdExtend(xR);
  drawDash(t, c);
}

