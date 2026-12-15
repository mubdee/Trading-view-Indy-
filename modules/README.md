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

## 🗂 `parts/` — เงื่อนไขจากอินดี้ตัวอื่น (แยกเก็บก่อนลบอินดี้ออก)

แต่ละโฟลเดอร์ = อินดี้ 1 ตัว ตัดเป็นส่วนตามหัวข้อในโค้ด · โค้ดเดิมทุกบรรทัด (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม) · ทุกโฟลเดอร์มี README บอกว่าแต่ละส่วนคืออะไร + เอกสารเดิมของอินดี้ (`ORIGINAL-*.md`)
โมดูล 🧩 ด้านบนที่อ้าง "ไฟล์ต้นทางบรรทัด …" → ส่วนนั้นอยู่ใน `parts/<อินดี้>/` (หัวไฟล์บอกบรรทัดต้นทาง)

| โฟลเดอร์ | มาจาก |
|---|---|
| [`parts/htf-alignment`](parts/htf-alignment/README.md) | HTF Alignment PRO |
| [`parts/htf-ce05`](parts/htf-ce05/README.md) | HTF CE0.5 |
| [`parts/ka-pro`](parts/ka-pro/README.md) | KA PRO (Key Alchemist) |
| [`parts/ka-sniper`](parts/ka-sniper/README.md) | KA SNIPER |
| [`parts/msnr-ob-qt-super`](parts/msnr-ob-qt-super/README.md) | MSNR&OB&QT Super (Pine) |
| [`parts/msnr-smc-ob-day`](parts/msnr-smc-ob-day/README.md) | MSNR × SMC + OB DAY |
| [`parts/mtf-sd-ob`](parts/mtf-sd-ob/README.md) | MTF S&D OB (JP7FX) |
| [`parts/sfp`](parts/sfp/README.md) | SFP Pro X v2 |
| [`parts/smc-cb`](parts/smc-cb/README.md) | SMC CB |
| [`parts/smc-structure-pro`](parts/smc-structure-pro/README.md) | SMC Structure PRO |
| [`parts/sweep-mss`](parts/sweep-mss/README.md) | Sweep + MSS |
| `parts/openmarket-*` | OpenMarket (wrun .ts · ใช้กับ TradingView ตรง ๆ ไม่ได้): msnr-ob-qt-super · msnr-ob-day · sfp-sbr-rbs · sweep-mss |
| `parts/archive-*` | LuxAlgo Market Structure/IDM/Sweeps · RJB SFP |

### หาเงื่อนไขเร็ว (เงื่อนไข → ไฟล์)

| เงื่อนไข | ที่อยู่ |
|---|---|
| OB / Supply-Demand | `ob.pine` · `parts/mtf-sd-ob` 03–07 · `parts/msnr-ob-qt-super` 12–17 · `parts/msnr-smc-ob-day` 12–17 · `parts/smc-structure-pro` 04, 07 · `parts/sfp` 04 · `parts/htf-ce05` 05 |
| MSNR (A · V · SBR/RBS · QM · OCL · Trendline) | `msnr.pine` · `msnr-mtf-full.pine` · `parts/htf-ce05` 06 · `parts/ka-pro` 11–12 · `parts/openmarket-msnr-ob-*` 08, 15, 23 |
| โครงสร้าง SMC (BOS · CHoCH · IDM · swing จริง/หลอก) | `structure-idm.pine` · `parts/smc-structure-pro` 03, 05, 06 · `parts/smc-cb` 08–11 · `parts/ka-pro` 05–07, 25 |
| MSS | `mss-idm.pine` · `parts/sweep-mss` 02 · `parts/sfp` 08, 12 · `parts/ka-pro` 09, 19 |
| Sweep / SFP / Turtle Soup | `sweep.pine` · `sfp-detect.pine` · `parts/sfp` 13–15 · `parts/sweep-mss` 02 · `parts/msnr-ob-qt-super` 08 · `parts/ka-pro` 18 · `parts/archive-rjb-sfp` · `parts/archive-luxalgo-ms-idm-sweeps` |
| Hidden / Single Liquidity · CE 0.5 | `hidden-single-lq.pine` · `parts/htf-ce05` 04, 09 |
| CISD | `ka-cisd-key-trend.pine` · `parts/ka-pro` 10 · `parts/msnr-ob-qt-super` 21 · `parts/msnr-smc-ob-day` 21 |
| SMT / SSMT / PSP | `ssmt.pine` · `psp.pine` · `parts/ka-pro` 08 · `parts/msnr-*` 06, 07, 25 · `parts/htf-alignment` 05 |
| Key liquidity (PDH/PDL · Asia · KEY TF ใหญ่) | `parts/msnr-*` 05 · `parts/ka-pro` 13 · `parts/openmarket-sfp-sbr-rbs` 03, 09 |
| Breaker / Limit ที่ SBR-RBS | `parts/openmarket-sfp-sbr-rbs` 08 · `parts/sfp` 12 |
| Displacement · FVG | `parts/sfp` 05 · `sequence.pine` · `parts/htf-alignment` (HTF FVG) |
| QT / AMDX / ⛓ Chain | `qt-engine.pine` · `parts/msnr-*` 19–20, 23, 27 · `parts/ka-pro` 14, 29 · `parts/htf-alignment` |
| ออเดอร์ · สถิติ · แผนตั้งไม้ | `parts/ka-pro` 15–17, 22–23, 27 · `parts/htf-ce05` 08, 10 · `parts/sfp` 10 |
