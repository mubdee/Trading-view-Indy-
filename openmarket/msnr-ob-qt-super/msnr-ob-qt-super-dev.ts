//@lang=wrun-ts
// ════════════════════════════════════════════════════════════════
// MSNR × SMC + OB WEEK v3 — OpenMarket (wrun) · 2026-11-29 (แยกจาก v2 · ตัวเดิมไม่แก้) · 2026-11-30 DEV: Storyline เป็นคะแนน · CISD แทน MSS · Entry MSNR (A/V จาก H1/H4) · OB M30 · ไม่วาดเส้นจุดเข้า
// พอร์ตจาก Pine: indicators/msnr-smc-ob-week/main (WEEK (1) = DAY (1)-(6) ครบ + ⛓ Chain สัปดาห์/เดือน + D + E)
// repo mubdee/Trading-view-Indy- · ใช้กับ OpenMarket (openmarket.xyz) เท่านั้น
//
// Flow (เหมือนตัว DAY ทุกเงื่อนไข):
//   เลเวล MSNR ของ HTF (H1/H4) ที่ยัง Fresh / OB TF ใหญ่ = POI
//   → ราคาแตะ → Sweep บน TF กราฟ → MSS (ปิดเนื้อเทียนทะลุ)
//   → Limit ที่เลเวล MSNR ในขา MSS (RBS/SBR ของแท่ง swing · A/V · QM · OCL)
//   Score: Key · Disp · FVG · ทับ HTF · PD · KZ · SMT · SSMT · PO3 · OB · AMDX · PSP · CISD · ⛓ · ⛓S
//
// ต่างจาก TradingView:
//   · Engine คำนวณทุกแท่งที่กราฟโหลด (ไม่จำกัดวัน / ไม่จำกัด calc_bars) → เลื่อนกราฟย้อนหลังดู Setup เก่าได้
//   · วาดย้อนหลังตาม 'วาดย้อนหลัง (วันเทรด)' · Dashboard มีแถวสถิติจุดเข้าย้อนหลัง
//   · v3: ดึงแท่ง H1 จริงย้อนหลัง 5000 แท่ง (candles stream) → H1 / H4 / D มีเลเวล · Storyline · OB TF ใหญ่
//     ครบตั้งแต่เปิดกราฟ ไม่ต้องเลื่อนกราฟ (M15 / M30 ยังรวมจากแท่งกราฟ) · ใช้ 2 slots (Free มี 3)
//   · v3: ตั้ง Alert บน cloud ไม่ได้ (OpenMarket ไม่รับ Alert ของ indicator ที่อ่าน candles stream) → ใช้ v2 ถ้าต้องการ Alert
//   · SMT / SSMT / PSP อ่านสินทรัพย์เทียบ (ค่าเริ่ม FX_OTC:XAG/USD) ที่ TF กราฟ
//   · สีทุกเส้นเลือกเองได้ (หน้า 'สี') · ค่าเริ่มตั้งไว้สำหรับธีมมืด
// ใช้กราฟ ≤ H1 (⛓ Chain ใช้กราฟ ≤ M30 · QT Micro ใช้กราฟ ≤ M5)
// ════════════════════════════════════════════════════════════════

// ───────── Settings ─────────
// หน้า: Setup
param.int("days_draw", 5, { min: 1, max: 60, label: "วาดย้อนหลัง (วันเทรด)", group: "Setup/ย้อนหลัง", hint: "Engine คำนวณทุกแท่งที่กราฟโหลดเสมอ · ค่านี้คุมแค่ช่วงที่วาด Sweep / SMT / MSS / CISD / จุดเข้า และช่วงที่นับสถิติ (เลื่อนกราฟย้อนหลังให้โหลดแท่งเพิ่ม)" });
param.choice("htf1", ["M15", "M30", "H1", "H4"], "H1", { label: "HTF 1 (เลเวล)", group: "Setup/Higher Timeframe (POI)" });
param.choice("htf2", ["H1", "H4", "D"], "H4", { label: "HTF 2 (เลเวล + Storyline)", group: "Setup/Higher Timeframe (POI)", hint: "HTF ต้องใหญ่กว่ากราฟ · ไม่ใหญ่กว่า → เลื่อนขึ้นอัตโนมัติ (กราฟ H1 → H4 + D)" });
param.int("htf_pl", 3, { min: 1, max: 10, label: "HTF Pivot ซ้าย", group: "Setup/Higher Timeframe (POI)", row: "hpv" });
param.int("htf_pr", 2, { min: 1, max: 10, label: "HTF Pivot ขวา", group: "Setup/Higher Timeframe (POI)", row: "hpv" });
param.int("show_htf_n", 2, { min: 1, max: 10, label: "แสดงเลเวล HTF ใกล้ราคา (ฝั่งละ)", group: "Setup/Higher Timeframe (POI)" });
param.int("pv_l", 5, { min: 1, max: 20, label: "เลเวล MSNR TF กราฟ: Pivot ซ้าย", group: "Setup/เลเวล MSNR บน TF กราฟ", row: "lpv" });
param.int("pv_r", 3, { min: 1, max: 10, label: "Pivot ขวา", group: "Setup/เลเวล MSNR บน TF กราฟ", row: "lpv" });
param.number("zone_sw", 0.3, { min: 0, max: 3, step: 0.05, label: "Sweep ต้องเกิดใกล้เลเวล HTF ไม่เกิน (x ATR H1)", group: "Setup/SMC: Sweep → MSS", hint: "ใช้ ATR H1 → ระยะเท่ากันทุก TF กราฟ (0.3 ATR H1 ≈ 1 ATR M5)" });
param.number("zone_h", 3.0, { min: 0.25, max: 48, step: 0.25, label: "โซนรอ Sweep หลังแตะเลเวล HTF (ชั่วโมง)", group: "Setup/SMC: Sweep → MSS" });
param.number("zone_away", 1.0, { min: 0.1, max: 5, step: 0.1, label: "ยกเลิกโซนเมื่อราคาวิ่งออกจากเลเวลเกิน (x ATR H1)", group: "Setup/SMC: Sweep → MSS" });
param.int("swing_len", 3, { min: 1, max: 10, label: "Swing length (liquidity)", group: "Setup/SMC: Sweep → MSS" });
param.int("liq_age", 25, { min: 5, max: 200, label: "Sweep เฉพาะ swing ที่เกิดภายใน (แท่ง)", group: "Setup/SMC: Sweep → MSS" });
param.int("sweep_gap", 1, { min: 0, max: 10, label: "แท่ง Sweep ต้องห่าง swing อย่างน้อย (แท่งคั่น)", group: "Setup/SMC: Sweep → MSS" });
param.int("mss_win", 20, { min: 2, max: 200, label: "MSS ต้องเกิดภายใน (แท่งหลัง Sweep)", group: "Setup/SMC: Sweep → MSS" });
param.bool("req_disp", false, { label: "แท่ง MSS ต้องมี Displacement", group: "Setup/SMC: Sweep → MSS", row: "dsp" });
param.number("disp_atr", 0.8, { min: 0.1, max: 5, step: 0.1, label: "body ≥ (x ATR)", group: "Setup/SMC: Sweep → MSS", row: "dsp", when: "req_disp" });
param.choice("trig", ["CISD", "MSS"], "CISD", { label: "ตัวยืนยันหลัง Sweep", group: "Setup/SMC: Sweep → MSS", hint: "CISD = เร็วกว่า (MSS เป็นคะแนน +1) | MSS = แบบเดิม" });
param.bool("req_fvg", false, { label: "แท่ง MSS ต้องสร้าง FVG", group: "Setup/SMC: Sweep → MSS" });

// หน้า: Entry
param.choice("story_mode", ["บังคับ (Gate)", "ให้คะแนน (+1)", "ปิด (Off)"], "ให้คะแนน (+1)", { label: "ทิศ Storyline (POI ตรงทิศ H4)", group: "Entry/Entry (MSNR)", hint: "บังคับ = แตะ POI สวนทิศ Storyline ไม่เปิดโซน | ให้คะแนน = เปิดทุกทิศ ตรงทิศ +1 (ไม้เยอะขึ้น) | ปิด = ไม่สนทิศ" });
param.bool("sty_wick", true, { label: "Storyline: swing ใช้ไส้ (ปิด = ใช้ราคาปิดแบบเดิม)", group: "Setup/Storyline · CRT" });
param.bool("sty_bos", false, { label: "Storyline: BOS ปิดทะลุ swing = เปลี่ยนทิศ", group: "Setup/Storyline · CRT", hint: "ปิด (ค่าเริ่ม) = เปลี่ยนทิศด้วย CRT / Rejection เท่านั้น" });
param.bool("crt_on", true, { label: "CRT กำหนดทิศ (กวาด High/Low แท่งก่อน แล้วปิดกลับเข้ากรอบ)", group: "Setup/Storyline · CRT", hint: "ทิศของแต่ละ TF = CRT ล่าสุดที่ยังไม่ล้ม · ล้ม = ปิดเลยไส้ที่กวาด · ไม่มี CRT → ใช้ Rejection" });
param.multi("crt_bias", ["W", "D", "H4"], ["W", "D", "H4"], { label: "ทิศหลัก (Storyline) จาก CRT ของ TF", group: "Setup/Storyline · CRT", when: "crt_on", hint: "ใช้ TF ใหญ่สุดที่มี CRT ทำงานอยู่ · ไม่มีเลย → ใช้ทิศ HTF 2" });
param.bool("crt_key", true, { label: "CRT H4 เฉพาะแท่ง 2 ที่เปิด 01:00 / 05:00 / 09:00 NY", group: "Setup/Storyline · CRT", when: "crt_on", hint: "แท่ง H4 ของ CRT ใช้กริด NY (17 · 21 · 01 · 05 · 09 · 13) · ปิด = ทุกแท่ง H4" });
param.bool("crt_lines", true, { label: "วาดกรอบ CRT ของทิศหลัก (High · 50% · Low)", group: "Setup/Storyline · CRT", when: "crt_on" });
param.choice("entry_at", ["Nearest", "Deepest", "ใกล้ HTF ที่สุด"], "Nearest", { label: "เข้าที่เลเวล", group: "Entry/Entry (MSNR)", hint: "Nearest = เลเวลใกล้ราคาที่สุด | Deepest = ใกล้ไส้ sweep (RR ดีกว่า) | ใกล้ HTF ที่สุด = เลเวลที่ทับเส้น HTF" });
param.number("conf_atr", 0.5, { min: 0, max: 3, step: 0.05, label: "ระยะที่นับว่าทับเส้น HTF (x ATR)", group: "Entry/Entry (MSNR)" });
param.number("sl_atr", 0.1, { min: 0, max: 2, step: 0.05, label: "SL เลยปลายไส้ sweep (x ATR)", group: "Entry/Entry (MSNR)" });
param.number("min_rr", 1.5, { min: 0.5, max: 10, step: 0.1, label: "TP ต้องห่างอย่างน้อย (R)", group: "Entry/Entry (MSNR)", row: "rr" });
param.number("fb_rr", 2.0, { min: 0.5, max: 10, step: 0.1, label: "TP สำรองถ้าไม่มีเลเวล (R)", group: "Entry/Entry (MSNR)", row: "rr" });
param.int("entry_exp_h", 72, { min: 1, max: 720, label: "จุดเข้าหมดอายุหลัง (ชั่วโมง)", group: "Entry/Entry (MSNR)", when: "track_en" });
param.int("entry_keep", 20, { min: 1, max: 60, label: "จำนวนจุดเข้าที่เก็บ/แสดงย้อนหลัง", group: "Entry/Entry (MSNR)" });
param.bool("en_draw", false, { label: "วาดเส้นจุดเข้า + SL/TP บนกราฟ (ปิด = ดูใน Dashboard)", group: "Entry/Entry (MSNR)" });
param.bool("track_en", true, { label: "ติดตามผลจุดเข้า (✓ TP · ✗ SL · ✗ ล้ม)", group: "Entry/Entry (MSNR)" });
param.bool("flip_on", true, { label: "Flip: จุดเข้ากลับทิศเมื่อจุดเดิมโดน SL (Breaker)", group: "Entry/Entry (MSNR)", when: "track_en" });
param.bool("show_weak", true, { label: "แสดงจุดเข้าที่จาง (Score ต่ำ / Q1 / นอก Chain)", group: "Entry/Entry (MSNR)" });
param.int("min_miss", 3, { min: 0, max: 10, label: "จุดเข้าเข้ม (ไม่จาง) เมื่อขาดแต้มไม่เกิน", group: "Entry/Entry (MSNR)", hint: "เกรด: ขาด ≤1 = A+ · 2 = A · 3 = B · ≥4 = C" });
param.choice("sess_f", ["Off", "London KZ", "NY KZ", "London + NY KZ", "London to NY"], "Off", { label: "หา Setup เฉพาะช่วงเวลา (Session filter)", group: "Entry/Entry (MSNR)", hint: "KZ ใช้เวลาตาม Killzone ในหน้า คุณภาพ/Score · London to NY = 02:00-12:00 เวลา NY" });
param.bool("req_pd", false, { label: "บังคับ Entry อยู่ Discount (Buy) / Premium (Sell)", group: "Entry/Entry (MSNR)" });

// หน้า: คุณภาพ
param.bool("use_key", true, { label: "นับ Key liquidity: PDH/PDL · Asia H/L · EQH/EQL", group: "คุณภาพ/Score" });
param.session("asia_sess", "19:00-02:00", { tz: "America/New_York", label: "Asia session (เวลา NY)", group: "คุณภาพ/Score" });
param.session("kz_lon", "02:00-05:00", { tz: "America/New_York", label: "London killzone (เวลา NY)", group: "คุณภาพ/Score" });
param.session("kz_ny", "07:00-10:00", { tz: "America/New_York", label: "New York killzone (เวลา NY)", group: "คุณภาพ/Score" });
param.bool("use_smt", true, { label: "SMT divergence (เทียบสินทรัพย์ที่วิ่งตามกัน)", group: "คุณภาพ/SMT · SSMT · PSP" });
param.symbol("smt_sym", "FX_OTC:XAG/USD", { label: "สัญลักษณ์เทียบ SMT", group: "คุณภาพ/SMT · SSMT · PSP", hint: "ทอง → เงิน · ทองกวาด Low แต่เงินไม่ทำ Low ใหม่ = Bullish SMT" });
param.bool("show_smt", true, { label: "วาดเส้น SMT บนกราฟ", group: "คุณภาพ/SMT · SSMT · PSP" });
param.bool("smt_rt", true, { label: "SMT เรียลไทม์ (SMT? ขึ้นทันที ไม่รอ swing ยืนยัน)", group: "คุณภาพ/SMT · SSMT · PSP" });
param.bool("psp_on", true, { label: "PSP: +1 เมื่อแท่ง Sweep ทองกับเงินปิดคนละสี (±1 แท่ง)", group: "คุณภาพ/SMT · SSMT · PSP" });
param.bool("ssmt_on", true, { label: "SSMT: +1 แยกจาก SMT (Sequential SMT ตาม Quarter)", group: "คุณภาพ/SMT · SSMT · PSP", hint: "Quarter ปัจจุบัน (วัน · 90m · Micro) ทองทะลุ High/Low ของ Quarter ก่อน แต่เงินไม่ทะลุ" });
param.bool("cisd_on", true, { label: "qCISD / tCISD: +1 เมื่อเกิด CISD ตรงทิศหลัง Sweep (ถึงแท่ง MSS)", group: "คุณภาพ/CISD" });
param.int("cd_min", 1, { min: 1, max: 5, label: "CISD: ชุดแท่งสวนทางอย่างน้อย (แท่ง)", group: "คุณภาพ/CISD", when: "cisd_on" });
param.bool("cd_key_on", true, { label: "CISD เกิดเฉพาะที่จุดสำคัญ", group: "คุณภาพ/CISD", when: "cisd_on" });
param.multi("cd_keys", ["OB", "FVG TF ใหญ่", "เลเวล MSNR HTF", "Liquidity ที่ถูกกวาด"], ["OB", "FVG TF ใหญ่", "เลเวล MSNR HTF", "Liquidity ที่ถูกกวาด"], { label: "จุดสำคัญของ CISD", group: "คุณภาพ/CISD", when: "cisd_on" });
param.bool("cd_q_ss", true, { label: "qCISD ต้องมี SSMT ตรงทิศ", group: "คุณภาพ/CISD", when: "cisd_on" });
param.bool("show_cd", true, { label: "วาดเส้น CISD (qCISD ทึบ · tCISD ประ)", group: "คุณภาพ/CISD", when: "cisd_on" });

