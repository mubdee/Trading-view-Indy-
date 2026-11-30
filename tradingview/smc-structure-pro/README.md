# SMC Structure PRO • IDM · LQ · OB · PA — TradingView (Pine v6)

- ไฟล์หลัก: [`main/smc-structure-pro-main.pine`](./main/smc-structure-pro-main.pine) (ชื่อบนกราฟ `SMC STRUCT PRO`)
- ไฟล์สำรองสำหรับแก้: [`smc-structure-pro-dev.pine`](./smc-structure-pro-dev.pine) (ชื่อบนกราฟ `SMC STRUCT PRO DEV`)

วาดอย่างเดียว ไม่มีจุดเข้า / ไม่มี Score — ไว้ดูโครงสร้างและหาจุดคอนเฟิม

ทดสอบแล้ว: รันได้บน OANDA:XAUUSD M1 / M3 / M5 (2026-11-30)

## โครงสร้าง (IDM)
- สวิงจริง = ยืนยันเมื่อราคากวาด IDM (pullback ล่าสุดในขา) · สวิง internal ที่ยังไม่ยืนยัน = หลอก ไม่นับ BOS/CHoCH
- BOS / CHoCH ต้องปิดแท่ง · แท่งที่ยังไม่ปิดแสดง "BOS ?" / "CHoCH ?" (Break preview realtime)
- HH / HL / LH / LL · Strong / Weak High-Low · IDM ที่ยืนยันสวิง + IDM (รอกวาด)

## LQ
- Sweep ✕ (ไส้ทะลุเลเวลจริงแล้วปิดกลับ) · EQH / EQL · PDH / PDL

## OB
- ลอจิกคัดลอกจาก [`msnr-ob-qt-super/main`](../msnr-ob-qt-super/main/msnr-ob-qt-super-main.pine) ไม่แก้ลอจิก (TF ชาร์ต + HTF 1/2 · แสดงเฉพาะโซนใกล้ราคา)

## Price Action M1 / M5 (เปิด/ปิดได้)
- SFP/Turtle Soup · Engulfing · Pin bar · Morning/Evening Star · Tweezer · Displacement · Inside bar
- จับเฉพาะแท่งที่กำลังเกิด (realtime) + นับถอยหลังปิดแท่ง · แท่งปิดแล้วลบทิ้งอัตโนมัติ
- ค่าเริ่ม: แสดงเฉพาะที่โซน OB (ทิศเดียวกัน) หรือเลเวล Strong/Weak/IDM/PDH/PDL
