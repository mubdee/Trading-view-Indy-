# OpenMarket (wrun .ts) — Sweep + MSS

แยกจาก `openmarket/HTF-sweep-CDIS/sweep-mss/main/sweep-mss-main.ts` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.ts` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–39 |
| `01-inputs-outputs-alerts.ts` | Inputs · outputs · alerts | 40–112 |
| `02-common.ts` | Common | 113–156 |
| `03-drawing-pools.ts` | Drawing pools | 157–204 |
| `04-engine-tf.ts` | Engine ต่อ TF ใหญ่ (รวมแท่งจากกราฟ · ใช้แท่งที่ปิดแล้วเท่านั้น) | 205–506 |

เอกสารเดิมของอินดี้: [ORIGINAL-README-HTF-sweep-CDIS.md](ORIGINAL-README-HTF-sweep-CDIS.md)