// หน้า: OB
param.bool("ob_on", true, { label: "เปิดโซน OB (Supply / Demand)", group: "OB/การวาด" });
param.choice("ob_create", ["Wick to Wick", "Wick to Open"], "Wick to Wick", { label: "Imbalance (การเกิดโซน)", group: "OB/การวาด", when: "ob_on" });
param.choice("ob_draw_h", ["Wick", "Open"], "Open", { label: "วาดโซน TF ใหญ่จาก", group: "OB/การวาด", when: "ob_on" });
param.bool("ob_show_lbl", true, { label: "แสดงป้ายโซน (เช่น H4 Demand OB)", group: "OB/การวาด", when: "ob_on" });
param.int("ob_ext", 15, { min: 0, max: 200, label: "ยื่นโซนไปทางขวา (แท่ง)", group: "OB/การวาด", when: "ob_on" });
param.number("ob_max_ha", 3.0, { min: 0, max: 10, step: 0.5, label: "ความสูงโซน TF กราฟไม่เกิน (x ATR) · 0 = ปิด", group: "OB/คัดคุณภาพ", when: "ob_on" });
param.number("ob_max_hah", 1.5, { min: 0, max: 10, step: 0.5, label: "ความสูงโซน TF ใหญ่ไม่เกิน (x ATR ของ TF นั้น)", group: "OB/คัดคุณภาพ", when: "ob_on" });
param.choice("ob_remove", ["Wick fully through", "Close beyond"], "Wick fully through", { label: "ลบโซนเมื่อ", group: "OB/คัดคุณภาพ", when: "ob_on" });
param.multi("ob_tfs", ["TF กราฟ", "HTF 1", "HTF 2", "M30"], ["TF กราฟ", "HTF 1", "HTF 2", "M30"], { label: "โซนที่ใช้", group: "OB/Timeframe & ใช้ใน Setup", when: "ob_on" });
param.int("ob_max_c", 5, { min: 1, max: 30, label: "TF กราฟ: สูงสุด/ฝั่ง", group: "OB/Timeframe & ใช้ใน Setup", row: "obm", when: "ob_on" });
param.int("ob_max_h", 4, { min: 1, max: 30, label: "TF ใหญ่: สูงสุด/ฝั่ง/TF", group: "OB/Timeframe & ใช้ใน Setup", row: "obm", when: "ob_on" });
param.choice("ob_show_tf", ["ทุก TF", "เฉพาะ TF กราฟ", "เฉพาะ TF ใหญ่"], "ทุก TF", { label: "แสดงโซนบนกราฟ (Engine ยังใช้ทุกโซน)", group: "OB/Timeframe & ใช้ใน Setup", when: "ob_on" });
param.int("ob_near", 5, { min: 0, max: 10, label: "แสดงเฉพาะโซนใกล้ราคา (ฝั่งละ) · 0 = ทั้งหมด", group: "OB/Timeframe & ใช้ใน Setup", when: "ob_on" });
param.bool("ob_score", true, { label: "Score +1 เมื่อ Entry ทับโซน OB", group: "OB/Timeframe & ใช้ใน Setup", when: "ob_on" });
param.choice("ob_poi", ["ปิด", "OB TF ใหญ่", "ทุก OB"], "OB TF ใหญ่", { label: "OB เป็น POI (เปิดโซนรอ Sweep)", group: "OB/Timeframe & ใช้ใน Setup", when: "ob_on" });

