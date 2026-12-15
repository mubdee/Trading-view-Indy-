# KA SNIPER — Top-down H4→M1 คำนวณบน M5 · 1 ออเดอร์

แยกจาก `tradingview/ka-sniper/main/ka-sniper-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–11 |
| `01-inputs.pine` | Inputs | 12–44 |
| `02-section.pine` | ฟังก์ชันพื้นฐาน | 45–120 |
| `03-engine-m5-tf.pine` | Engine: ทำงานบนข้อมูล M5 เสมอ (ไม่ขึ้นกับ TF ของกราฟ) | 121–428 |
| `04-engine-m5-m5-m5-repaint.pine` | ดึงผลจาก Engine (M5) · กราฟ ≤ M5 ใช้แท่ง M5 ที่ปิดแล้ว (ไม่ repaint) | 429–432 |
| `05-section.pine` | วาดบนกราฟ | 433–510 |
| `06-dashboard.pine` | Dashboard | 511–534 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
