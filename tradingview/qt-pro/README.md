# QT PRO • Quarterly Theory — TradingView (Pine v6)

- ไฟล์หลัก: [`main/qt-pro-main.pine`](./main/qt-pro-main.pine) (ชื่อบนกราฟ `QT PRO`)
- ไฟล์สำรองสำหรับแก้: [`qt-pro-dev.pine`](./qt-pro-dev.pine) (ชื่อบนกราฟ `QT PRO DEV`)

Quarterly Theory (Daye) แยกเป็นอินดี้เดี่ยว · ใช้คู่กับ [SMC Structure PRO](../smc-structure-pro/) ได้ (Dashboard อยู่คนละมุม)

ทดสอบแล้ว: รันได้บน OANDA:XAUUSD M5 (2026-11-30)

## รอบ Quarter (เวลา New York · วันเทรดเริ่ม 18:00 NY)
- เดือน: สัปดาห์ 1–4 · สัปดาห์: จันทร์–พฤหัส = Q1–Q4 (ศุกร์แยก) · วัน: 6 ชม. × 4 (Asia · London · NY AM · NY PM) · 90 นาที × 4 · Micro 22.5 นาที × 4
- Q1 A (Accumulation) · Q2 M (Manipulation) · Q3 D (Distribution) · Q4 X (Continuation / Reversal)
- กล่อง Quarter วัน + 90 นาที (กราฟ ≤ M15) สีตามช่วง

## True Open (Open ต้น Q2 ของทุกรอบ)
- TMO · TWO · TDO (00:00 NY) · TO 90m · TO Micro (กราฟ ≤ M5) · แสดงเฉพาะเมื่อรอบปัจจุบันเข้า Q2 แล้ว
- Dashboard บอกฝั่ง: เหนือ TO → หา SELL · ใต้ TO → หา BUY

## Manipulation
- เส้น Asia (Q1 วัน) High/Low · ✕ เมื่อ Q2+ กวาด High/Low ของ Asia และของ Q1 90m

## SSMT
- Quarter ปัจจุบันกวาด High/Low ของ Quarter ก่อนหน้า แต่สินทรัพย์เทียบไม่ทำ = SSMT (วัน + 90 นาที) · ค่าเริ่มเทียบ OANDA:XAGUSD · ติ๊ก "สวนทาง" สำหรับ DXY
- Alert: Bear / Bull SSMT (วัน) · เริ่ม Q2 / TDO
