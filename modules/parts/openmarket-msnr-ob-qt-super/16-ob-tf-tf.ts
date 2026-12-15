// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 16 · โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดมา) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1324–1336) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–15 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดมา) ─────────
const zTop = new StaticArray<f64>(ZN_CAP);
const zBot = new StaticArray<f64>(ZN_CAP);
const zT1 = new StaticArray<f64>(ZN_CAP);
const zSup = new StaticArray<bool>(ZN_CAP);
const zSrc = new StaticArray<i32>(ZN_CAP);    // 0 = TF กราฟ · 1 = HTF 1 · 2 = HTF 2
const zMit = new StaticArray<bool>(ZN_CAP);
const zBorn = new StaticArray<i32>(ZN_CAP);
const zTouch = new StaticArray<i32>(ZN_CAP);
let zN: i32 = 0;
// ใช้ตอนโหลดโซน TF ใหญ่
const zkUsed = new StaticArray<bool>(ZN_CAP);

