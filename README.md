# Indicators

โค้ดแยก 2 แพลตฟอร์ม (เขียนคนละภาษา · ก้อปข้ามกันไม่ได้):

- **`tradingview/`** — Pine Script (`.pine`) สำหรับ TradingView
- **`openmarket/`** — wrun (`.ts`) สำหรับ openmarket.xyz

แต่ละอินดี้: `main/…-main` = ไฟล์หลัก · `…-dev` = ไฟล์สำรองสำหรับแก้/ทดลอง

## TradingView (Pine Script)

| Indicator | ไฟล์ | คำอธิบาย |
|---|---|---|
| ⭐ **HTF Alignment PRO — MAIN** (ไฟล์หลัก · 2026-11-27) | [tradingview/htf-alignment/main/htf-alignment-main.pine](tradingview/htf-alignment/main/htf-alignment-main.pine) | ตาม HTF Alignment [CHAFFEY] · แท่ง HTF 6 ช่องทางขวา + เวลาที่เหลือ · Daily Reset · Quarterly 6H / 90m (Q1-Q4) · SMT 2 สินทรัพย์ (บนกราฟ + บนแท่ง HTF) · HTF FVG · CISD · เส้น H/L TF ใหญ่ · [รายละเอียด](tradingview/htf-alignment/README.md) |
| HTF Alignment PRO — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/htf-alignment/htf-alignment-dev.pine](tradingview/htf-alignment/htf-alignment-dev.pine) | สำเนาเดียวกับ MAIN (2026-11-27) · ชื่อบนกราฟ `HTF Alignment PRO DEV` |
| ⭐ **KA PRO — Key Alchemist PRO — MAIN** (ไฟล์หลัก · v9.2 · 2026-11-25) | [tradingview/ka-pro/main/ka-pro-main.pine](tradingview/ka-pro/main/ka-pro-main.pine) | TS (กวาด KEY TF ใหญ่) → CISD / MSS → Limit ใน OTE ที่เลเวลซ้อน · KR / RE / CT · Bias H4+H1 · โครงสร้าง MTF H4→M1 · Killzone NY · คุมไม้ทั้งวัน · **ตารางแผนตั้งไม้ (Entry · SL · TP)** · [รายละเอียด](tradingview/ka-pro/README.md) |
| KA PRO — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/ka-pro/ka-pro-dev.pine](tradingview/ka-pro/ka-pro-dev.pine) | สำเนาเดียวกับ MAIN (2026-11-25) · ชื่อบนกราฟ `KA PRO DEV` · ใช้แก้/ทดลองก่อนย้ายเข้าไฟล์หลัก |
| ⭐ **SFP Pro X — MAIN v2** (ไฟล์หลัก · อัปเดต 2026-11-20) | [tradingview/sfp/main/sfp-pro-x-main-v2.pine](tradingview/sfp/main/sfp-pro-x-main-v2.pine) | MSS = swing ที่ส่งราคาไป sweep · ปิดเนื้อเทียนเท่านั้น (ไส้ = ยกเลิก) · OB/Demand-Supply กรองด้วย LTF · TP = liquidity ตั้งตอนเข้า · ไม่เข้า = ไม่นับ SL · sweep เฉพาะ swing ≤ 25 แท่ง · แท่ง sweep ต้องเว้นห่าง swing ≥ 2 แท่ง · MSS ตาม swing ที่ถูก sweep · SBR/RBS = body แท่ง swing ที่ระดับ MSS · แท่ง MSS ต้องมี FVG · แตะ POI ก่อนถึง Fib แล้วทำ H/L ใหม่ = ยกเลิก · ไส้เลยแท่ง sweep ก่อน MSS = ยกเลิก · Fib 0.618 คัดโซน (ปรับได้) · **Key Level = MSNR ซ้อนโซน TF ใหญ่** · [รายละเอียด](tradingview/sfp/README.md) |
| SFP Pro X — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/sfp/sfp-dev.pine](tradingview/sfp/sfp-dev.pine) | สำเนาเดียวกับ MAIN v2 ล่าสุด (2026-11-20 · รวม Key Level) · ใช้แก้/ทดลองเงื่อนไขใหม่ก่อนย้ายเข้าไฟล์หลัก · [รายละเอียด](tradingview/sfp/README.md) |
| ⭐ **HTF CE0.5 — MAIN** (ไฟล์หลัก · 2026-11-20) | [tradingview/htf-ce05/main/htf-ce05-main.pine](tradingview/htf-ce05/main/htf-ce05-main.pine) | Hidden Liquidity (MSS → Key → hidden liQ → IDM) + Single Liquidity กับ CE 0.5 ของไส้ HTF · **POI = Key Level** (MSNR ซ้อน OB/Demand-Supply หลาย TF · Limit ที่ Key) · กล่อง Entry/SL/TP · เซ็ตอัพที่จบแล้วเป็นสีเทา · [รายละเอียด](tradingview/htf-ce05/README.md) |
| HTF CE0.5 — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/htf-ce05/htf-ce05-dev.pine](tradingview/htf-ce05/htf-ce05-dev.pine) | 2026-11-20: 3 เซ็ตอัพ (Hidden / Single / single liQ + ยืนยัน LTF) · 2 ออเดอร์ (Key Level + CE 0.5 กลางไส้) · ยังไม่ย้ายเข้า MAIN · [รายละเอียด](tradingview/htf-ce05/README.md) |
| ⭐ **Sweep + MSS — MAIN** (ไฟล์หลัก · 2026-11-20) | [tradingview/sweep-mss/main/sweep-mss-main.pine](tradingview/sweep-mss/main/sweep-mss-main.pine) | ยืนยันโครงสร้างอย่างเดียว: Sweep (TF กราฟ + TF ใหญ่) → MSS ที่แท่งถัดไปวิ่งต่อ · ไม่มีออเดอร์ · [รายละเอียด](tradingview/sweep-mss/README.md) |
| Sweep + MSS — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/sweep-mss/sweep-mss-dev.pine](tradingview/sweep-mss/sweep-mss-dev.pine) | สำเนาเดียวกับ MAIN (2026-11-20) |
| ⭐ **MTF S&D OB — MAIN** (ไฟล์หลัก · 2026-11-26) | [tradingview/mtf-sd-ob/main/mtf-sd-ob-main.pine](tradingview/mtf-sd-ob/main/mtf-sd-ob-main.pine) | Supply & Demand / Orderblocks Multi TF (ตามเงื่อนไข JP7FX) · แท่ง OB → แท่งกลับตัว → imbalance · TF ชาร์ต + Timeframe 2 · ไม่มีขอบกล่อง · ไม่มี Dashboard · [รายละเอียด](tradingview/mtf-sd-ob/README.md) |
| MTF S&D OB — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/mtf-sd-ob/mtf-sd-ob-dev.pine](tradingview/mtf-sd-ob/mtf-sd-ob-dev.pine) | สำเนาเดียวกับ MAIN (2026-11-26) |
| ⭐ **MSNR × SMC + OB DAY — MAIN** (ไฟล์หลัก · 2026-11-28) | [tradingview/msnr-smc-ob-day/main/msnr-smc-ob-day-main.pine](tradingview/msnr-smc-ob-day/main/msnr-smc-ob-day-main.pine) | แยกจาก MSNR × SMC + OB PRO · **Engine คำนวณเฉพาะวันเทรดปัจจุบัน** (เริ่ม 18:00 NY · เบา) · **เลเวล MSNR + OB H1/H4 คำนวณใน TF นั้นเอง → ทุก TF กราฟเห็นชุดเดียวกัน** · request 16 → 10 · โซนรอ Sweep แสดง ◎ + หมดอายุเป็นชั่วโมง + ATR H1 · ล้างของวันเก่าเมื่อขึ้นวันใหม่ · **QT แม่นขึ้นด้วย Efficiency Ratio** (A/M/X/D · กวาดต้องลึกพอ · หลอกแล้ววิ่งต่อ = X) · แถบ Quarter + แถว Micro + เส้น TO Micro · **qCISD / tCISD ที่จุดสำคัญ (เส้นสีฟ้า) + SSMT แยกแต้ม** · **⛓ Chain (Quarter บรรจบกัน) A ตรวจ Chain + Dashboard · B ทิศตามเฟส (⛓ +1) · C SSMT/qCISD ใน Chain (⛓S +1)** · [รายละเอียด](tradingview/msnr-smc-ob-day/README.md) |
| MSNR × SMC + OB DAY — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/msnr-smc-ob-day/msnr-smc-ob-day-dev.pine](tradingview/msnr-smc-ob-day/msnr-smc-ob-day-dev.pine) | สำเนาเดียวกับ MAIN (2026-11-28 · DAY (1)-(6)) · ชื่อบนกราฟ `MSNR OB DAY DEV` |
| ⭐ **QT FRACTAL PRO V6.17.2 — MAIN** (ไฟล์หลัก) | [tradingview/qt-fractal/main/qt-fractal-main.pine](tradingview/qt-fractal/main/qt-fractal-main.pine) | Quarterly Theory 4 ระดับ (สัปดาห์ → วัน → 6 ชม. → 90 นาที) · ยก DEV V6.17.2 ขึ้นเป็น MAIN 2026-12-15 · เวอร์ชันเก่าใน old/ · [รายละเอียด](tradingview/qt-fractal/README.md) · [กฎ](tradingview/qt-fractal/RULES.md) |
| QT FRACTAL PRO — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/qt-fractal/qt-fractal-dev.pine](tradingview/qt-fractal/qt-fractal-dev.pine) | สำเนาเดียวกับ MAIN (2026-12-15) |
| ⭐ **MSNR&OB&QT Super .MD — MAIN** (ไฟล์หลัก) | [tradingview/msnr-ob-qt-super/main/msnr-ob-qt-super-main.pine](tradingview/msnr-ob-qt-super/main/msnr-ob-qt-super-main.pine) | แปลงจาก OpenMarket MSNR × SMC + OB WEEK v3 · ชื่อบนกราฟ `MSNR OB QT` · [รายละเอียด](tradingview/msnr-ob-qt-super/README.md) |
| MSNR&OB&QT Super .MD — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/msnr-ob-qt-super/msnr-ob-qt-super-dev.pine](tradingview/msnr-ob-qt-super/msnr-ob-qt-super-dev.pine) | ชื่อบนกราฟ `MSNR OB QT DEV` |
| ⭐ **KA SNIPER — MAIN** (ไฟล์หลัก) | [tradingview/ka-sniper/main/ka-sniper-main.pine](tradingview/ka-sniper/main/ka-sniper-main.pine) | Top-down H4 → M1 · ออเดอร์เดียวที่ดีที่สุด · แยกจาก KA PRO · [รายละเอียด](tradingview/ka-sniper/README.md) |
| KA SNIPER — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/ka-sniper/ka-sniper-dev.pine](tradingview/ka-sniper/ka-sniper-dev.pine) | ชื่อบนกราฟ `KA SNIPER DEV` |
| ⭐ **SMC Structure PRO — MAIN** (ไฟล์หลัก) | [tradingview/smc-structure-pro/main/smc-structure-pro-main.pine](tradingview/smc-structure-pro/main/smc-structure-pro-main.pine) | IDM · LQ · OB · PA · วาดโครงสร้างอย่างเดียว ไม่มีจุดเข้า · [รายละเอียด](tradingview/smc-structure-pro/README.md) |
| SMC Structure PRO — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/smc-structure-pro/smc-structure-pro-dev.pine](tradingview/smc-structure-pro/smc-structure-pro-dev.pine) | ชื่อบนกราฟ `SMC STRUCT PRO DEV` |
| ⭐ **SMC CB — MAIN** (ไฟล์หลัก) | [tradingview/smc-cb/main/smc-cb-main.pine](tradingview/smc-cb/main/smc-cb-main.pine) | Top-down BOS Cascade (D1 → H4 … M5) · โค้ดจาก branch claude/smc-cb (2026-11-20) · [สเปก](tradingview/smc-cb/SPEC.md) |
| SMC CB — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/smc-cb/smc-cb-dev.pine](tradingview/smc-cb/smc-cb-dev.pine) | สำเนาเดียวกับ MAIN (2026-12-15) |

