// ═══ MODULE PART: openmarket-msnr-ob-day · 13 · เวลา ═══
// ที่มา: openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts (บรรทัด 1021–1034) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–12 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── เวลา ─────────
let ny = new Clock("America/New_York");
let nyT = new Clock("America/New_York");   // เวลา + 6 ชม. = วันที่ของวันเทรด (เริ่ม 18:00 NY)
let nyF = new Clock("America/New_York");   // ใช้หา Chain ถัดไป
let nyF2 = new Clock("America/New_York");
let nyS = new Clock("America/New_York");   // ใช้ป้อนแท่ง H1 ย้อนหลังเข้า H4 / D
let seeded = false;
// High/Low สินทรัพย์เทียบรายชั่วโมง (จากแท่งกราฟ) → จับคู่กับแท่ง H1 จาก stream
const XR_N: i32 = 4096;
const xrK = new StaticArray<f64>(XR_N);
const xrH = new StaticArray<f64>(XR_N);
const xrL = new StaticArray<f64>(XR_N);
let nyOff: f64 = -18000.0;

