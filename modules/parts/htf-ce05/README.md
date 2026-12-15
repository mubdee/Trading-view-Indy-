# HTF CE0.5 — Hidden / Single Liquidity · CE 0.5 · Key Level (MSNR ซ้อน OB) · MSS/IDM · ออเดอร์

แยกจาก `tradingview/htf-ce05/main/htf-ce05-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–7 |
| `01-inputs.pine` | INPUTS | 8–93 |
| `02-helpers.pine` | HELPERS | 94–115 |
| `03-types.pine` | TYPES | 116–171 |
| `04-htf-sweep-ce-0-5.pine` | HTF : แท่ง Sweep + CE 0.5 (กลางไส้) + แท่งถัดไป | 172–190 |
| `05-htf-ob-demand-supply.pine` | HTF : โซน OB / Demand-Supply (ตัวเลือก) | 191–250 |
| `06-msnr-tf.pine` | ระดับ MSNR หลาย TF | 251–428 |
| `07-mss-idm-tf.pine` | MSS / IDM (TF กราฟ) | 429–544 |
| `08-section.pine` | ออเดอร์ | 545–607 |
| `09-section.pine` | เซ็ตอัพ | 608–739 |
| `10-section.pine` | จัดการออเดอร์ | 740–859 |
| `11-dashboard.pine` | DASHBOARD | 860–929 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
