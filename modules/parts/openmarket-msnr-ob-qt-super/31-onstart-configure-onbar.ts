// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 31 · onStart · configure · onBar ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 5116–5699) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–30 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// onStart · configure · onBar
// ════════════════════════════════════════════════════════════════
function onStart(): void {
  daysDraw = i32(p_days_draw());
  const v1 = i32(p_htf1());
  htf1Sel = v1 == i32(pc_htf1_m15) ? 15 : v1 == i32(pc_htf1_m30) ? 30 : v1 == i32(pc_htf1_h1) ? 60 : 240;
  const v2 = i32(p_htf2());
  htf2Sel = v2 == i32(pc_htf2_h1) ? 60 : v2 == i32(pc_htf2_h4) ? 240 : 1440;
  htfL = i32(p_htf_pl());
  htfR = i32(p_htf_pr());
  showN = i32(p_show_htf_n());
  pvL = i32(p_pv_l());
  pvR = i32(p_pv_r());
  zoneSw = p_zone_sw();
  zoneH = p_zone_h();
  zAway = p_zone_away();
  sLen = i32(p_swing_len());
  liqAge = i32(p_liq_age());
  sGap = i32(p_sweep_gap());
  mssWin = i32(p_mss_win());
  reqDisp = pb_req_disp();
  dispAtr = p_disp_atr();
  const vst = i32(p_story_mode());
  needStory = vst == i32(pc_story_mode_gate);
  storyPt = vst == i32(pc_story_mode_1);
  trigCd = i32(p_trig()) == i32(pc_trig_cisd);
  enShow = pb_en_draw();
  const ve = i32(p_entry_at());
  entryAt = ve == i32(pc_entry_at_nearest) ? 0 : ve == i32(pc_entry_at_deepest) ? 1 : 2;
  confA = p_conf_atr();
  slA = p_sl_atr();
  minRR = p_min_rr();
  fbR = p_fb_rr();
  enExpH = p_entry_exp_h();
  enKeep = imin(imax(i32(p_entry_keep()), 1), EN_CAP);
  trackEn = pb_track_en();
  flipOn = pb_flip_on();
  showWeak = pb_show_weak();
  minMiss = i32(p_min_miss());
  reqPD = pb_req_pd();
  useKey = pb_use_key();
  asiaS = i32(p_asia_sess_start());
  asiaE = i32(p_asia_sess_end());
  kzLS = i32(p_kz_lon_start());
  kzLE = i32(p_kz_lon_end());
  kzNS = i32(p_kz_ny_start());
  kzNE = i32(p_kz_ny_end());
  useSMT = pb_use_smt();
  showSMT = pb_show_smt();
  smtRT = pb_smt_rt();
  pspOn = pb_psp_on();
  ssmtOn = pb_ssmt_on();
  cisdOn = pb_cisd_on();
  cdMin = i32(p_cd_min());
  cdKeyOn = pb_cd_key_on();
  const ckm = i32(p_cd_keys());
  cdKOB = multiHas(ckm, 0);
  cdKFvg = multiHas(ckm, 1);
  cdKLvl = multiHas(ckm, 2);
  cdKLiq = multiHas(ckm, 3);
  cdQSs = pb_cd_q_ss();
  showCD = pb_show_cd();
  obOn = pb_ob_on();
  obWick = i32(p_ob_create()) == i32(pc_ob_create_wick_to_wick);
  obDrawHW = i32(p_ob_draw_h()) == i32(pc_ob_draw_h_wick);
  obShowLbl = pb_ob_show_lbl();
  obExt = i32(p_ob_ext());
  obMaxHA = p_ob_max_ha();
  obMaxHAH = p_ob_max_hah();
  obWickRm = i32(p_ob_remove()) == i32(pc_ob_remove_wick_fully_through);
  const otm = i32(p_ob_tfs());
  obUseC = multiHas(otm, 0);
  obUseA = multiHas(otm, 1);
  obUseB = multiHas(otm, 2);
  obUseM = multiHas(otm, 3);
  obMaxC = i32(p_ob_max_c());
  obMaxH = i32(p_ob_max_h());
  obShowTf = i32(p_ob_show_tf());
  obNearN = i32(p_ob_near());
  obScore = pb_ob_score();
  const vp = i32(p_ob_poi());
  obPoi = vp == i32(pc_ob_poi_ob) ? 2 : vp > 0 ? 1 : 0;
  const vq = i32(p_qt_mode());
  qtMode = vq == i32(pc_qt_mode_1) ? 1 : vq == i32(pc_qt_mode_amdx) ? 2 : 0;
  qtNoA = pb_qt_no_a();
  qtLines = pb_qt_lines();
  qtShow = pb_qt_show();
  qtShowU = pb_qt_show_u();
  qtDays = i32(p_qt_days());
  const vpos = i32(p_qt_pos());
  qtPos = vpos == i32(pc_qt_pos_dashboard) ? 2 : vpos > 0 ? 1 : 0;
  qtSideM = p_qt_side_m();
  qtErA = p_qt_er_a();
  qtErT = p_qt_er_t();
  qtSwD = p_qt_sw_d();
  chMode = pb_ch_mode();
  chMin = i32(p_ch_min());
  const clv = i32(p_ch_lv());
  chW = multiHas(clv, 0);
  chMo = multiHas(clv, 1);
  chGate = pb_ch_gate();
  const cem = i32(p_ch_e());
  chWQ1 = multiHas(cem, 0);
  chFri = multiHas(cem, 1);
  chMQ1 = multiHas(cem, 2);
  chBrg = pb_ch_brg();
  chNoQ1 = pb_ch_no_q1();
  chBg = pb_ch_bg();
  chLab = pb_ch_lab();
  showSM = pb_show_sm();
  showHSw = pb_show_hsw();
  styWick = pb_sty_wick();
  styBos = pb_sty_bos();
  crtOn = pb_crt_on();
  const crm = i32(p_crt_bias());
  crtW = multiHas(crm, 0);
  crtDy = multiHas(crm, 1);
  crtH4 = multiHas(crm, 2);
  crtLines = pb_crt_lines();
  crtKeyOnly = pb_crt_key();
  cCRT = fromPacked(p_col_crt());
  const hsm = i32(p_hsw_tfs());
  hsU1 = multiHas(hsm, 0);
  hsU2 = multiHas(hsm, 1);
  hsU3 = multiHas(hsm, 2);
  hsU4 = multiHas(hsm, 3);
  freshOnly = pb_fresh_only();
  ltfNear = pb_ltf_near();
  lw = i32(p_line_w());
  offs = i32(p_line_ext());
  txtSz = i32(p_txt_size());
  labShort = pb_lab_short();
  labKeep = i32(p_lab_keep());
  labMid = pb_lab_mid();
  pDec = i32(p_price_dec());
  showC = pb_show_c();
  const va = i32(p_c_tf_a());
  cTfASel = va == i32(pc_c_tf_a_h1) ? 60 : va == i32(pc_c_tf_a_h4) ? 240 : 1440;
  cNA = i32(p_c_na());
  const vb = i32(p_c_tf_b());
  cTfBSel = vb == i32(pc_c_tf_b_m15) ? 15 : vb == i32(pc_c_tf_b_m30) ? 30 : vb == i32(pc_c_tf_b_h1) ? 60 : 240;
  cNB = i32(p_c_nb());
  const com = i32(p_c_opts());
  cOpen = multiHas(com, 0);
  cSwp = multiHas(com, 1);
  cTime = multiHas(com, 2);
  showDash = pb_show_dash();
  dashPos = i32(p_dash_pos());
  dashFont = i32(p_dash_font());
  cR = fromPacked(p_col_r());
  cS = fromPacked(p_col_s());
  cQM = fromPacked(p_col_qm());
  cOCL = fromPacked(p_col_ocl());
  cSw = fromPacked(p_col_sw());
  cSMT = fromPacked(p_col_smt());
  cCD = fromPacked(p_col_cd());
  cTx = fromPacked(p_col_txt());
  cQ4 = fromPacked(p_col_q4());
  obCs = fromPacked(p_ob_c_sup());
  obCd = fromPacked(p_ob_c_dem());
  obHs = fromPacked(p_ob_h_sup());
  obHd = fromPacked(p_ob_h_dem());
  obMitC = fromPacked(p_ob_mit());
  obOp = p_ob_opacity();
  const sf = p_sess_f();
  sessMode = sf == pc_sess_f_london_kz ? 1 : sf == pc_sess_f_ny_kz ? 2 : sf == pc_sess_f_london_ny_kz ? 3 : sf == pc_sess_f_london_to_ny ? 4 : 0;
  useSess = sessMode != 0;
  ltfShowN = i32(p_ltf_show_n());
  obBars = pb_ob_bars();
  dashCompact = pb_dash_compact();
  statDays = i32(p_stat_days());
  reqFvg = pb_req_fvg();
  mint = Math.pow(10.0, -f64(pDec));
  // TF ใหญ่ 1 ตัวต่อ TF (คำนวณทุกอย่างไว้ก่อน · บทบาทผูกตอนรู้ TF กราฟ)
  A15.setup(900.0, 15);
  A30.setup(1800.0, 30);
  A1H.setup(3600.0, 60);
  A4H.setup(14400.0, 240);
  A1D.setup(86400.0, 1440);
  A4C.setup(14400.0, 240);
  A4C.sh = 10800.0;    // แท่ง H4 ตามกริด forex NY: 17:00 · 21:00 · 01:00 · 05:00 · 09:00 · 13:00
  A4C.keyT = true;
  A1W.setup(604800.0, 10080);
  A1W.sh = 345600.0;   // epoch = พฤหัส → เลื่อนให้แท่งเริ่มจันทร์ (= อาทิตย์ 18:00 NY)
  setAggFlags(A15);
  setAggFlags(A30);
  setAggFlags(A1H);
  setAggFlags(A4H);
  setAggFlags(A1D);
  for (let s: i32 = 0; s < 3; s++) { ssLast[s] = NaN; ssQ[s] = NaN; }
  for (let s: i32 = 0; s < 4; s++) {
    stGl[s] = NaN; stGlt[s] = NaN; stXl[s] = NaN; stGh[s] = NaN; stGht[s] = NaN; stXh[s] = NaN;
    stUb[s] = -100000; stDb[s] = -100000;
    stRgl[s] = NaN; stRglt[s] = NaN; stRxl[s] = NaN; stRgh[s] = NaN; stRght[s] = NaN; stRxh[s] = NaN;
    stLU[s] = false; stLD[s] = false;
  }
}

