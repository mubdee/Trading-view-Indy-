# SFP Pro X v2 — Sweep + MSS + Zone Confluence · Key Level · Displacement · LTF Volume

แยกจาก `tradingview/sfp/main/sfp-pro-x-main-v2.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–21 |
| `01-inputs.pine` | INPUTS | 22–163 |
| `02-helpers.pine` | HELPERS | 164–197 |
| `03-htf-data-non-repaint.pine` | HTF DATA (non-repaint) | 198–202 |
| `04-key-level-ob-demand-supply-tf.pine` | KEY LEVEL: โซน OB / Demand-Supply บน TF ใหญ่ | 203–321 |
| `05-displacement.pine` | DISPLACEMENT | 322–331 |
| `06-ltf-volume.pine` | LTF VOLUME | 332–370 |
| `07-types.pine` | TYPES | 371–484 |
| `08-swing-mss.pine` | SWING ล่าสุด (สำหรับ MSS) | 485–518 |
| `09-functions.pine` | FUNCTIONS | 519–1463 |
| `10-1-stats-limit-order-entry.pine` | 1) STATS (limit order ที่ระดับ Entry) | 1464–1507 |
| `11-2-active-sfp.pine` | 2) ACTIVE SFP | 1508–1511 |
| `12-3-pending-mss.pine` | 3) PENDING → MSS / ลบทิ้ง | 1512–1634 |
| `13-4-liquidity-levels.pine` | 4) LIQUIDITY LEVELS | 1635–1690 |
| `14-5-sweep-detection.pine` | 5) SWEEP DETECTION | 1691–1741 |
| `15-6-create-sfp-mss.pine` | 6) CREATE SFP (รอ MSS) | 1742–1865 |
| `16-dashboard.pine` | DASHBOARD | 1866–1899 |
| `17-history-markers.pine` | HISTORY MARKERS | 1900–1905 |
| `18-alerts.pine` | ALERTS | 1906–1913 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
