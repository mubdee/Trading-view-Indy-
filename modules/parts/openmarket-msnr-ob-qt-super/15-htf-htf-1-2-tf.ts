// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 15 · เลเวล HTF ที่รวม HTF 1 + 2 แล้ว (โหลดใหม่ทุกครั้งที่แท่ง TF ใหญ่เปลี่ยน) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1288–1323) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–14 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── เลเวล HTF ที่รวม HTF 1 + 2 แล้ว (โหลดใหม่ทุกครั้งที่แท่ง TF ใหญ่เปลี่ยน) ─────────
const hP = new StaticArray<f64>(LH_CAP);
const hT0 = new StaticArray<f64>(LH_CAP);
const hBorn = new StaticArray<i32>(LH_CAP);
const hKind = new StaticArray<i32>(LH_CAP);
const hBase = new StaticArray<i32>(LH_CAP);
const hTag = new StaticArray<i32>(LH_CAP);
const hSrc = new StaticArray<i32>(LH_CAP);   // 1 = HTF 1 · 2 = HTF 2 (ตัวหลัก)
const hTfm = new StaticArray<i32>(LH_CAP);   // bit 1 = HTF 1 · bit 2 = HTF 2
const hFresh = new StaticArray<bool>(LH_CAP);
let hN: i32 = 0;
let lvBuilt = false;
// สำเนาชุดก่อนโหลด (เก็บสถานะแตะแล้วบนกราฟ)
const oP = new StaticArray<f64>(LH_CAP);
const oKind = new StaticArray<i32>(LH_CAP);
const oSrc = new StaticArray<i32>(LH_CAP);
const oFresh = new StaticArray<bool>(LH_CAP);
let oN: i32 = 0;

// เลเวล TF กราฟ
let lvL = new LvPool();
let hiP: f64 = NaN;
let hiT: f64 = NaN;
let hiB: i32 = 0;
let loP: f64 = NaN;
let loT: f64 = NaN;
let loB: i32 = 0;
let bqLvl: f64 = NaN;
let bqT: f64 = NaN;
let bqBrk: f64 = NaN;
let bqInv: f64 = NaN;
let uqLvl: f64 = NaN;
let uqT: f64 = NaN;
let uqBrk: f64 = NaN;
let uqInv: f64 = NaN;