function setAggFlags(a: Agg): void {
  a.fLv = true;
  a.fSw = true;
  a.fSmt = true;
}
function aggOf(code: i32): Agg {
  if (code <= 15) return A15;
  if (code <= 30) return A30;
  if (code <= 60) return A1H;
  if (code <= 240) return A4H;
  return A1D;
}
function tfAbove(s: i32): i32 {
  return s < 900 ? 15 : s < 1800 ? 30 : s < 3600 ? 60 : s < 14400 ? 240 : 1440;
}
function configure(): void {
  configured = true;
  chSec = i32(Math.round(iv));
  if (chSec < 1) chSec = 1;
  kzOn = chSec <= 1800;
  asiaOn = chSec <= 3600;
  pdhOn = chSec < 86400;
  qtDayOk = chSec <= 3600 && 21600 % chSec == 0;
  qt90Ok = chSec <= 1800 && 5400 % chSec == 0;
  qtUOk = chSec <= 300;
  // HTF ต้องใหญ่กว่ากราฟ · ไม่ใหญ่กว่า → เลื่อนขึ้นอัตโนมัติ
  const t1u = htf1Sel;
  const t2u = htf2Sel;
  tf1Code = t1u * 60 > chSec ? t1u : tfAbove(chSec);
  tf2Code = t2u > tf1Code ? t2u : tfAbove(tf1Code * 60);
  h1On = tf1Code * 60 > chSec && tf1Code <= 1440;
  h2On = tf2Code * 60 > chSec && tf2Code > tf1Code && tf2Code <= 1440;
  aT1 = aggOf(tf1Code);
  aT2 = aggOf(imin(tf2Code, 1440));
  aM15 = A15;
  aM30 = A30;
  aH1 = A1H;
  cACode = cTfASel;
  cBCode = cTfBSel;
  aCA = aggOf(cACode);
  aCB = aggOf(cBCode);
  // Storyline ล็อกที่ HTF 2 ที่ตั้งไว้ถ้าใหญ่กว่ากราฟ · กราฟ ≥ HTF 2 ใช้ TF ถัดไป
  stySel = t2u * 60 > chSec ? (tf1Code == t2u ? 1 : 2) : 1;
  po3On = cACode * 60 > chSec;
  amdOn = qtMode != 0 && qtDayOk;
  ssmtPt = ssmtOn && useSMT && (qtDayOk || qt90Ok || qtUOk);
  scMax = 6 + (kzOn ? 1 : 0) + (po3On ? 1 : 0) + (obOn && obScore ? 1 : 0) + (qtMode == 1 && qtDayOk ? 1 : 0) + (pspOn && useSMT ? 1 : 0) + (ssmtPt ? 1 : 0) + (cisdOn ? 1 : 0);
  chAv[0] = qtUOk;
  chAv[1] = qt90Ok;
  chAv[2] = qtDayOk;
  chAv[3] = chW;
  chAv[4] = chMo;
  chNAv = (qtUOk ? 1 : 0) + (qt90Ok ? 1 : 0) + (qtDayOk ? 1 : 0) + (chW ? 1 : 0) + (chMo ? 1 : 0);
  chMinE = imin(chMin, chNAv);
  chOn = chMode && qt90Ok;
  chSOn = chOn && (useSMT || cisdOn);
  scMax += (chOn ? 1 : 0) + (chSOn ? 1 : 0) + (storyPt ? 1 : 0) + (trigCd ? 1 : 0);
}

