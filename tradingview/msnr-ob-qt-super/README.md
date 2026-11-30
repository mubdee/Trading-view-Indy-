# MSNR&OB&QT Super .MD DEV — TradingView (Pine v6)

- ไฟล์หลัก: [`main/msnr-ob-qt-super-main.pine`](./main/msnr-ob-qt-super-main.pine) (ชื่อบนกราฟ `MSNR OB QT`)
- ไฟล์สำรองสำหรับแก้: [`msnr-ob-qt-super-dev.pine`](./msnr-ob-qt-super-dev.pine) (ชื่อบนกราฟ `MSNR OB QT DEV`)

แปลงจาก OpenMarket [`openmarket/msnr-ob-qt-super/msnr-ob-qt-super-dev.ts`](../../openmarket/msnr-ob-qt-super/msnr-ob-qt-super-dev.ts) (2026-11-30)
โดยใช้ [`msnr-smc-ob-week-dev.pine`](../msnr-smc-ob-week/msnr-smc-ob-week-dev.pine) (v3 = ตัวเดียวกับ OpenMarket main) เป็นฐาน แล้วใส่ของใหม่จาก DEV

ทดสอบแล้ว: รันได้บน OANDA:XAUUSD M5 (2026-11-30)

## ของใหม่จาก DEV
- ทิศ Storyline: บังคับ / ให้คะแนน (+1) / ปิด — ค่าเริ่ม ให้คะแนน (+1)
- ตัวยืนยันหลัง Sweep: ค่าเริ่ม CISD (MSS = คะแนน +1 ถ้าปิดทะลุแล้ว · แต้ม CISD นับเฉพาะ qCISD) · เลือก MSS แบบเดิมได้
- จุดเข้า: เลเวล MSNR ทั้งหมด (QM · RBS/SBR · OCL ของ TF กราฟ + A · V · QM · RBS/SBR · OCL ของ H1/H4) · A/V ของ TF กราฟไม่ใช้
- เส้น CISD วาดเฉพาะที่ใช้ใน Setup และลบเมื่อราคากลับมาแตะเลเวล
- ไม่วาดเส้นจุดเข้า + SL/TP บนกราฟ (ค่าเริ่ม) · ดูใน Dashboard · เปิดได้ที่ "วาดเส้นจุดเข้า"

## ต่างจาก OpenMarket (ข้อจำกัด TradingView)
- **ไม่มี OB M30** — โค้ดเกินลิมิต 100,256 tokens (OB M30 ใช้ ~750 tokens)
- ตัดเส้น 50% ของ OB ออก (ลด token)
- `calc_bars_count` 1500 (เดิม 3000) · TF ใหญ่ขอข้อมูลย้อนหลัง 400 แท่ง (เดิม 800) → ไม่เกินเวลาคำนวณของแผน
