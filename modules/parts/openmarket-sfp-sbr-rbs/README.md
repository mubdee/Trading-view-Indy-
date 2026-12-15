# OpenMarket (wrun .ts) — SFP → MSS → Limit ที่ SBR/RBS · Asia session

แยกจาก `openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.ts` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–86 |
| `01-inputs-outputs-alerts.ts` | Inputs · outputs · alerts | 87–176 |
| `02-common.ts` | Common | 177–288 |
| `03-liquidity-levels-tag-0-swing-1-eq-2-pd-3.ts` | Liquidity levels (tag: 0 Swing · 1 EQ · 2 PD · 3 PW · 4 HTF · 5 Asia) | 289–332 |
| `04-htf-day-week.ts` | HTF / day / week (สร้างจากแท่งกราฟ) | 333–375 |
| `05-signals-setup.ts` | Signals (ชุดเส้น/ป้ายต่อ setup) | 376–467 |
| `06-trades.ts` | Trades (สถิติ) | 468–522 |
| `07-logic-helpers.ts` | Logic helpers | 523–623 |
| `08-activate-mss-limit-sbr-rbs.ts` | Activate: MSS ยืนยัน → Limit ที่ SBR / RBS | 624–819 |
| `09-asia-session.ts` | Asia session | 820–1050 |
