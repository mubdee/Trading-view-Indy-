// ═══ MODULE PART: openmarket-msnr-ob-day · 18 · Engine ═══
// ที่มา: openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts (บรรทัด 1225–1302) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–17 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Engine ─────────
let ss: i32 = 0;        // 0 ว่าง · 1 รอ Sweep · 2 รอ MSS · 3 รอ FVG · 31 MSS ยืนยัน · 41 มาร์กจุดเข้า
let dir: i32 = 0;
let zP: f64 = NaN;
let zTime: f64 = NaN;
let zKind: i32 = 0;     // 0 = เลเวล MSNR · 1 = OB
let zTfm: i32 = 0;      // เลเวล: tf mask · OB: tf code (นาที)
let zTagv: i32 = 0;     // เลเวล: tag bits
let swWk: f64 = NaN;
let swBar: i32 = 0;
let swTm: f64 = NaN;
let mLvl: f64 = NaN;
let mT: f64 = NaN;
let mBody: f64 = NaN;
let mDisp: f64 = 0.0;
let swKey = false;
let swTag: i32 = 0;     // 0 · 1 EQL · 2 PDL · 3 Asia L · 4 EQH · 5 PDH · 6 Asia H
let kzHit = false;
let smtHit = false;
let swChN: i32 = 0;
let swChP: i32 = -1;
let swChV: i32 = 0;     // ตัวเลข Chain ตอน Sweep (packed)
let msId: i32 = -1;     // id เส้น MSS ที่กำลังรอ
let skipCode: i32 = 0;  // 1 ยกเลิก Chain จบก่อน MSS · 2 ไม่มีเลเวลใน PD · 3 ข้ามจุดจาง
let skipDir: i32 = 0;
let skipSc: i32 = 0;
let skipMx: i32 = 0;
let skipWhy: i32 = 0;
let sigMss: i32 = 0;

// Chain ของแท่งนี้
let chN: i32 = 0;
let chS: i32 = -1;
let chP: i32 = -1;
let chAct = false;
let chSig: i32 = -2;
let chT0: f64 = NaN;
let chWQ: i32 = -1;
let chMQ: i32 = -1;
let chSecNow: i32 = 0;
const chV = new StaticArray<i32>(5);
const chAv = new StaticArray<bool>(5);
// ผลจาก chainOf()
let rN: i32 = 0;
let rS: i32 = -1;
let rP: i32 = -1;

// QT ระดับวัน / เซสชัน
let qtMin: i32 = 0;
let qtDQ: i32 = 0;
let qtMQ: i32 = 0;
let qtB90: i32 = 0;
let qtUQ: i32 = 0;
let pDQ: i32 = -1;
let pMQ: i32 = -1;
let pB90: i32 = -1;
let pUQ: i32 = -1;
let pQtMin: i32 = -1;
let qsH: f64 = NaN;
let qsL: f64 = NaN;
let qsHT: f64 = NaN;
let qsLT: f64 = NaN;
let qsTO: f64 = NaN;
let qsTOT: f64 = NaN;
let qsMH = false;
let qsML = false;
let qdH: f64 = NaN;
let qdL: f64 = NaN;
let qdMH = false;
let qdML = false;
let qdTO: f64 = NaN;
let qdTOT: f64 = NaN;
let quTO: f64 = NaN;
let quTOT: f64 = NaN;
// ทิศ QT วัน / 90m ที่ใช้ใน Score (คำนวณระหว่างรอ MSS)
let qdDirG: i32 = 0;
let qsDirG: i32 = 0;

