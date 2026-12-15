# MTF S&D OB (JP7FX) — Supply & Demand / Orderblocks TF กราฟ + TF 2

แยกจาก `tradingview/mtf-sd-ob/main/mtf-sd-ob-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–13 |
| `01-inputs.pine` | INPUTS | 14–62 |
| `02-helpers.pine` | HELPERS | 63–91 |
| `03-detection.pine` | DETECTION | 92–132 |
| `04-zone-object.pine` | ZONE OBJECT | 133–205 |
| `05-create-zones.pine` | CREATE ZONES | 206–218 |
| `06-update-mitigate-remove.pine` | UPDATE / MITIGATE / REMOVE | 219–249 |
| `07-ob-candle-colour.pine` | OB CANDLE COLOUR | 250–252 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
