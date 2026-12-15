// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 00 · ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1–170) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: —
// ─────────────────────────────────────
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

