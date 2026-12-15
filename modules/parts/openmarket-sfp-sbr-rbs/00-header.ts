// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 00 · ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 1–86) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: —
// ─────────────────────────────────────
//@lang=wrun-ts
// ════════════════════════════════════════════════════════════════
// SFP SBR/RBS — OpenMarket (wrun) · v3 · 2026-11-29
// พอร์ตจาก Pine: tradingview/sfp-sbr-rbs/main (Sweep + MSS → Limit Entry ที่ SBR / RBS)
// repo mubdee/Trading-view-Indy- · ใช้กับ OpenMarket (openmarket.xyz) เท่านั้น
//
// เงื่อนไข: Sweep liquidity → MSS (ปิดเนื้อเทียนทะลุ + แท่ง MSS ต้องสร้าง FVG) → ตั้ง Limit ที่ SBR / RBS ทันที
//   Bear: SBR = ก้น body ของแท่ง swing low ที่ถูกทะลุ → Sell Limit · Bull: RBS = หัว body ของแท่ง swing high ที่ถูกทะลุ → Buy Limit
//   Sweep: ไส้ต้องลึก 0.05–2 ATR (v3) · แท่งหลัง Sweep มีไส้เลยแท่ง Sweep (ก่อน MSS) = ยกเลิก
// SL: 1000 points (XAUUSD 1 point = 0.01 → $10 @ 0.01 lot) · ปลายไส้ sweep ใกล้กว่า → ใช้ปลายไส้
// TP = liquidity ฝั่งตรงข้ามที่ยังไม่ถูกกวาด (ตั้งตอนเข้าออเดอร์)
// ต่างจาก Pine: ไม่มีตัวกรอง Volume LTF (OpenMarket ไม่มีแท่งย่อยโดยไม่ใช้ slot) · ผลแท่งที่แตะทั้ง SL และ TP นับ SL ก่อน
// · คำนวณทุกแท่งที่กราฟโหลด · ใช้ 1 slot · ตั้ง Alert ได้ (Sweep · SFP + MSS · Retest)
// ════════════════════════════════════════════════════════════════

