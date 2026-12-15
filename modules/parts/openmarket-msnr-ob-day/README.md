# OpenMarket (wrun .ts) — MSNR OB DAY

แยกจาก `openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.ts` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–158 |
| `01-inputs.ts` | Inputs | 159–170 |
| `02-outputs-alerts.ts` | Outputs · alerts | 171–184 |
| `03-string-slots.ts` | String slots | 185–225 |
| `04-dashboard-2.ts` | Dashboard (ตาราง 2 คอลัมน์ · สีตัวอักษรตามค่า) | 226–301 |
| `05-drawing-handles.ts` | Drawing handles (ค่าเริ่ม · สีจริงตั้งตอนวาดจากหน้า 'สี') | 302–306 |
| `06-constants.ts` | Constants | 307–350 |
| `07-ring-buffer.ts` | Ring buffer | 351–409 |
| `08-level-pool-msnr.ts` | Level pool (MSNR) | 410–476 |
| `09-ob-pool-tf-tf.ts` | OB pool ของ TF ใหญ่ (คำนวณใน TF นั้น) | 477–572 |
| `10-tf-m15-m30-h1-h4-d-18-00-ny.ts` | TF ใหญ่: รวมแท่งกราฟเป็นแท่ง M15 / M30 / H1 / H4 / D (วันเทรดเริ่ม 18:00 NY) | 573–855 |
| `11-params-onstart.ts` | Params (อ่านใน onStart) | 856–992 |
| `12-config-tf.ts` | Config (หลังรู้ TF กราฟ) | 993–1020 |
| `13-section.ts` | เวลา | 1021–1034 |
| `14-section.ts` | แท่งของกราฟ + สินทรัพย์เทียบ | 1035–1131 |
| `15-htf-htf-1-2-tf.ts` | เลเวล HTF ที่รวม HTF 1 + 2 แล้ว (โหลดใหม่ทุกครั้งที่แท่ง TF ใหญ่เปลี่ยน) | 1132–1167 |
| `16-ob-tf-tf.ts` | โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดมา) | 1168–1180 |
| `17-liquidity-swings.ts` | Liquidity swings (ไส้) | 1181–1224 |
| `18-engine.ts` | Engine | 1225–1302 |
| `19-qt-amdx-quarterly-theory-daye-6-4-90-mic.ts` | QT / AMDX: Quarterly Theory (Daye) · วัน (6 ชม. × 4) · 90 นาที · Micro 22.5 นาที | 1303–1720 |
| `20-chain-quarter-quarter-sequence-micro-90m.ts` | ⛓ CHAIN: Quarter บรรจบกัน (Quarter Sequence) · ระดับ Micro · 90m · วัน · สัปดาห์ · เดือน | 1721–1803 |
| `21-sb.ts` | ข้อความ (sb_* ไม่จองหน่วยความจำ) | 1804–1952 |
| `22-ob-tf-tf-tf.ts` | โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดจากสถานะของ TF นั้น) | 1953–2066 |
| `23-htf-htf-1-2-pine-f-lvload.ts` | เลเวล HTF ที่รวม HTF 1 + 2 (Pine f_lvLoad) | 2067–2184 |
| `24-drawing-handles-id.ts` | Drawing handles (id ทุกชนิดอยู่ในช่วงเดียวกัน → แยกช่วงไม่ให้ชน) | 2185–2582 |
| `25-ring-entry-keep.ts` | จุดเข้า (ring ขนาด entry_keep) | 2583–2849 |
| `26-cisd-change-in-state-of-delivery-tcisd-t.ts` | CISD (Change in State of Delivery) · tCISD บน TF กราฟ · qCISD = ขาทำ High/Low ของ Quarter | 2850–3137 |
| `27-smt-tf-tf-repaint.ts` | SMT ของ TF ใหญ่ (แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น = ไม่ repaint) | 3138–3234 |
| `28-engine.ts` | Engine (แท่งที่ปิดแล้ว) | 3235–3782 |
| `29-render-ob-tf-qt-dashboard.ts` | Render (แท่งล่าสุด): เลเวล · OB · แท่งเทียน TF ใหญ่ · QT · Dashboard | 3783–4366 |
| `30-dashboard.ts` | Dashboard | 4367–4738 |
| `31-onstart-configure-onbar.ts` | onStart · configure · onBar | 4739–5274 |