// หน้า: QT · Chain
param.choice("qt_mode", ["ปิด", "ให้คะแนน (+1)", "บังคับ (ต้องตรง AMDX)"], "ให้คะแนน (+1)", { label: "AMDX: ทิศจุดเข้าตรงทิศที่แบบรอบ QT คาด", group: "QT · Chain/QT · Quarterly Theory" });
param.bool("qt_no_a", true, { label: "ไม่ตั้ง Limit ใหม่ช่วง Q1 ของวัน (Asia 18:00-00:00 NY)", group: "QT · Chain/QT · Quarterly Theory" });
param.bool("qt_lines", true, { label: "เส้น TDO · TO 90m · Q1 H/L · TO Micro", group: "QT · Chain/QT · Quarterly Theory" });
param.bool("qt_show", true, { label: "แถบ Quarter (90 นาที + วัน)", group: "QT · Chain/QT · Quarterly Theory" });
param.bool("qt_show_u", true, { label: "แถบ Quarter: แถว Micro 22.5 นาที (TF ≤ M5)", group: "QT · Chain/QT · Quarterly Theory", when: "qt_show" });
param.int("qt_days", 2, { min: 1, max: 5, label: "แถบ Quarter: ย้อนหลัง (วัน)", group: "QT · Chain/QT · Quarterly Theory", row: "qtb", when: "qt_show" });
param.choice("qt_pos", ["ล่าง", "บน", "อัตโนมัติ (ฝั่งตรงข้าม Dashboard)"], "อัตโนมัติ (ฝั่งตรงข้าม Dashboard)", { label: "ตำแหน่ง", group: "QT · Chain/QT · Quarterly Theory", row: "qtb", when: "qt_show" });
param.number("qt_side_m", 1.2, { min: 0.1, max: 5, step: 0.1, label: "QT: กรอบแคบ ถ้า ≤ (x ค่าเฉลี่ยกรอบ 16 ช่วงก่อน)", group: "QT · Chain/QT · Quarterly Theory" });
param.number("qt_er_a", 0.3, { min: 0.05, max: 0.9, step: 0.05, label: "QT ER: Q1 ต่ำกว่านี้ = ไซด์เวย์ (A)", group: "QT · Chain/QT · Quarterly Theory", row: "qer" });
param.number("qt_er_t", 0.5, { min: 0.1, max: 1, step: 0.05, label: "Q1 วิ่งแรง (D) ต้อง ER ≥", group: "QT · Chain/QT · Quarterly Theory", row: "qer" });
param.number("qt_sw_d", 0.15, { min: 0, max: 1, step: 0.05, label: "QT: หลอก (M) / ทะลุ (X) ต้องเกินกรอบเก่า ≥ (x เกณฑ์กรอบแคบ)", group: "QT · Chain/QT · Quarterly Theory" });
param.bool("ch_mode", true, { label: "⛓ Chain: ให้คะแนน (⛓ +1 · ⛓S +1)", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)" });
param.int("ch_min", 3, { min: 2, max: 5, label: "Chain ขั้นต่ำ (จำนวนระดับที่ Q ตรงกัน)", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)", hint: "ระดับ: Micro 22.5m (TF ≤ M5) · 90m (TF ≤ M30) · วัน · สัปดาห์ · เดือน" });
param.multi("ch_lv", ["สัปดาห์ (จ.-พฤ. = Q1-Q4)", "เดือน (สัปดาห์ที่ 1-4)"], ["สัปดาห์ (จ.-พฤ. = Q1-Q4)", "เดือน (สัปดาห์ที่ 1-4)"], { label: "ระดับ Chain เพิ่ม", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)" });
param.bool("ch_gate", true, { label: "D: Setup ต้องอยู่ใน Chain (นอก Chain = จาง)", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)" });
param.multi("ch_e", ["Q1 สัปดาห์ (จันทร์)", "วันศุกร์", "Q1 เดือน (สัปดาห์แรก)"], ["Q1 สัปดาห์ (จันทร์)"], { label: "E: ไม่ตั้งไม้", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)" });
param.bool("ch_brg", true, { label: "นับ Q4↔Q1 เป็น Chain (รอยต่อรอบ)", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)" });
param.bool("ch_no_q1", true, { label: "Chain Q1 (สะสม) → จุดเข้าจาง", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)" });
param.bool("ch_bg", false, { label: "แรเงาช่วง Chain บนกราฟ", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)", row: "chs" });
param.bool("ch_lab", false, { label: "ป้าย ⛓ ตอนเริ่ม Chain", group: "QT · Chain/⛓ Chain (Quarter บรรจบกัน)", row: "chs" });

// หน้า: แสดงผล
param.bool("show_sm", true, { label: "แสดง Sweep / MSS", group: "แสดงผล/บนกราฟ" });
param.bool("show_hsw", true, { label: "แสดงเส้น Sweep ของ TF ใหญ่", group: "แสดงผล/บนกราฟ" });
param.multi("hsw_tfs", ["M15", "M30", "HTF 1", "HTF 2"], ["M15", "M30", "HTF 1", "HTF 2"], { label: "Sweep TF ใหญ่ที่วาด", group: "แสดงผล/บนกราฟ", when: "show_hsw" });
param.bool("fresh_only", true, { label: "แสดงเฉพาะเลเวล Fresh", group: "แสดงผล/บนกราฟ" });
param.int("ltf_show_n", 3, { min: 1, max: 15, label: "แสดงเลเวล TF กราฟใกล้ราคา (ฝั่งละ)", group: "แสดงผล/บนกราฟ" });
param.bool("ob_bars", true, { label: "ระบายแท่ง OB (TF กราฟ)", group: "แสดงผล/บนกราฟ", when: "ob_on" });
param.bool("ltf_near", true, { label: "แสดงเส้นเลเวล TF กราฟเฉพาะในโซนรอบเลเวล HTF", group: "แสดงผล/บนกราฟ" });
param.int("line_w", 1, { min: 1, max: 3, label: "ความหนาเส้น", group: "แสดงผล/บนกราฟ", row: "lw" });
param.int("line_ext", 10, { min: 2, max: 60, label: "ยื่นเส้นไปทางขวา (แท่ง)", group: "แสดงผล/บนกราฟ", row: "lw" });
param.int("txt_size", 9, { min: 6, max: 16, label: "ขนาดตัวอักษรป้าย (px)", group: "แสดงผล/บนกราฟ", row: "tx" });
param.int("price_dec", 2, { min: 0, max: 6, label: "ทศนิยมราคา", group: "แสดงผล/บนกราฟ", row: "tx" });
param.bool("lab_short", true, { label: "ป้ายแบบย่อ (Sw H4·M30 แทน Sweep H4 · Sweep M30)", group: "แสดงผล/บนกราฟ" });
param.int("lab_keep", 4, { min: 0, max: 50, label: "ข้อความป้าย Sweep / SMT: แสดงเฉพาะล่าสุด (อัน) · 0 = ทั้งหมด", group: "แสดงผล/บนกราฟ", hint: "ป้ายเก่ากว่านี้เหลือแค่เส้น (ข้อความหาย) → ป้ายไม่ทับกัน" });
param.bool("lab_mid", true, { label: "วางข้อความป้าย Sweep / SMT / SSMT ไว้กลางเส้น", group: "แสดงผล/บนกราฟ", hint: "ปิด = ไว้ที่ปลายเส้น (แท่ง Sweep) แบบเดิม" });
param.bool("show_c", false, { label: "แสดงแท่งเทียน TF ใหญ่ทางขวา", group: "แสดงผล/แท่งเทียน TF ใหญ่" });
param.choice("c_tf_a", ["H1", "H4", "D"], "H4", { label: "TF A", group: "แสดงผล/แท่งเทียน TF ใหญ่", row: "ca", when: "show_c" });
param.int("c_na", 4, { min: 1, max: 12, label: "จำนวนแท่ง", group: "แสดงผล/แท่งเทียน TF ใหญ่", row: "ca", when: "show_c" });
param.choice("c_tf_b", ["M15", "M30", "H1", "H4"], "H1", { label: "TF B", group: "แสดงผล/แท่งเทียน TF ใหญ่", row: "cb", when: "show_c" });
param.int("c_nb", 6, { min: 0, max: 12, label: "จำนวนแท่ง", group: "แสดงผล/แท่งเทียน TF ใหญ่", row: "cb", when: "show_c" });
param.multi("c_opts", ["เส้น Open", "มาร์ก Sweep", "เวลาที่เหลือ"], ["เส้น Open", "มาร์ก Sweep", "เวลาที่เหลือ"], { label: "ตัวเลือกแท่งเทียน", group: "แสดงผล/แท่งเทียน TF ใหญ่", when: "show_c" });
param.bool("show_dash", true, { label: "Dashboard", group: "แสดงผล/Dashboard" });
param.bool("dash_compact", true, { label: "Dashboard แบบย่อ (แตะแถวดูข้อความเต็ม)", group: "แสดงผล/Dashboard", when: "show_dash" });
param.int("stat_days", 20, { min: 1, max: 120, label: "สถิติย้อนหลัง (วันเทรด)", group: "แสดงผล/Dashboard", when: "show_dash" });
param.choice("dash_pos", ["ล่างขวา", "บนขวา", "ล่างซ้าย", "บนซ้าย"], "ล่างขวา", { label: "ตำแหน่ง Dashboard", group: "แสดงผล/Dashboard", row: "dp", when: "show_dash" });
param.int("dash_font", 11, { min: 8, max: 16, label: "ขนาดตัวอักษร", group: "แสดงผล/Dashboard", row: "dp", when: "show_dash" });

// หน้า: สี (ค่าเริ่มสำหรับธีมมืด)
param.color("col_r", "#ef5350", { label: "Resistance / SBR / Sell", group: "สี/เส้นและป้าย", row: "c1" });
param.color("col_s", "#26a69a", { label: "Support / RBS / Buy", group: "สี/เส้นและป้าย", row: "c1" });
param.color("col_qm", "#ff9800", { label: "QM", group: "สี/เส้นและป้าย", row: "c2" });
param.color("col_ocl", "#ce93d8", { label: "OCL", group: "สี/เส้นและป้าย", row: "c2" });
param.color("col_sw", "#b2b5be", { label: "Sweep", group: "สี/เส้นและป้าย", row: "c3" });
param.color("col_smt", "#b388ff", { label: "SMT", group: "สี/เส้นและป้าย", row: "c3" });
param.color("col_cd", "#29b6f6", { label: "CISD", group: "สี/เส้นและป้าย", row: "c4" });
param.color("col_crt", "#ff9800", { label: "CRT", group: "สี/เส้นและป้าย", row: "c5" });
param.color("col_txt", "#d1d4dc", { label: "ตัวอักษร / TO / แท่งเทียน", group: "สี/เส้นและป้าย", row: "c4" });
param.color("col_q4", "#2962ff", { label: "Quarter Q4 / Chain Q4", group: "สี/เส้นและป้าย" });
param.color("ob_c_sup", "#ef5350", { label: "OB TF กราฟ Supply", group: "สี/โซน OB", row: "o1", when: "ob_on" });
param.color("ob_c_dem", "#26a69a", { label: "Demand", group: "สี/โซน OB", row: "o1", when: "ob_on" });
param.color("ob_h_sup", "#ab47bc", { label: "OB TF ใหญ่ Supply", group: "สี/โซน OB", row: "o2", when: "ob_on" });
param.color("ob_h_dem", "#00bfa5", { label: "Demand", group: "สี/โซน OB", row: "o2", when: "ob_on" });
param.color("ob_mit", "#787b86", { label: "OB ที่ Mitigated", group: "สี/โซน OB", row: "o3", when: "ob_on" });
param.number("ob_opacity", 0.14, { min: 0.02, max: 0.6, step: 0.02, label: "ความทึบโซน", group: "สี/โซน OB", row: "o3", when: "ob_on" });

// ───────── Inputs ─────────
input("open", ohlcv.open);
input("high", ohlcv.high);
input("low", ohlcv.low);
input("close", ohlcv.close);
input("x_open", ohlcv.open, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: Open" });
input("x_high", ohlcv.high, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: High" });
input("x_low", ohlcv.low, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: Low" });
input("x_close", ohlcv.close, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: Close" });
// แท่ง H1 จริงย้อนหลัง 5000 แท่ง (~7-8 เดือน) → H1 · H4 · D มีเลเวลครบตั้งแต่เปิดกราฟ (ใช้ 1 slot · รวมตัวอินดี้ = 2 slots)
input("g1h", candles.cells, { interval: "1h", bars: 5000, max_cells: 5010, chart_interval_below: "1h", description: "แท่ง H1 ย้อนหลัง" });

// ───────── Outputs · alerts ─────────
output("storyline", none, overlay, { description: "Storyline: 1 ขึ้น · -1 ลง · 0 ไม่มี" });
output("chain_len", none, overlay, { description: "ความยาว Chain ของแท่งนี้ (0 = ไม่อยู่ใน Chain)" });
output("sig_buy", none, overlay, { description: "1 = เกิดจุดเข้า Buy (ไม่จาง)" });
output("sig_sell", none, overlay, { description: "1 = เกิดจุดเข้า Sell (ไม่จาง)" });

// แรเงา ⛓ Chain / Quarter ของวัน
output("ch_on", none, overlay, { description: "1 = แรเงา Chain บนแท่งนี้" });
output("ch_ph", none, overlay, { description: "เฟส Chain: 0 Q1 · 1 Q2 · 2 Q3 · 3 Q4 · 4 Q4↔Q1" });
output("qt_on", none, overlay, { description: "1 = แรเงา Quarter ของวัน" });
output("qt_dq", none, overlay, { description: "Quarter ของวัน 0-3" });
render.bgcolor("chain_tint", { where: "ch_on", color_by: "ch_ph", colors: ["#787b861c", "#ef53501c", "#26a69a1c", "#2962ff1c", "#ff98001c"], label: "⛓ Chain" });
render.bgcolor("qt_tint", { where: "qt_on", color_by: "qt_dq", colors: ["#787b8610", "#ef535010", "#26a69a10", "#2962ff10"], label: "Quarter ของวัน" });

// ───────── String slots ─────────
string("tag", { max_bytes: 640 });
string("tip", { max_bytes: 1800 });
string("k0", { max_bytes: 96 });
string("k1", { max_bytes: 96 });
string("k2", { max_bytes: 96 });
string("k3", { max_bytes: 96 });
string("k4", { max_bytes: 96 });
string("k5", { max_bytes: 96 });
string("k6", { max_bytes: 96 });
string("k7", { max_bytes: 96 });
string("k8", { max_bytes: 96 });
string("k9", { max_bytes: 96 });
string("k10", { max_bytes: 96 });
string("k11", { max_bytes: 96 });
string("k12", { max_bytes: 96 });
string("k13", { max_bytes: 96 });
string("k14", { max_bytes: 96 });
string("v0", { max_bytes: 400 });
string("v1", { max_bytes: 400 });
string("v2", { max_bytes: 400 });
string("v3", { max_bytes: 600 });
string("v4", { max_bytes: 900 });
string("v5", { max_bytes: 900 });
string("v6", { max_bytes: 400 });
string("v7", { max_bytes: 400 });
string("v8", { max_bytes: 1200 });
string("v9", { max_bytes: 1200 });
string("v10", { max_bytes: 1200 });
string("v11", { max_bytes: 600 });
string("v12", { max_bytes: 900 });
string("v13", { max_bytes: 600 });
string("v14", { max_bytes: 600 });
string("k15", { max_bytes: 96 });
string("v15", { max_bytes: 600 });
string("t15", { max_bytes: 900 });
string("t8", { max_bytes: 2200 });
string("t9", { max_bytes: 2200 });
string("t10", { max_bytes: 2200 });
string("t12", { max_bytes: 1500 });
string("t4", { max_bytes: 900 });
string("t5", { max_bytes: 900 });
string("t13", { max_bytes: 600 });

// ───────── Dashboard (ตาราง 2 คอลัมน์ · สีตัวอักษรตามค่า) ─────────
output("dash_pos_i", none, overlay, { description: "ตำแหน่ง Dashboard" });
output("dash_fs", none, overlay, { description: "ขนาดตัวอักษร Dashboard" });
output("dash_rows", none, overlay, { description: "จำนวนแถว Dashboard ที่แสดง" });
output("dc0", none, overlay, { description: "สีแถว 0" });
output("dc1", none, overlay, { description: "สีแถว 1" });
output("dc2", none, overlay, { description: "สีแถว 2" });
output("dc3", none, overlay, { description: "สีแถว 3" });
output("dc4", none, overlay, { description: "สีแถว 4" });
output("dc5", none, overlay, { description: "สีแถว 5" });
output("dc6", none, overlay, { description: "สีแถว 6" });
output("dc7", none, overlay, { description: "สีแถว 7" });
output("dc8", none, overlay, { description: "สีแถว 8" });
output("dc9", none, overlay, { description: "สีแถว 9" });
output("dc10", none, overlay, { description: "สีแถว 10" });
output("dc11", none, overlay, { description: "สีแถว 11" });
output("dc12", none, overlay, { description: "สีแถว 12" });
output("dc13", none, overlay, { description: "สีแถว 13" });
output("dc14", none, overlay, { description: "สีแถว 14" });
output("dc15", none, overlay, { description: "สีแถว 15" });
// ลำดับสี: 0 ตัวอักษร · 1 จาง · 2 ขึ้น · 3 ลง · 4 SMT · 5 น้ำเงิน · 6 ส้ม · 7 ฟ้า
render.table("dash", {
  rows: 16,
  cols: 2,
  cells: ["k0", "v0", "k1", "v1", "k2", "v2", "k3", "v3", "k4", "v4", "k5", "v5", "k6", "v6", "k7", "v7", "k8", "v8", "k9", "v9", "k10", "v10", "k11", "v11", "k12", "v12", "k13", "v13", "k14", "v14", "k15", "v15"],
  position: "bottom_right",
  position_by: "dash_pos_i",
  positions: ["bottom_right", "top_right", "bottom_left", "top_left"],
  font_size: 11,
  font_size_by: "dash_fs",
  rows_by: "dash_rows",
  cell_padding: 4,
  align: "right",
  valign: "middle",
  text_color: "theme.text",
  background_color: "theme.bg",
  background_opacity: 0.94,
  border_color: "theme.grid",
  border_width: 1,
  corner_radius: 6,
  grid_color: "theme.grid",
  grid_width: 1,
  grid_lines: "rows",
  styles: [
    { cell: "k0", align: "left", text_color: "theme.muted" },
    { cell: "k1", align: "left", text_color: "theme.muted" },
    { cell: "k2", align: "left", text_color: "theme.muted" },
    { cell: "k3", align: "left", text_color: "theme.muted" },
    { cell: "k4", align: "left", text_color: "theme.muted" },
    { cell: "k5", align: "left", text_color: "theme.muted" },
    { cell: "k6", align: "left", text_color: "theme.muted" },
    { cell: "k7", align: "left", text_color: "theme.muted" },
    { cell: "k8", align: "left", text_color: "theme.muted" },
    { cell: "k9", align: "left", text_color: "theme.muted" },
    { cell: "k10", align: "left", text_color: "theme.muted" },
    { cell: "k11", align: "left", text_color: "theme.muted" },
    { cell: "k12", align: "left", text_color: "theme.muted" },
    { cell: "k13", align: "left", text_color: "theme.muted" },
    { cell: "k14", align: "left", text_color: "theme.muted" },
    { cell: "k15", align: "left", text_color: "theme.muted" },
    { cell: "v0", text_color_by: "dc0", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v1", text_color_by: "dc1", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v2", text_color_by: "dc2", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v3", text_color_by: "dc3", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v4", text_color_by: "dc4", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t4" },
    { cell: "v5", text_color_by: "dc5", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t5" },
    { cell: "v6", text_color_by: "dc6", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v7", text_color_by: "dc7", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v8", text_color_by: "dc8", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t8" },
    { cell: "v9", text_color_by: "dc9", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t9" },
    { cell: "v10", text_color_by: "dc10", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t10" },
    { cell: "v11", text_color_by: "dc11", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v12", text_color_by: "dc12", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t12" },
    { cell: "v13", text_color_by: "dc13", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t13" },
    { cell: "v14", text_color_by: "dc14", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v15", text_color_by: "dc15", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t15" },
  ],
});

// ───────── Drawing handles (ค่าเริ่ม · สีจริงตั้งตอนวาดจากหน้า 'สี') ─────────
handles.line({ color: "#94a3b8", width: 1 });
handles.box({ color: "#38bdf8", opacity: 0.15, borderWidth: 0 });
handles.label({ text: "tag", color: "#d1d4dc", size: 11, style: "plain" });

// ───────── Constants ─────────
const RING: i32 = 640;
const LV_CAP: i32 = 60;
const LH_CAP: i32 = 90;
const LQ_CAP: i32 = 60;
const OB_CAP: i32 = 32;
const ZN_CAP: i32 = 72;
const EN_CAP: i32 = 60;

// tag bits ของเลเวล
const T_A: i32 = 1;
const T_V: i32 = 2;
const T_OCL: i32 = 4;
const T_RBS: i32 = 8;
const T_SBR: i32 = 16;
const T_QM: i32 = 32;

// ระยะ / ค่าคงที่ (Pine ค่าเริ่ม)
const TOL_A: f64 = 0.05;     // Tolerance แตะ/ทะลุ (x ATR)
const MRG_A: f64 = 0.25;     // รวมเลเวลที่ใกล้กัน (x ATR)
const MRG_HA: f64 = 0.1;     // รวมเลเวล HTF (x ATR ของ HTF 1)
const GAP_A: f64 = 0.05;     // Gap / OCL ขั้นต่ำ (x ATR)
const EQ_TOL: f64 = 0.1;     // EQH/EQL tolerance (x ATR)
const ZONE_A: f64 = 1.5;     // โซนแสดงเส้น LTF รอบ HTF (x ATR)
const HSW_LEN: i32 = 2;      // Sweep TF ใหญ่: swing length
const HSW_AGE: i32 = 20;     // Sweep TF ใหญ่: swing อายุไม่เกิน
const SMT_LEN_H: i32 = 2;    // SMT TF ใหญ่: swing length
const SMT_LIVE: i32 = 3;     // SMT TF ใหญ่ยังนับ (แท่งของ TF นั้น)
const OB_PREV_N: i32 = 2;    // แท่งก่อนหน้าห้ามทำไส้เกินแท่ง OB
const QT_SIDE_D: f64 = 2.5;  // สำรอง: กรอบแคบ วัน (x ATR H1)
const QT_SIDE_S: f64 = 1.0;  // สำรอง: กรอบแคบ 90m (x ATR H1)
const C_GAP: i32 = 8;        // แท่งเทียน TF ใหญ่: ห่างแท่งปัจจุบันอย่างน้อย
const C_CHAR: f64 = 1.8;     // ความกว้างตัวอักษรป้าย (แท่งต่อ 1 ตัว)
const C_W: i32 = 3;          // ความกว้างแท่ง

function imin(a: i32, b: i32): i32 { return a < b ? a : b; }
function imax(a: i32, b: i32): i32 { return a > b ? a : b; }
function fmin(a: f64, b: f64): f64 { return a < b ? a : b; }
function fmax(a: f64, b: f64): f64 { return a > b ? a : b; }
// Math.min / max ที่ข้าม NaN (แบบ Pine math.min กับค่า na → ใช้อีกค่า)
function nmin(a: f64, b: f64): f64 { return isNaN(a) ? b : isNaN(b) ? a : a < b ? a : b; }
function nmax(a: f64, b: f64): f64 { return isNaN(a) ? b : isNaN(b) ? a : a > b ? a : b; }
function hasBit(m: i32, i: i32): bool { return ((m >> i) & 1) != 0; }

// ───────── Ring buffer ─────────
class Ring {
  buf: StaticArray<f64>;
  n: i32;
  idx: i32 = 0;
  cnt: i32 = 0;
  constructor(n: i32) {
    this.n = n;
    this.buf = new StaticArray<f64>(n);
  }
  push(v: f64): void {
    this.buf[this.idx] = v;
    this.idx = (this.idx + 1) % this.n;
    if (this.cnt < this.n) this.cnt += 1;
  }
  // แก้ค่าตัวล่าสุด (แท่ง TF ใหญ่ที่ยังไม่ปิด)
  setLast(v: f64): void {
    if (this.cnt == 0) return;
    this.buf[(this.idx - 1 + this.n) % this.n] = v;
  }
  ago(k: i32): f64 {
    if (k < 0 || k >= this.cnt) return NaN;
    return this.buf[(this.idx - 1 - k + this.n * 2) % this.n];
  }
  // ต่ำสุด / สูงสุดของ len ตัวล่าสุด เริ่มที่ k แท่งก่อน (ข้าม NaN)
  lowest(len: i32, k: i32): f64 {
    let r: f64 = NaN;
    for (let j: i32 = k; j < k + len; j++) r = nmin(r, this.ago(j));
    return r;
  }
  highest(len: i32, k: i32): f64 {
    let r: f64 = NaN;
    for (let j: i32 = k; j < k + len; j++) r = nmax(r, this.ago(j));
    return r;
  }
  reset(): void {
    this.idx = 0;
    this.cnt = 0;
  }
}

// pivot บน ring (ค่าที่ R แท่งก่อน สูง/ต่ำกว่าทั้งซ้ายและขวา) · NaN = ไม่ใช่ pivot
function pivotHi(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  if (isNaN(v)) return NaN;
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) >= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) > v) return NaN;
  return v;
}
function pivotLo(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  if (isNaN(v)) return NaN;
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) <= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) < v) return NaN;
  return v;
}

// ───────── Level pool (MSNR) ─────────
class LvPool {
  p: StaticArray<f64> = new StaticArray<f64>(LV_CAP);
  t0: StaticArray<f64> = new StaticArray<f64>(LV_CAP);
  kind: StaticArray<i32> = new StaticArray<i32>(LV_CAP); // 1 แนวรับ · -1 แนวต้าน
  base: StaticArray<i32> = new StaticArray<i32>(LV_CAP); // ชนิดหลัก (A/V/QM/OCL/RBS/SBR)
  tags: StaticArray<i32> = new StaticArray<i32>(LV_CAP);
  born: StaticArray<i32> = new StaticArray<i32>(LV_CAP);
  fresh: StaticArray<bool> = new StaticArray<bool>(LV_CAP);
  n: i32 = 0;
  cap: i32 = LV_CAP;
  removeAt(i: i32): void {
    for (let j: i32 = i; j < this.n - 1; j++) {
      this.p[j] = this.p[j + 1];
      this.t0[j] = this.t0[j + 1];
      this.kind[j] = this.kind[j + 1];
      this.base[j] = this.base[j + 1];
      this.tags[j] = this.tags[j + 1];
      this.born[j] = this.born[j + 1];
      this.fresh[j] = this.fresh[j + 1];
    }
    if (this.n > 0) this.n -= 1;
  }
  // รวมกับเลเวลชนิดเดียวกันที่ใกล้กัน (ต่อ tag) · ไม่มี → เพิ่มใหม่ (เกิน cap ลบตัวเก่าสุด)
  add(price: f64, t0: f64, kind: i32, tag: i32, born: i32, mt: f64): void {
    for (let i: i32 = 0; i < this.n; i++) {
      if (this.kind[i] == kind && Math.abs(this.p[i] - price) <= mt) {
        this.tags[i] = this.tags[i] | tag;
        return;
      }
    }
    if (this.n >= this.cap) this.removeAt(0);
    const k = this.n;
    this.p[k] = price;
    this.t0[k] = t0;
    this.kind[k] = kind;
    this.base[k] = tag;
    this.tags[k] = tag;
    this.born[k] = born;
    this.fresh[k] = true;
    this.n += 1;
  }
  // ปิดทะลุ → A กลายเป็น RBS / V กลายเป็น SBR · ชนิดอื่นลบ · ไส้แตะ = ไม่ Fresh (markTouch)
  update(c: f64, hi: f64, lo: f64, tl: f64, now: i32, markTouch: bool): void {
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (now <= this.born[i]) continue;
      const pr = this.p[i];
      const k = this.kind[i];
      let r: i32 = 0;
      if (k == -1 && c > pr + tl) r = this.base[i] == T_A ? 1 : 2;
      else if (k == 1 && c < pr - tl) r = this.base[i] == T_V ? 1 : 2;
      if (r == 2) {
        this.removeAt(i);
      } else if (r == 1) {
        const nb = k == -1 ? T_RBS : T_SBR;
        this.kind[i] = -k;
        this.base[i] = nb;
        this.tags[i] = nb;
        this.born[i] = now;
        this.fresh[i] = true;
      } else if (markTouch && this.fresh[i] && (k == -1 ? hi >= pr - tl : lo <= pr + tl)) {
        this.fresh[i] = false;
      }
    }
  }
}

// ───────── OB pool ของ TF ใหญ่ (คำนวณใน TF นั้น) ─────────
class ObPool {
  top: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  bot: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  t: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  sup: StaticArray<bool> = new StaticArray<bool>(OB_CAP);
  mit: StaticArray<bool> = new StaticArray<bool>(OB_CAP);
  born: StaticArray<i32> = new StaticArray<i32>(OB_CAP);
  n: i32 = 0;
  removeAt(i: i32): void {
    for (let j: i32 = i; j < this.n - 1; j++) {
      this.top[j] = this.top[j + 1];
      this.bot[j] = this.bot[j + 1];
      this.t[j] = this.t[j + 1];
      this.sup[j] = this.sup[j + 1];
      this.mit[j] = this.mit[j + 1];
      this.born[j] = this.born[j + 1];
    }
    if (this.n > 0) this.n -= 1;
  }
  push(isSup: bool, tp: f64, bt: f64, t1: f64, born: i32, capSide: i32): void {
    // โซนใหม่ทับโซนเดิมฝั่งเดียวกัน → ใช้โซนใหม่
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (this.sup[i] == isSup && bt <= this.top[i] && tp >= this.bot[i]) this.removeAt(i);
    }
    if (this.n >= OB_CAP) this.removeAt(0);
    const k = this.n;
    this.top[k] = tp;
    this.bot[k] = bt;
    this.t[k] = t1;
    this.sup[k] = isSup;
    this.mit[k] = false;
    this.born[k] = born;
    this.n += 1;
    let c: i32 = 0;
    for (let i: i32 = 0; i < this.n; i++) if (this.sup[i] == isSup) c += 1;
    if (c > capSide) {
      for (let i: i32 = 0; i < this.n; i++) {
        if (this.sup[i] == isSup) { this.removeAt(i); break; }
      }
    }
  }
  // ลบเมื่อไส้ทะลุทั้งโซน (หรือปิดเลย) · ไส้แตะครั้งแรก = Mitigated
  update(hi: f64, lo: f64, c: f64, now: i32, wickRm: bool): void {
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (now <= this.born[i]) continue;
      const s = this.sup[i];
      const rm = s ? (wickRm ? hi > this.top[i] : c > this.top[i]) : (wickRm ? lo < this.bot[i] : c < this.bot[i]);
      if (rm) this.removeAt(i);
      else if (!this.mit[i] && (s ? hi >= this.bot[i] : lo <= this.top[i])) this.mit[i] = true;
    }
  }
}

// ผล OB detect (global แทน tuple)
let obS: bool = false;
let obSTop: f64 = NaN;
let obSBot: f64 = NaN;
let obD: bool = false;
let obDTop: f64 = NaN;
let obDBot: f64 = NaN;
let obT1: f64 = NaN;

// แท่ง OB = [2] · แท่ง 2 = [1] · แท่ง 3 = [0] (แท่งยืนยัน) · a = ATR ของแท่ง [1]
// คัดคุณภาพ (Pine ค่าเริ่ม): แท่งก่อนหน้า 2 แท่งห้ามไส้เกิน OB · OB กวาดแท่งก่อน · แท่ง 2 ปิดกลืน
function obDetect(O: Ring, H: Ring, Lw: Ring, C: Ring, T: Ring, a: f64, mh: f64, dw: bool): void {
  obS = false;
  obD = false;
  if (C.cnt < 3 + OB_PREV_N || isNaN(a)) return;
  let pSup = true;
  let pDem = true;
  for (let k: i32 = 1; k <= OB_PREV_N; k++) {
    if (H.ago(2 + k) > H.ago(2)) pSup = false;
    if (Lw.ago(2 + k) < Lw.ago(2)) pDem = false;
  }
  const bTop = Math.max(O.ago(2), C.ago(2));
  const bBot = Math.min(O.ago(2), C.ago(2));
  // Supply
  const c3T = obWick ? H.ago(0) : Math.max(O.ago(0), C.ago(0));
  const sTop = Math.max(H.ago(2), H.ago(1));
  const sBot = dw ? Lw.ago(2) : bBot;
  const qS = H.ago(2) > H.ago(3) && C.ago(1) < Lw.ago(2) && (mh <= 0.0 || sTop - sBot <= mh * a);
  obS = C.ago(1) < O.ago(1) && c3T < Lw.ago(2) && pSup && qS;
  obSTop = sTop;
  obSBot = sBot;
  // Demand
  const c3B = obWick ? Lw.ago(0) : Math.min(O.ago(0), C.ago(0));
  const dBot = Math.min(Lw.ago(2), Lw.ago(1));
  const dTop = dw ? H.ago(2) : bTop;
  const qD = Lw.ago(2) < Lw.ago(3) && C.ago(1) > H.ago(2) && (mh <= 0.0 || dTop - dBot <= mh * a);
  obD = C.ago(1) > O.ago(1) && c3B > H.ago(2) && pDem && qD;
  obDTop = dTop;
  obDBot = dBot;
  obT1 = T.ago(2);
}

// ───────── TF ใหญ่: รวมแท่งกราฟเป็นแท่ง M15 / M30 / H1 / H4 / D (วันเทรดเริ่ม 18:00 NY) ─────────
class Agg {
  on: bool = false;
  P: f64 = 3600.0;
  code: i32 = 60;        // นาที (15 · 30 · 60 · 240 · 1440)
  key: f64 = NaN;
  co: f64 = NaN;
  ch: f64 = NaN;
  cl: f64 = NaN;
  cc: f64 = NaN;
  ct: f64 = NaN;
  xch: f64 = NaN;
  xcl: f64 = NaN;
  O: Ring = new Ring(48);
  H: Ring = new Ring(48);
  L: Ring = new Ring(48);
  C: Ring = new Ring(48);
  T: Ring = new Ring(48);
  XH: Ring = new Ring(48);
  XL: Ring = new Ring(48);
  n: i32 = 0;            // จำนวนแท่ง TF นี้ที่ปิดแล้ว
  justClosed: bool = false;
  atr: f64 = NaN;
  atrPrev: f64 = NaN;
  atrN: i32 = 0;
  atrSum: f64 = 0.0;
  // ตัวเลือกการคำนวณ
  fLv: bool = false;     // เลเวล MSNR + Storyline + OB
  fSw: bool = false;     // Sweep ของ TF นี้
  fSmt: bool = false;    // swing ของ SMT
  // Storyline
  story: i32 = 0;
  rH: f64 = NaN;
  rL: f64 = NaN;
  rHf: bool = false;
  rLf: bool = false;
  // CRT (แท่ง 2 กวาด High/Low ของแท่ง 1 แล้วปิดกลับเข้ากรอบ) · crD 1 ขึ้น · -1 ลง · 0 ไม่มี
  crD: i32 = 0;
  crH: f64 = NaN;     // High แท่ง 1
  crL: f64 = NaN;     // Low แท่ง 1
  crX: f64 = NaN;     // ปลายไส้ที่กวาด (แท่ง 2)
  crT: f64 = NaN;     // เวลาเปิดแท่ง 1
  crSt: i32 = 0;      // 0 ทำงาน · 1 ถึง 50% · 2 ถึงเป้า · -1 ล้ม
  sh: f64 = 0.0;      // เลื่อนจุดเริ่มแท่ง (Weekly เริ่มอาทิตย์ 18:00 NY)
  keyT: bool = false; // CRT: แท่ง 2 ต้องเปิด 01:00 / 05:00 / 09:00 NY
  lastOff: f64 = 0.0; // offset NY ล่าสุดที่ป้อน (คำนวณชั่วโมง NY ของแท่ง)
  lv: LvPool = new LvPool();
  ob: ObPool = new ObPool();
  // Sweep ของ TF นี้ (ไส้ทะลุ swing แล้วปิดกลับ)
  hP: f64 = NaN;
  hT: f64 = NaN;
  hB: i32 = 0;
  lP: f64 = NaN;
  lT: f64 = NaN;
  lB: i32 = 0;
  swH: f64 = NaN;
  swHT: f64 = NaN;
  swWH: f64 = NaN;
  swL: f64 = NaN;
  swLT: f64 = NaN;
  swWL: f64 = NaN;
  swT: f64 = NaN;
  // swing ของ SMT TF นี้ (ทอง pivot · เงิน ต่ำ/สูงสุดรอบ pivot)
  gL: f64 = NaN;
  gH: f64 = NaN;
  gT: f64 = NaN;
  gxL: f64 = NaN;
  gxH: f64 = NaN;
  // สถานะ SMT ของ TF นี้ (นับจากประวัติของ stream ด้วย)
  sGl: f64 = NaN;
  sGlt: f64 = NaN;
  sXl: f64 = NaN;
  sGh: f64 = NaN;
  sGht: f64 = NaN;
  sXh: f64 = NaN;
  pGl: f64 = NaN;
  pGh: f64 = NaN;
  smtBullNew: bool = false;
  smtBearNew: bool = false;
  newPivL: bool = false;
  newPivH: bool = false;
  // stream
  streamMode: bool = false;
  lastClosedT: f64 = NaN;
  fStart: f64 = NaN;
  // แท่งที่ปิดล่าสุด (ใช้คำนวณ)
  lo: f64 = NaN;
  lh: f64 = NaN;
  ll: f64 = NaN;
  lc: f64 = NaN;
  lt: f64 = NaN;

  setup(P: f64, code: i32): void {
    this.on = true;
    this.P = P;
    this.code = code;
    this.lv.cap = 40;
  }
  // เวลาปิดของแท่ง TF นี้ที่กำลังเดิน (UTC วินาที)
  endTime(off: f64): f64 {
    if (this.streamMode) return this.ct + this.P;
    return (this.key + 1.0) * this.P + this.sh - 21600.0 - off;
  }
  beginBar(): void {
    this.justClosed = false;
    this.smtBullNew = false;
    this.smtBearNew = false;
    this.newPivL = false;
    this.newPivH = false;
  }
  // โหมดสำรอง (ไม่มีข้อมูล candles stream): รวมแท่งกราฟเป็นแท่ง TF นี้ · วันเทรดเริ่ม 18:00 NY
  feed(t: f64, off: f64, o: f64, h: f64, l: f64, c: f64, xh: f64, xl: f64): bool {
    if (!this.on || this.streamMode) return false;
    const k = Math.floor((t + off + 21600.0 - this.sh) / this.P);
    this.lastOff = off;
    if (k != this.key) {
      if (!isNaN(this.key)) {
        this.close(this.ct, this.co, this.ch, this.cl, this.cc, this.xch, this.xcl);
        this.justClosed = true;
      }
      this.key = k;
      this.co = o;
      this.ch = h;
      this.cl = l;
      this.ct = t;
      this.xch = xh;
      this.xcl = xl;
    } else {
      if (h > this.ch) this.ch = h;
      if (l < this.cl) this.cl = l;
      this.xch = nmax(this.xch, xh);
      this.xcl = nmin(this.xcl, xl);
    }
    this.cc = c;
    return this.justClosed;
  }
  // แท่งที่ปิดแล้วจาก candles stream ของ OpenMarket (แท่งจริงของ TF นี้ · ย้อนหลังได้ไกลกว่ากราฟ)
  pushClosed(t: f64, o: f64, h: f64, l: f64, c: f64, xh: f64, xl: f64): void {
    if (!this.on) return;
    if (!isNaN(this.lastClosedT) && t <= this.lastClosedT) return;
    this.streamMode = true;
    this.close(t, o, h, l, c, xh, xl);
    this.lastClosedT = t;
    this.justClosed = true;
    this.co = NaN;
    this.fStart = NaN;
  }
  // stream: แท่งที่กำลังเดิน (แสดงผล / PO3) สร้างจากแท่งกราฟหลังแท่งที่ปิดล่าสุด
  formTick(t: f64, o: f64, h: f64, l: f64, c: f64): void {
    if (!this.on || !this.streamMode || isNaN(this.lastClosedT)) return;
    const k = Math.floor((t - this.lastClosedT) / this.P);
    if (k < 1.0) { this.co = NaN; return; }
    const st = this.lastClosedT + k * this.P;
    if (st != this.fStart) {
      this.fStart = st;
      this.co = o;
      this.ch = h;
      this.cl = l;
      this.ct = st;
    } else {
      if (h > this.ch) this.ch = h;
      if (l < this.cl) this.cl = l;
    }
    this.cc = c;
  }
  close(ct: f64, co: f64, ch: f64, cl: f64, cc: f64, xch: f64, xcl: f64): void {
    const pc = this.C.ago(0);
    this.O.push(co);
    this.H.push(ch);
    this.L.push(cl);
    this.C.push(cc);
    this.T.push(ct);
    this.XH.push(xch);
    this.XL.push(xcl);
    this.lo = co;
    this.lh = ch;
    this.ll = cl;
    this.lc = cc;
    this.lt = ct;
    const now = this.n;
    this.n += 1;
    // ATR 14 (RMA) · atrPrev = ATR ของแท่งก่อนหน้า
    this.atrPrev = this.atr;
    const tr = isNaN(pc) ? ch - cl : Math.max(ch - cl, Math.max(Math.abs(ch - pc), Math.abs(cl - pc)));
    if (this.atrN < 14) {
      this.atrSum += tr;
      this.atrN += 1;
      this.atr = this.atrSum / f64(this.atrN);
    } else {
      this.atr = (this.atr * 13.0 + tr) / 14.0;
    }
    this.crtStep(ct, ch, cl, cc);
    if (this.fLv) this.calcLv(now);
    if (this.fSw) this.calcSw(now);
    if (this.fSmt) this.calcSmt();
  }
  // ทิศของ TF นี้: CRT ที่ยังทำงาน → ไม่มี → Storyline (Rejection / BOS)
  sty(): i32 { return crtOn && this.live() ? this.crD : this.story; }
  // CRT ที่ยังไม่จบ (ยังไม่ถึงเป้าอีกฝั่ง · ยังไม่ล้ม)
  live(): bool { return this.crD != 0 && this.crSt != 2; }
  crtStep(ct: f64, ch: f64, cl: f64, cc: f64): void {
    if (this.crD != 0) {
      const md = (this.crH + this.crL) * 0.5;
      if (this.crD == 1) {
        if (cc < this.crX) { this.crD = 0; this.crSt = -1; }
        else if (ch >= this.crH) this.crSt = 2;
        else if (this.crSt < 1 && ch >= md) this.crSt = 1;
      } else {
        if (cc > this.crX) { this.crD = 0; this.crSt = -1; }
        else if (cl <= this.crL) this.crSt = 2;
        else if (this.crSt < 1 && cl <= md) this.crSt = 1;
      }
    }
    const ph = this.H.ago(1);
    const pl = this.L.ago(1);
    if (isNaN(ph) || isNaN(pl)) return;
    // แท่ง 2 ต้องเปิดเวลาสำคัญ 01:00 / 05:00 / 09:00 NY (เปิดในตั้งค่า)
    if (this.keyT && crtKeyOnly) {
      const sec = ((ct + this.lastOff) % 86400.0 + 86400.0) % 86400.0;
      const hr = i32(Math.floor(sec / 3600.0 + 0.01));
      if (hr != 1 && hr != 5 && hr != 9) return;
    }
    // กวาดฝั่งเดียว (อีกฝั่งไม่แตะ) แล้วปิดกลับเข้ากรอบแท่ง 1
    const bu = cl < pl && ch <= ph && cc > pl && cc < ph;
    const be = ch > ph && cl >= pl && cc < ph && cc > pl;
    let d: i32 = 0;
    if (bu) d = 1;
    else if (be) d = -1;
    if (d != 0) {
      this.crD = d;
      this.crH = ph;
      this.crL = pl;
      this.crX = d == 1 ? cl : ch;
      this.crT = this.T.ago(1);
      this.crSt = 0;
    }
  }
  calcLv(now: i32): void {
    const a = this.atr;
    const tl = a * TOL_A;
    const mt = Math.max(a * MRG_HA, 1e-9);
    const c = this.lc;
    // OB ของ TF นี้ (ATR แท่งก่อนหน้า · ความสูงไม่เกิน ob_max_hah ATR · วาดจาก Wick/Open ตามตั้งค่า)
    if (obOn) {
      obDetect(this.O, this.H, this.L, this.C, this.T, isNaN(this.atrPrev) ? a : this.atrPrev, obMaxHAH, obDrawHW);
      this.ob.update(this.lh, this.ll, c, now, obWickRm);
      if (obS) this.ob.push(true, obSTop, obSBot, obT1, now, obMaxH);
      if (obD) this.ob.push(false, obDTop, obDBot, obT1, now, obMaxH);
    }
    const ph = pivotHi(this.C, htfL, htfR);
    const pl = pivotLo(this.C, htfL, htfR);
    // Storyline: ไส้แตะ swing แล้วปิดแท่งกลับทิศ = Rejection · ปิดทะลุ swing = BOS (เปิดในตั้งค่า) · swing ใช้ไส้ (ค่าเริ่ม) หรือราคาปิด
    const sph = styWick ? pivotHi(this.H, htfL, htfR) : ph;
    const spl = styWick ? pivotLo(this.L, htfL, htfR) : pl;
    if (!isNaN(this.rH)) {
      if (c > this.rH) { if (styBos) this.story = 1; this.rH = NaN; }
      else if (this.rHf && this.lh >= this.rH && c < this.lo) { this.story = -1; this.rHf = false; }
    }
    if (!isNaN(this.rL)) {
      if (c < this.rL) { if (styBos) this.story = -1; this.rL = NaN; }
      else if (this.rLf && this.ll <= this.rL && c > this.lo) { this.story = 1; this.rLf = false; }
    }
    if (!isNaN(sph)) { this.rH = sph; this.rHf = true; }
    if (!isNaN(spl)) { this.rL = spl; this.rLf = true; }
    // เลเวล MSNR ของ TF นี้: ปิดทะลุ → Flip / ลบ · ไส้แตะ = ไม่ Fresh
    this.lv.update(c, this.lh, this.ll, tl, now, true);
    if (!isNaN(ph)) this.lv.add(ph, lvT(this.T.ago(htfR), this.P, false, ph), -1, T_A, now, mt);
    if (!isNaN(pl)) this.lv.add(pl, lvT(this.T.ago(htfR), this.P, true, pl), 1, T_V, now, mt);
    const o1 = this.O.ago(1);
    const c1 = this.C.ago(1);
    if (!isNaN(c1)) {
      const g = Math.abs(this.lo - c1) >= Math.max(GAP_A * a, 1e-9);
      const bg = c1 < o1 && c < this.lo && g;
      const ug = c1 > o1 && c > this.lo && g;
      if (bg || ug) this.lv.add(c1, f64(chSec) < this.P ? exactTC(this.T.ago(1), this.P, c1) : this.T.ago(1), ug ? 1 : -1, T_OCL, now, mt);
    }
  }
  // Pine f_hSw: ไส้ทะลุ swing ล่าสุด (เว้น ≥ 1 แท่งคั่น · swing ไม่เก่าเกิน HSW_AGE) แล้วปิดกลับ = Sweep · ปิดทะลุ = swing ใช้แล้ว
  calcSw(now: i32): void {
    const L = HSW_LEN;
    this.swH = NaN;
    this.swHT = NaN;
    this.swL = NaN;
    this.swLT = NaN;
    this.swWH = this.lh;
    this.swWL = this.ll;
    this.swT = this.lt;
    const p1 = pivotHi(this.H, L, L);
    const p2 = pivotLo(this.L, L, L);
    if (!isNaN(this.hP) && this.lh > this.hP) {
      if (this.lc < this.hP && now - this.hB <= HSW_AGE && now - this.hB >= 2) {
        this.swH = this.hP;
        this.swHT = this.hT;
      }
      this.hP = NaN;
    }
    if (!isNaN(this.lP) && this.ll < this.lP) {
      if (this.lc > this.lP && now - this.lB <= HSW_AGE && now - this.lB >= 2) {
        this.swL = this.lP;
        this.swLT = this.lT;
      }
      this.lP = NaN;
    }
    if (!isNaN(p1)) { this.hP = p1; this.hT = this.T.ago(L); this.hB = now - L; }
    if (!isNaN(p2)) { this.lP = p2; this.lT = this.T.ago(L); this.lB = now - L; }
  }
  // Pine f_gSw / f_xSw: pivot ของทอง (แท่งปิดล่าสุด) + ต่ำ/สูงสุดของเงิน 2L+1 แท่ง
  calcSmt(): void {
    const L = SMT_LEN_H;
    this.gL = pivotLo(this.L, L, L);
    this.gH = pivotHi(this.H, L, L);
    this.gT = this.T.ago(L);
    this.gxL = this.XL.lowest(2 * L + 1, 0);
    this.gxH = this.XH.highest(2 * L + 1, 0);
    // SMT ของ TF นี้: ทอง LL + เงิน HL = Bullish · ทอง HH + เงิน LH = Bearish
    if (!isNaN(this.gL) && !isNaN(this.gxL)) {
      if (!isNaN(this.sGl) && !isNaN(this.sXl) && this.gL < this.sGl && this.gxL > this.sXl) {
        this.smtBullNew = true;
        this.pGl = this.sGl;
      }
      this.sGl = this.gL;
      this.sGlt = this.gT;
      this.sXl = this.gxL;
      this.newPivL = true;
    }
    if (!isNaN(this.gH) && !isNaN(this.gxH)) {
      if (!isNaN(this.sGh) && !isNaN(this.sXh) && this.gH > this.sGh && this.gxH < this.sXh) {
        this.smtBearNew = true;
        this.pGh = this.sGh;
      }
      this.sGh = this.gH;
      this.sGht = this.gT;
      this.sXh = this.gxH;
      this.newPivH = true;
    }
  }
}

// ───────── Params (อ่านใน onStart) ─────────
let daysDraw: i32 = 5;
let htf1Sel: i32 = 2;
let htf2Sel: i32 = 1;
let htfL: i32 = 3;
let htfR: i32 = 2;
let showN: i32 = 2;
let pvL: i32 = 5;
let pvR: i32 = 3;
let zoneSw: f64 = 0.3;
let zoneH: f64 = 3.0;
let zAway: f64 = 1.0;
let sLen: i32 = 3;
let liqAge: i32 = 25;
let sGap: i32 = 1;
let mssWin: i32 = 20;
let reqDisp = false;
let dispAtr: f64 = 0.8;
let reqFvg = false;
let needStory = true;
let storyPt = false;
let trigCd = true;
let enShow = false;
let mssAt = false;
let obUseM = true;
let obLd3 = false;
let entryAt: i32 = 0;
let confA: f64 = 0.5;
let slA: f64 = 0.1;
let minRR: f64 = 1.5;
let fbR: f64 = 2.0;
let enExpH: f64 = 72.0;
let enKeep: i32 = 20;
let trackEn = true;
let flipOn = true;
let showWeak = true;
let minMiss: i32 = 3;
let reqPD = false;
let useKey = true;
let asiaS: i32 = 1140;
let asiaE: i32 = 120;
let kzLS: i32 = 120;
let kzLE: i32 = 300;
let kzNS: i32 = 420;
let kzNE: i32 = 600;
let useSMT = true;
let showSMT = true;
let smtRT = true;
let pspOn = true;
let ssmtOn = true;
let cisdOn = true;
let cdMin: i32 = 1;
let cdKeyOn = true;
let cdKOB = true;
let cdKFvg = true;
let cdKLvl = true;
let cdKLiq = true;
let cdQSs = true;
let showCD = true;
let cdAll = false;
let cdKeep: i32 = 12;
let obOn = true;
let obWick = true;
let obDrawHW = false;
let obShowLbl = true;
let obExt: i32 = 15;
let obMaxHA: f64 = 3.0;
let obMaxHAH: f64 = 1.5;
let obWickRm = true;
let obUseC = true;
let obUseA = true;
let obUseB = true;
let obMaxC: i32 = 5;
let obMaxH: i32 = 4;
let obShowTf: i32 = 0;
let obNearN: i32 = 2;
let obScore = true;
let obPoi: i32 = 1;
let qtMode: i32 = 1;
let qtNoA = true;
let qtLines = true;
let qtShow = true;
let qtShowU = true;
let qtDays: i32 = 2;
let qtPos: i32 = 0;
let qtBg = false;
let qtSideM: f64 = 1.2;
let qtErA: f64 = 0.3;
let qtErT: f64 = 0.5;
let qtSwD: f64 = 0.15;
let chMode = true;
let chMin: i32 = 3;
let chW = true;
let chMo = true;
let chGate = true;
let chWQ1 = true;
let chFri = false;
let chMQ1 = false;
let chBrg = true;
let chNoQ1 = true;
let chBg = true;
let chLab = true;
let showSM = true;
let showHSw = true;
let hsU1 = true;
let hsU2 = true;
let hsU3 = true;
let hsU4 = true;
let freshOnly = true;
let ltfNear = true;
let labPct: f64 = 3.5;
let lw: i32 = 1;
let offs: i32 = 10;
let txtSz: i32 = 9;
let labShort = true;
let labKeep: i32 = 4;
let labMid = true;
let pDec: i32 = 2;
let showC = true;
let cTfASel: i32 = 1;
let cNA: i32 = 4;
let cTfBSel: i32 = 2;
let cNB: i32 = 6;
let cOpen = true;
let cSwp = true;
let cTime = true;
let showDash = true;
let dashPos: i32 = 0;
let dashFont: i32 = 11;
// สี (packed)
let cR: i32 = 0;
let cS: i32 = 0;
let cQM: i32 = 0;
let cOCL: i32 = 0;
let cSw: i32 = 0;
let cSMT: i32 = 0;
let cCD: i32 = 0;
let cTx: i32 = 0;
let cQ4: i32 = 0;
let obCs: i32 = 0;
let obCd: i32 = 0;
let obHs: i32 = 0;
let obHd: i32 = 0;
let obMitC: i32 = 0;
let obOp: f64 = 0.14;

// ───────── Config (หลังรู้ TF กราฟ) ─────────
let iv: f64 = Infinity;
let prevT: f64 = NaN;
let configured = false;
let chSec: i32 = 60;
let kzOn = false;
let asiaOn = false;
let pdhOn = true;
let qtDayOk = false;
let qt90Ok = false;
let qtUOk = false;
let h1On = false;
let h2On = false;
let tf1Code: i32 = 60;
let tf2Code: i32 = 240;
let stySel: i32 = 2;
let po3On = false;
let amdOn = false;
let ssmtPt = false;
let scMax: i32 = 6;
let chNAv: i32 = 0;
let chMinE: i32 = 0;
let chOn = false;
let chSOn = false;
let mint: f64 = 0.01;
let cACode: i32 = 240;
let cBCode: i32 = 60;

// ───────── เวลา ─────────
let ny = new Clock("America/New_York");
let nyT = new Clock("America/New_York");   // เวลา + 6 ชม. = วันที่ของวันเทรด (เริ่ม 18:00 NY)
let nyF = new Clock("America/New_York");   // ใช้หา Chain ถัดไป
let nyF2 = new Clock("America/New_York");
let nyS = new Clock("America/New_York");   // ใช้ป้อนแท่ง H1 ย้อนหลังเข้า H4 / D
let seeded = false;
// High/Low สินทรัพย์เทียบรายชั่วโมง (จากแท่งกราฟ) → จับคู่กับแท่ง H1 จาก stream
const XR_N: i32 = 4096;
const xrK = new StaticArray<f64>(XR_N);
const xrH = new StaticArray<f64>(XR_N);
const xrL = new StaticArray<f64>(XR_N);
let nyOff: f64 = -18000.0;

// ───────── แท่งของกราฟ + สินทรัพย์เทียบ ─────────
let bO = new Ring(RING);
let bH = new Ring(RING);
let bL = new Ring(RING);
let bC = new Ring(RING);
let bT = new Ring(RING);
let xO = new Ring(RING);
let xH = new Ring(RING);
let xL = new Ring(RING);
let eH = new Ring(RING);   // SMT 2 (EUR/USD หรือ DXY กลับด้าน)
let eL = new Ring(RING);
let smt2Mode: i32 = 0;     // 0 ปิด · 1 ทางเดียวกัน · 2 สวนทาง
let pEH: f64 = NaN;
let pEL: f64 = NaN;
// Sweep ต้องลึก SW_MIN..SW_MAX ATR (ตัดไส้แค่แตะเส้น / ทะลุลึกจนเป็นการเปลี่ยนเทรนด์)
const SW_MIN: f64 = 0.05;
const SW_MAX: f64 = 2.0;
// ADR: ระยะวิ่งของวันถึง ADR_LIM ของค่าเฉลี่ย 5 วัน → จุดเข้าตามทิศที่วิ่งมาแล้ว = จาง
const ADR_LIM: f64 = 0.9;
let xC = new Ring(RING);

// TF ใหญ่: 1 ตัวต่อ TF (รับแท่งจริงจาก candles stream · ไม่มีข้อมูล → รวมจากแท่งกราฟ)
let A15 = new Agg();
let A30 = new Agg();
let A1H = new Agg();
let A4H = new Agg();
let A1D = new Agg();
let A1W = new Agg();    // Weekly (CRT อย่างเดียว)
let A4C = new Agg();    // H4 แบบ UTC (CRT อย่างเดียว · ตรงกับแท่ง H4 บนกราฟ OpenMarket)
let crtKeyOnly = true;
let wkFedT: f64 = NaN;  // เวลาแท่ง H1 stream ล่าสุดที่ป้อน Weekly
// ตาราง Weekly จากแท่ง H1 ทุกแท่ง (stream อาจส่งแท่งใหม่ก่อนแท่งเก่า) → W-CRT จาก 2 สัปดาห์ที่ปิดแล้วล่าสุด
const WK_N: i32 = 8;
const wkK = new StaticArray<f64>(WK_N);
const wkH = new StaticArray<f64>(WK_N);
const wkL = new StaticArray<f64>(WK_N);
const wkC = new StaticArray<f64>(WK_N);
const wkT0 = new StaticArray<f64>(WK_N);
const wkT1 = new StaticArray<f64>(WK_N);
let wkInit = false;
let wkLiveK: f64 = NaN;
let wkLiveH: f64 = NaN;
let wkLiveL: f64 = NaN;
function wkIdx(k: f64): i32 {
  for (let j: i32 = 0; j < WK_N; j++) if (wkK[j] == k) return j;
  return -1;
}
function wkAdd(tc: f64, off: f64, o: f64, h: f64, l: f64, c: f64): void {
  if (!wkInit) { for (let j: i32 = 0; j < WK_N; j++) wkK[j] = -1e18; wkInit = true; }
  const k = Math.floor((tc + off + 21600.0 - 345600.0) / 604800.0);
  let i = wkIdx(k);
  if (i < 0) {
    i = 0;
    for (let j: i32 = 1; j < WK_N; j++) if (wkK[j] < wkK[i]) i = j;
    if (wkK[i] > k) return;   // เก่ากว่าทุกสัปดาห์ที่เก็บไว้
    wkK[i] = k; wkH[i] = h; wkL[i] = l; wkC[i] = c; wkT0[i] = tc; wkT1[i] = tc;
    return;
  }
  if (h > wkH[i]) wkH[i] = h;
  if (l < wkL[i]) wkL[i] = l;
  if (tc < wkT0[i]) wkT0[i] = tc;
  if (tc > wkT1[i]) { wkT1[i] = tc; wkC[i] = c; }
}
// W-CRT: แท่ง 1 = สัปดาห์ก่อนหน้า 2 · แท่ง 2 = สัปดาห์ที่แล้ว · สถานะ 50% / เป้า จากสัปดาห์นี้
function wkCrt(): void {
  if (!wkInit || isNaN(wkLiveK)) return;
  const i1 = wkIdx(wkLiveK - 2.0);
  const i2 = wkIdx(wkLiveK - 1.0);
  if (i1 < 0 || i2 < 0) return;
  const ph = wkH[i1];
  const pl = wkL[i1];
  const ch = wkH[i2];
  const cl = wkL[i2];
  const cc = wkC[i2];
  let d: i32 = 0;
  if (cl < pl && ch <= ph && cc > pl && cc < ph) d = 1;
  else if (ch > ph && cl >= pl && cc < ph && cc > pl) d = -1;
  if (d == 0) { A1W.crD = 0; A1W.crSt = 0; return; }
  A1W.crD = d;
  A1W.crH = ph;
  A1W.crL = pl;
  A1W.crX = d == 1 ? cl : ch;
  A1W.crT = wkT0[i1];
  const i3 = wkIdx(wkLiveK);
  const hi = nmax(wkLiveH, i3 >= 0 ? wkH[i3] : NaN);
  const lo = nmin(wkLiveL, i3 >= 0 ? wkL[i3] : NaN);
  const md = (ph + pl) * 0.5;
  let st: i32 = 0;
  if (d == 1) st = hi >= ph ? 2 : hi >= md ? 1 : 0;
  else st = lo <= pl ? 2 : lo <= md ? 1 : 0;
  A1W.crSt = st;
}
let styWick = true;
let styBos = false;
let crtOn = true;
let crtW = true;
let crtDy = true;
let crtH4 = true;
let crtLines = true;
let styCrt = false;     // ทิศหลักมาจาก CRT
let cCRT: i32 = 0;
// บทบาท (ชี้ไปที่ตัวของ TF นั้น)
let aT1: Agg = A1H;     // HTF 1 (เลเวล · OB · Sweep · SMT)
let aT2: Agg = A4H;     // HTF 2 (เลเวล · Storyline · OB · Sweep · SMT)
let aM15: Agg = A15;    // Sweep M15
let aM30: Agg = A30;    // Sweep M30
let aH1: Agg = A1H;     // ATR H1 (ระยะโซน · QT)
let aCA: Agg = A4H;     // แท่งเทียน TF A (PO3 · FVG)
let aCB: Agg = A1H;     // แท่งเทียน TF B (FVG)
let obLd1 = false;
let obLd2 = false;
const stSync = new StaticArray<bool>(4);
let nowT: f64 = NaN;    // เวลาปัจจุบันโดยประมาณ (แท่ง 1 นาทีที่กำลังเดิน)
let lastClosedBar = false;
let inSess = true;
let useSess = false;
let sessMode: i32 = 0; // 0 ปิด · 1 London KZ · 2 NY KZ · 3 ทั้งสอง · 4 London→NY
let dashCompact = true;
let ltfShowN: i32 = 3;
let statDays: i32 = 20;
let obBars = true;

let bi: i32 = -1;       // bar index ของกราฟ
let isLastBar = false;
let inHsWin = false;
let inRecent = false;  // 8 ชม. ล่าสุด (SSMT Micro วาดเฉพาะช่วงนี้ กันรก)
let smtUT: f64 = NaN;      // เวลา swing ที่เกิด SMT (TF กราฟ) · ใช้เช็ค SMT ตรงจุด Sweep
let smtDT: f64 = NaN;
let wkO: f64 = NaN;        // ราคาเปิดสัปดาห์ (อาทิตย์ 18:00 NY)
// Breaker (OB TF กราฟที่ถูกปิดทะลุ) · IFVG (FVG ที่ถูกปิดทะลุ) · แสดงใน Dashboard
let brUT: f64 = NaN; let brUB: f64 = NaN;   // Breaker ▲ (เดิม Supply → แนวรับ)
let brDT: f64 = NaN; let brDB: f64 = NaN;   // Breaker ▼
let fvBT: f64 = NaN; let fvBB: f64 = NaN;   // FVG ▲ ล่าสุดที่ยังไม่ถูกปิดทะลุ
let fvST: f64 = NaN; let fvSB: f64 = NaN;   // FVG ▼ ล่าสุด
let ifUT: f64 = NaN; let ifUB: f64 = NaN;   // IFVG ▲ (FVG ▼ ที่ถูกปิดทะลุขึ้น)
let ifDT: f64 = NaN; let ifDB: f64 = NaN;   // IFVG ▼
const ssLast = new StaticArray<f64>(3);   // SMT TF ใหญ่วาดย้อนหลัง HS_DAYS วัน
const HS_DAYS: f64 = 30.0;
let inDraw = false;     // อยู่ในช่วง 'วาดย้อนหลัง'
let inQtWin = false;    // อยู่ในช่วง 'แถบ Quarter: ย้อนหลัง'
let lastT: f64 = NaN;

// ATR TF กราฟ
let atr: f64 = NaN;
let atrPrev: f64 = NaN;
let atrN: i32 = 0;
let atrSum: f64 = 0.0;
let tol: f64 = 0.0;
let qtAtrH1: f64 = NaN;
let zAtr: f64 = NaN;

// PDH/PDL · Asia · KZ
let dayKeyP: i32 = -1;
let dayHi: f64 = NaN;
let dayLo: f64 = NaN;
let pdh: f64 = NaN;
let pdl: f64 = NaN;
let usedPDH: f64 = NaN;
let usedPDL: f64 = NaN;
let inAsia = false;
let inAsiaP = false;
let curAH: f64 = NaN;
let curAL: f64 = NaN;
let aH: f64 = NaN;
let aL: f64 = NaN;
let inKz = false;

// Storyline ที่ใช้
let styG: i32 = 0;
let styTfCode: i32 = 240;

// ───────── เลเวล HTF ที่รวม HTF 1 + 2 แล้ว (โหลดใหม่ทุกครั้งที่แท่ง TF ใหญ่เปลี่ยน) ─────────
const hP = new StaticArray<f64>(LH_CAP);
const hT0 = new StaticArray<f64>(LH_CAP);
const hBorn = new StaticArray<i32>(LH_CAP);
const hKind = new StaticArray<i32>(LH_CAP);
const hBase = new StaticArray<i32>(LH_CAP);
const hTag = new StaticArray<i32>(LH_CAP);
const hSrc = new StaticArray<i32>(LH_CAP);   // 1 = HTF 1 · 2 = HTF 2 (ตัวหลัก)
const hTfm = new StaticArray<i32>(LH_CAP);   // bit 1 = HTF 1 · bit 2 = HTF 2
const hFresh = new StaticArray<bool>(LH_CAP);
let hN: i32 = 0;
let lvBuilt = false;
// สำเนาชุดก่อนโหลด (เก็บสถานะแตะแล้วบนกราฟ)
const oP = new StaticArray<f64>(LH_CAP);
const oKind = new StaticArray<i32>(LH_CAP);
const oSrc = new StaticArray<i32>(LH_CAP);
const oFresh = new StaticArray<bool>(LH_CAP);
let oN: i32 = 0;

// เลเวล TF กราฟ
let lvL = new LvPool();
let hiP: f64 = NaN;
let hiT: f64 = NaN;
let hiB: i32 = 0;
let loP: f64 = NaN;
let loT: f64 = NaN;
let loB: i32 = 0;
let bqLvl: f64 = NaN;
let bqT: f64 = NaN;
let bqBrk: f64 = NaN;
let bqInv: f64 = NaN;
let uqLvl: f64 = NaN;
let uqT: f64 = NaN;
let uqBrk: f64 = NaN;
let uqInv: f64 = NaN;

// ───────── โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดมา) ─────────
const zTop = new StaticArray<f64>(ZN_CAP);
const zBot = new StaticArray<f64>(ZN_CAP);
const zT1 = new StaticArray<f64>(ZN_CAP);
const zSup = new StaticArray<bool>(ZN_CAP);
const zSrc = new StaticArray<i32>(ZN_CAP);    // 0 = TF กราฟ · 1 = HTF 1 · 2 = HTF 2
const zMit = new StaticArray<bool>(ZN_CAP);
const zBorn = new StaticArray<i32>(ZN_CAP);
const zTouch = new StaticArray<i32>(ZN_CAP);
let zN: i32 = 0;
// ใช้ตอนโหลดโซน TF ใหญ่
const zkUsed = new StaticArray<bool>(ZN_CAP);

// ───────── Liquidity swings (ไส้) ─────────
const sHP = new StaticArray<f64>(LQ_CAP);
const sHB = new StaticArray<i32>(LQ_CAP);
const sHT = new StaticArray<f64>(LQ_CAP);
const sHE = new StaticArray<bool>(LQ_CAP);
const sHX = new StaticArray<f64>(LQ_CAP);
let sHn: i32 = 0;
const sLP = new StaticArray<f64>(LQ_CAP);
const sLB = new StaticArray<i32>(LQ_CAP);
const sLT = new StaticArray<f64>(LQ_CAP);
const sLE = new StaticArray<bool>(LQ_CAP);
const sLX = new StaticArray<f64>(LQ_CAP);
let sLn: i32 = 0;
let lsHT: f64 = NaN;
let lsLT: f64 = NaN;

// SMT แบบ swing ของ TF กราฟ
let pGL: f64 = NaN;
let pGT: f64 = NaN;
let pXL: f64 = NaN;
let pGH: f64 = NaN;
let pHT: f64 = NaN;
let pXH: f64 = NaN;
let smtUBar: i32 = -100000;
let smtDBar: i32 = -100000;

// SMT ของ TF ใหญ่ (0 = TF กราฟ เรียลไทม์ · 1 = HTF 1 · 2 = HTF 2)
const stGl = new StaticArray<f64>(4);
const stGlt = new StaticArray<f64>(4);
const stXl = new StaticArray<f64>(4);
const stGh = new StaticArray<f64>(4);
const stGht = new StaticArray<f64>(4);
const stXh = new StaticArray<f64>(4);
const stUb = new StaticArray<i32>(4);
const stDb = new StaticArray<i32>(4);
const stRgl = new StaticArray<f64>(4);
const stRglt = new StaticArray<f64>(4);
const stRxl = new StaticArray<f64>(4);
const stRgh = new StaticArray<f64>(4);
const stRght = new StaticArray<f64>(4);
const stRxh = new StaticArray<f64>(4);
const stLU = new StaticArray<bool>(4);   // ผล SMT เรียลไทม์ ▲ ของแท่งนี้
const stLD = new StaticArray<bool>(4);

// ───────── Engine ─────────
let ss: i32 = 0;        // 0 ว่าง · 1 รอ Sweep · 2 รอ MSS · 3 รอ FVG · 31 MSS ยืนยัน · 41 มาร์กจุดเข้า
let dir: i32 = 0;
let zP: f64 = NaN;
let zTime: f64 = NaN;
let zKind: i32 = 0;     // 0 = เลเวล MSNR · 1 = OB
let zTfm: i32 = 0;      // เลเวล: tf mask · OB: tf code (นาที)
let zTagv: i32 = 0;     // เลเวล: tag bits
let swWk: f64 = NaN;
let swBar: i32 = 0;
let swTm: f64 = NaN;
let mLvl: f64 = NaN;
let mT: f64 = NaN;
let mBody: f64 = NaN;
let mDisp: f64 = 0.0;
let swKey = false;
let swTag: i32 = 0;     // 0 · 1 EQL · 2 PDL · 3 Asia L · 4 EQH · 5 PDH · 6 Asia H
let kzHit = false;
let smtHit = false;
let swChN: i32 = 0;
let swChP: i32 = -1;
let swChV: i32 = 0;     // ตัวเลข Chain ตอน Sweep (packed)
let msId: i32 = -1;     // id เส้น MSS ที่กำลังรอ
let skipCode: i32 = 0;  // 1 ยกเลิก Chain จบก่อน MSS · 2 ไม่มีเลเวลใน PD · 3 ข้ามจุดจาง
let skipDir: i32 = 0;
let skipSc: i32 = 0;
let skipMx: i32 = 0;
let skipWhy: i32 = 0;
let sigMss: i32 = 0;

// Chain ของแท่งนี้
let chN: i32 = 0;
let chS: i32 = -1;
let chP: i32 = -1;
let chAct = false;
let chSig: i32 = -2;
let chT0: f64 = NaN;
let chWQ: i32 = -1;
let chMQ: i32 = -1;
let chSecNow: i32 = 0;
const chV = new StaticArray<i32>(5);
const chAv = new StaticArray<bool>(5);
// ผลจาก chainOf()
let rN: i32 = 0;
let rS: i32 = -1;
let rP: i32 = -1;

// QT ระดับวัน / เซสชัน
let qtMin: i32 = 0;
let qtDQ: i32 = 0;
let qtMQ: i32 = 0;
let qtB90: i32 = 0;
let qtUQ: i32 = 0;
let pDQ: i32 = -1;
let pMQ: i32 = -1;
let pB90: i32 = -1;
let pUQ: i32 = -1;
let pQtMin: i32 = -1;
let qsH: f64 = NaN;
let qsL: f64 = NaN;
let qsHT: f64 = NaN;
let qsLT: f64 = NaN;
let qsTO: f64 = NaN;
let qsTOT: f64 = NaN;
let qsMH = false;
let qsML = false;
let qdH: f64 = NaN;
let qdL: f64 = NaN;
let qdMH = false;
let qdML = false;
let qdTO: f64 = NaN;
let qdTOT: f64 = NaN;
let quTO: f64 = NaN;
let quTOT: f64 = NaN;
// ทิศ QT วัน / 90m ที่ใช้ใน Score (คำนวณระหว่างรอ MSS)
let qdDirG: i32 = 0;
let qsDirG: i32 = 0;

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
      ktFound = true; ktPrice = e; ktIsOb = true; ktTf = srcCode(zSrc[i]); ktIdx = -1;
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

// ════════════════════════════════════════════════════════════════
// ⛓ CHAIN: Quarter บรรจบกัน (Quarter Sequence) · ระดับ Micro · 90m · วัน · สัปดาห์ · เดือน
// ════════════════════════════════════════════════════════════════
// Quarter สัปดาห์จากวันในสัปดาห์ของวันเทรด: จ. 0 · อ. 1 · พ. 2 · พฤ. 3 · อื่น ๆ -1
function wkQOf(wd: i32): i32 {
  return wd >= 1 && wd <= 4 ? wd - 1 : -1;
}
// Quarter เดือน: สัปดาห์ที่ 1-4 นับจากวันจันทร์แรก (0-3) · ก่อนจันทร์แรก / สัปดาห์ที่ 5 = -1
function moQOf(wd: i32, dom: i32): i32 {
  const w1 = ((wd - (dom - 1)) % 7 + 7) % 7; // วันในสัปดาห์ของวันที่ 1 (0 = อาทิตย์)
  const fm = 1 + (8 - w1) % 7;               // วันที่ของจันทร์แรก
  if (dom < fm) return -1;
  const k = (dom - fm) / 7;
  return k > 3 ? -1 : k;
}
function chLink(a: i32, b: i32): bool {
  return a == b || (chBrg && ((a == 0 && b == 3) || (a == 3 && b == 0)));
}
// chV (เล็ก → ใหญ่) → rN ความยาวที่ยาวสุด · rS ตำแหน่งเริ่ม · rP เฟส (0-3 = Q1-Q4 · 4 = Q4↔Q1)
function chainOf(): void {
  let bN: i32 = 0;
  let bS: i32 = -1;
  let cN: i32 = 0;
  let cS: i32 = -1;
  for (let i: i32 = 0; i < 5; i++) {
    const a = chV[i];
    const p = i > 0 ? chV[i - 1] : -1;
    if (a < 0) cN = 0;
    else if (cN > 0 && p >= 0 && chLink(p, a)) cN += 1;
    else { cN = 1; cS = i; }
    if (cN > bN) { bN = cN; bS = cS; }
  }
  let ph: i32 = -1;
  if (bN >= 1) {
    ph = chV[bS];
    for (let i: i32 = bS; i < bS + bN; i++) if (chV[i] != ph) ph = 4;
  }
  rN = bN;
  rS = bS;
  rP = ph;
}
// เติม chV จากวินาทีในวันเทรด (s) + Q สัปดาห์ / เดือน
function fillChain(s: i32, wq: i32, mq: i32): void {
  const pz = s >= 82800; // ไม่นับช่วงพักตลาด 17:00-18:00 NY
  chV[0] = qtUOk && !pz ? (s % 5400) / 1350 : -1;
  chV[1] = qt90Ok && !pz ? (s % 21600) / 5400 : -1;
  chV[2] = qtDayOk && !pz ? s / 21600 : -1;
  chV[3] = chW && !pz ? wq : -1;
  chV[4] = chMo && !pz ? mq : -1;
}
// ตัวเลข Chain (ใหญ่ → เล็ก) packed: 5 หลัก ฐาน 6 (0 = ไม่มีระดับ · 1 = x · 2-5 = Q1-Q4)
function chPack(): i32 {
  let v: i32 = 0;
  for (let i: i32 = 4; i >= 0; i--) v = v * 6 + (chAv[i] ? (chV[i] < 0 ? 1 : chV[i] + 2) : 0);
  return v;
}
function sbChainPk(v: i32): void {
  // ถอด packed (หลักแรก = ระดับใหญ่สุด)
  let first = true;
  let div: i32 = 1296; // 6^4
  for (let i: i32 = 0; i < 5; i++) {
    const d = (v / div) % 6;
    div = div / 6;
    if (d == 0) continue;
    if (!first) sb_text("-");
    if (d == 1) sb_text("x");
    else sb_int(i64(d - 1));
    first = false;
  }
}
// เวลาที่เหลือของ Chain (วินาที) = ระดับที่สั้นที่สุดใน Chain จบก่อน
function chRem(s: i32, st: i32, n: i32): i32 {
  let r: i32 = 604800;
  for (let i: i32 = st; i < st + n; i++) {
    const rm = i == 0 ? 1350 - s % 1350 : i == 1 ? 5400 - s % 5400 : i == 2 ? 21600 - s % 21600 : 86400 - s;
    if (rm < r) r = rm;
  }
  return r;
}
function secOfTradeDay(c: Clock): i32 {
  return (c.hour() * 3600 + c.minute() * 60 + c.second() + 21600) % 86400;
}

// ════════════════════════════════════════════════════════════════
// ข้อความ (sb_* ไม่จองหน่วยความจำ)
// ════════════════════════════════════════════════════════════════
function sbPrice(v: f64): void {
  if (isNaN(v)) sb_text("—");
  else sb_f64(v, pDec);
}
function sbTfCode(code: i32): void {
  if (code >= 10080) sb_text("W");
  else if (code >= 1440) sb_text("D");
  else if (code >= 60) { sb_text("H"); sb_int(i64(code / 60)); }
  else { sb_text("M"); sb_int(i64(code)); }
}
function chartCode(): i32 { return imax(1, chSec / 60); }
function srcCode(src: i32): i32 { return src == 0 ? chartCode() : src == 1 ? tf1Code : src == 3 ? 30 : tf2Code; }
function sbTags(m: i32): void {
  let first = true;
  if ((m & T_A) != 0) { sb_text("A"); first = false; }
  if ((m & T_V) != 0) { if (!first) sb_text("·"); sb_text("V"); first = false; }
  if ((m & T_RBS) != 0) { if (!first) sb_text("·"); sb_text("RBS"); first = false; }
  if ((m & T_SBR) != 0) { if (!first) sb_text("·"); sb_text("SBR"); first = false; }
  if ((m & T_QM) != 0) { if (!first) sb_text("·"); sb_text("QM"); first = false; }
  if ((m & T_OCL) != 0) { if (!first) sb_text("·"); sb_text("OCL"); }
}
// TF ของเลเวล HTF ที่รวมแล้ว (ตัวหลักก่อน เช่น H4·H1)
function sbTfm(tfm: i32, src: i32): void {
  if (tfm == 3) {
    sbTfCode(src == 2 ? tf2Code : tf1Code);
    sb_text("·");
    sbTfCode(src == 2 ? tf1Code : tf2Code);
  } else sbTfCode(tfm == 2 ? tf2Code : tf1Code);
}
function sbLvTf(i: i32): void { sbTfm(hTfm[i], hSrc[i]); }
function sbArw(d: i32): void {
  if (d == 1) sb_text("↑");
  else if (d == -1) sb_text("↓");
  else sb_text("·");
}
function sbQ1Ch(t: i32): void {
  if (t == 1) sb_text("A");
  else if (t == 2) sb_text("X");
  else if (t == 3) sb_text("M");
  else if (t == 4) sb_text("D");
}
function sbQ1s(): void {
  if (eQ1t == 1) sb_text("Q1 ↔ สะสม");
  else if (eQ1t == 2) { sb_text("Q1 "); sbArw(eXdir); sb_text(eReX ? " กวาดแล้ววิ่งต่อ" : " วิ่งต่อ"); }
  else if (eQ1t == 3) { sb_text("Q1 "); sbArw(eXdir); sb_text(" หลอก"); }
  else if (eQ1t == 4) { sb_text("Q1 "); sbArw(eXdir); sb_text(" วิ่งแรง"); }
  else sb_text("Q1 ข้อมูลไม่พอ");
}
function sbCand(c: i32): void {
  if (c == 1) sb_text("AMDX / AAMD");
  else if (c == 2) sb_text("MDAX");
  else if (c == 3) sb_text("XAMD / XXMD / DMDX");
  else if (c == 4) sb_text("AMDX (Q2 กวาด 2 ฝั่ง · ไม่ชัด)");
  else if (c == 5) sb_text("XXMD? (Q2 ยังไม่จบ)");
  else if (c == 7) sb_text("MDAX?");
}
function sbGrade(sc: i32, mx: i32): void {
  const m = mx - sc;
  if (m <= 1) sb_text("A+");
  else if (m == 2) sb_text("A");
  else if (m == 3) sb_text("B");
  else sb_text("C");
  sb_text(" ");
  sb_int(i64(sc));
  sb_text("/");
  sb_int(i64(mx));
}
// เหตุผลที่จาง
function sbWhy(w: i32): void {
  if (w == 1) sb_text("Score ต่ำ");
  else if (w == 2) sb_text("Chain Q1 (สะสม)");
  else if (w == 3) sb_text("นอก Chain");
  else if (w == 4) sb_text("Q1 สัปดาห์ (จันทร์)");
  else if (w == 5) sb_text("วันศุกร์");
  else if (w == 6) sb_text("Q1 เดือน (สัปดาห์แรก)");
  else if (w == 7) sb_text("AMDX: Q1 Asia (สะสม)");
  else if (w == 8) sb_text("AMDX: สวนทิศ QT");
  else if (w == 9) sb_text("ADR หมด (วิ่งครบระยะเฉลี่ยวัน)");
  else if (w == 10) sb_text("Storyline H1/H4 ไม่ตรงกัน");
  else if (w == 11) sb_text("สวน Daily Open (TDO)");
}
function sbPhase(p: i32): void {
  if (p == 0) sb_text("Q1 สะสม");
  else if (p == 1) sb_text("Q2 หลอก");
  else if (p == 2) sb_text("Q3 วิ่งจริง");
  else if (p == 3) sb_text("Q4 ต่อ/กลับ");
  else if (p == 4) sb_text("Q4↔Q1 รอยต่อรอบ");
}
function sbChQs(p: i32): void {
  if (p == 4) sb_text("4↔1");
  else if (p >= 0) { sb_text("Q"); sb_int(i64(p + 1)); }
}
function sbSwTag(t: i32): void {
  if (t == 1) sb_text("EQL");
  else if (t == 2) sb_text("PDL");
  else if (t == 3) sb_text("Asia L");
  else if (t == 4) sb_text("EQH");
  else if (t == 5) sb_text("PDH");
  else if (t == 6) sb_text("Asia H");
}
// Liquidity ที่ถูกกวาด (จุดสำคัญของ CISD)
function sbLiq(k: i32): void {
  if (k == 1) sb_text("PDL");
  else if (k == 2) sb_text("Asia L");
  else if (k == 3) sb_text("EQL");
  else if (k == 4) sb_text("Swing L");
  else if (k == 5) sb_text("PDH");
  else if (k == 6) sb_text("Asia H");
  else if (k == 7) sb_text("EQH");
  else if (k == 8) sb_text("Swing H");
}
function sb2(v: i32): void {
  if (v < 10) sb_text("0");
  sb_int(i64(v));
}
// เวลาไทย (UTC+7)
function sbThai(t: f64): void { sb_time(t, "HH:mm", 25200); }
function sbThaiDT(t: f64): void { sb_time(t, "dd/MM HH:mm", 25200); }
function sbDur(sec: i32): void {
  if (sec >= 3600) {
    sb_int(i64(sec / 3600));
    sb_text(" ชม. ");
    sb_int(i64((sec % 3600) / 60));
    sb_text(" นาที");
  } else {
    sb_int(i64(Math.max(1.0, Math.ceil(f64(sec) / 60.0))));
    sb_text(" นาที");
  }
}
function sbAge(sec: f64): void {
  const hh = sec / 3600.0;
  if (hh >= 24.0) { sb_f64(hh / 24.0, 1); sb_text(" วัน"); }
  else if (hh >= 1.0) { sb_f64(hh, 1); sb_text(" ชม."); }
  else { sb_int(i64(Math.round(hh * 60.0))); sb_text(" นาที"); }
}
function sbWkName(q: i32): void {
  if (q == 0) sb_text("จันทร์");
  else if (q == 1) sb_text("อังคาร");
  else if (q == 2) sb_text("พุธ");
  else if (q == 3) sb_text("พฤหัส");
  else sb_text("ศุกร์ / นอก Q");
}
// กันข้อความยาวเกิน slot (slot ปฏิเสธ = สคริปต์หยุด)
function sbFit(): void {
  if (sb_overflowed()) { sb_clear(); sb_text("…"); }
}

// ════════════════════════════════════════════════════════════════
// โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดจากสถานะของ TF นั้น)
// ════════════════════════════════════════════════════════════════
function zRemove(i: i32): void {
  for (let j: i32 = i; j < zN - 1; j++) {
    zTop[j] = zTop[j + 1];
    zBot[j] = zBot[j + 1];
    zT1[j] = zT1[j + 1];
    zSup[j] = zSup[j + 1];
    zSrc[j] = zSrc[j + 1];
    zMit[j] = zMit[j + 1];
    zBorn[j] = zBorn[j + 1];
    zTouch[j] = zTouch[j + 1];
    zkUsed[j] = zkUsed[j + 1];
  }
  if (zN > 0) zN -= 1;
}
function zPush(isSup: bool, src: i32, top: f64, bot: f64, t1: f64, mit: bool): i32 {
  if (zN >= ZN_CAP) {
    // เต็ม → ลบโซน TF กราฟที่เก่าสุด (ไม่มี → ตัวแรก)
    let k: i32 = 0;
    for (let i: i32 = 0; i < zN; i++) if (zSrc[i] == 0) { k = i; break; }
    zRemove(k);
  }
  const k = zN;
  zTop[k] = top;
  zBot[k] = bot;
  zT1[k] = t1;
  zSup[k] = isSup;
  zSrc[k] = src;
  zMit[k] = mit;
  zBorn[k] = bi;
  zTouch[k] = -1;
  zkUsed[k] = true;
  zN += 1;
  return k;
}
// โซนใหม่ TF กราฟ: ทับโซนเดิม (ฝั่ง/TF เดียวกัน) → ลบโซนเดิม · เกินจำนวน/ฝั่ง → ลบเก่าสุด
function zCreate(isSup: bool, top: f64, bot: f64, t1: f64): void {
  for (let i: i32 = zN - 1; i >= 0; i--) {
    if (zSup[i] == isSup && zSrc[i] == 0 && bot <= zTop[i] && top >= zBot[i]) zRemove(i);
  }
  zPush(isSup, 0, top, bot, t1, false);
  let n: i32 = 0;
  for (let i: i32 = 0; i < zN; i++) if (zSup[i] == isSup && zSrc[i] == 0) n += 1;
  if (n > obMaxC) {
    for (let i: i32 = 0; i < zN; i++) {
      if (zSup[i] == isSup && zSrc[i] == 0) { zRemove(i); break; }
    }
  }
}
// โหลดโซน TF ใหญ่ · โซนเดิมที่ตรงกันใช้ต่อ (เก็บสถานะแตะบนกราฟ) · ไม่อยู่ในชุดใหม่ = ลบ
function zLoad(src: i32, pool: ObPool): void {
  for (let i: i32 = 0; i < zN; i++) zkUsed[i] = zSrc[i] != src;
  for (let j: i32 = 0; j < pool.n; j++) {
    const top = pool.top[j];
    const bot = pool.bot[j];
    const sup = pool.sup[j];
    let found = -1;
    for (let i: i32 = 0; i < zN; i++) {
      if (zkUsed[i] || zSrc[i] != src || zSup[i] != sup) continue;
      if (Math.abs(zTop[i] - top) <= mint && Math.abs(zBot[i] - bot) <= mint) { found = i; break; }
    }
    if (found >= 0) {
      zkUsed[found] = true;
      if (pool.mit[j]) zMit[found] = true;
    } else {
      zPush(sup, src, top, bot, pool.t[j], pool.mit[j]);
    }
  }
  for (let i: i32 = zN - 1; i >= 0; i--) if (!zkUsed[i]) zRemove(i);
}
// ทุกแท่ง: ไส้แตะครั้งแรก = Mitigated (บันทึกแท่งที่แตะ = เปิด POI) · TF กราฟ: ทะลุ = ลบ
function zUpdate(h: f64, l: f64, c: f64): void {
  for (let i: i32 = zN - 1; i >= 0; i--) {
    if (bi <= zBorn[i]) continue;
    let rm = false;
    if (zSup[i]) {
      rm = zSrc[i] == 0 && (obWickRm ? h > zTop[i] : c > zTop[i]);
      if (!rm && !zMit[i] && h >= zBot[i]) { zMit[i] = true; zTouch[i] = bi; }
    } else {
      rm = zSrc[i] == 0 && (obWickRm ? l < zBot[i] : c < zBot[i]);
      if (!rm && !zMit[i] && l <= zTop[i]) { zMit[i] = true; zTouch[i] = bi; }
    }
    if (rm) {
      if (zSup[i]) { brUT = zTop[i]; brUB = zBot[i]; } else { brDT = zTop[i]; brDB = zBot[i]; }
      zRemove(i);
    }
  }
  // Breaker หมดเมื่อปิดทะลุกลับ
  if (!isNaN(brUB) && c < brUB) { brUT = NaN; brUB = NaN; }
  if (!isNaN(brDT) && c > brDT) { brDT = NaN; brDB = NaN; }
}
// FVG → IFVG (TF กราฟ): FVG ที่ถูกปิดทะลุทั้งช่อง = กลับขั้ว
function ifvgUpdate(h: f64, l: f64, c: f64): void {
  const h2 = bH.ago(2);
  const l2 = bL.ago(2);
  if (!isNaN(h2) && l > h2) { fvBT = l; fvBB = h2; }
  if (!isNaN(l2) && h < l2) { fvST = l2; fvSB = h; }
  if (!isNaN(fvBB) && c < fvBB) { ifDT = fvBT; ifDB = fvBB; fvBT = NaN; fvBB = NaN; }
  if (!isNaN(fvST) && c > fvST) { ifUT = fvST; ifUB = fvSB; fvST = NaN; fvSB = NaN; }
  if (!isNaN(ifUB) && c < ifUB) { ifUT = NaN; ifUB = NaN; }
  if (!isNaN(ifDT) && c > ifDT) { ifDT = NaN; ifDB = NaN; }
}
// Entry ทับโซน OB ทิศเดียวกัน → tf code ของ OB (TF ใหญ่ก่อน) · -1 = ไม่ทับ
function obHitCode(d: i32, e: f64): i32 {
  if (isNaN(e)) return -1;
  let best: i32 = -1;
  for (let i: i32 = 0; i < zN; i++) {
    if (zSup[i] == (d == -1) && (!zMit[i] || zTouch[i] >= swBar) && e <= zTop[i] + tol && e >= zBot[i] - tol && (best < 0 || srcCode(zSrc[i]) > srcCode(best))) best = zSrc[i];
  }
  return best < 0 ? -1 : srcCode(best);
}

// ════════════════════════════════════════════════════════════════
// เลเวล HTF ที่รวม HTF 1 + 2 (Pine f_lvLoad)
// ════════════════════════════════════════════════════════════════
function lvhLoad(pool: LvPool, src: i32, mtH: f64): void {
  for (let i: i32 = 0; i < pool.n; i++) {
    const p = pool.p[i];
    const k = pool.kind[i];
    let fr = pool.fresh[i];
    if (fr) {
      for (let j: i32 = 0; j < oN; j++) {
        if (oKind[j] == k && oSrc[j] == src && Math.abs(oP[j] - p) <= mint && !oFresh[j]) { fr = false; break; }
      }
    }
    let merged = false;
    for (let j: i32 = 0; j < hN; j++) {
      if (hSrc[j] != src && hKind[j] == k && Math.abs(hP[j] - p) <= mtH) {
        hTag[j] = hTag[j] | pool.tags[i];
        hTfm[j] = hTfm[j] | src;
        merged = true;
        break;
      }
    }
    if (merged || hN >= LH_CAP) continue;
    const n = hN;
    hP[n] = p;
    hT0[n] = pool.t0[i];
    hBorn[n] = bi - 1;
    hKind[n] = k;
    hBase[n] = pool.base[i];
    hTag[n] = pool.tags[i];
    hSrc[n] = src;
    hTfm[n] = src;
    hFresh[n] = fr;
    hN += 1;
  }
}
function lvhReload(): void {
  oN = 0;
  for (let i: i32 = 0; i < hN; i++) {
    oP[oN] = hP[i];
    oKind[oN] = hKind[i];
    oSrc[oN] = hSrc[i];
    oFresh[oN] = hFresh[i];
    oN += 1;
  }
  hN = 0;
  const aa = h1On ? aT1.atr : aT2.atr;
  const mtH = Math.max((isNaN(aa) ? 0.0 : aa) * MRG_HA, mint);
  if (h2On) lvhLoad(aT2.lv, 2, mtH);
  if (h1On) lvhLoad(aT1.lv, 1, mtH);
  lvBuilt = true;
}
// true = ไส้แตะเลเวล HTF Fresh ครั้งแรก
function lvhTouch(i: i32, h: f64, l: f64): bool {
  if (!hFresh[i] || bi <= hBorn[i]) return false;
  if ((hKind[i] == -1 && h >= hP[i] - tol) || (hKind[i] == 1 && l <= hP[i] + tol)) {
    hFresh[i] = false;
    return true;
  }
  return false;
}
// TP: เลเวล HTF Fresh ฝั่งตรงข้ามที่ห่างจาก Entry อย่างน้อย md
function targetOf(d: i32, md: f64, ref: f64): f64 {
  let t: f64 = NaN;
  for (let i: i32 = 0; i < hN; i++) {
    if (!hFresh[i] || hKind[i] != -d) continue;
    const pr = hP[i];
    if (Math.abs(pr - ref) < md) continue;
    if (d == 1 && pr > ref && (isNaN(t) || pr < t)) t = pr;
    if (d == -1 && pr < ref && (isNaN(t) || pr > t)) t = pr;
  }
  return t;
}
// เลเวล TF กราฟที่ทับเลเวล HTF นี้ (✦) → tags · 0 = ไม่มี
function confOf(kind: i32, p: f64): i32 {
  const ct = Math.max(atr * confA, mint);
  for (let i: i32 = 0; i < lvL.n; i++) if (lvL.kind[i] == kind && Math.abs(lvL.p[i] - p) <= ct) return lvL.tags[i];
  return 0;
}
// Entry: RBS/SBR (body แท่ง swing ที่ระดับ MSS) หรือเลเวล MSNR Fresh ในขา MSS
let epName: i32 = -1;
let epOv = false;
function entryOf(d: i32, wick: f64, rbs: f64, zp: f64, eq: f64, close: f64): f64 {
  let best: f64 = NaN;
  let bn: i32 = -1;
  for (let i: i32 = -1; i < lvL.n; i++) {
    let p: f64 = rbs;
    let nm: i32 = -1;
    if (i >= 0) {
      if (lvL.kind[i] != d || !lvL.fresh[i]) continue;
      if ((lvL.tags[i] & ~(T_A | T_V)) == 0) continue;   // A/V ใช้ของ H1/H4 (ลูปล่าง)
      p = lvL.p[i];
      if (!((d == 1 && p > wick && p < close) || (d == -1 && p < wick && p > close))) continue;
      nm = lvL.tags[i];
    }
    if (isNaN(p)) continue;
    const inPD = d == 1 ? p <= eq : p >= eq;
    if (reqPD && !inPD) continue;
    let pick = isNaN(best);
    if (!pick) {
      if (entryAt == 0) pick = d == 1 ? p > best : p < best;
      else if (entryAt == 1) pick = d == 1 ? p < best : p > best;
      else pick = Math.abs(p - zp) < Math.abs(best - zp);
    }
    if (pick) { best = p; bn = nm; }
  }
  // เลเวล MSNR ของ H1/H4 (A · V · QM · RBS/SBR · OCL) ที่ยัง Fresh ในขา
  for (let i: i32 = 0; i < hN; i++) {
    if (hKind[i] != d || !hFresh[i]) continue;
    const p = hP[i];
    if (!((d == 1 && p > wick && p < close) || (d == -1 && p < wick && p > close))) continue;
    const inPD = d == 1 ? p <= eq : p >= eq;
    if (reqPD && !inPD) continue;
    let pick = isNaN(best);
    if (!pick) {
      if (entryAt == 0) pick = d == 1 ? p > best : p < best;
      else if (entryAt == 1) pick = d == 1 ? p < best : p > best;
      else pick = Math.abs(p - zp) < Math.abs(best - zp);
    }
    if (pick) { best = p; bn = 4096 + ((hTfm[i] & 15) << 8) + ((hSrc[i] & 3) << 6) + (hTag[i] & 63); }
  }
  const ct = Math.max(atr * confA, mint);
  epName = bn;
  epOv = !isNaN(best) && Math.abs(best - zp) <= ct;
  return best;
}
// ขอบโซนที่ใกล้ราคา (ฝั่งรอ Sweep)
function sbZone(kind: i32, tfm: i32, tag: i32, src: i32): void {
  if (kind == 1) { sbTfCode(tfm); sb_text(" OB"); }
  else { sbTfm(tfm, src); sb_text(" "); sbTags(tag); }
}

let zPSrc: i32 = 1;     // เลเวล: TF หลักของโซนที่รอ Sweep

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

// ════════════════════════════════════════════════════════════════
// จุดเข้า (ring ขนาด entry_keep)
// ════════════════════════════════════════════════════════════════
const enLive = new StaticArray<bool>(EN_CAP);
const enD = new StaticArray<i32>(EN_CAP);
const enEp = new StaticArray<f64>(EN_CAP);
const enSl = new StaticArray<f64>(EN_CAP);
const enTp = new StaticArray<f64>(EN_CAP);
const enT = new StaticArray<f64>(EN_CAP);
const enBar = new StaticArray<i32>(EN_CAP);
const enSt = new StaticArray<i32>(EN_CAP);    // 0 เปิด · 1 TP · -1 SL · -2 ล้ม · -3 TP ไม่ย่อมา · 2 หมดอายุ
const enTouch = new StaticArray<bool>(EN_CAP);
const enWeak = new StaticArray<bool>(EN_CAP);
const enFlip = new StaticArray<bool>(EN_CAP);
const enFlipW = new StaticArray<i32>(EN_CAP); // Flip: 0 · 1 สวน Storyline · 2 จากจุดจาง
const enWhy = new StaticArray<i32>(EN_CAP);
const enSc = new StaticArray<i32>(EN_CAP);
const enMax = new StaticArray<i32>(EN_CAP);
const enName = new StaticArray<i32>(EN_CAP);  // -1 RBS/SBR · อื่น = tag bits
const enOv = new StaticArray<bool>(EN_CAP);
const enZK = new StaticArray<i32>(EN_CAP);
const enZTf = new StaticArray<i32>(EN_CAP);
const enZTag = new StaticArray<i32>(EN_CAP);
const enZSrc = new StaticArray<i32>(EN_CAP);
const enOb = new StaticArray<i32>(EN_CAP);    // tf code ของ OB ที่ทับ · -1 = ไม่ทับ
const enCk = new StaticArray<i32>(EN_CAP);    // bit เช็กลิสต์
const enCdQ = new StaticArray<bool>(EN_CAP);
const enCdOb = new StaticArray<i32>(EN_CAP);
const enCdFv = new StaticArray<i32>(EN_CAP);
const enCdLvI = new StaticArray<i32>(EN_CAP); // tf mask*1000 + src*100 ของเลเวล (0 = ไม่มี)
const enCdLvG = new StaticArray<i32>(EN_CAP);
const enCdLq = new StaticArray<i32>(EN_CAP);
const enChV = new StaticArray<i32>(EN_CAP);
const enChP = new StaticArray<i32>(EN_CAP);
const enInCh = new StaticArray<bool>(EN_CAP);
const enOD = new StaticArray<i32>(EN_CAP);    // Flip: ทิศ / เกรดของจุดเข้าเดิม
const enOSc = new StaticArray<i32>(EN_CAP);
const enOMx = new StaticArray<i32>(EN_CAP);
const enDrawn = new StaticArray<bool>(EN_CAP);
let enHead: i32 = 0;
let lastIdx: i32 = -1;

// bit เช็กลิสต์
const CK_KEY: i32 = 0;
const CK_DISP: i32 = 1;
const CK_FVG: i32 = 2;
const CK_HTF: i32 = 3;
const CK_PD: i32 = 4;
const CK_KZ: i32 = 5;
const CK_SMT: i32 = 6;
const CK_SSMT: i32 = 7;
const CK_PO3: i32 = 8;
const CK_OB: i32 = 9;
const CK_AMDX: i32 = 10;
const CK_PSP: i32 = 11;
const CK_CD: i32 = 12;
const CK_CH: i32 = 13;
const CK_CHS: i32 = 14;
const CK_STY: i32 = 15;
const CK_MSS: i32 = 16;

function ck(i: i32, b: i32): void {
  sb_text(hasBit(enCk[i], b) ? "✓" : "✗");
}
// เช็กลิสต์ของจุดเข้า (Pine ckTxt)
function sbCheck(i: i32): void {
  if (enFlip[i]) {
    sb_text("Flip · ไม่คิด Score (จุดเข้าเดิม ");
    sbGrade(enOSc[i], enOMx[i]);
    sb_text(" โดน SL → Breaker)");
    return;
  }
  ck(i, CK_KEY); sb_text("Key ");
  ck(i, CK_DISP); sb_text("Disp ");
  ck(i, CK_FVG); sb_text("FVG ");
  ck(i, CK_HTF); sb_text("HTF ");
  ck(i, CK_PD); sb_text("PD");
  if (kzOn) { sb_text(" "); ck(i, CK_KZ); sb_text("KZ"); }
  sb_text(" ");
  if (ssmtPt) { ck(i, CK_SMT); sb_text("SMT "); ck(i, CK_SSMT); sb_text("SSMT"); }
  else { sb_text(hasBit(enCk[i], CK_SMT) ? "✓" : hasBit(enCk[i], CK_SSMT) ? "✓S" : "✗"); sb_text("SMT"); }
  if (po3On) { sb_text(" "); ck(i, CK_PO3); sb_text("PO3"); }
  if (obOn && obScore) {
    sb_text(" ");
    if (enOb[i] >= 0) { sb_text("✓OB "); sbTfCode(enOb[i]); }
    else sb_text("✗OB");
  }
  if (amdOn) { sb_text(" "); ck(i, CK_AMDX); sb_text("AMDX"); }
  if (pspOn && useSMT) { sb_text(" "); ck(i, CK_PSP); sb_text("PSP"); }
  if (cisdOn) {
    sb_text(" ");
    if (hasBit(enCk[i], CK_CD)) {
      sb_text(enCdQ[i] ? "✓qCISD" : "✓tCISD");
      if (cdKeyAny(enCdOb[i], enCdFv[i], enCdLvI[i], enCdLq[i])) { sb_text("@"); sbCdKey(enCdOb[i], enCdFv[i], enCdLvI[i], enCdLvG[i], enCdLq[i]); }
    } else sb_text("✗CISD");
  }
  if (chOn) {
    sb_text(" ");
    ck(i, CK_CH);
    sb_text("⛓");
    if (enInCh[i]) { sbChainPk(enChV[i]); sb_text(" "); sbChQs(enChP[i]); }
  }
  if (chSOn) { sb_text(" "); ck(i, CK_CHS); sb_text("⛓S"); }
  if (storyPt) { sb_text(" "); ck(i, CK_STY); sb_text("Story"); }
  if (trigCd) { sb_text(" "); ck(i, CK_MSS); sb_text("MSS"); }
}
// แบบย่อ: แสดงเฉพาะข้อที่ไม่ผ่าน (ข้อความเต็มอยู่ใน tooltip)
function ckF(i: i32, b: i32, nm: string): i32 {
  if (hasBit(enCk[i], b)) return 0;
  sb_text("✗"); sb_text(nm); sb_text(" ");
  return 1;
}
function sbCheckFails(i: i32): void {
  if (enFlip[i]) { sb_text("Flip"); return; }
  let n: i32 = 0;
  n += ckF(i, CK_KEY, "Key");
  n += ckF(i, CK_DISP, "Disp");
  n += ckF(i, CK_FVG, "FVG");
  n += ckF(i, CK_HTF, "HTF");
  n += ckF(i, CK_PD, "PD");
  if (kzOn) n += ckF(i, CK_KZ, "KZ");
  if (!hasBit(enCk[i], CK_SMT) && !hasBit(enCk[i], CK_SSMT)) { sb_text("✗SMT "); n++; }
  if (po3On) n += ckF(i, CK_PO3, "PO3");
  if (obOn && obScore && enOb[i] < 0) { sb_text("✗OB "); n++; }
  if (amdOn) n += ckF(i, CK_AMDX, "AMDX");
  if (pspOn && useSMT) n += ckF(i, CK_PSP, "PSP");
  if (cisdOn) n += ckF(i, CK_CD, "CISD");
  if (chOn) n += ckF(i, CK_CH, "⛓");
  if (chSOn) n += ckF(i, CK_CHS, "⛓S");
  if (storyPt) n += ckF(i, CK_STY, "Story");
  if (trigCd) n += ckF(i, CK_MSS, "MSS");
  if (n == 0) sb_text("ผ่านครบ ✓");
}
// ข้อความป้ายจุดเข้า (Pine txt)
function sbEntry(i: i32): void {
  const d = enD[i];
  if (enFlip[i]) {
    sb_text(d == 1 ? "▲ Flip · Breaker" : "▼ Flip · Breaker");
    if (enFlipW[i] == 1) sb_text(" · สวน Storyline");
    else if (enFlipW[i] == 2) sb_text(" · จากจุดจาง");
  } else {
    sb_text(d == 1 ? "▲ จุดเข้า " : "▼ จุดเข้า ");
    sbPrice(enEp[i]);
    sb_text(" · ");
    sbGrade(enSc[i], enMax[i]);
    sb_text(" · ");
    if (enName[i] == -2) sb_text("CE 50%");
    else if (enName[i] < 0) sb_text(d == 1 ? "RBS" : "SBR");
    else if (enName[i] >= 4096) { const nm = enName[i]; sbTfm((nm >> 8) & 15, (nm >> 6) & 3); sb_text(" "); sbTags(nm & 63); }
    else sbTags(enName[i]);
    if (enOv[i]) sb_text(" ✦");
    sb_text(" · ");
    sbZone(enZK[i], enZTf[i], enZTag[i], enZSrc[i]);
    if (enOb[i] >= 0) { sb_text(" · OB "); sbTfCode(enOb[i]); }
    if (enWeak[i]) { sb_text(" · "); sbWhy(enWhy[i]); }
  }
  const st = enSt[i];
  if (st == 1) sb_text(" · ✓ ถึง TP");
  else if (st == -1) sb_text(" · ✗ โดน SL");
  else if (st == -2) sb_text(" · ✗ ล้ม (MSS สวน)");
  else if (st == -3) sb_text(" · ✗ ไม่ย่อมาถึง (ถึง TP ก่อน)");
  else if (st == 2) sb_text(" · หมดอายุ");
}
function sbEnStatS(i: i32): void {
  const st = enSt[i];
  if (st == 1) sb_text("✓TP");
  else if (st == -1) sb_text("✗SL");
  else if (st == -2) sb_text("✗ล้ม");
  else if (st == -3) sb_text("✗ไม่ย่อมา");
  else if (st == 2) sb_text("หมดอายุ");
  else sb_text(enTouch[i] ? "ถึงจุดเข้า·รอผล" : "รอย่อ");
}
function enKill(i: i32): void {
  for (let q: i32 = 0; q < 3; q++) {
    const id = i * 3 + q;
    if (enLnLive[id]) { enLn[id].delete(); enLnLive[id] = false; }
    if (enLbLive[id]) { enLb[id].delete(); enLbLive[id] = false; }
  }
  enDrawn[i] = false;
}
// วาดจุดเข้า: เส้น Entry + SL/TP อ้างอิงจาง + ป้าย 3 อัน
function enDraw(i: i32): void {
  if (!enShow) { if (enDrawn[i]) enKill(i); return; }
  if (!inDraw && !enDrawn[i]) return;
  const d = enD[i];
  const st = enSt[i];
  const weak = enWeak[i];
  const dc = d == 1 ? cS : cR;
  let ec = weak ? alpha(dc, 0.35) : dc;
  if (st == 1) ec = alpha(dc, weak ? 0.5 : 0.8);
  else if (st != 0) ec = alpha(dc, 0.3);
  const x1 = enT[i];
  const x2 = enT[i] + f64(offs) * iv;
  for (let q: i32 = 0; q < 3; q++) {
    const id = i * 3 + q;
    const y = q == 0 ? enEp[i] : q == 1 ? enSl[i] : enTp[i];
    const h = enLn[id];
    if (enLnLive[id]) h.delete();
    h.set(x1, y, x2, y);
    if (q == 0) { h.color(ec).width(lw); lnStyle(h, st != 0 && st != 1 ? 1 : 0); }
    else if (q == 1) { h.color(alpha(cR, weak ? 0.2 : 0.45)).width(1); lnStyle(h, 2); }
    else { h.color(alpha(cS, weak ? 0.2 : 0.45)).width(1); lnStyle(h, 2); }
    enLnLive[id] = true;
    const lb = enLb[id];
    if (enLbLive[id]) lb.delete();
    sb_clear();
    if (q == 0) sbEntry(i);
    else if (q == 1) sb_text("SL");
    else {
      const rk = Math.max(Math.abs(enEp[i] - enSl[i]), mint);
      sb_text("TP 1:");
      sb_f64(Math.abs(enTp[i] - enEp[i]) / rk, 1);
    }
    sbFit();
    lb.set(x2, y).text(str_tag_sb);
    if (q == 0) lb.color(ec);
    else lb.color(alpha(q == 1 ? cR : cS, weak ? 0.25 : 0.55));
    lb.size(txtSz).align(ALIGN_LEFT).valign(q == 0 && enFlip[i] ? VALIGN_TOP : VALIGN_BOTTOM);
    if (q == 0) {
      sb_clear();
      sbCheck(i);
      sb_text(" · SL ");
      sbPrice(enSl[i]);
      sb_text(" · TP ");
      sbPrice(enTp[i]);
      sbFit();
      lb.tooltip(str_tip_sb);
    }
    enLbLive[id] = true;
  }
  enDrawn[i] = true;
}
// สถิติย้อนหลัง: เก็บผลของจุดเข้าเข้มทุกจุด (ไม่จำกัดตามจำนวนที่วาด)
const SR_CAP: i32 = 4000;
const srT = new StaticArray<f64>(SR_CAP);
const srO = new StaticArray<i32>(SR_CAP);
let srHead: i32 = 0;
let srN: i32 = 0;
function enClose(i: i32, st: i32): void {
  enSt[i] = st;
  if (!enWeak[i]) {
    srT[srHead] = enT[i];
    srO[srHead] = st;
    srHead = (srHead + 1) % SR_CAP;
    if (srN < SR_CAP) srN++;
  }
  if (enDrawn[i]) enDraw(i);
}
// ช่องใหม่ใน ring (ลบช่องเก่าที่ถูกแทน)
function enAlloc(): i32 {
  const keep = imin(enKeep, EN_CAP);
  const k = enHead % keep;
  enHead = (k + 1) % keep;
  if (enLive[k]) enKill(k);
  enLive[k] = true;
  enSt[k] = 0;
  enTouch[k] = false;
  enFlip[k] = false;
  enFlipW[k] = 0;
  enWhy[k] = 0;
  enCk[k] = 0;
  enOb[k] = -1;
  enCdQ[k] = false;
  enCdOb[k] = -1;
  enCdFv[k] = -1;
  enCdLvI[k] = 0;
  enCdLvG[k] = 0;
  enCdLq[k] = 0;
  enChV[k] = 0;
  enChP[k] = -1;
  enInCh[k] = false;
  enDrawn[k] = false;
  return k;
}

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
// ════════════════════════════════════════════════════════════════
// SMT ของ TF ใหญ่ (แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น = ไม่ repaint)
// ════════════════════════════════════════════════════════════════
// ทอง LL + เงิน HL = Bullish · ทอง HH + เงิน LH = Bearish → วาดเส้นบนกราฟเล็ก
function smtTF(s: i32, a: Agg, roleOn: bool): void {
  if (!(roleOn && a.code * 60 > chSec)) return;
  if (!a.justClosed && stSync[s]) return;
  const first = !stSync[s];
  stSync[s] = true;
  const ms = a.P;
  if (!isNaN(a.sGl) && (first || a.newPivL)) {
    const tL = exactT(a.sGlt, ms, true, a.sGl);
    if (!first && a.smtBullNew) {
      stUb[s] = bi;
      if (showSMT && inHsWin && !isNaN(stGl[s])) hsMark(stGlt[s], stGl[s], tL, a.sGl, s, true);
    }
    stGl[s] = a.sGl;
    stGlt[s] = tL;
    stXl[s] = a.sXl;
    stRgl[s] = NaN;
    stRxl[s] = NaN;
  }
  if (!isNaN(a.sGh) && (first || a.newPivH)) {
    const tH = exactT(a.sGht, ms, false, a.sGh);
    if (!first && a.smtBearNew) {
      stDb[s] = bi;
      if (showSMT && inHsWin && !isNaN(stGh[s])) hsMark(stGht[s], stGh[s], tH, a.sGh, s, false);
    }
    stGh[s] = a.sGh;
    stGht[s] = tH;
    stXh[s] = a.sXh;
    stRgh[s] = NaN;
    stRxh[s] = NaN;
  }
}
// SMT ของ TF ใหญ่ยังสด (เกิดไม่เกิน SMT_LIVE แท่งของ TF นั้น) · 1 / -1 / 0 (ล่าสุดชนะ)
function smtAct(s: i32, a: Agg): i32 {
  const w = i32(Math.round(f64(SMT_LIVE) * f64(a.code * 60) / f64(imax(chSec, 1))));
  const ok = a.on && useSMT && a.code * 60 > chSec;
  const u = ok && bi - stUb[s] <= w;
  const d = ok && bi - stDb[s] <= w;
  return u && d ? (stUb[s] >= stDb[s] ? 1 : -1) : u ? 1 : d ? -1 : 0;
}
// SMT เรียลไทม์ ณ ตอนนี้ของ TF ใหญ่ (ใช้นับแต้มตอน Sweep) · 1 / -1 / 0
function smtNow(s: i32, a: Agg, l: f64, h: f64, xl0: f64, xh0: f64): i32 {
  if (!(a.on && useSMT && smtRT && a.code * 60 > chSec)) return 0;
  const gl = nmin(stRgl[s], l);
  const gh = nmax(stRgh[s], h);
  const xl = nmin(stRxl[s], xl0);
  const xh = nmax(stRxh[s], xh0);
  if (!isNaN(stGl[s]) && !isNaN(stXl[s]) && !isNaN(xl) && gl < stGl[s] && xl > stXl[s]) return 1;
  if (!isNaN(stGh[s]) && !isNaN(stXh[s]) && !isNaN(xh) && gh > stGh[s] && xh < stXh[s]) return -1;
  return 0;
}
// SMT เรียลไทม์: ทองทะลุ swing ล่าสุดที่ยืนยันแล้ว แต่เงินยังไม่ทะลุ swing เดียวกัน → เส้นจาง อัปเดตตามราคา
function smtLive(s: i32, ok: bool, rL: f64, rLT: f64, rXL: f64, rH: f64, rHT: f64, rXH: f64, htf: bool, t: f64, h: f64, l: f64, xh0: f64, xl0: f64): void {
  let u = false;
  let d = false;
  if (ok) {
    if (isNaN(stRgl[s]) || l < stRgl[s]) { stRgl[s] = l; stRglt[s] = t; }
    if (!isNaN(xl0)) stRxl[s] = nmin(stRxl[s], xl0);
    if (isNaN(stRgh[s]) || h > stRgh[s]) { stRgh[s] = h; stRght[s] = t; }
    if (!isNaN(xh0)) stRxh[s] = nmax(stRxh[s], xh0);
    u = !isNaN(rL) && !isNaN(rXL) && !isNaN(stRxl[s]) && stRgl[s] < rL && stRxl[s] > rXL;
    d = !isNaN(rH) && !isNaN(rXH) && !isNaN(stRxh[s]) && stRgh[s] > rH && stRxh[s] < rXH;
  }
  stLU[s] = u;
  stLD[s] = d;
  // เส้นวาดเฉพาะแท่งล่าสุด (ไม่กินจำนวนเส้นในประวัติ)
  if (!isLastBar) return;
  const c = alpha(cSMT, 0.5);
  const iu = s * 2;
  const id = s * 2 + 1;
  if (u && smtRT && showSMT && !isNaN(rLT)) {
    if (smLnLive[iu]) smLn[iu].delete();
    smLn[iu].set(rLT, rL, stRglt[s], stRgl[s]).color(c).width(lw);
    lnStyle(smLn[iu], htf ? 1 : 2);
    smLnLive[iu] = true;
  } else if (smLnLive[iu]) { smLn[iu].delete(); smLnLive[iu] = false; }
  if (d && smtRT && showSMT && !isNaN(rHT)) {
    if (smLnLive[id]) smLn[id].delete();
    smLn[id].set(rHT, rH, stRght[s], stRgh[s]).color(c).width(lw);
    lnStyle(smLn[id], htf ? 1 : 2);
    smLnLive[id] = true;
  } else if (smLnLive[id]) { smLn[id].delete(); smLnLive[id] = false; }
}

// Flip ที่รอสร้าง (ข้อมูลของจุดเข้าเดิม)
const fqD = new StaticArray<i32>(EN_CAP);
const fqEp = new StaticArray<f64>(EN_CAP);
const fqBar = new StaticArray<i32>(EN_CAP);
const fqWeak = new StaticArray<bool>(EN_CAP);
const fqSc = new StaticArray<i32>(EN_CAP);
const fqMx = new StaticArray<i32>(EN_CAP);
let fqN: i32 = 0;
let flipSig: i32 = 0;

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