// ───────── Settings ─────────
param.bool("confirm_close", false, { label: "ยืนยันเมื่อแท่งปิด (ปิด = เห็นสัญญาณระหว่างแท่ง)", group: "Setup/General" });
param.bool("show_bull", true, { label: "Bullish SFP", group: "Setup/1) Liquidity", row: "s0" });
param.bool("show_bear", true, { label: "Bearish SFP", group: "Setup/1) Liquidity", row: "s0" });
param.choice("liq_mode", ["All", "Key only"], "All", { label: "ใช้ Liquidity", group: "Setup/1) Liquidity", hint: "Key only = เฉพาะ EQH/EQL · PDH/PDL · PWH/PWL · Asia · HTF" });
param.int("piv_l", 5, { min: 1, max: 20, label: "Swing: Left", group: "Setup/1) Liquidity", row: "p" });
param.int("piv_r", 2, { min: 1, max: 10, label: "Right", group: "Setup/1) Liquidity", row: "p" });
param.int("liq_age", 25, { min: 0, max: 500, label: "Sweep เฉพาะ swing ที่เกิดภายใน (แท่ง · 0 = ไม่จำกัด)", group: "Setup/1) Liquidity" });
param.bool("liq_age_key", false, { label: "ใช้อายุกับ PDH/PDL · PWH/PWL · Asia · HTF ด้วย", group: "Setup/1) Liquidity" });
param.int("max_lv", 10, { min: 1, max: 40, label: "จำนวนระดับที่ติดตาม (ต่อฝั่ง)", group: "Setup/1) Liquidity" });
param.bool("use_eq", true, { label: "Equal Highs/Lows", group: "Setup/1) Liquidity", row: "eq" });
param.number("eq_tol", 0.1, { min: 0.01, max: 2, step: 0.01, label: "Tolerance (x ATR)", group: "Setup/1) Liquidity", row: "eq", when: "use_eq" });
param.bool("use_pd", true, { label: "PDH/PDL", group: "Setup/1) Liquidity", row: "k" });
param.bool("use_pw", true, { label: "PWH/PWL", group: "Setup/1) Liquidity", row: "k" });
param.bool("use_asia", true, { label: "Asia H/L", group: "Setup/1) Liquidity", row: "k2" });
param.bool("use_htf_lv", false, { label: "HTF candle H/L", group: "Setup/1) Liquidity", row: "k2" });
param.session("asia", "00:00-07:00", { tz: "UTC", label: "Asia session", group: "Setup/1) Liquidity", when: "use_asia" });
param.choice("rej_mode", ["Close", "Body"], "Close", { label: "แท่ง Sweep ต้องปิดกลับด้วย", group: "Setup/2) Sweep" });
param.number("sweep_min", 0.05, { min: 0, max: 2, step: 0.05, label: "ลึกอย่างน้อย (x ATR)", group: "Setup/2) Sweep", row: "d" });
param.number("sweep_max", 2.0, { min: 0, max: 10, step: 0.1, label: "ลึกไม่เกิน (x ATR · 0 = ปิด)", group: "Setup/2) Sweep", row: "d" });
param.bool("no_wick_x", true, { label: "ยกเลิกถ้าแท่งหลัง Sweep มีไส้เลยแท่ง Sweep (ก่อน MSS)", group: "Setup/2) Sweep" });
param.int("sweep_gap", 2, { min: 0, max: 20, label: "เว้นแท่งระหว่าง swing กับแท่ง Sweep อย่างน้อย", group: "Setup/2) Sweep" });
param.int("int_l", 3, { min: 1, max: 10, label: "Swing ล่าสุด: Left", group: "Setup/3) MSS", row: "i" });
param.int("int_r", 1, { min: 1, max: 10, label: "Right", group: "Setup/3) MSS", row: "i" });
param.choice("mss_mode", ["Swept swing", "Pullback"], "Swept swing", { label: "ระดับ MSS", group: "Setup/3) MSS", hint: "Swept swing = ต้นขาที่ส่งราคาไปกวาด liquidity · Pullback = pullback ล่าสุด ≥ 1 ATR" });
param.choice("break_mode", ["Close", "Full Body"], "Close", { label: "ทะลุด้วย", group: "Setup/3) MSS" });
param.choice("disp_mode", ["Off", "Body ATR", "FVG", "Body ATR or FVG"], "Off", { label: "Displacement (ตัวกรองเสริม)", group: "Setup/3) MSS" });
param.number("disp_atr", 0.8, { min: 0.1, max: 5, step: 0.1, label: "Body ขั้นต่ำ (x ATR)", group: "Setup/3) MSS" });
param.int("conf_bars", 20, { min: 1, max: 50, label: "ต้องทะลุภายใน (แท่ง)", group: "Setup/3) MSS" });
param.bool("show_pending", true, { label: "แสดง SFP ที่รอ MSS (จาง)", group: "Setup/3) MSS" });
param.bool("req_fvg", true, { label: "แท่ง MSS ต้องสร้าง FVG", group: "Setup/3) MSS" });
param.choice("bias_mode", ["Off", "EMA", "Premium/Discount", "EMA + P/D"], "Off", { label: "HTF Bias filter", group: "Filter/4) HTF Bias" });
param.choice("htf_tf", ["H1", "H4", "D"], "H4", { label: "HTF", group: "Filter/4) HTF Bias" });
param.int("htf_ema", 50, { min: 1, max: 200, label: "EMA length (HTF)", group: "Filter/4) HTF Bias" });
param.int("pd_len", 50, { min: 5, max: 200, label: "P/D range (HTF bars)", group: "Filter/4) HTF Bias" });
param.bool("use_sess", false, { label: "เอาเฉพาะ SFP ใน London / NY", group: "Filter/5) Session" });
param.session("sess_lon", "07:00-10:00", { tz: "UTC", label: "London", group: "Filter/5) Session", when: "use_sess" });
param.session("sess_ny", "12:30-15:30", { tz: "UTC", label: "New York", group: "Filter/5) Session", when: "use_sess" });
param.int("z_ext", 10, { min: 0, max: 100, label: "เส้น Entry ยื่นไปทางขวา (แท่ง)", group: "Trade/6) Entry" });
param.bool("show_tp", true, { label: "แสดง TP / SL", group: "Trade/7) Trade & Risk" });
param.choice("tp_pick", ["Nearest", "Key first"], "Key first", { label: "TP = Liquidity", group: "Trade/7) Trade & Risk" });
param.bool("tp_int", true, { label: "รวม internal swing (iH/iL) เป็นเป้า TP", group: "Trade/7) Trade & Risk" });
param.number("tp_min_rr", 1.0, { min: 0, max: 10, step: 0.1, label: "ข้ามเป้าที่ RR ต่ำกว่า (0 = ไม่กรอง)", group: "Trade/7) Trade & Risk" });
param.int("fill_bars", 0, { min: 0, max: 500, label: "ต้องถึง Entry ภายใน (แท่ง · 0 = ไม่จำกัด)", group: "Trade/7) Trade & Risk" });
param.choice("sl_mode", ["Points", "USD"], "Points", { label: "SL ตั้งจาก", group: "Trade/7) Trade & Risk" });
param.number("sl_pts", 1000, { min: 1, max: 100000, step: 10, label: "SL (points)", group: "Trade/7) Trade & Risk", row: "sl" });
param.number("sl_usd", 10, { min: 0.01, max: 100000, step: 1, label: "SL (USD)", group: "Trade/7) Trade & Risk", row: "sl" });
param.number("pt_size", 0.01, { min: 0.00001, max: 100, step: 0.001, label: "1 point = ราคาเท่าไร", group: "Trade/7) Trade & Risk" });
param.number("lot", 0.01, { min: 0.01, max: 100, step: 0.01, label: "Lot", group: "Trade/7) Trade & Risk", row: "lt" });
param.number("ct_size", 100, { min: 0.0001, max: 1000000, step: 1, label: "Contract size / lot", group: "Trade/7) Trade & Risk", row: "lt" });
param.number("capital", 100, { min: 1, max: 100000000, step: 1, label: "ทุน (USD) · แสดงใน Dashboard", group: "Trade/7) Trade & Risk", when: "show_dash" });
param.bool("sl_wick", true, { label: "SL ไม่ถึงระยะที่ตั้ง → ใช้ปลายไส้ sweep", group: "Trade/7) Trade & Risk", row: "sw" });
param.number("sl_wbuf", 0, { min: 0, max: 10000, step: 10, label: "buffer (points)", group: "Trade/7) Trade & Risk", row: "sw", when: "sl_wick" });
param.int("max_show", 2, { min: 1, max: 10, label: "แสดง SFP ล่าสุด (ต่อฝั่ง)", group: "แสดงผล/บนกราฟ" });
param.int("max_age", 150, { min: 0, max: 2000, label: "ลบเมื่อเก่าเกิน (แท่ง · 0 = ไม่จำกัด)", group: "แสดงผล/บนกราฟ" });
param.bool("show_lbl", true, { label: "Label SFP", group: "แสดงผล/บนกราฟ", row: "d0" });
param.bool("show_ln", true, { label: "เส้น Liquidity", group: "แสดงผล/บนกราฟ", row: "d0" });
param.bool("show_mss", true, { label: "เส้น MSS", group: "แสดงผล/บนกราฟ", row: "d1" });
param.bool("show_hist", true, { label: "ลูกศรประวัติ SFP + MSS", group: "แสดงผล/บนกราฟ", row: "d1" });
param.bool("show_swp", false, { label: "จุดประวัติ Sweep (รวมที่ไม่เกิด MSS)", group: "แสดงผล/บนกราฟ" });
param.bool("keep_done", true, { label: "เก็บ setup ที่จบแล้ว (จาง + ป้ายผล)", group: "แสดงผล/บนกราฟ" });
param.int("max_done", 30, { min: 1, max: 30, label: "จำนวน setup ที่จบแล้วที่แสดง (ต่อฝั่ง)", group: "แสดงผล/บนกราฟ", when: "keep_done" });
param.int("txt_size", 11, { min: 8, max: 16, label: "ขนาดตัวอักษร (px)", group: "แสดงผล/บนกราฟ", row: "tx" });
param.int("price_dec", 2, { min: 0, max: 6, label: "ทศนิยมราคา", group: "แสดงผล/บนกราฟ", row: "tx" });
param.bool("show_dash", true, { label: "Dashboard", group: "แสดงผล/Dashboard" });
param.choice("dash_pos", ["Top Right", "Bottom Right", "Top Left", "Bottom Left"], "Top Right", { label: "ตำแหน่ง", group: "แสดงผล/Dashboard", when: "show_dash" });
param.color("bull_col", "#089981", { label: "Bull", group: "สี/เส้นและป้าย", row: "c1" });
param.color("bear_col", "#f23645", { label: "Bear", group: "สี/เส้นและป้าย", row: "c1" });
param.color("win_col", "#26a69a", { label: "ผล: TP", group: "สี/เส้นและป้าย", row: "c2", when: "keep_done" });
param.color("loss_col", "#ef5350", { label: "SL", group: "สี/เส้นและป้าย", row: "c2", when: "keep_done" });

