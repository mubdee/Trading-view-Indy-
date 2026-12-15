# KA PRO (Key Alchemist) — TS กวาด KEY TF ใหญ่ → CISD/MSS → OTE · KR/RE/CT · Bias MTF · SMT · MSNR · QT

แยกจาก `tradingview/ka-pro/main/ka-pro-main.pine` เป็นส่วน ๆ ตามหัวข้อในโค้ด · **โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic** (เช็กแล้ว: ต่อทุกไฟล์ตามเลข = ต้นฉบับตรงทุกตัวอักษร)

หยิบเงื่อนไขไปใช้: เอา `00` (หัว/ตั้งค่า) + ส่วน Inputs/Types/Helpers/Common ของโฟลเดอร์นี้ + ส่วนที่ต้องการ แล้วให้ Claude ประกอบเข้าอินดี้ใหม่

| ไฟล์ | หัวข้อ | บรรทัดต้นทาง |
|---|---|---|
| `00-header.pine` | ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) | 1–81 |
| `01-inputs.pine` | Inputs | 82–258 |
| `02-common.pine` | Common | 259–306 |
| `03-tf-swing.pine` | TF ใหญ่: swing ที่ยืนยันแล้ว (ส่งเฉพาะแท่งที่ปิดแล้ว) | 307–318 |
| `04-context-tf-ts-premium-discount-irl-fvg.pine` | Context TF ของ TS: Premium/Discount + IRL (FVG ที่ยังไม่ถูกปิด) | 319–339 |
| `05-bias-bos-swing-tf-bias.pine` | Bias: ทิศ BOS ล่าสุด (ปิดเนื้อเทียนทะลุ swing) ของ TF Bias | 340–377 |
| `06-mtf-trend-bos-choch-swing.pine` | โครงสร้าง MTF: Trend + BOS/CHoCH ล่าสุด (ปิดเนื้อเทียนทะลุ swing) | 378–424 |
| `07-bias-mtf-h4-h1-bos-tf.pine` | Bias: โครงสร้าง MTF (H4 + H1 ตัวเดียวกับตาราง) หรือ BOS ของ TF ใหญ่ | 425–432 |
| `08-smt-dxy-tf.pine` | SMT: คู่เทียบ (เงิน · DXY) TF เดียวกับชาร์ต | 433–476 |
| `09-ltf-swings-mss.pine` | LTF swings (MSS) | 477–505 |
| `10-cisd-open.pine` | CISD: open ของชุดแท่งที่วิ่งเข้าไปทำจุดสุด | 506–524 |
| `11-msnr-levels-msnr-smc.pine` | MSNR levels (จากราคาปิด · แนวคิดเดียวกับ MSNR × SMC) | 525–632 |
| `12-trendline-msnr-2-swing-high-low.pine` | Trendline (MSNR): 2 swing ราคาปิดล่าสุด · ขาลง = High ต่ำลง · ขาขึ้น = Low สูงขึ้น | 633–666 |
| `13-key-lvl-liquidity-tf-setup.pine` | KEY/.LVL: Liquidity ของ TF ใหญ่ (เก็บย้อนหลังได้ไกลกว่าช่วงหา Setup) | 667–841 |
| `14-quarterly-theory-quarter-6-90-new-york-1.pine` | Quarterly Theory: Quarter ของวัน (6 ชม.) + 90 นาที (เวลา New York · วันเริ่ม 18:00) | 842–915 |
| `15-smooth-0-1-r-2-3-sl.pine` | Smooth: สถิติรายวัน [0 ไม้วันนี้ · 1 R วันนี้ · 2 แพ้ติด · 3 แท่งที่โดน SL ล่าสุด] | 916–925 |
| `16-section.pine` | ไม้ (หลายไม้พร้อมกันได้) | 926–1114 |
| `17-setup.pine` | ไม้เงา: จำลอง Setup ที่ถูกข้าม | 1115–1182 |
| `18-1-key-tf-turtle-soup.pine` | 1) กวาด KEY ของ TF ใหญ่ (Turtle Soup) → รอยืนยัน · ตรวจทุกแท่งที่ปิด | 1183–1272 |
| `19-2-cisd-mss-tf-setup-ts-ote-model-kr.pine` | 2) รอ CISD / MSS บน TF ชาร์ต → Setup TS (เข้าที่ OTE) + สร้าง Model KR | 1273–1474 |
| `20-3-key-alchemist-model-kr-key-idm-re-re-e.pine` | 3) Key Alchemist Model: KR (กลับมาที่ KEY หลังกวาด IDM) · RE (Re-entry หลัง BOS) | 1475–1549 |
| `21-3-5-ct-continuation-bias-bos-tf-limit-bo.pine` | 3.5) CT: Continuation ตาม Bias · BOS บน TF ชาร์ต → Limit ที่ต้นขา BOS (ต้องทับเลเวล MSNR) | 1550–1584 |
| `22-4.pine` | 4) จัดการไม้ทั้งหมด | 1585–1657 |
| `23-4-5.pine` | 4.5) ไม้เงา: จำลองผล (กติกาเดียวกับไม้จริง · ไม่นับในสถิติจริง) | 1658–1707 |
| `24-section.pine` | ป้ายด้านขวา: รวมป้ายที่ราคาใกล้กันอัตโนมัติ (ไม่ทับกัน) | 1708–1930 |
| `25-mtf-bos-choch-swing.pine` | โครงสร้าง MTF: เส้น BOS / CHoCH ล่าสุด (ตรงแท่ง swing → แท่งที่ปิดทะลุจริง) + ตาราง | 1931–2003 |
| `26-dashboard.pine` | Dashboard | 2004–2101 |
| `27-section.pine` | ตารางแผนตั้งไม้ | 2102–2120 |
| `28-section.pine` | แรเงาช่วงวิเคราะห์ | 2121–2124 |
| `29-quarter-daye-quarterly-theory-90-quarter.pine` | แถบ Quarter ใต้กราฟ (Daye Quarterly Theory: บน 90 นาที · ล่าง Quarter ของวัน) | 2125–2151 |

เอกสารเดิมของอินดี้: [ORIGINAL-README.md](ORIGINAL-README.md)
