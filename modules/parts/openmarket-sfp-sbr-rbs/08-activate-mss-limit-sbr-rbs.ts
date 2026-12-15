// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 08 · Activate: MSS ยืนยัน → Limit ที่ SBR / RBS ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 624–819) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–07 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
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

