# SMC CB — Top-down BOS Cascade

แยกจาก `tradingview/smc-cb/main/smc-cb-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–15 |
| `01-inputs.pine` | INPUTS | 16–103 |
| `02-types.pine` | TYPES | 104–208 |
| `03-helpers.pine` | HELPERS | 209–458 |
| `04-htf-data-non-repaint.pine` | HTF DATA (non-repaint) | 459–526 |
| `05-chart-data.pine` | CHART DATA | 527–599 |
| `06-functions.pine` | FUNCTIONS | 600–1008 |
| `07-counters.pine` | COUNTERS | 1009–1038 |
| `08-1-bos-choch-setup-tf.pine` | 1) BOS / CHoCH → SETUP ใหม่ (แยกตาม TF) | 1039–1092 |
| `09-2-setup-tf.pine` | 2) SETUP ที่กำลังทำงาน (ทุก TF) | 1093–1269 |
| `10-3-zones-setup.pine` | 3) ZONES + ระดับ (อัปเดตหลังเช็ค setup) | 1270–1401 |
| `11-4-setup.pine` | 4) วาด setup ที่กำลังทำงาน | 1402–1409 |
| `12-dashboard.pine` | DASHBOARD | 1410–1474 |
| `13-history-markers.pine` | HISTORY MARKERS | 1475–1478 |
| `14-alerts.pine` | ALERTS | 1479–1486 |

เอกสารเดิมของอินดี้: [ORIGINAL-SPEC.md](ORIGINAL-SPEC.md)