function inWin(m: i32, s: i32, e: i32): bool {
  return s <= e ? (m >= s && m < e) : (m >= s || m < e);
}

// แท่ง TF ใหญ่ที่ปิดแล้วจาก candles stream (ทอง + สินทรัพย์เทียบ จับคู่ด้วยเวลาเปิดแท่ง)
function xrAdd(t: f64, xh: f64, xl: f64): void {
  if (isNaN(xh) || isNaN(xl)) return;
  const k = Math.floor(t / 3600.0);
  const i = i32(k % f64(XR_N));
  if (xrK[i] != k) { xrK[i] = k; xrH[i] = xh; xrL[i] = xl; }
  else { if (xh > xrH[i]) xrH[i] = xh; if (xl < xrL[i]) xrL[i] = xl; }
}
// ทุกแท่ง: รับแท่ง H1 จริงจาก stream (แท่งแรกได้ย้อนหลังทั้งชุด → ป้อน H4 / D ด้วย) · ที่เหลือรวมจากแท่งกราฟ
function feedAggs(t: f64, o: f64, h: f64, l: f64, c: f64, xh0: f64, xl0: f64): void {
  A15.beginBar();
  A30.beginBar();
  A1H.beginBar();
  A4H.beginBar();
  A1D.beginBar();
  A1W.beginBar();
  A4C.beginBar();
  if (chSec < 3600) xrAdd(t, xh0, xl0);
  const gn = in_g1h_cells();
  if (gn > 0) {
    const gv = in_g1h_view();
    // ความกว้างต่อแท่งอ่านจากขนาดข้อมูลจริง (offset · o · h · l · c · ...)
    const sd = gv.length / gn;
    // Weekly เคยรวมจากแท่งกราฟ → เริ่มใหม่จากแท่ง H1 จริง
    if (isNaN(wkFedT) && !isNaN(A1W.key)) { A1W = new Agg(); A1W.setup(604800.0, 10080); A1W.sh = 345600.0; }
    for (let j: i32 = 0; j < gn && sd >= 5; j++) {
      const b0 = j * sd;
      const tc = t + gv[b0] / 1000.0;
      const go = gv[b0 + 1];
      const gh = gv[b0 + 2];
      const gl = gv[b0 + 3];
      const gc = gv[b0 + 4];
      let xh: f64 = NaN;
      let xl: f64 = NaN;
      const k = Math.floor(tc / 3600.0);
      const i = i32(k % f64(XR_N));
      if (xrK[i] == k) { xh = xrH[i]; xl = xrL[i]; }
      A1H.pushClosed(tc, go, gh, gl, gc, xh, xl);
      nyS.update(tc);
      const off = f64(nyS.offsetSec());
      // Weekly: สร้างจากแท่ง H1 จริงทั้งชุด (กราฟเล็กโหลดย้อนหลังไม่ถึง 2 สัปดาห์)
      if (isNaN(wkFedT) || tc > wkFedT) { A1W.feed(tc, off, go, gh, gl, gc, NaN, NaN); wkFedT = tc; }
      wkAdd(tc, off, go, gh, gl, gc);   // ตาราง Weekly ไม่ขึ้นกับลำดับที่ stream ส่งมา
      // ย้อนหลังก่อนแท่งแรกของกราฟ → สร้างแท่ง H4 / D จากแท่ง H1 จริง
      if (!seeded && tc < t) {
        A4H.feed(tc, off, go, gh, gl, gc, NaN, NaN);
        A4C.feed(tc, off, go, gh, gl, gc, NaN, NaN);
        A1D.feed(tc, off, go, gh, gl, gc, NaN, NaN);
      }
    }
  }
  seeded = true;
  A15.feed(t, nyOff, o, h, l, c, xh0, xl0);
  A30.feed(t, nyOff, o, h, l, c, xh0, xl0);
  A1H.feed(t, nyOff, o, h, l, c, xh0, xl0);
  A4H.feed(t, nyOff, o, h, l, c, xh0, xl0);
  A4C.feed(t, nyOff, o, h, l, c, xh0, xl0);
  A1D.feed(t, nyOff, o, h, l, c, xh0, xl0);
  if (isNaN(wkFedT)) A1W.feed(t, nyOff, o, h, l, c, xh0, xl0);   // ไม่มี stream H1 → ใช้แท่งกราฟ
  // High/Low ของสัปดาห์ปัจจุบันจากแท่งกราฟ (รวมแท่งที่กำลังเดิน)
  const wk = Math.floor((t + nyOff + 21600.0 - 345600.0) / 604800.0);
  if (wk != wkLiveK) { wkLiveK = wk; wkLiveH = h; wkLiveL = l; }
  else { if (h > wkLiveH) wkLiveH = h; if (l < wkLiveL) wkLiveL = l; }
  A1H.formTick(t, o, h, l, c);
}

