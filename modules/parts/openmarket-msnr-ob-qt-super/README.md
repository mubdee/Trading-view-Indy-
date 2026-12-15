# OpenMarket (wrun .ts) — MSNR × SMC + OB WEEK v3

แยกจาก `openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.ts` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–170 |
| `01-inputs.ts` | Inputs | 171–182 |
| `02-outputs-alerts.ts` | Outputs · alerts | 183–196 |
| `03-string-slots.ts` | String slots | 197–240 |
| `04-dashboard-2.ts` | Dashboard (ตาราง 2 คอลัมน์ · สีตัวอักษรตามค่า) | 241–319 |
| `05-drawing-handles.ts` | Drawing handles (ค่าเริ่ม · สีจริงตั้งตอนวาดจากหน้า 'สี') | 320–324 |
| `06-constants.ts` | Constants | 325–368 |
| `07-ring-buffer.ts` | Ring buffer | 369–427 |
| `08-level-pool-msnr.ts` | Level pool (MSNR) | 428–494 |
| `09-ob-pool-tf-tf.ts` | OB pool ของ TF ใหญ่ (คำนวณใน TF นั้น) | 495–590 |
| `10-tf-m15-m30-h1-h4-d-18-00-ny.ts` | TF ใหญ่: รวมแท่งกราฟเป็นแท่ง M15 / M30 / H1 / H4 / D (วันเทรดเริ่ม 18:00 NY) | 591–928 |
| `11-params-onstart.ts` | Params (อ่านใน onStart) | 929–1074 |
| `12-config-tf.ts` | Config (หลังรู้ TF กราฟ) | 1075–1102 |
| `13-section.ts` | เวลา | 1103–1116 |
| `14-section.ts` | แท่งของกราฟ + สินทรัพย์เทียบ | 1117–1287 |
| `15-htf-htf-1-2-tf.ts` | เลเวล HTF ที่รวม HTF 1 + 2 แล้ว (โหลดใหม่ทุกครั้งที่แท่ง TF ใหญ่เปลี่ยน) | 1288–1323 |
| `16-ob-tf-tf.ts` | โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดมา) | 1324–1336 |
| `17-liquidity-swings.ts` | Liquidity swings (ไส้) | 1337–1380 |
| `18-engine.ts` | Engine | 1381–1458 |
| `19-qt-amdx-quarterly-theory-daye-6-4-90-mic.ts` | QT / AMDX: Quarterly Theory (Daye) · วัน (6 ชม. × 4) · 90 นาที · Micro 22.5 นาที | 1459–1876 |
| `20-chain-quarter-quarter-sequence-micro-90m.ts` | ⛓ CHAIN: Quarter บรรจบกัน (Quarter Sequence) · ระดับ Micro · 90m · วัน · สัปดาห์ · เดือน | 1877–1959 |
| `21-sb.ts` | ข้อความ (sb_* ไม่จองหน่วยความจำ) | 1960–2109 |
| `22-ob-tf-tf-tf.ts` | โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดจากสถานะของ TF นั้น) | 2110–2223 |
| `23-htf-htf-1-2-pine-f-lvload.ts` | เลเวล HTF ที่รวม HTF 1 + 2 (Pine f_lvLoad) | 2224–2357 |
| `24-drawing-handles-id.ts` | Drawing handles (id ทุกชนิดอยู่ในช่วงเดียวกัน → แยกช่วงไม่ให้ชน) | 2358–2832 |
| `25-ring-entry-keep.ts` | จุดเข้า (ring ขนาด entry_keep) | 2833–3107 |
| `26-cisd-change-in-state-of-delivery-tcisd-t.ts` | CISD (Change in State of Delivery) · tCISD บน TF กราฟ · qCISD = ขาทำ High/Low ของ Quarter | 3108–3435 |
| `27-smt-tf-tf-repaint.ts` | SMT ของ TF ใหญ่ (แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น = ไม่ repaint) | 3436–3532 |
| `28-engine.ts` | Engine (แท่งที่ปิดแล้ว) | 3533–4091 |
| `29-render-ob-tf-qt-dashboard.ts` | Render (แท่งล่าสุด): เลเวล · OB · แท่งเทียน TF ใหญ่ · QT · Dashboard | 4092–4677 |
| `30-dashboard.ts` | Dashboard | 4678–5115 |
| `31-onstart-configure-onbar.ts` | onStart · configure · onBar | 5116–5699 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
