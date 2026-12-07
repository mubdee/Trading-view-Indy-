# Modules — แยกโลจิกไว้ประกอบอินดี้ใหม่

เลือกโมดูลที่ต้องการ แล้วประกอบตามลำดับ: `//@version=6` + `indicator(...)` → `core.pine` → โมดูลอื่น (ตามลำดับตาราง) → `dashboard` ท้ายสุด

หัวไฟล์ที่ใช้ได้กับทุกชุด:
```pine
//@version=6
indicator("ชื่ออินดี้", "ชื่อสั้น", overlay = true, max_boxes_count = 500, max_lines_count = 500, max_labels_count = 500, max_bars_back = 500, calc_bars_count = 1500)
```
ตัวอย่าง: `core` + `qt-engine` + `ssmt` + `crt` + `psp` + `msnr` + `sequence` + `dashboard-qt` + `ob` + `sweep` = QT FRACTAL V6 ตัวเต็ม (เช็กแล้วว่าโค้ดครบทุกบรรทัด)

- ✅ = แยกจาก QT FRACTAL V6 (ไฟล์หลัก) ใช้ตัวช่วยกลางใน `core.pine` ประกอบต่อกันได้เลย
- 🧩 = ดึงดิบจากอินดี้ต้นทาง ต้องเอา inputs/helpers ที่ระบุมาด้วย (ให้ Claude ประกอบให้)
- ภาระ = จำนวน `request.security` โดยประมาณ (TradingView จำกัด 40 · ยิ่งมากยิ่งเสี่ยง "คำนวณนานเกินไป" บน M5)

| ไฟล์ | สถานะ | ทำอะไร | ต้องมีก่อน | ภาระ |
|---|---|---|---|---|
| `core.pine` | ✅ | ตัวช่วยพื้นฐาน: สี · ตำแหน่ง Dashboard · โหมดเรียลไทม์ · f_nt f_qx (Quarter ตามเวลา NY) · Quarter ปัจจุบัน | — | 0 |
| `qt-engine.pine` | ✅ | Quarterly Theory 4 ชั้น (สัปดาห์ · วัน · 6 ชม. · 90 น.) · AMDX/XAMD · Judas/Breakout · TO · TP สถิติปรับตาม ATR · SL ขั้นต่ำ · ขนาดกวาดขั้นต่ำ · ธงคุณภาพ (สองฝั่ง / Q1 กว้าง / Judas อ่อน) · สถิติถึง TP ก่อน SL · เทรนด์รายวัน · กล่อง Quarter · เส้น TDO/TWO/TSO/TO µ/SL/T25-75 | core | 5 |
| `ssmt.pine` | ✅ | SSMT 3 ชั้น (วัน · 6 ชม. · 90 น.) · เลือกคู่เทียบอัตโนมัติ (ทอง↔เงิน · NQ↔ES) · แจ้ง "ขัดกัน" เมื่อเกิดสองทิศ · อ่านเฉพาะ TF ที่ขอบแท่งตรง Quarter · เส้นไส้ชนไส้ · คัดตาม Bias / Session / ช่วง M · รวมเส้นทับ | core · qt-engine (dB dT dRS sB sT sRS dMD sMD uMD ใช้กรอง Bias/ช่วง M) | 1 |
| `crt.pine` | ✅ | CRT M30 → W · สถานะค้าง/ถึงเป้า/ล้มคำนวณบน TF ของตัวเอง (ทุก TF กราฟได้ค่าเดียวกัน) · Storyline H4+H1 | core | 5 |
| `psp.pine` | ✅ | PSP เทียบสัญลักษณ์คู่ บน H4 · H1 · M30 · M15 · M5 (เลือก TF ได้ · ปิด = ไม่ดึงข้อมูล) · หมดอายุตามจำนวนแท่ง · เส้นไส้ชนไส้ | core · ssmt (ssSym ssInv) | 3 |
| `msnr.pine` | ✅ | MSNR: A · V · SBR · RBS จาก TF ที่เลือก · Fresh/แตะแล้ว · แสดงใกล้ราคาบน/ล่าง N · f_msNear(ราคา) | core · qt-engine (lvTol) | 1 |
| `sequence.pine` | ✅ | ลำดับ 6 ขั้น ICT/QT (วัน · 6 ชม. · 90 น.): บริบท → กวาด → SSMT → MSS → โซน FVG/OB → ย่อเข้าโซน | core · qt-engine · ssmt | 2 |
| `dashboard-qt.pine` | ✅ | Dashboard 9 แถว + บรรทัดลำดับ 3 ชั้น (มือถือ) ของ QT FRACTAL · แผนวันนี้ · พร้อมเข้า ● (ลำดับครบ + ไม่มี ⚠ + RR) · ○ ล่วงหน้า · Alerts BUY/SELL · ใช้เป็นแม่แบบ Dashboard ของอินดี้ใหม่ | core · qt-engine · ssmt · crt · psp · msnr · sequence | 0 |
| `ob.pine` | ✅ | OB PRO 3 แท่ง (Supply/Demand) TF กราฟ + TF 2 · กรอง Sweep/Engulf/Displacement/ความสูง ATR · แสดงใกล้ราคาบน/ล่าง N | core (tk chS) | 1 |
| `sweep.pine` | ✅ | Sweep หลาย TF (M15 · M30 · H1 · H4) ไม่ Repaint · +SW เมื่อ TF เล็กปิดเนื้อทะลุ · รวมเส้นระดับเดียวกัน | core (tk chS) | 4 |
| `structure-idm.pine` | 🧩 | โครงสร้าง SMC แบบ IDM (swing จริง/หลอก · BOS · CHoCH) + เส้น Live levels | inputs/helpers ในไฟล์ต้นทางบรรทัด 1–96 | 1 |
| `hidden-single-lq.pine` | 🧩 | Hidden LQ / Single LQ / CE 0.5 ของแท่ง Sweep TF ใหญ่ + เซ็ตอัพ | inputs ในไฟล์ต้นทางบรรทัด 8–93 · ส่วน MSS/IDM (mss-idm) | 1 |
| `mss-idm.pine` | 🧩 | MSS / IDM บน TF กราฟ (จาก HTF CE0.5) | inputs/helpers/types ในไฟล์ต้นทางบรรทัด 8–171 | 0 |
| `msnr-mtf-full.pine` | 🧩 | MSNR หลาย TF แบบเต็ม (A · V · QM · RBS/SBR · OCL) จาก HTF CE0.5 | inputs/helpers/types ในไฟล์ต้นทางบรรทัด 8–171 | 2 |
| `htf-alignment.pine` | 🧩 | HTF Alignment: แท่ง HTF รวม + SMT บนกราฟ (ทั้งอินดี้เป็นโมดูลเดียว) | — | 2 |
| `sfp-detect.pine` | 🧩 | SFP: Liquidity levels · Sweep detection · สร้าง SFP รอ MSS (จาก SFP Pro X) | inputs บรรทัด 22–163 · FUNCTIONS บรรทัด 519–1463 ในไฟล์ต้นทาง | 0 |
| `ka-cisd-key-trend.pine` | 🧩 | จาก KA PRO: SMT คู่เทียบ · CISD · Trendline MSNR · KEY/.LVL Liquidity ของ TF ใหญ่ | Inputs/Common ในไฟล์ต้นทางบรรทัด 82–306 | 2 |