// อัปเดตทุกแท่ง (รวมแท่งที่กำลังเดิน · แท่งที่กำลังเดินถูกย้อนสถานะทุกครั้งที่อัปเดต)
function pre(t: f64, o: f64, h: f64, l: f64, c: f64, xh0: f64, xl0: f64, last: bool): void {
  // ── ATR TF กราฟ (atrPrev = ATR แท่งก่อน)
  atrPrev = atr;
  const pc = bC.ago(1);
  const tr = isNaN(pc) ? h - l : Math.max(h - l, Math.max(Math.abs(h - pc), Math.abs(l - pc)));
  if (atrN < 14) {
    atrSum += tr;
    atrN += 1;
    atr = atrSum / f64(atrN);
  } else {
    atr = (atr * 13.0 + tr) / 14.0;
  }
  tol = atr * TOL_A;

  // ── TF ใหญ่ (แท่งก่อนหน้าปิด → คำนวณเลเวล / Storyline / OB / Sweep / SMT ของ TF นั้น)
  feedAggs(t, o, h, l, c, xh0, xl0);
  qtAtrH1 = chSec < 3600 ? aH1.atr : chSec == 3600 ? atrPrev : NaN;
  zAtr = chSec <= 3600 && !isNaN(qtAtrH1) ? qtAtrH1 : atr;

  // ── Storyline (มาจาก TF นั้นโดยตรง)
  wkCrt();
  // ทิศหลัก: CRT TF ใหญ่สุดที่ยังทำงาน (W → D → H4) · ไม่มี → ทิศ HTF 2 (ไม่ใช้ H1 แทน)
  let sg: i32 = 0;
  let sc: i32 = stySel == 1 ? tf1Code : tf2Code;
  styCrt = false;
  if (crtOn) {
    if (crtW && A1W.live()) { sg = A1W.crD; sc = 10080; }
    else if (crtDy && chSec < 86400 && A1D.live()) { sg = A1D.crD; sc = 1440; }
    else if (crtH4 && chSec < 14400 && crtAgg(240).live()) { sg = crtAgg(240).crD; sc = 240; }
    styCrt = sg != 0;
  }
  if (sg == 0) sg = stySel == 1 ? (h1On ? aT1.sty() : 0) : (h2On ? aT2.sty() : 0);
  styG = sg;
  styTfCode = sc;

  // ── PDH/PDL (วันเทรดเริ่ม 18:00 NY) · Asia H/L · Killzone
  const dk = nyT.dayKey();
  if (dk != dayKeyP && nyT.weekday() == 1) wkO = o;
  if (dk != dayKeyP) {
    if (dayKeyP >= 0) { pdh = dayHi; pdl = dayLo; }
    dayKeyP = dk;
    dayHi = h;
    dayLo = l;
  } else {
    if (h > dayHi) dayHi = h;
    if (l < dayLo) dayLo = l;
  }
  const mN = ny.hour() * 60 + ny.minute();
  inAsia = asiaOn && inWin(mN, asiaS, asiaE);
  if (inAsia) {
    curAH = inAsiaP ? Math.max(curAH, h) : h;
    curAL = inAsiaP ? Math.min(curAL, l) : l;
  } else if (inAsiaP) {
    aH = curAH;
    aL = curAL;
  }
  inAsiaP = inAsia;
  inKz = kzOn && (inWin(mN, kzLS, kzLE) || inWin(mN, kzNS, kzNE));

  // ── OB: สร้างโซน TF กราฟ (แท่งปิด) · โหลดโซน TF ใหญ่ · อัปเดต Mitigated / ลบ
  if (obOn) {
    if (obUseC && !last) {
      obDetect(bO, bH, bL, bC, bT, isNaN(atrPrev) ? atr : atrPrev, obMaxHA, true);
      if (obS) { zCreate(true, obSTop, obSBot, obT1); obBarMark(true); }
      if (obD) { zCreate(false, obDTop, obDBot, obT1); obBarMark(false); }
    }
    if (obUseA && h1On && (aT1.justClosed || !obLd1)) { zLoad(1, aT1.ob); obLd1 = true; }
    if (obUseB && h2On && (aT2.justClosed || !obLd2)) { zLoad(2, aT2.ob); obLd2 = true; }
    if (obUseM && chSec < 1800 && tf1Code != 30 && tf2Code != 30 && (A30.justClosed || !obLd3)) { zLoad(3, A30.ob); obLd3 = true; }
    zUpdate(h, l, c);
  }
  ifvgUpdate(h, l, c);

  // ── QT: Q ของวัน / 90m / Micro + Q1 ของเซสชัน + True Open
  qtMin = (mN + 360) % 1440;
  qtDQ = qtMin / 360;
  qtMQ = (qtMin % 360) / 90;
  qtB90 = qtMin / 90;
  qtUQ = ((qtMin % 90) * 2) / 45;
  if (qtDQ != pDQ) {
    qsH = h; qsL = l; qsHT = t; qsLT = t;
    qsTO = NaN; qsTOT = NaN;
    qsMH = false; qsML = false;
    if (qtDQ == 0) { qdH = h; qdL = l; qdMH = false; qdML = false; }
    if (qtDQ == 1) { qdTO = o; qdTOT = t; }
  } else if (qtMQ == 0) {
    if (h > qsH) { qsH = h; qsHT = t; }
    if (l < qsL) { qsL = l; qsLT = t; }
  } else {
    if (qtMQ == 1 && pMQ == 0) { qsTO = o; qsTOT = t; }
    if (h > qsH) qsMH = true;
    if (l < qsL) qsML = true;
  }
  if (qtDQ == 0 && pDQ == 0) { qdH = nmax(qdH, h); qdL = nmin(qdL, l); }
  if (qtDQ > 0 && !isNaN(qdH)) {
    if (h > qdH) qdMH = true;
    if (l < qdL) qdML = true;
  }
  if (qtB90 != pB90) { quTO = NaN; quTOT = NaN; }
  else if (qtUQ == 1 && pUQ == 0) { quTO = o; quTOT = t; }
  qcD.upd(qtDQ == 0 && pDQ != 0, qtDQ, qtMin % 360 < 90, o, h, l, c, pc, xh0, xl0);
  qcS.upd(qtDQ != pDQ, qtMQ, qtMin % 90 < 23, o, h, l, c, pc, xh0, xl0);
  qcU.upd(qtB90 != pB90, qtUQ, ((qtMin % 90) * 2) % 45 < 12, o, h, l, c, pc, xh0, xl0);
  const newDay = pQtMin >= 0 && qtMin < pQtMin;
  pDQ = qtDQ;
  pMQ = qtMQ;
  pB90 = qtB90;
  pUQ = qtUQ;
  pQtMin = qtMin;

  // ── ⛓ Chain ของแท่งนี้
  chSecNow = secOfTradeDay(ny);
  chWQ = wkQOf(nyT.weekday());
  chMQ = moQOf(nyT.weekday(), nyT.dayOfMonth());
  fillChain(chSecNow, chWQ, chMQ);
  chainOf();
  chN = rN;
  chS = rS;
  chP = rP;
  chAct = chOn && chMinE >= 2 && chN >= chMinE;
  const sig = chAct ? chPack() * 100 + chS * 10 + chN : -1;
  const chNew = chAct && sig != chSig;
  chSig = sig;
  if (chNew) chT0 = t;
  if (chLab && chNew && !last && inDraw) {
    // Chain ใหม่ที่เกิดติดกัน (ภายใน 45 นาที) → ใช้ป้ายเดิม (กันป้าย ⛓ ซ้อนกัน)
    const pv = (chHead - 1 + N_CH) % N_CH;
    let id = chHead;
    if (chLive[pv] && t - chLbT[pv] <= 2700.0) id = pv;
    else chHead = (chHead + 1) % N_CH;
    const lb = chLb[id];
    if (chLive[id]) lb.delete();
    chLbT[id] = t;
    sb_clear();
    sb_text("⛓ ");
    sbChainPk(chPack());
    sbFit();
    lb.set(t, h).text(str_tag_sb);
    const pcol = chP == 0 ? ink.GRAY : chP == 1 ? cR : chP == 2 ? cS : chP == 3 ? cQ4 : ink.ORANGE;
    lb.color(pcol).size(txtSz).align(ALIGN_DEFAULT).valign(VALIGN_BOTTOM);
    sb_clear();
    sbPhase(chP);
    sb_text(" · Chain ");
    sb_int(i64(chN));
    sb_text(" ระดับ");
    sbFit();
    lb.tooltip(str_tip_sb);
    chLive[id] = true;
  }

  // ── CISD (แท่งปิด · ก่อน Engine ลบ swing ที่ถูกกวาด)
  if ((cisdOn || trigCd) && !last) cisdStep(o, h, l, c, t);
  if (!last) cdPrune(h, l);

  // ── ขึ้นวันเทรดใหม่ (18:00 NY) → ยกเลิกโซน / Setup ที่ค้างจากวันก่อน
  if (newDay && !last && ss != 0 && !isNaN(zTime) && zTime < t) {
    evLineDel(msId);
    msId = -1;
    ss = 0;
    skipCode = 0;
  }
}

