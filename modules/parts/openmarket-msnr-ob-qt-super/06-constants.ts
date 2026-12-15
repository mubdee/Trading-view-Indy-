// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 06 · Constants ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 325–368) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–05 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Constants ─────────
const RING: i32 = 640;
const LV_CAP: i32 = 60;
const LH_CAP: i32 = 90;
const LQ_CAP: i32 = 60;
const OB_CAP: i32 = 32;
const ZN_CAP: i32 = 72;
const EN_CAP: i32 = 60;

// tag bits ของเลเวล
const T_A: i32 = 1;
const T_V: i32 = 2;
const T_OCL: i32 = 4;
const T_RBS: i32 = 8;
const T_SBR: i32 = 16;
const T_QM: i32 = 32;

// ระยะ / ค่าคงที่ (Pine ค่าเริ่ม)
const TOL_A: f64 = 0.05;     // Tolerance แตะ/ทะลุ (x ATR)
const MRG_A: f64 = 0.25;     // รวมเลเวลที่ใกล้กัน (x ATR)
const MRG_HA: f64 = 0.1;     // รวมเลเวล HTF (x ATR ของ HTF 1)
const GAP_A: f64 = 0.05;     // Gap / OCL ขั้นต่ำ (x ATR)
const EQ_TOL: f64 = 0.1;     // EQH/EQL tolerance (x ATR)
const ZONE_A: f64 = 1.5;     // โซนแสดงเส้น LTF รอบ HTF (x ATR)
const HSW_LEN: i32 = 2;      // Sweep TF ใหญ่: swing length
const HSW_AGE: i32 = 20;     // Sweep TF ใหญ่: swing อายุไม่เกิน
const SMT_LEN_H: i32 = 2;    // SMT TF ใหญ่: swing length
const SMT_LIVE: i32 = 3;     // SMT TF ใหญ่ยังนับ (แท่งของ TF นั้น)
const OB_PREV_N: i32 = 2;    // แท่งก่อนหน้าห้ามทำไส้เกินแท่ง OB
const QT_SIDE_D: f64 = 2.5;  // สำรอง: กรอบแคบ วัน (x ATR H1)
const QT_SIDE_S: f64 = 1.0;  // สำรอง: กรอบแคบ 90m (x ATR H1)
const C_GAP: i32 = 8;        // แท่งเทียน TF ใหญ่: ห่างแท่งปัจจุบันอย่างน้อย
const C_CHAR: f64 = 1.8;     // ความกว้างตัวอักษรป้าย (แท่งต่อ 1 ตัว)
const C_W: i32 = 3;          // ความกว้างแท่ง

function imin(a: i32, b: i32): i32 { return a < b ? a : b; }
function imax(a: i32, b: i32): i32 { return a > b ? a : b; }
function fmin(a: f64, b: f64): f64 { return a < b ? a : b; }
function fmax(a: f64, b: f64): f64 { return a > b ? a : b; }
// Math.min / max ที่ข้าม NaN (แบบ Pine math.min กับค่า na → ใช้อีกค่า)
function nmin(a: f64, b: f64): f64 { return isNaN(a) ? b : isNaN(b) ? a : a < b ? a : b; }
function nmax(a: f64, b: f64): f64 { return isNaN(a) ? b : isNaN(b) ? a : a > b ? a : b; }
function hasBit(m: i32, i: i32): bool { return ((m >> i) & 1) != 0; }

