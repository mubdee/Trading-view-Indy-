# QT FRACTAL V2 • Quarterly Theory — TradingView (Pine v6)

แยกเป็นอินดี้ตัวใหม่จาก [QT FRACTAL PRO](../qt-fractal/) เวอร์ชัน 2026-12-01 (ตัวที่เซฟใน TradingView และรันบนมือถือได้)

- ไฟล์หลัก: [`main/qt-fractal-v2-main.pine`](./main/qt-fractal-v2-main.pine) (ชื่อบนกราฟ `QT FRACTAL V2`)
- ไฟล์สำรองสำหรับแก้: [`qt-fractal-v2-dev.pine`](./qt-fractal-v2-dev.pine) (ชื่อบนกราฟ `QT FRACTAL V2 DEV`)
- ใช้บน M5 · ทดสอบ OANDA:XAUUSD

## มีอะไรบ้าง
- QT 5 รอบ (เดือน · สัปดาห์ · วัน · 6 ชม. · 90 น.) · Judas / Breakout · True Open ทุกระดับ · เป้า T25/T50/T75 จากสถิติ
- Dashboard 12 แถวแบบ MSNR&OB&QT Super (กระทัดรัดสำหรับมือถือ · แบบเต็มเลือกได้) · จุดเข้า = Q ไหนของ TF ไหน · BUY ใต้ / SELL เหนือ TO ไหน · TP
- OB TF กราฟ (บน 5 / ล่าง 5) + OB TF 2 (M15 เปิด/ปิดได้)
- Sweep M15 · M30 · H1 · H4 (TF กราฟปิดไว้) · ป้าย SW / +SW (สีดำ เปลี่ยนได้) · รวมเส้นที่ทับกัน
- กล่อง Quarter สูงกว่า TF กราฟ 1 ระดับ · ตัวอักษร Tiny ทั้งหมด
- เบาสำหรับมือถือ: calc_bars_count 2000 · จำกัดแท่งต่อ request · สถิติ TF ใหญ่ตาม/สวนปิดไว้