function onBar(): void {
  const t = bar.time();
  const o = bar.open();
  const h = bar.high();
  const l = bar.low();
  const c = bar.close();
  const xo0 = in_x_open();
  const xh0 = in_x_high();
  const xl0 = in_x_low();
  const xc0 = in_x_close();
  const last = bar.isLast();
  isLastBar = last;
  sigMss = 0;
  flipSig = 0;
  if (isNaN(t) || isNaN(c)) return;

  ny.update(t);
  nyT.update(t + 21600.0);
  nyOff = f64(ny.offsetSec());
  if (!isNaN(prevT) && t - prevT > 0.0 && t - prevT < iv) iv = t - prevT;
  prevT = t;
  bi += 1;
  bO.push(o);
  bH.push(h);
  bL.push(l);
  bC.push(c);
  bT.push(t);
  xO.push(xo0);
  xH.push(xh0);
  xL.push(xl0);
  xC.push(xc0);
  lastT = t;

  if (!configured) {
    if (bi >= 12 && iv < Infinity) configure();
    else {
      // ยังไม่รู้ TF กราฟ: รับแท่ง TF ใหญ่ไว้ก่อน (ชุดย้อนหลังมาที่แท่งแรก)
      feedAggs(t, o, h, l, c, xh0, xl0);
      return;
    }
  }
  const rem = f64(bar.count() - 1 - bi) * iv;
  inDraw = rem <= f64(daysDraw) * 86400.0;
  inHsWin = rem <= HS_DAYS * 86400.0;
  inRecent = rem <= 8.0 * 3600.0;
  inQtWin = rem <= f64(qtDays) * 86400.0;

  // แท่งล่าสุดที่ปิดแล้วจริง (ถึงช่วงพักตลาด 17:00 NY / เสาร์-อาทิตย์) → คำนวณ Engine ได้เหมือนแท่งปิด
  const mOpen = ny.hour() * 60 + ny.minute();
  lastClosedBar = last && mOpen < 1020 && f64(mOpen) * 60.0 + iv >= 61200.0;
  const live = last && !lastClosedBar;
  // นาฬิกา: แท่ง 1 นาทีที่กำลังเดิน (ไม่มี → เวลาแท่ง)
  nowT = t + iv * 0.5;
  if (lastClosedBar) nowT = t + iv;
  // Session filter (เวลา NY · ใช้กรอบ Killzone)
  inSess = !useSess
    || ((sessMode == 1 || sessMode == 3) && inWin(mOpen, kzLS, kzLE))
    || ((sessMode == 2 || sessMode == 3) && inWin(mOpen, kzNS, kzNE))
    || (sessMode == 4 && inWin(mOpen, 120, 720));

  pre(t, o, h, l, c, xh0, xl0, live);

  // QT วัน / 90m: ทิศสำหรับ Score (คำนวณระหว่างรอ MSS)
  if (!live && (ss == 2 || ss == 3)) {
    qdDirG = qtText(qcD, qtSide(qcD, QT_SIDE_D * qtAtrH1), styG, false, NaN, -1, NaN, -1);
    qsDirG = qtText(qcS, qtSide(qcS, QT_SIDE_S * qtAtrH1), styG, false, NaN, -1, NaN, -1);
  }
  if (!live) engine(t, o, h, l, c, xh0, xl0);
  if (inDraw && !live) evPrune(t);

  // ── SMT เรียลไทม์ (ทุกแท่ง · เส้นวาดเฉพาะแท่งล่าสุด)
  const on1 = useSMT && h1On && aT1.code * 60 > chSec;
  const on2 = useSMT && h2On && aT2.code * 60 > chSec;
  smtLive(0, useSMT, pGL, pGT, pXL, pGH, pHT, pXH, false, t, h, l, xh0, xl0);
  smtLive(1, on1, stGl[1], stGlt[1], stXl[1], stGh[1], stGht[1], stXh[1], true, t, h, l, xh0, xl0);
  smtLive(2, on2, stGl[2], stGlt[2], stXl[2], stGh[2], stGht[2], stXh[2], true, t, h, l, xh0, xl0);

  // ── Outputs
  out_storyline(f64(styG));
  out_chain_len(chAct ? f64(chN) : 0.0);
  const sb1 = sigMss == 1 || flipSig == 1;
  const ss1 = sigMss == -1 || flipSig == -1;
  out_sig_buy(sb1 ? 1.0 : 0.0);
  out_sig_sell(ss1 ? 1.0 : 0.0);
  out_ch_on(chBg && chAct && inQtWin ? 1.0 : 0.0);
  out_ch_ph(f64(chP < 0 ? 0 : chP));
  out_qt_on(qtBg && qtDayOk && inQtWin ? 1.0 : 0.0);
  out_qt_dq(f64(qtDQ));

  if (last) drawLast(t, c);
}
