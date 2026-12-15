// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 12 · Config (หลังรู้ TF กราฟ) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1075–1102) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–11 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Config (หลังรู้ TF กราฟ) ─────────
let iv: f64 = Infinity;
let prevT: f64 = NaN;
let configured = false;
let chSec: i32 = 60;
let kzOn = false;
let asiaOn = false;
let pdhOn = true;
let qtDayOk = false;
let qt90Ok = false;
let qtUOk = false;
let h1On = false;
let h2On = false;
let tf1Code: i32 = 60;
let tf2Code: i32 = 240;
let stySel: i32 = 2;
let po3On = false;
let amdOn = false;
let ssmtPt = false;
let scMax: i32 = 6;
let chNAv: i32 = 0;
let chMinE: i32 = 0;
let chOn = false;
let chSOn = false;
let mint: f64 = 0.01;
let cACode: i32 = 240;
let cBCode: i32 = 60;

