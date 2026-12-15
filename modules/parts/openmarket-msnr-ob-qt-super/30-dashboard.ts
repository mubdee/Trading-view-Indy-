// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 30 · Dashboard ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 4678–5115) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–29 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// Dashboard
// ════════════════════════════════════════════════════════════════
// ลำดับสี (ตรงกับ text_colors ของตาราง): 0 ตัวอักษร · 1 จาง · 2 ขึ้น · 3 ลง · 4 SMT · 5 น้ำเงิน · 6 ส้ม · 7 ฟ้า
function dCol(d: i32): f64 { return d == 1 ? 2.0 : d == -1 ? 3.0 : 1.0; }
function phCol(p: i32): f64 { return p == 0 ? 1.0 : p == 1 ? 3.0 : p == 2 ? 2.0 : p == 3 ? 5.0 : 6.0; }

function drawDash(t: f64, c: f64): void {
  out_dash_pos_i(f64(dashPos));
  out_dash_fs(f64(dashFont));
  out_dash_rows(showDash ? 16.0 : 0.0);
  if (!showDash) return;
  const sty = styG;
  const cmp = dashCompact;

  // 0 Storyline
  str_k0("Storyline");
  sb_clear();
  if (sty == 1) sb_text("▲ Bullish (");
  else if (sty == -1) sb_text("▼ Bearish (");
  else sb_text("— No trend (");
  sbTfCode(styTfCode);
  if (styCrt) sb_text("-CRT");
  sb_text(")");
  if (h1On && h2On) {
    const y1 = aT1.sty();
    const y2 = aT2.sty();
    if (y2 == 0) { sb_text(" · "); sbTfCode(tf2Code); sb_text(" รอยืนยัน"); }
    else if (y1 != 0 && y1 != y2) { sb_text(" · "); sbTfCode(tf1Code); sb_text("/"); sbTfCode(tf2Code); sb_text(" ไม่ตรง"); }
  }
  if (!isNaN(wkO)) { sb_text(c >= wkO ? " · เหนือ WO" : " · ใต้ WO"); }
  sbFit(); str_v0_sb();
  out_dc0(dCol(sty));

  // 1-2 Next R / S
  str_k1("Next R");
  sb_clear();
  if (isNaN(nR)) sb_text("—");
  else { sbPrice(nR); sb_text("  "); sbLvTf(nRi); sb_text(" "); sbTags(hTag[nRi]); }
  sbFit(); str_v1_sb();
  out_dc1(3.0);
  str_k2("Next S");
  sb_clear();
  if (isNaN(nS)) sb_text("—");
  else { sbPrice(nS); sb_text("  "); sbLvTf(nSi); sb_text(" "); sbTags(hTag[nSi]); }
  sbFit(); str_v2_sb();
  out_dc2(2.0);

  // 3 Setup
  str_k3("Setup");
  sb_clear();
  const arw = dir == 1 ? "▲ " : "▼ ";
  if (ss == 0) {
    if (skipCode == 1) { sb_text(skipDir == 1 ? "▲ " : "▼ "); sb_text("ยกเลิก · Chain "); sbChainPk(swChV); sb_text(" จบก่อน MSS"); }
    else if (skipCode == 2) { sb_text(skipDir == 1 ? "▲ " : "▼ "); sb_text("ข้าม · ไม่มีเลเวลใน Discount/Premium"); }
    else if (skipCode == 3) { sb_text(skipDir == 1 ? "▲ " : "▼ "); sb_text("ข้าม · "); sbWhy(skipWhy); sb_text(" · "); sbGrade(skipSc, skipMx); }
    else if (!inSess) sb_text("นอก Session");
    else sb_text(obOn && obPoi > 0 ? "รอราคาแตะเลเวล HTF / OB" : "รอราคาแตะเลเวล HTF");
  } else if (ss == 1) {
    sb_text(arw); sb_text("ในโซน "); sbZone(zKind, zTfm, zTagv, zPSrc); sb_text(" · รอ Sweep");
  } else if (ss == 2 || ss == 3) {
    sb_text(arw); sb_text("Sweep ✓ · รอ MSS "); sb_text(dir == 1 ? "> " : "< "); sbPrice(mLvl);
  } else {
    sb_text(arw); sb_text("MSS ✓ · กำลังมาร์กจุดเข้า");
  }
  sbFit(); str_v3_sb();
  out_dc3(ss == 0 ? 1.0 : dCol(dir));

  // 4 จุดเข้าล่าสุด · 5 Score (แบบย่อ: ข้อความเต็มอยู่ใน tooltip)
  str_k4("จุดเข้าล่าสุด");
  str_k5("Score");
  const li = lastIdx;
  if (li >= 0 && enLive[li]) {
    for (let pass: i32 = 0; pass < 2; pass++) {
      const full = pass == 1 || !cmp;
      sb_clear();
      sb_text(enD[li] == 1 ? "▲ " : "▼ ");
      sbPrice(enEp[li]);
      sb_text(" ");
      if (enFlip[li]) sb_text("Flip"); else sbGrade(enSc[li], enMax[li]);
      if (full) {
        sb_text(" · SL ");
        sbPrice(enSl[li]);
        sb_text(" TP ");
        sbPrice(enTp[li]);
        const rk = Math.max(Math.abs(enEp[li] - enSl[li]), mint);
        sb_text(" 1:");
        sb_f64(Math.abs(enTp[li] - enEp[li]) / rk, 1);
      }
      sb_text(" · ");
      sbEnStatS(li);
      if (full) { sb_text(" · "); sbAge(nowT - enT[li]); sb_text(" · "); sbThaiDT(enT[li]); }
      sbFit();
      if (pass == 0) str_v4_sb(); else str_t4_sb();
    }
    out_dc4(enSt[li] < 0 || enSt[li] == 2 || enWeak[li] ? 1.0 : dCol(enD[li]));
    for (let pass: i32 = 0; pass < 2; pass++) {
      const full = pass == 1 || !cmp;
      sb_clear();
      if (!enFlip[li]) { sbGrade(enSc[li], enMax[li]); sb_text("  "); }
      if (full) sbCheck(li);
      else sbCheckFails(li);
      sbFit();
      if (pass == 0) str_v5_sb(); else str_t5_sb();
    }
    out_dc5(enFlip[li] ? 1.0 : !enWeak[li] ? dCol(enD[li]) : 0.0);
  } else {
    str_v4("—");
    str_v5("—");
    str_t4("ยังไม่มีจุดเข้าในข้อมูลที่โหลด");
    str_t5("—");
    out_dc4(1.0);
    out_dc5(1.0);
  }

  // 6 SMT: ▲/▼ = ยืนยันแล้ว · ▲?/▼? = เรียลไทม์
  str_k6("SMT");
  sb_clear();
  if (!useSMT) sb_text("ปิด");
  else {
    const cS0 = bi - smtUBar <= liqAge && smtUBar >= smtDBar ? 1 : bi - smtDBar <= liqAge ? -1 : bi - smtUBar <= liqAge ? 1 : 0;
    sbTfCode(chartCode());
    sb_text(cS0 == 1 ? " ▲" : cS0 == -1 ? " ▼" : stLU[0] ? " ▲?" : stLD[0] ? " ▼?" : " ·");
    for (let s: i32 = 3; s >= 1; s--) {
      const a = s == 3 ? aM30 : s == 1 ? aT1 : aT2;
      if (s == 3 && (tf1Code == 30 || tf2Code == 30)) continue;
      if ((s == 1 && !h1On) || (s == 2 && !h2On) || a.code * 60 <= chSec) continue;
      const v = smtAct(s, a);
      sb_text("  ");
      sbTfCode(a.code);
      sb_text(v == 1 ? " ▲" : v == -1 ? " ▼" : stLU[s] ? " ▲?" : stLD[s] ? " ▼?" : " ·");
    }
  }
  sbFit(); str_v6_sb();
  out_dc6(4.0);

  // 7 OB ใกล้ราคา
  str_k7("OB ใกล้ราคา");
  let obNs: f64 = NaN;
  let obNd: f64 = NaN;
  let obNsS: i32 = 0;
  let obNdS: i32 = 0;
  for (let i: i32 = 0; i < zN; i++) {
    if (zSup[i] && zBot[i] >= c && (isNaN(obNs) || zBot[i] < obNs)) { obNs = zBot[i]; obNsS = zSrc[i]; }
    if (!zSup[i] && zTop[i] <= c && (isNaN(obNd) || zTop[i] > obNd)) { obNd = zTop[i]; obNdS = zSrc[i]; }
  }
  sb_clear();
  if (isNaN(obNd)) sb_text("D —"); else { sb_text("D "); sbPrice(obNd); sb_text(" "); sbTfCode(srcCode(obNdS)); }
  sb_text(" · ");
  if (isNaN(obNs)) sb_text("S —"); else { sb_text("S "); sbPrice(obNs); sb_text(" "); sbTfCode(srcCode(obNsS)); }
  // Breaker / IFVG ที่ยังใช้ได้ (TF กราฟ)
  if (!isNaN(brUT)) { sb_text(" · BB▲ "); sbPrice(brUT); }
  if (!isNaN(brDB)) { sb_text(" · BB▼ "); sbPrice(brDB); }
  if (!isNaN(ifUT)) { sb_text(" · IFVG▲ "); sbPrice(ifUT); }
  if (!isNaN(ifDB)) { sb_text(" · IFVG▼ "); sbPrice(ifDB); }
  sbFit(); str_v7_sb();
  out_dc7(0.0);

  // 8-10 QT วัน · 90m · Micro (แตะแถว = ข้อความเต็ม + เหตุผลที่ตัดสิน Q1)
  const qtLimD = qtSide(qcD, QT_SIDE_D * qtAtrH1);
  const qtLimS = qtSide(qcS, QT_SIDE_S * qtAtrH1);
  const qtLimU = qtSide(qcU, QT_SIDE_S * 0.5 * qtAtrH1);
  sb_clear();
  sb_text("QT วัน · ");
  if (qtDQ == 0) sb_text("Q1 Asia");
  else if (qtDQ == 1) sb_text("Q2 London");
  else if (qtDQ == 2) sb_text("Q3 NY AM");
  else sb_text("Q4 NY PM");
  sbFit(); str_k8_sb();
  let qDd: i32 = 0;
  sb_clear();
  if (qtDayOk) { qtCmp = cmp; qDd = qtText(qcD, qtLimD, sty, true, NaN, -1, NaN, -1); qtCmp = false; }
  else sb_text("ใช้ TF ≤ H1");
  sbFit(); str_v8_sb();
  out_dc8(qtDayOk ? (qDd == 0 ? 0.0 : dCol(qDd)) : 1.0);
  sb_clear();
  if (qtDayOk) { if (cmp) { qtText(qcD, qtLimD, sty, true, NaN, -1, NaN, -1); sb_text("\n"); } qtEval(qcD, qtLimD); sbQtDbg(); }
  sbFit(); str_t8_sb();

  sb_clear();
  sb_text("QT 90m · Q");
  sb_int(i64(qtMQ + 1));
  str_k9_sb();
  let qSd: i32 = 0;
  sb_clear();
  if (qt90Ok) { qtCmp = cmp; qSd = qtText(qcS, qtLimS, sty, true, NaN, -1, NaN, -1); qtCmp = false; }
  else sb_text("ใช้ TF ≤ M30");
  sbFit(); str_v9_sb();
  out_dc9(qt90Ok ? (qSd == 0 ? 0.0 : dCol(qSd)) : 1.0);
  sb_clear();
  if (qt90Ok) { if (cmp) { qtText(qcS, qtLimS, sty, true, NaN, -1, NaN, -1); sb_text("\n"); } qtEval(qcS, qtLimS); sbQtDbg(); }
  sbFit(); str_t9_sb();

  sb_clear();
  sb_text("QT Micro · Q");
  sb_int(i64(qtUQ + 1));
  str_k10_sb();
  let qUd: i32 = 0;
  sb_clear();
  if (qtUOk) { qtCmp = cmp; qUd = qtText(qcU, qtLimU, sty, true, nR, nRi, nS, nSi); qtCmp = false; }
  else sb_text("ใช้ TF ≤ M5");
  sbFit(); str_v10_sb();
  out_dc10(qtUOk ? dCol(qUd) : 1.0);
  sb_clear();
  if (qtUOk) { if (cmp) { qtText(qcU, qtLimU, sty, true, nR, nRi, nS, nSi); sb_text("\n"); } qtEval(qcU, qtLimU); sbQtDbg(); }
  sbFit(); str_t10_sb();

  // 11 CISD ล่าสุด
  str_k11("CISD ล่าสุด");
  const cdUp = cdU.bar >= cdD.bar;
  const cdN = cdUp ? cdU : cdD;
  sb_clear();
  if (!cisdOn) sb_text("ปิด");
  else if (cdN.bar < 0 || isNaN(cdN.lv)) sb_text("—");
  else {
    sb_text(cdUp ? "▲ " : "▼ ");
    sb_text(cdN.q ? "qCISD " : "tCISD ");
    sbPrice(cdN.lv);
    if (cdKeyAny(cdN.kOb, cdN.kFv, cdN.kLvI, cdN.kLq)) { sb_text(" @ "); sbCdKey(cdN.kOb, cdN.kFv, cdN.kLvI, cdN.kLvG, cdN.kLq); }
    sb_text(" · ");
    sbAge(nowT - cdN.t1);
  }
  sbFit(); str_v11_sb();
  out_dc11(!cisdOn || cdN.bar < 0 ? 1.0 : cdUp ? 2.0 : 3.0);

  // 12 ⛓ Chain ตอนนี้ (เวลาจริง) + Chain ถัดไป
  str_k12("⛓ Chain");
  let chColV: f64 = 1.0;
  let nxT: f64 = NaN;
  let nxV: i32 = 0;
  let nxP: i32 = -1;
  let cN0: i32 = 0;
  let cS0: i32 = 0;
  let cP0: i32 = -1;
  let cV0: i32 = 0;
  let cl0 = false;
  let cA0 = false;
  let s0: i32 = 0;
  const chState = !chMode ? 1 : !qt90Ok ? 2 : chMinE < 2 ? 3 : 0;
  if (chState == 0) {
    const stp: f64 = qtUOk ? 1350.0 : 5400.0;
    nyF.update(nowT);
    s0 = secOfTradeDay(nyF);
    const tB = nowT - f64(s0 % i32(stp));
    let pSg: i32 = -1;
    const kMax: i32 = qtUOk ? 400 : 100;
    for (let k: i32 = 0; k <= kMax; k++) {
      const tk = k == 0 ? nowT : tB + f64(k) * stp;
      nyF.update(tk);
      nyF2.update(tk + 21600.0);
      const wd = nyF2.weekday();
      if (wd == 6 || wd == 0) {
        if (k == 0) cl0 = true;
        pSg = -1;
        continue;
      }
      const s1 = secOfTradeDay(nyF);
      fillChain(s1, wkQOf(wd), moQOf(wd, nyF2.dayOfMonth()));
      chainOf();
      const pk = chPack();
      const sg = rN >= chMinE ? pk * 100 + rS * 10 + rN : -1;
      if (k == 0) {
        cN0 = rN; cS0 = rS; cP0 = rP; cV0 = pk;
        cA0 = sg >= 0;
      } else if (sg >= 0 && sg != pSg) {
        nxT = tk; nxV = pk; nxP = rP;
        break;
      }
      pSg = sg;
    }
    // คืนค่า Chain ของแท่งนี้ (fillChain ใช้ chV ร่วม)
    fillChain(chSecNow, chWQ, chMQ);
    if (cA0) chColV = phCol(cP0);
  }
  for (let pass: i32 = 0; pass < 2; pass++) {
    const full = pass == 1 || !cmp;
    sb_clear();
    if (chState == 1) sb_text("ปิด");
    else if (chState == 2) sb_text("ใช้ TF ≤ M30");
    else if (chState == 3) sb_text("—");
    else if (cA0) {
      const qx = qt90Ok && qSd != 0 ? qSd : qDd != 0 ? qDd : sty;
      const q4x = qDd != 0 ? qDd : qSd;
      sb_text("⛓ ");
      sbChainPk(cV0);
      sb_text(" · ");
      if (full) { sbPhase(cP0); sb_text(" → "); } else { sbChQs(cP0); sb_text(" "); }
      if (cP0 == 0) sb_text("ไม่เทรด");
      else if (cP0 == 1) sb_text(full ? "รอ Sweep แล้วเข้าสวน" : "รอ Sweep");
      else if (cP0 == 2) { if (full) sb_text("ตามทิศ "); if (qx == 0) sb_text("(รอทิศ)"); else sbArw(qx); }
      else if (cP0 == 3) { sb_text("กฎ Q4 "); if (q4x == 0) sb_text("(รอทิศ)"); else sbArw(q4x); }
      else sb_text(full ? "คาดกลับตัว (รอ Sweep)" : "กลับตัว");
      sb_text(full ? " · เหลือ " : " · ");
      sbDur(chRem(s0, cS0, cN0));
      if (full && !isNaN(nxT)) { sb_text("\nถัดไป ⛓ "); sbChainPk(nxV); sb_text(" "); sbChQs(nxP); sb_text(" "); sbThai(nxT); sb_text(" (อีก "); sbDur(i32(nxT - nowT)); sb_text(")"); }
    } else {
      if (cl0) sb_text("ตลาดปิด");
      else { sbChainPk(cV0); sb_text(" ไม่บรรจบ"); }
      if (!isNaN(nxT)) {
        sb_text(" · ถัดไป ⛓ "); sbChainPk(nxV);
        if (full) { sb_text(" "); sbChQs(nxP); }
        sb_text(" "); sbThai(nxT);
        if (full) { sb_text(" (อีก "); sbDur(i32(nxT - nowT)); sb_text(")"); }
      }
    }
    if (pass == 1) {
      sb_text("\nChain ขั้นต่ำ ");
      sb_int(i64(chMinE));
      sb_text(" ระดับ · ตัวเลขเรียง ");
      if (chMo) sb_text("เดือน-");
      if (chW) sb_text("สัปดาห์-");
      sb_text("วัน-90m");
      if (qtUOk) sb_text("-Micro");
      sb_text(" · เวลาไทย");
    }
    sbFit();
    if (pass == 0) { str_v12_sb(); } else { str_t12_sb(); }
  }
  out_dc12(chColV);

  // 13 QT สัปดาห์ · เดือน + เตือนข้อ E
  str_k13("QT สัปดาห์ · เดือน");
  const wq0 = wkQOf(nyT.weekday());
  const mq0 = moQOf(nyT.weekday(), nyT.dayOfMonth());
  const ew = chWQ1 && wq0 == 0 ? 1 : chFri && wq0 == -1 ? 2 : chMQ1 && mq0 == 0 ? 3 : 0;
  for (let pass: i32 = 0; pass < 2; pass++) {
    const full = pass == 1 || !cmp;
    sb_clear();
    sb_text(full ? "สัปดาห์ " : "W ");
    if (wq0 >= 0) { sb_text("Q"); sb_int(i64(wq0 + 1)); sb_text(" "); }
    else sb_text("— ");
    sbWkName(wq0);
    sb_text(full ? " · เดือน " : " · M ");
    if (mq0 >= 0) { sb_text("Q"); sb_int(i64(mq0 + 1)); if (full) { sb_text(" (สัปดาห์ที่ "); sb_int(i64(mq0 + 1)); sb_text(")"); } }
    else sb_text(full ? "— (นอก Quarter)" : "—");
    if (ew != 0) {
      sb_text(full ? " · ⚠ " : " ⚠ ");
      sb_text(ew == 1 ? "Q1 สัปดาห์" : ew == 2 ? "วันศุกร์" : "Q1 เดือน");
      if (full) sb_text(" ไม่ตั้งไม้");
    }
    sbFit();
    if (pass == 0) str_v13_sb(); else str_t13_sb();
  }
  out_dc13(ew != 0 ? 3.0 : 0.0);

  // 14 สถิติย้อนหลัง (จุดเข้าเข้มทุกจุดในช่วง 'สถิติย้อนหลัง (วันเทรด)')
  str_k14("สถิติย้อนหลัง");
  let nTp: i32 = 0;
  let nSl: i32 = 0;
  let nFail: i32 = 0;
  let nOth: i32 = 0;
  let nOpen: i32 = 0;
  const from = nowT - f64(statDays) * 86400.0;
  for (let k: i32 = 0; k < srN; k++) {
    const i = (srHead - 1 - k + SR_CAP * 2) % SR_CAP;
    if (srT[i] < from) continue;
    const st = srO[i];
    if (st == 1) nTp++;
    else if (st == -1) nSl++;
    else if (st == -2) nFail++;
    else nOth++;
  }
  for (let i: i32 = 0; i < EN_CAP; i++) {
    if (enLive[i] && !enWeak[i] && enSt[i] == 0 && enT[i] >= from) nOpen++;
  }
  sb_clear();
  sb_text("✓TP "); sb_int(i64(nTp));
  sb_text(" · ✗SL "); sb_int(i64(nSl));
  sb_text(" · ✗ล้ม "); sb_int(i64(nFail));
  if (nOth > 0) { sb_text(" · อื่น "); sb_int(i64(nOth)); }
  sb_text(" · เปิด "); sb_int(i64(nOpen));
  const dn = nTp + nSl + nFail;
  if (dn > 0) { sb_text(" · ชนะ "); sb_int(i64(Math.round(f64(nTp) * 100.0 / f64(dn)))); sb_text("%"); }
  sb_text(" ("); sb_int(i64(statDays)); sb_text(" วัน)");
  sbFit(); str_v14_sb();
  out_dc14(dn == 0 ? 1.0 : nTp * 2 >= dn ? 2.0 : 3.0);

  // 15 CRT ทุก TF (แบบย่อ · tooltip = กวาด / 50% / เป้า)
  str_k15("CRT");
  for (let pass: i32 = 0; pass < 2; pass++) {
    const full = pass == 1;
    sb_clear();
    if (!crtOn) sb_text("ปิด");
    else {
      let first = true;
      for (let j: i32 = 0; j < 5; j++) {
        const code = j == 0 ? 10080 : j == 1 ? 1440 : j == 2 ? 240 : j == 3 ? 60 : 30;
        if (code * 60 <= chSec || !crtAgg(code).live()) continue;
        if (!first) sb_text(full ? " | " : " · ");
        first = false;
        sbCrt(crtAgg(code), code, full);
      }
      if (first) sb_text("— ไม่มี CRT ที่ยังไม่จบ");
    }
    sbFit();
    if (pass == 0) str_v15_sb(); else str_t15_sb();
  }
  out_dc15(styCrt ? dCol(styG) : 1.0);
}
function crtAgg(code: i32): Agg {
  return code >= 10080 ? A1W : code >= 1440 ? A1D : code >= 240 ? A4C : code >= 60 ? A1H : A30;
}
function sbCrt(a: Agg, code: i32, full: bool): void {
  sbTfCode(code);
  sb_text(" ");
  if (a.crD == 0) { sb_text(a.crSt == -1 ? "✗ล้ม" : "—"); return; }
  sb_text(a.crD == 1 ? "▲" : "▼");
  if (full) {
    sb_text(" กวาด "); sbPrice(a.crX);
    sb_text(" · 50% "); sbPrice((a.crH + a.crL) * 0.5); if (a.crSt >= 1) sb_text(" ✓");
    sb_text(" · เป้า "); sbPrice(a.crD == 1 ? a.crH : a.crL); if (a.crSt == 2) sb_text(" ✓");
  } else if (a.crSt == 2) sb_text(" เป้า✓");
  else if (a.crSt == 1) sb_text(" 50%✓");
}

// กรอบ CRT ของทิศหลัก (High · 50% · Low)
const ID_CRT_LN: i32 = 1500;
const ID_CRT_LB: i32 = 1503;
const crLn = mkLines(ID_CRT_LN, 3);
const crLb = mkLabels(ID_CRT_LB, 3);
const crLive = new StaticArray<bool>(3);
function drawCrt(xR: f64): void {
  const ok = crtOn && crtLines && styCrt;
  const a = crtAgg(styTfCode);
  for (let i: i32 = 0; i < 3; i++) {
    if (crLive[i]) { crLn[i].delete(); crLb[i].delete(); crLive[i] = false; }
    if (!ok || isNaN(a.crT)) continue;
    const y = i == 0 ? a.crH : i == 1 ? (a.crH + a.crL) * 0.5 : a.crL;
    crLn[i].set(a.crT, y, xR, y).color(cCRT).width(lw);
    lnStyle(crLn[i], i == 1 ? 2 : 1);
    sb_clear();
    sbTfCode(styTfCode);
    sb_text(i == 0 ? "-CRT H" : i == 1 ? "-CRT 50%" : "-CRT L");
    crLb[i].set(xR, y).text(str_tag_sb).color(cCRT).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE);
    crLive[i] = true;
  }
}

