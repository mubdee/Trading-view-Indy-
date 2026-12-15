# Indicators

## TradingView (Pine Script)

| Indicator | ไฟล์ | คำอธิบาย |
|---|---|---|
| ⭐ **QT FRACTAL PRO V6.17.2 — MAIN** (ไฟล์หลัก) | [tradingview/qt-fractal/main/qt-fractal-main.pine](tradingview/qt-fractal/main/qt-fractal-main.pine) | Quarterly Theory 4 ระดับ (สัปดาห์ → วัน → 6 ชม. → 90 นาที) · ยก DEV V6.17.2 ขึ้นเป็น MAIN 2026-12-15 · เวอร์ชันเก่าใน old/ · [รายละเอียด](tradingview/qt-fractal/README.md) · [กฎ](tradingview/qt-fractal/RULES.md) |
| QT FRACTAL PRO — DEV (ไฟล์สำรองสำหรับแก้) | [tradingview/qt-fractal/qt-fractal-dev.pine](tradingview/qt-fractal/qt-fractal-dev.pine) | สำเนาเดียวกับ MAIN (2026-12-15) |

## Modules — เงื่อนไขแยกไว้ประกอบอินดี้ใหม่

[modules/](modules/README.md) — โมดูลจาก QT FRACTAL + `modules/parts/` เงื่อนไขจากอินดี้ตัวอื่นที่ลบออกแล้ว (OB · MSNR · BOS/CHoCH · Sweep/SFP · CISD · SMT · Hidden/Single LQ ฯลฯ · โค้ดเดิมทุกบรรทัด) · มีตาราง "เงื่อนไข → ไฟล์"

อินดี้ตัวอื่น (HTF Alignment · HTF CE0.5 · KA PRO · KA SNIPER · MSNR&OB&QT Super · MSNR OB DAY · MTF S&D OB · SFP Pro X · SMC CB · SMC Structure PRO · Sweep + MSS · OpenMarket ทั้งหมด · Archive) ลบออกเมื่อ 2026-12-15 · กู้คืนได้จากประวัติ git (commit ก่อนหน้า `fe63f21`)
