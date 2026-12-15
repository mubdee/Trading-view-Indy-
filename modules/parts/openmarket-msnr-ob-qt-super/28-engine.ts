// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 28 · Engine (แท่งที่ปิดแล้ว) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 3533–4091) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–27 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// Engine (แท่งที่ปิดแล้ว)
// ════════════════════════════════════════════════════════════════
function engine(t: f64, o: f64, h: f64, l: f64, c: f64, xh0: f64, xl0: f64): void {
  const mt = Math.max(atr * MRG_A, mint);
  // ── SMT หลายทามเฟรม
  if (useSMT) {
    smtTF(1, aT1, h1On);
    smtTF(2, aT2, h2On);
    smtTF(3, aM30, tf1Code != 30 && tf2Code != 30);
  }
  // ── SSMT บนกราฟ (Quarter วัน · 90m · Micro)
  if (useSMT && showSMT && inRecent) {
    if (qtDayOk) ssmtDraw(qcD, 0, 21600.0, t);
    if (qt90Ok) ssmtDraw(qcS, 1, 5400.0, t);
    if (qtUOk) ssmtDraw(qcU, 2, 1350.0, t);
  }
  // ── Sweep ของ TF ใหญ่ (M15 / M30 / HTF 1 / HTF 2) → เส้นบนกราฟเล็ก
  if (showHSw && inDraw) {
    if (hsU1 && aM15.justClosed) hswDraw(aM15, 0);
    if (hsU2 && aM30.justClosed) hswDraw(aM30, 1);
    if (hsU3 && h1On && aT1.justClosed) hswDraw(aT1, 2);
    if (hsU4 && h2On && aT2.justClosed) hswDraw(aT2, 3);
  }
  // ── HTF levels: โหลดชุดใหม่ทุกครั้งที่แท่ง TF ใหญ่เปลี่ยน
  if (aT1.justClosed || aT2.justClosed || !lvBuilt) lvhReload();

  // ── LTF MSNR levels (Pivot จาก Close · QM · OCL)
  const ph = pivotHi(bC, pvL, pvR);
  const pl = pivotLo(bC, pvL, pvR);
  if (!isNaN(ph)) {
    if (!isNaN(hiP) && !isNaN(loP) && loB > hiB && ph > hiP) { bqLvl = hiP; bqT = hiT; bqBrk = loP; bqInv = ph; }
    hiP = ph;
    hiT = bT.ago(pvR);
    hiB = bi - pvR;
    lvL.add(ph, hiT, -1, T_A, bi, mt);
  }
  if (!isNaN(pl)) {
    if (!isNaN(loP) && !isNaN(hiP) && hiB > loB && pl < loP) { uqLvl = loP; uqT = loT; uqBrk = hiP; uqInv = pl; }
    loP = pl;
    loT = bT.ago(pvR);
    loB = bi - pvR;
    lvL.add(pl, loT, 1, T_V, bi, mt);
  }
  if (!isNaN(bqLvl)) {
    if (c > bqInv) bqLvl = NaN;
    else if (c < bqBrk) { lvL.add(bqLvl, bqT, -1, T_QM, bi, mt); bqLvl = NaN; }
  }
  if (!isNaN(uqLvl)) {
    if (c < uqInv) uqLvl = NaN;
    else if (c > uqBrk) { lvL.add(uqLvl, uqT, 1, T_QM, bi, mt); uqLvl = NaN; }
  }
  const o1 = bO.ago(1);
  const c1 = bC.ago(1);
  if (!isNaN(c1)) {
    const g = Math.abs(o - c1) >= Math.max(GAP_A * atr, mint);
    if (c1 < o1 && c < o && g) lvL.add(c1, bT.ago(1), -1, T_OCL, bi, mt);
    if (c1 > o1 && c > o && g) lvL.add(c1, bT.ago(1), 1, T_OCL, bi, mt);
  }
  lvL.update(c, h, l, tol, bi, true);

  const sty = styG;

  // ── ติดตามผลจุดเข้า + Flip (Breaker) เมื่อโดน SL
  fqN = 0;
  if (trackEn) {
    for (let i: i32 = 0; i < EN_CAP; i++) {
      if (!enLive[i] || enSt[i] != 0 || bi <= enBar[i]) continue;
      const up = enD[i] == 1;
      if (!enTouch[i] && (up ? l <= enEp[i] : h >= enEp[i])) enTouch[i] = true;
      const slHit = up ? l <= enSl[i] : h >= enSl[i];
      const tpHit = up ? h >= enTp[i] : l <= enTp[i];
      if (slHit) {
        enClose(i, -1);
        if (flipOn && !enFlip[i] && fqN < EN_CAP) {
          fqD[fqN] = enD[i];
          fqEp[fqN] = enEp[i];
          fqBar[fqN] = enBar[i];
          fqWeak[fqN] = enWeak[i];
          fqSc[fqN] = enSc[i];
          fqMx[fqN] = enMax[i];
          fqN += 1;
        }
      } else if (tpHit) enClose(i, enTouch[i] ? 1 : -3);
      else if (f64(bi - enBar[i]) * f64(chSec) >= enExpH * 3600.0) enClose(i, 2);
    }
    for (let q: i32 = 0; q < fqN; q++) {
      const up = fqD[q] == 1;
      const d2 = -fqD[q];
      const ep = fqEp[q];
      let ex2 = up ? h : l;
      const back = imin(bi - fqBar[q], 300);
      for (let j: i32 = 0; j <= back; j++) ex2 = up ? nmax(ex2, bH.ago(j)) : nmin(ex2, bL.ago(j));
      let sl2 = ex2 - f64(d2) * slA * atr;
      sl2 = up ? Math.max(sl2, ep + slA * atr) : Math.min(sl2, ep - slA * atr);
      const rk2 = Math.max(Math.abs(ep - sl2), mint);
      let tp2 = targetOf(d2, rk2 * minRR, ep);
      if (isNaN(tp2)) tp2 = ep + f64(d2) * rk2 * fbR;
      const wkS = needStory && sty != d2;
      const wk2 = fqWeak[q] || wkS;
      const k = enAlloc();
      enD[k] = d2;
      enEp[k] = ep;
      enSl[k] = sl2;
      enTp[k] = tp2;
      enT[k] = t;
      enBar[k] = bi;
      enWeak[k] = wk2;
      enFlip[k] = true;
      enFlipW[k] = wkS ? 1 : fqWeak[q] ? 2 : 0;
      enSc[k] = -1;
      enMax[k] = scMax;
      enName[k] = -1;
      enOv[k] = false;
      enOD[k] = fqD[q];
      enOSc[k] = fqSc[q];
      enOMx[k] = fqMx[q];
      enZK[k] = 0;
      enZTf[k] = 0;
      enZTag[k] = 0;
      enZSrc[k] = 1;
      lastIdx = k;
      enDraw(k);
      if (!wk2) flipSig = d2;
    }
  }

  // ── รอ MSS / เช็ก FVG
  const zoneAlive = !isNaN(zTime) && t - zTime <= zoneH * 3600.0;
  if (ss == 3) {
    const fvgOk = dir == 1 ? l > bH.ago(2) : h < bL.ago(2);
    if (fvgOk) ss = 31;
    else { evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0; }
  }
  if (ss == 2 && bi > swBar) {
    if ((dir == 1 && l < swWk) || (dir == -1 && h > swWk)) {
      evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0;
    } else if (trigCd && (dir == 1 ? cdU : cdD).bar >= swBar && (dir == 1 ? cdU : cdD).bar <= bi) {
      // CISD ตรงทิศหลัง Sweep → ยืนยันทันที (MSS = คะแนน +1 ถ้าปิดทะลุแล้ว)
      mssAt = (dir == 1 && c > mLvl) || (dir == -1 && c < mLvl);
      mDisp = Math.abs(c - o);
      kzHit = kzHit || inKz;
      ss = reqFvg ? 3 : 31;
    } else if (!trigCd && ((dir == 1 && c > mLvl) || (dir == -1 && c < mLvl))) {
      const dispOk = !reqDisp || Math.abs(c - o) >= dispAtr * atr;
      if (dispOk) {
        mDisp = Math.abs(c - o);
        kzHit = kzHit || inKz;
        ss = reqFvg ? 3 : 31;
      } else { evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0; }
    } else if (bi - swBar > mssWin) {
      evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0;
    } else if (msId >= 0 && evLnLive[msId]) {
      evLn[msId].setXy2(t, mLvl);
    }
  }
  // ── D: Sweep เกิดใน Chain แล้ว Chain จบก่อน MSS → ยกเลิก Setup
  if (ss == 2 && chOn && chGate && swChN > 0 && !chAct) {
    evLineDel(msId); msId = -1;
    skipCode = 1; skipDir = dir;
    ss = zoneAlive ? 1 : 0;
  }

  // ── MSS ยืนยัน → ตั้ง Limit ที่เลเวล MSNR
  let pend = false;
  let pEp: f64 = NaN;
  let pSc: i32 = 0;
  let pWhy: i32 = 0;
  let pWeak = false;
  let pCk: i32 = 0;
  let pOb: i32 = -1;
  let pName: i32 = -1;
  let pOv = false;
  let pCdQ = false;
  let pInCh = false;
  let pChV: i32 = 0;
  let pChP: i32 = -1;
  let pCdE: CisdEv = cdU;
  if (ss == 31) {
    const mx = reqFvg ? bT.ago(1) : t;
    evLineDel(msId);
    msId = -1;
    if (showSM && inDraw && (!trigCd || mssAt)) {
      evLine(mT, mLvl, mx, mLvl, dir == 1 ? cS : cR, 0);
      mssMark(mx, mLvl, dir);
    }
    // ขาของ MSS: ไส้ sweep → จุดสุดหลัง sweep · 50% = เส้นแบ่ง Premium / Discount
    let legX = swWk;
    const back = imin(bi - swBar, 300);
    for (let j: i32 = 0; j <= back; j++) legX = dir == 1 ? nmax(legX, bH.ago(j)) : nmin(legX, bL.ago(j));
    const eq = (swWk + legX) / 2.0;
    let ep = entryOf(dir, swWk, mBody, zP, eq, c);
    // จุดเข้าอยู่ฝั่ง Premium (ไกลจุด Sweep) → ใช้ CE 50% ของขา MSS แทน
    if (!isNaN(ep) && (dir == 1 ? ep > eq : ep < eq)) { ep = eq; epName = -2; epOv = Math.abs(eq - zP) <= Math.max(atr * confA, mint); }
    const inPD = !isNaN(ep) && (dir == 1 ? ep <= eq : ep >= eq);
    const dOk = mDisp >= dispAtr * atr;
    // FVG ในขา MSS ที่ยังไม่ถูกเติม (รวม FVG ของแท่ง MSS)
    let fOk = reqFvg;
    let ext: f64 = dir == 1 ? Infinity : -Infinity;
    for (let j: i32 = 0; j <= back && !fOk; j++) {
      const g2 = dir == 1 ? bH.ago(j + 2) : bL.ago(j + 2);
      const g0 = dir == 1 ? bL.ago(j) : bH.ago(j);
      if (!isNaN(g2) && (dir == 1 ? g0 > g2 && ext > g2 : g0 < g2 && ext < g2)) fOk = true;
      ext = dir == 1 ? Math.min(ext, bL.ago(j)) : Math.max(ext, bH.ago(j));
    }
    // PO3: Buy ใต้ Open ของแท่ง TF A ปัจจุบัน / Sell เหนือ Open
    const oA = aCA.on ? (isNaN(aCA.co) ? aCA.lo : aCA.co) : NaN;
    const po3 = po3On && !isNaN(ep) && !isNaN(oA) && (dir == 1 ? ep < oA : ep > oA);
    const kzOk = kzOn && kzHit;
    let sc: i32 = (swKey ? 1 : 0) + (dOk ? 1 : 0) + (fOk ? 1 : 0) + (epOv ? 1 : 0) + (inPD ? 1 : 0) + (kzOk ? 1 : 0) + (smtHit ? 1 : 0) + (po3 ? 1 : 0);
    // OB ทับ Entry · AMDX
    const obTf = obOn && obScore ? obHitCode(dir, ep) : -1;
    const obOk = obTf >= 0;
    const qsUse = qt90Ok ? qsDirG : 0;
    const qtDir = qsUse != 0 ? qsUse : qtDayOk ? qdDirG : 0;
    const ssOk = (qt90Ok && ssmtOf(qcS) == dir) || (qtUOk && ssmtOf(qcU) == dir) || (qtDayOk && ssmtOf(qcD) == dir);
    const smtOk = smtHit || ssOk;
    const psp = pspOn && useSMT && pspAt(bi - swBar);
    const amdx = amdOn && !isNaN(ep) && qtDir == dir;
    // CISD ตรงทิศ เกิดตั้งแต่แท่ง Sweep ถึงแท่ง MSS นี้
    const cdE = dir == 1 ? cdU : cdD;
    const cdHit = cdE.bar >= swBar && cdE.bar <= bi;
    const cdOk = cisdOn && cdHit && (!trigCd || cdE.q);
    if (cdHit && inDraw) cdDraw(cdE);
    sc += (obOk ? 1 : 0) + (qtMode == 1 && amdx ? 1 : 0) + (ssmtPt ? (ssOk ? 1 : 0) : (smtOk && !smtHit ? 1 : 0)) + (psp ? 1 : 0) + (cdOk ? 1 : 0);
    // ⛓ Chain: อยู่ใน Chain ตอน Sweep หรือตอน MSS · เฟสใช้ Chain ตอน MSS ก่อน (ไม่มี → ตอน Sweep)
    const chSw = swChN > 0;
    const inCh = chOn && (chAct || chSw);
    const chPU = chAct ? chP : swChP;
    const chTU = chAct ? chPack() : swChV;
    // ทิศที่คาด: Q3 = ทิศ QT (90m → วัน → Storyline) · Q4 = กฎ Q4 ของ QT วัน (→ QT 90m)
    const chExp = chPU == 2 ? (qtDir != 0 ? qtDir : sty) : chPU == 3 ? (qdDirG != 0 ? qdDirG : qtDir) : 0;
    const chB = inCh && ((chPU == 1 || chPU == 4) ? chSw && swChP == chPU : (chPU == 2 || chPU == 3) ? chExp == dir : false);
    const chSm = chSOn && inCh && (ssOk || (cdOk && cdE.q));
    const styOk = storyPt && sty == dir;
    const msOk = trigCd && mssAt;
    sc += (chB ? 1 : 0) + (chSm ? 1 : 0) + (styOk ? 1 : 0) + (msOk ? 1 : 0);
    // D: แท่ง MSS อยู่ใน Chain + Sweep เกิดก่อน Chain เริ่มไม่เกิน 90 นาที · E: Q1 สัปดาห์ / ศุกร์ / Q1 เดือน
    const chGOk = chAct && !isNaN(swTm) && !isNaN(chT0) && swTm >= chT0 - 5400.0;
    let chWhy: i32 = 0;
    if (chOn && chNoQ1 && inCh && chPU == 0) chWhy = 2;
    else if (chOn && chGate && !chGOk) chWhy = 3;
    else if (chWQ1 && chWQ == 0) chWhy = 4;
    else if (chFri && chWQ == -1) chWhy = 5;
    else if (chMQ1 && chMQ == 0) chWhy = 6;
    let qtWhy = chWhy;
    if (qtDayOk && qtNoA && qtDQ == 0) qtWhy = 7;
    else if (amdOn && qtMode == 2 && !amdx) qtWhy = 8;
    let ckm: i32 = 0;
    if (swKey) ckm |= 1 << CK_KEY;
    if (dOk) ckm |= 1 << CK_DISP;
    if (fOk) ckm |= 1 << CK_FVG;
    if (epOv) ckm |= 1 << CK_HTF;
    if (inPD) ckm |= 1 << CK_PD;
    if (kzOk) ckm |= 1 << CK_KZ;
    if (smtHit) ckm |= 1 << CK_SMT;
    if (ssOk) ckm |= 1 << CK_SSMT;
    if (po3) ckm |= 1 << CK_PO3;
    if (obOk) ckm |= 1 << CK_OB;
    if (amdx) ckm |= 1 << CK_AMDX;
    if (psp) ckm |= 1 << CK_PSP;
    if (cdOk) ckm |= 1 << CK_CD;
    if (chB) ckm |= 1 << CK_CH;
    if (chSm) ckm |= 1 << CK_CHS;
    if (styOk) ckm |= 1 << CK_STY;
    if (msOk) ckm |= 1 << CK_MSS;
    if (qtWhy == 0 && adrOut(dir, c)) qtWhy = 9;
    if (qtWhy == 0 && needStory && h1On && h2On && (aT1.sty() != dir || aT2.sty() != dir)) qtWhy = 10;
    if (qtWhy == 0 && qtDayOk && !isNaN(qdTO) && !isNaN(ep) && (dir == 1 ? ep > qdTO : ep < qdTO)) qtWhy = 11;
    if (isNaN(ep)) {
      skipCode = 2; skipDir = dir;
      ss = 0;
    } else {
      const isLow = sc < scMax - minMiss;
      const weak = isLow || qtWhy != 0;
      const why = isLow ? 1 : qtWhy;
      skipCode = 0;
      if (weak && !showWeak) {
        skipCode = 3; skipDir = dir; skipSc = sc; skipMx = scMax; skipWhy = why;
        ss = 0;
      } else {
        ss = 41;
        pend = true;
        pEp = ep; pSc = sc; pWhy = why; pWeak = weak; pCk = ckm; pOb = obTf;
        pName = epName; pOv = epOv; pCdQ = cdOk && cdE.q; pCdE = cdE;
        pInCh = inCh; pChV = chTU; pChP = chPU;
      }
    }
  }
  // ── มาร์กจุดเข้า + SL/TP อ้างอิง แล้วหาจุดต่อไปทันที
  if (ss == 41 && pend) {
    const ep = pEp;
    const sl = dir == 1 ? swWk - slA * atr : swWk + slA * atr;
    const risk = Math.max(Math.abs(ep - sl), mint);
    let tp = targetOf(dir, risk * minRR, ep);
    if (isNaN(tp)) tp = ep + f64(dir) * risk * fbR;
    // MSS ฝั่งตรงข้ามเกิดแล้ว → จุดเข้าเดิมที่ยังเปิดฝั่งตรงข้าม = ล้ม
    if (trackEn) {
      for (let i: i32 = 0; i < EN_CAP; i++) {
        if (enLive[i] && enSt[i] == 0 && enD[i] == -dir && enBar[i] < bi) enClose(i, -2);
      }
    }
    const k = enAlloc();
    enD[k] = dir;
    enEp[k] = ep;
    enSl[k] = sl;
    enTp[k] = tp;
    enT[k] = t;
    enBar[k] = bi;
    enWeak[k] = pWeak;
    enWhy[k] = pWhy;
    enSc[k] = pSc;
    enMax[k] = scMax;
    enName[k] = pName;
    enOv[k] = pOv;
    enZK[k] = zKind;
    enZTf[k] = zTfm;
    enZTag[k] = zTagv;
    enZSrc[k] = zPSrc;
    enOb[k] = pOb;
    enCk[k] = pCk;
    enCdQ[k] = pCdQ;
    if (hasBit(pCk, CK_CD)) {
      enCdOb[k] = pCdE.kOb;
      enCdFv[k] = pCdE.kFv;
      enCdLvI[k] = pCdE.kLvI;
      enCdLvG[k] = pCdE.kLvG;
      enCdLq[k] = pCdE.kLq;
    }
    enInCh[k] = pInCh;
    enChV[k] = pChV;
    enChP[k] = pChP;
    lastIdx = k;
    enDraw(k);
    sigMss = pWeak ? 0 : dir;
    ss = 0;
  }

  // ── โซนหมดอายุ / ราคาวิ่งทะลุโซน / วิ่งออก
  if (ss == 1) {
    const runThrough = dir == 1 ? c < zP - zoneSw * zAtr - tol : c > zP + zoneSw * zAtr + tol;
    const runAway = dir == 1 ? c > zP + zAway * zAtr : c < zP - zAway * zAtr;
    if (!zoneAlive || runThrough || runAway) ss = 0;
  }

  // ── แตะเลเวล HTF Fresh → เปิดโซนรอ Sweep
  for (let i: i32 = 0; i < hN; i++) {
    if (lvhTouch(i, h, l) && ss <= 1 && inSess && (!needStory || sty == hKind[i])) {
      ss = 1;
      dir = hKind[i];
      zP = hP[i];
      zTime = t;
      zKind = 0;
      zTfm = hTfm[i];
      zTagv = hTag[i];
      zPSrc = hSrc[i];
      skipCode = 0;
    }
  }
  // ── แตะโซน OB (TF ใหญ่ / ทุก OB) → เปิดโซนรอ Sweep · ขอบใกล้ราคา = zP
  if (obOn && obPoi > 0 && ss <= 1 && inSess) {
    for (let i: i32 = 0; i < zN; i++) {
      const od = zSup[i] ? -1 : 1;
      if (zTouch[i] == bi && (obPoi == 2 || zSrc[i] > 0) && (!needStory || sty == od)) {
        ss = 1;
        dir = od;
        zP = zSup[i] ? zBot[i] : zTop[i];
        zTime = t;
        zKind = 1;
        zTfm = srcCode(zSrc[i]);
        zTagv = 0;
        skipCode = 0;
      }
    }
  }

  // ── Liquidity swings (ไส้) + SMT แบบ swing + Sweep
  const mL = sLen;
  const msPH = pivotHi(bH, mL, mL);
  const msPL = pivotLo(bL, mL, mL);
  if (!isNaN(msPH)) lsHT = bT.ago(mL);
  if (!isNaN(msPL)) lsLT = bT.ago(mL);
  const sph = pivotHi(bH, sLen, sLen);
  const spl = pivotLo(bL, sLen, sLen);
  const xVal = xL.lowest(2 * sLen + 1, 0);
  const xPk = xH.highest(2 * sLen + 1, 0);
  const ePk = smt2Mode != 0 ? eH.highest(2 * sLen + 1, 0) : NaN;
  const eVal = smt2Mode != 0 ? eL.lowest(2 * sLen + 1, 0) : NaN;
  const eqT = Math.max(EQ_TOL * atr, mint);
  if (!isNaN(sph)) {
    let isEq = false;
    for (let i: i32 = 0; i < sHn; i++) if (Math.abs(sHP[i] - sph) <= eqT) { sHE[i] = true; isEq = true; }
    if (sHn >= LQ_CAP) lqRemoveH(0);
    sHP[sHn] = sph; sHB[sHn] = bi - sLen; sHT[sHn] = bT.ago(sLen); sHE[sHn] = isEq; sHX[sHn] = xPk; sHn += 1;
    // SMT แบบ swing: ทองทำ High ที่สูงกว่า แต่เงินทำ High ที่ต่ำกว่า = Bearish SMT
    if (useSMT && !isNaN(pGH) && !isNaN(pXH) && !isNaN(xPk) && sph > pGH && xPk < pXH) {
      smtDBar = bi;
      smtDT = bT.ago(sLen);
      if (showSMT && inDraw) smtMark(pHT, pGH, bT.ago(sLen), sph, 0, false, f64(chSec), false);
    }
    // SMT 2 (EUR/USD · DXY กลับด้าน)
    if (useSMT && smt2Mode != 0 && !isNaN(pGH) && !isNaN(pEH) && !isNaN(ePk) && sph > pGH && ePk < pEH) {
      smtDBar = bi;
      if (showSMT && inDraw) smtMark(pHT, pGH, bT.ago(sLen), sph, 4, false, f64(chSec), false);
    }
    pEH = ePk;
    pGH = sph;
    stRgh[0] = NaN;
    stRxh[0] = NaN;
    pHT = bT.ago(sLen);
    pXH = xPk;
  }
  if (!isNaN(spl)) {
    let isEq = false;
    for (let i: i32 = 0; i < sLn; i++) if (Math.abs(sLP[i] - spl) <= eqT) { sLE[i] = true; isEq = true; }
    if (sLn >= LQ_CAP) lqRemoveL(0);
    sLP[sLn] = spl; sLB[sLn] = bi - sLen; sLT[sLn] = bT.ago(sLen); sLE[sLn] = isEq; sLX[sLn] = xVal; sLn += 1;
    // SMT แบบ swing: ทองทำ Low ที่ต่ำกว่า แต่เงินทำ Low ที่สูงกว่า = Bullish SMT
    if (useSMT && !isNaN(pGL) && !isNaN(pXL) && !isNaN(xVal) && spl < pGL && xVal > pXL) {
      smtUBar = bi;
      smtUT = bT.ago(sLen);
      if (showSMT && inDraw) smtMark(pGT, pGL, bT.ago(sLen), spl, 0, true, f64(chSec), false);
    }
    if (useSMT && smt2Mode != 0 && !isNaN(pGL) && !isNaN(pEL) && !isNaN(eVal) && spl < pGL && eVal > pEL) {
      smtUBar = bi;
      if (showSMT && inDraw) smtMark(pGT, pGL, bT.ago(sLen), spl, 4, true, f64(chSec), false);
    }
    pEL = eVal;
    pGL = spl;
    stRgl[0] = NaN;
    stRxl[0] = NaN;
    pGT = bT.ago(sLen);
    pXL = xVal;
  }
  let uSwP: f64 = NaN;
  let uSwT: f64 = NaN;
  let uKey = false;
  let uTag: i32 = 0;
  let uX: f64 = NaN;
  let dSwP: f64 = NaN;
  let dSwT: f64 = NaN;
  let dKey = false;
  let dTag: i32 = 0;
  let dX: f64 = NaN;
  for (let i: i32 = sLn - 1; i >= 0; i--) {
    const p = sLP[i];
    if (bi - sLB[i] > liqAge) { lqRemoveL(i); continue; }
    if (l < p) {
      if (c > p && bi - sLB[i] - 1 >= sGap) {
        if (sLE[i]) { uKey = true; uTag = 1; }
        if (isNaN(uSwP) || p < uSwP) { uSwP = p; uSwT = sLT[i]; uX = sLX[i]; }
      }
      lqRemoveL(i);
    }
  }
  for (let i: i32 = sHn - 1; i >= 0; i--) {
    const p = sHP[i];
    if (bi - sHB[i] > liqAge) { lqRemoveH(i); continue; }
    if (h > p) {
      if (c < p && bi - sHB[i] - 1 >= sGap) {
        if (sHE[i]) { dKey = true; dTag = 4; }
        if (isNaN(dSwP) || p > dSwP) { dSwP = p; dSwT = sHT[i]; dX = sHX[i]; }
      }
      lqRemoveH(i);
    }
  }
  // Key liquidity: PDH/PDL · Asia H/L (ไส้ทะลุแล้วปิดกลับ)
  const hitPDL = useKey && pdhOn && !isNaN(pdl) && l < pdl && c > pdl && (isNaN(usedPDL) || pdl != usedPDL);
  const hitAL = useKey && asiaOn && !isNaN(aL) && !inAsia && l < aL && c > aL;
  const hitPDH = useKey && pdhOn && !isNaN(pdh) && h > pdh && c < pdh && (isNaN(usedPDH) || pdh != usedPDH);
  const hitAH = useKey && asiaOn && !isNaN(aH) && !inAsia && h > aH && c < aH;
  if (hitPDL || hitAL) {
    const kp = hitPDL ? pdl : aL;
    uKey = true;
    uTag = hitPDL ? 2 : 3;
    if (isNaN(uSwP) || kp < uSwP) uSwP = kp;
    if (isNaN(uSwT)) uSwT = isNaN(lsHT) ? bT.ago(imin(bi, 20)) : lsHT;
  }
  if (hitPDH || hitAH) {
    const kp = hitPDH ? pdh : aH;
    dKey = true;
    dTag = hitPDH ? 5 : 6;
    if (isNaN(dSwP) || kp > dSwP) dSwP = kp;
    if (isNaN(dSwT)) dSwT = isNaN(lsLT) ? bT.ago(imin(bi, 20)) : lsLT;
  }
  // บันทึก Liquidity ที่ถูกกวาดล่าสุด (จุดสำคัญของ CISD)
  if (!isNaN(uSwP) || hitPDL || hitAL) {
    lqUBar = bi;
    lqULo = l;
    lqUTag = hitPDL ? 1 : hitAL ? 2 : uTag == 1 ? 3 : 4;
  }
  if (!isNaN(dSwP) || hitPDH || hitAH) {
    lqDBar = bi;
    lqDHi = h;
    lqDTag = hitPDH ? 5 : hitAH ? 6 : dTag == 4 ? 7 : 8;
  }
  // Sweep นับเฉพาะในโซน HTF และตรงทิศ · ระดับ MSS = high/low สุดของขาที่ส่งราคาไป sweep
  const bullSw = ss == 1 && dir == 1 && !isNaN(uSwP) && l <= zP + zoneSw * zAtr && uSwP - l >= SW_MIN * atr && uSwP - l <= SW_MAX * atr;
  const bearSw = ss == 1 && dir == -1 && !isNaN(dSwP) && h >= zP - zoneSw * zAtr && h - dSwP >= SW_MIN * atr && h - dSwP <= SW_MAX * atr;
  if (bullSw || bearSw) {
    const swT = bullSw ? uSwT : dSwT;
    const swP = bullSw ? uSwP : dSwP;
    let m: f64 = NaN;
    let mtm: f64 = NaN;
    let mb: f64 = NaN;
    for (let j: i32 = 1; j <= 300; j++) {
      const tj = bT.ago(j);
      if (isNaN(tj)) break;
      if (!isNaN(swT) && tj < swT) break;
      if (bullSw && (isNaN(m) || bH.ago(j) > m)) { m = bH.ago(j); mtm = tj; mb = Math.max(bO.ago(j), bC.ago(j)); }
      if (bearSw && (isNaN(m) || bL.ago(j) < m)) { m = bL.ago(j); mtm = tj; mb = Math.min(bO.ago(j), bC.ago(j)); }
    }
    if (!isNaN(m) && ((bullSw && m > c) || (bearSw && m < c))) {
      ss = 2;
      swWk = bullSw ? l : h;
      swBar = bi;
      mLvl = m;
      mT = mtm;
      mBody = mb;
      swKey = bullSw ? uKey : dKey;
      swTag = bullSw ? uTag : dTag;
      kzHit = inKz;
      swChN = chAct ? chN : 0;
      swChP = chAct ? chP : -1;
      swChV = chAct ? chPack() : 0;
      swTm = t;
      // SMT: เงินไม่ทะลุ swing เดียวกันตอนทอง sweep · หรือมี SMT แบบ swing / TF ใหญ่เกิดไม่นานก่อนหน้า
      const swSmt = useSMT && (bullSw ? (!isNaN(uX) && !isNaN(xl0) && xl0 > uX) : (!isNaN(dX) && !isNaN(xh0) && xh0 < dX));
      const dd = bullSw ? 1 : -1;
      let htfSm = (h1On && smtAct(1, aT1) == dd) || (h2On && smtAct(2, aT2) == dd);
      htfSm = htfSm || (h1On && smtNow(1, aT1, l, h, xl0, xh0) == dd) || (h2On && smtNow(2, aT2, l, h, xl0, xh0) == dd);
      // SMT ต้องอยู่ที่ swing ที่ถูก Sweep (หรือหลังจากนั้น) ไม่ใช่ SMT ที่ไหนก็ได้ในช่วง
      const swRef = bullSw ? uSwT : dSwT;
      const near = bullSw
        ? bi - smtUBar <= liqAge && (isNaN(swRef) || smtUT >= swRef - f64(chSec))
        : bi - smtDBar <= liqAge && (isNaN(swRef) || smtDT >= swRef - f64(chSec));
      smtHit = swSmt || htfSm || near;
      if (bullSw && hitPDL) usedPDL = pdl;
      if (bullSw && hitAL) aL = NaN;
      if (bearSw && hitPDH) usedPDH = pdh;
      if (bearSw && hitAH) aH = NaN;
      if (showSM && inDraw) {
        if (!isNaN(swT)) evLine(swT, swP, t, swP, cSw, 2);
        sweepMark(t, swWk, swTag, swSmt, bullSw, swT, swP);
        if (!isNaN(mtm) && !trigCd) msId = evLine(mtm, m, t, m, alpha(bullSw ? cS : cR, 0.6), 1);
      }
    }
  }
}

function lqRemoveH(i: i32): void {
  for (let j: i32 = i; j < sHn - 1; j++) { sHP[j] = sHP[j + 1]; sHB[j] = sHB[j + 1]; sHT[j] = sHT[j + 1]; sHE[j] = sHE[j + 1]; sHX[j] = sHX[j + 1]; }
  if (sHn > 0) sHn -= 1;
}
function lqRemoveL(i: i32): void {
  for (let j: i32 = i; j < sLn - 1; j++) { sLP[j] = sLP[j + 1]; sLB[j] = sLB[j + 1]; sLT[j] = sLT[j + 1]; sLE[j] = sLE[j + 1]; sLX[j] = sLX[j + 1]; }
  if (sLn > 0) sLn -= 1;
}

