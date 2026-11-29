# MSNR × SMC + OB WEEK — OpenMarket (wrun)

> ⚠️ ใช้กับ **OpenMarket (openmarket.xyz)** เท่านั้น — ภาษา wrun (TypeScript → WebAssembly) · **ใช้กับ TradingView ไม่ได้**
> ตัว TradingView (Pine) อยู่ที่ [tradingview/msnr-smc-ob-week](../../tradingview/msnr-smc-ob-week/README.md) · ตัว DAY ที่ [tradingview/msnr-smc-ob-day](../../tradingview/msnr-smc-ob-day/README.md)

- ไฟล์หลัก: [`msnr-ob-week.ts`](./msnr-ob-week.ts) (v2) · ตัวเก่า v1 เก็บไว้ที่ [`msnr-ob-week-v1.ts`](./msnr-ob-week-v1.ts)
- วิธีใช้: OpenMarket → แผง Code → **New indicator** → Blank → วางโค้ดทั้งไฟล์ → **Run**
- กราฟ ≤ H1 (⛓ Chain ใช้กราฟ ≤ M30 · QT Micro ใช้กราฟ ≤ M5) · ทอง spot (FX_OTC XAU/USD)
- ไฟล์ใหญ่ (~200 KB) → editor เข้า "Large script safe mode" (ปิดสีโค้ด) เป็นเรื่องปกติ

## 2026-11-29 · v2 — เงื่อนไขครบเหมือน DAY + หน้าตาเหมือน DAY
ทดสอบ Run บน OpenMarket แล้ว: **0 errors** (warnings 61 = คำแนะนำจัดหน้าตั้งค่า ไม่กระทบการทำงาน) · รันครั้งแรก < 1 วินาที

**เงื่อนไข (ตรงกับ Pine WEEK MAIN = DAY (1)-(6) + Chain สัปดาห์/เดือน + D + E)**
- เลเวล MSNR HTF 1/2 (A/V · OCL → Flip RBS/SBR · Fresh) รวม H1+H4 เป็นชุดเดียว · เลเวล TF กราฟ (A/V · QM · OCL)
- OB TF กราฟ + TF ใหญ่ (คัดคุณภาพแบบ JP7FX) · เป็น POI ได้ · Score +1 ถ้า Entry ทับ OB
- Sweep → MSS → Entry (Nearest / Deepest / ใกล้ HTF) · SL / TP · ติดตามผล ✓TP ✗SL ✗ล้ม หมดอายุ · **Flip (Breaker)**
- Score: Key · Disp · FVG · ทับ HTF · PD · KZ · **SMT · SSMT · PSP** · PO3 · OB · **AMDX** · **qCISD / tCISD** (เฉพาะจุดสำคัญ) · ⛓ · ⛓S
- **SMT** 3 แบบ: swing TF กราฟ · TF ใหญ่ (HTF 1/2) · เรียลไทม์ (SMT?) — สินทรัพย์เทียบตั้งได้ (ค่าเริ่ม FX_OTC:XAG/USD)
- QT วัน / 90m / Micro (AMDX · XAMD · AAMD · MDAX · XXMD · DMDX + Efficiency Ratio + กฎ Q4) · ⛓ Chain 5 ระดับ (เดือน-สัปดาห์-วัน-90m-Micro) · D · E

**หน้าตา (แบบ DAY)**
- เส้น Sweep (จุดประ) + ป้าย `Sweep EQL · SMT M5` · เส้น Sweep TF ใหญ่ (ประ) `Sweep M15/M30/H1/H4` · เส้น MSS + ป้าย
- **แถบ Quarter ใต้กราฟ** (วัน + 90 นาที + Micro) · เส้น TDO / TO 90m / Q1 H-L / TO Micro · แรเงา ⛓ Chain
- แท่งเทียน TF ใหญ่ทางขวา (H1 + H4 · เวลาที่เหลือ · มาร์ก S) · ป้ายขอบขวาจัดไม่ให้ทับกัน
- **Dashboard ตาราง 15 แถว** (สีตามทิศ · ตำแหน่ง/ขนาดตัวอักษรเลือกได้ · แตะแถว QT/Chain ดูเหตุผล) + แถวใหม่ **สถิติย้อนหลัง** (✓TP / ✗SL / ✗ล้ม / % ชนะ)
- **สีทุกเส้นเลือกเองได้** (หน้า "สี") · ค่าเริ่มสำหรับธีมมืด

**ต่างจาก TradingView**
- Engine คำนวณ **ทุกแท่งที่กราฟโหลด** (ไม่จำกัด 1-3 วัน / calc_bars) → เลื่อนกราฟย้อนหลังให้โหลดแท่งเพิ่ม แล้ว Setup เก่าจะคำนวณให้เอง
- `วาดย้อนหลัง (วันเทรด)` คุมช่วงที่วาด Sweep / SMT / MSS / CISD / จุดเข้า และช่วงนับสถิติ (ค่าเริ่ม 5 · สูงสุด 60)
- TF ใหญ่สร้างจากแท่งของกราฟเอง (วันเทรดเริ่ม 18:00 NY) → เลเวล HTF เริ่มมีหลังโหลดแท่งพอ (H4 ต้องมีอย่างน้อย ~ 6 แท่ง H4)

**ตัดออก / ค่าคงที่ (เพราะ OpenMarket จำกัด 128 ตั้งค่า)**: Tolerance / รวมเลเวล / Gap / EQ tolerance / swing ของ Sweep-SMT TF ใหญ่ / คัด OB บางข้อ (ใช้ค่าเริ่มของ Pine) · ไม่มี Alert OB ใหม่ / OB ถูกแตะ · ไม่มีสีแท่ง OB · Session (เวลาไทย) สำหรับหา Setup
