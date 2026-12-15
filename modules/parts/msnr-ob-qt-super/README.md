# MSNR&OB&QT Super — MSNR · OB PRO · QT/AMDX · ⛓ Chain · CISD · SMT · Key liquidity

แยกจาก `tradingview/msnr-ob-qt-super/main/msnr-ob-qt-super-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–64 |
| `01-inputs.pine` | Inputs | 65–196 |
| `02-types.pine` | Types | 197–211 |
| `03-common.pine` | Common | 212–285 |
| `04-ltf-series.pine` | LTF series | 286–294 |
| `05-key-liquidity-pdh-pdl-asia-h-l.pine` | Key liquidity: PDH/PDL · Asia H/L | 295–321 |
| `06-smt.pine` | SMT: ทองกวาด แต่สินทรัพย์เทียบไม่ยืนยัน | 322–337 |
| `07-smt-tf-repaint.pine` | SMT หลายทามเฟรม (แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น = ไม่ repaint) | 338–362 |
| `08-sweep-tf-tf-repaint.pine` | Sweep ของ TF ใหญ่ (คำนวณใน TF นั้น · ส่งเฉพาะแท่งที่ปิดแล้ว = ไม่ repaint) | 363–413 |
| `09-tf-live-tick.pine` | สร้างแท่ง TF ใหญ่จากข้อมูลกราฟ (live ทุก tick) | 414–451 |
| `10-helpers.pine` | Helpers | 452–851 |
| `11-state.pine` | State | 852–886 |
| `12-module-ob-pro-supply-demand-orderblocks.pine` | MODULE OB PRO: Supply & Demand / Orderblocks (TF ชาร์ต + H1 + H4) | 887–977 |
| `13-tf-request-tf-tf.pine` | TF ใหญ่ทั้งชุดใน request เดียวต่อ TF (คำนวณใน TF นั้น · ไม่ขึ้นกับจำนวนแท่งของกราฟ) | 978–1387 |
| `14-tf-tf-tf.pine` | สร้างโซน: TF ชาร์ต (เฉพาะช่วงคำนวณ) · TF ใหญ่ = โหลดใหม่ทุกครั้งที่แท่ง TF นั้นเปลี่ยน | 1388–1403 |
| `15-mitigated.pine` | อัปเดต / Mitigated / ลบ | 1404–1426 |
| `16-tf-n.pine` | ซ่อน/แสดงโซนบนกราฟ (TF · ใกล้ราคา N โซน) — แสดงผลอย่างเดียว | 1427–1454 |
| `17-ob.pine` | สีแท่ง OB | 1455–1540 |
| `18-score-6-kz-po3-ob-amdx-psp-tf.pine` | Score เต็ม: 6 ข้อหลัก + KZ + PO3 + OB + AMDX + PSP (ข้อที่ใช้ไม่ได้บน TF นี้ไม่นับ) | 1541–1546 |
| `19-qt-dashboard-amdx-score-amdx-xamd-aamd-m.pine` | QT แบบรอบ (Dashboard + ทิศ AMDX ใน Score): AMDX · XAMD · AAMD · MDAX · XXMD · DMDX | 1547–1899 |
| `20-module-chain-quarter-quarter-sequence-le.pine` | MODULE ⛓ CHAIN: Quarter บรรจบกัน (Quarter Sequence · LethalityTrader ต่อยอดจาก QT ของ Daye) | 1900–2039 |
| `21-cisd-change-in-state-of-delivery-tcisd-t.pine` | CISD (Change in State of Delivery) · tCISD บน TF กราฟ · qCISD = ขาทำ High/Low ของ Quarter | 2040–2460 |
| `22-18-00-ny.pine` | ขึ้นวันเทรดใหม่ (18:00 NY) ระหว่างเปิดกราฟ → ล้างของวันที่เกินช่วง 'วิเคราะห์ย้อนหลัง' (เหมือนโหลดกราฟใหม่) | 2461–2528 |
| `23-qt-90m-mss-score-dashboard-token.pine` | QT วัน / 90m: คำนวณที่เดียว (แท่งสุดท้าย หรือระหว่างรอ MSS) → ใช้ทั้ง Score และ Dashboard (ลด token ของสคริปต์) | 2529–2545 |
| `24-engine.pine` | Engine | 2546–3081 |
| `25-smt-tick.pine` | SMT เรียลไทม์ (ทุก tick · ไม่รอแท่งปิด) | 3082–3134 |
| `26-render.pine` | Render | 3135–3416 |
| `27-qt-true-open-q1-quarter.pine` | QT: เส้น True Open / Q1 + แถบ Quarter ใต้กราฟ (วาดตอนแท่งสุดท้าย) | 3417–3486 |
| `28-htf-ltf-ob-qt.pine` | จัดป้ายคอลัมน์ขวา (เลเวล HTF/LTF · OB · QT) ไม่ให้ทับกัน | 3487–3562 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
