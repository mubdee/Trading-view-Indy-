# SMC Structure PRO — โครงสร้าง IDM · Live levels · OB · Price Action M1/M5

แยกจาก `tradingview/smc-structure-pro/main/smc-structure-pro-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–5 |
| `01-structure.pine` | ① STRUCTURE | 6–45 |
| `02-ob-msnr-ob-qt-super.pine` | ④ OB (จาก MSNR&OB&QT Super) | 46–96 |
| `03-structure-engine-idm.pine` | STRUCTURE ENGINE (IDM) | 97–399 |
| `04-ob-detect-super.pine` | OB DETECT (จาก Super) | 400–508 |
| `05-chart-structure.pine` | CHART STRUCTURE | 509–555 |
| `06-live-levels.pine` | LIVE LEVELS | 556–592 |
| `07-ob-zones-super.pine` | OB ZONES (จาก Super) | 593–776 |
| `08-mini-dashboard.pine` | MINI DASHBOARD | 777–788 |
| `09-price-action-m1-m5-dashboard.pine` | ⑤ PRICE ACTION M1 / M5 → Dashboard | 789–918 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
