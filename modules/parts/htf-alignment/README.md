# HTF Alignment PRO — แท่ง HTF 6 ช่อง · Quarterly 6H/90m · SMT · HTF FVG · CISD

แยกจาก `tradingview/htf-alignment/main/htf-alignment-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–9 |
| `01-inputs.pine` | INPUTS | 10–75 |
| `02-types.pine` | TYPES | 76–102 |
| `03-helpers.pine` | HELPERS | 103–178 |
| `04-data.pine` | DATA | 179–215 |
| `05-chart-smt.pine` | CHART SMT | 216–253 |
| `06-aggregate-htf-candles.pine` | AGGREGATE HTF CANDLES | 254–292 |
| `07-draw-last-bar.pine` | DRAW (LAST BAR) | 293–429 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
