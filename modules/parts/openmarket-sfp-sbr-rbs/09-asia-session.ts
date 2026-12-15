// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 09 · Asia session ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 820–1050) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–08 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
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