## OpenMarket (wrun) — ใช้กับ openmarket.xyz เท่านั้น (ไม่ใช่ TradingView)

| Indicator | ไฟล์ | คำอธิบาย |
|---|---|---|
| ⭐ **MSNR&OB&QT Super .MD (MSNR × SMC + OB WEEK v3) — MAIN** (ไฟล์หลัก · 2026-11-30 · รวม DEV: CRT W/D/H4/H1/M30 · Storyline ไส้/Rejection · CISD ยึดขา) | [openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts](openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts) | แท่ง H1 จริงย้อนหลัง 5000 แท่ง · SMT M30/H1/H4 + SSMT บนกราฟ · ตัวกรอง ADR / ความลึก Sweep / Storyline H1+H4 / TDO · CE 50% · Breaker/IFVG ใน Dashboard · ใช้ 2 slots · [รายละเอียด](openmarket/msnr-ob-qt-super/README.md) |
| MSNR × SMC + OB WEEK v3 — DEV (ไฟล์สำรองสำหรับแก้) | [openmarket/msnr-ob-qt-super/msnr-ob-qt-super-dev.ts](openmarket/msnr-ob-qt-super/msnr-ob-qt-super-dev.ts) | สำเนาเดียวกับ MAIN (2026-11-30) |
| MSNR × SMC + OB WEEK v2 (เวอร์ชันเก่า · มี Alert) | [openmarket/msnr-ob-qt-super/old/msnr-ob-week-v2.ts](openmarket/msnr-ob-qt-super/old/msnr-ob-week-v2.ts) | ใช้เมื่อต้องการ Alert บน cloud (v3 ตั้ง Alert ไม่ได้) · [รายละเอียด](openmarket/msnr-ob-qt-super/old/README-v2.md) |
| MSNR × SMC + OB WEEK v1 (เวอร์ชันแรก) | [openmarket/msnr-ob-qt-super/old/msnr-ob-week-v1.ts](openmarket/msnr-ob-qt-super/old/msnr-ob-week-v1.ts) | เก็บไว้อ้างอิง |
| ⭐ **HTF-sweep-CDIS (OpenMarket · v3)** | [openmarket/HTF-sweep-CDIS/](openmarket/HTF-sweep-CDIS/README.md) | พอร์ตตัว TradingView ที่อัปเดต v3: MSNR × SMC + OB DAY · Sweep + MSS (มี Alert) |

## Archive (เลิกใช้ · เก็บไว้อ้างอิง)

- [archive/luxalgo-market-structure-inducements-sweeps/](archive/luxalgo-market-structure-inducements-sweeps/ANALYSIS.md) — LuxAlgo Market Structure (ย้ายมาจาก branch main เดิม)
- [archive/rjb-sfp-indicator/](archive/rjb-sfp-indicator/README.md) — RJB SFP (ย้ายมาจาก branch main เดิม)
- เวอร์ชันเก่าของแต่ละอินดี้อยู่ในโฟลเดอร์ `old/` ของอินดี้นั้น (ตามกฎใน qt-fractal/RULES.md)
