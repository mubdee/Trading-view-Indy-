// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 09 · OB pool ของ TF ใหญ่ (คำนวณใน TF นั้น) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 495–590) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–08 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── OB pool ของ TF ใหญ่ (คำนวณใน TF นั้น) ─────────
class ObPool {
  top: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  bot: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  t: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  sup: StaticArray<bool> = new StaticArray<bool>(OB_CAP);
  mit: StaticArray<bool> = new StaticArray<bool>(OB_CAP);
  born: StaticArray<i32> = new StaticArray<i32>(OB_CAP);
  n: i32 = 0;
  removeAt(i: i32): void {
    for (let j: i32 = i; j < this.n - 1; j++) {
      this.top[j] = this.top[j + 1];
      this.bot[j] = this.bot[j + 1];
      this.t[j] = this.t[j + 1];
      this.sup[j] = this.sup[j + 1];
      this.mit[j] = this.mit[j + 1];
      this.born[j] = this.born[j + 1];
    }
    if (this.n > 0) this.n -= 1;
  }
  push(isSup: bool, tp: f64, bt: f64, t1: f64, born: i32, capSide: i32): void {
    // โซนใหม่ทับโซนเดิมฝั่งเดียวกัน → ใช้โซนใหม่
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (this.sup[i] == isSup && bt <= this.top[i] && tp >= this.bot[i]) this.removeAt(i);
    }
    if (this.n >= OB_CAP) this.removeAt(0);
    const k = this.n;
    this.top[k] = tp;
    this.bot[k] = bt;
    this.t[k] = t1;
    this.sup[k] = isSup;
    this.mit[k] = false;
    this.born[k] = born;
    this.n += 1;
    let c: i32 = 0;
    for (let i: i32 = 0; i < this.n; i++) if (this.sup[i] == isSup) c += 1;
    if (c > capSide) {
      for (let i: i32 = 0; i < this.n; i++) {
        if (this.sup[i] == isSup) { this.removeAt(i); break; }
      }
    }
  }
  // ลบเมื่อไส้ทะลุทั้งโซน (หรือปิดเลย) · ไส้แตะครั้งแรก = Mitigated
  update(hi: f64, lo: f64, c: f64, now: i32, wickRm: bool): void {
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (now <= this.born[i]) continue;
      const s = this.sup[i];
      const rm = s ? (wickRm ? hi > this.top[i] : c > this.top[i]) : (wickRm ? lo < this.bot[i] : c < this.bot[i]);
      if (rm) this.removeAt(i);
      else if (!this.mit[i] && (s ? hi >= this.bot[i] : lo <= this.top[i])) this.mit[i] = true;
    }
  }
}

// ผล OB detect (global แทน tuple)
let obS: bool = false;
let obSTop: f64 = NaN;
let obSBot: f64 = NaN;
let obD: bool = false;
let obDTop: f64 = NaN;
let obDBot: f64 = NaN;
let obT1: f64 = NaN;

// แท่ง OB = [2] · แท่ง 2 = [1] · แท่ง 3 = [0] (แท่งยืนยัน) · a = ATR ของแท่ง [1]
// คัดคุณภาพ (Pine ค่าเริ่ม): แท่งก่อนหน้า 2 แท่งห้ามไส้เกิน OB · OB กวาดแท่งก่อน · แท่ง 2 ปิดกลืน
function obDetect(O: Ring, H: Ring, Lw: Ring, C: Ring, T: Ring, a: f64, mh: f64, dw: bool): void {
  obS = false;
  obD = false;
  if (C.cnt < 3 + OB_PREV_N || isNaN(a)) return;
  let pSup = true;
  let pDem = true;
  for (let k: i32 = 1; k <= OB_PREV_N; k++) {
    if (H.ago(2 + k) > H.ago(2)) pSup = false;
    if (Lw.ago(2 + k) < Lw.ago(2)) pDem = false;
  }
  const bTop = Math.max(O.ago(2), C.ago(2));
  const bBot = Math.min(O.ago(2), C.ago(2));
  // Supply
  const c3T = obWick ? H.ago(0) : Math.max(O.ago(0), C.ago(0));
  const sTop = Math.max(H.ago(2), H.ago(1));
  const sBot = dw ? Lw.ago(2) : bBot;
  const qS = H.ago(2) > H.ago(3) && C.ago(1) < Lw.ago(2) && (mh <= 0.0 || sTop - sBot <= mh * a);
  obS = C.ago(1) < O.ago(1) && c3T < Lw.ago(2) && pSup && qS;
  obSTop = sTop;
  obSBot = sBot;
  // Demand
  const c3B = obWick ? Lw.ago(0) : Math.min(O.ago(0), C.ago(0));
  const dBot = Math.min(Lw.ago(2), Lw.ago(1));
  const dTop = dw ? H.ago(2) : bTop;
  const qD = Lw.ago(2) < Lw.ago(3) && C.ago(1) > H.ago(2) && (mh <= 0.0 || dTop - dBot <= mh * a);
  obD = C.ago(1) > O.ago(1) && c3B > H.ago(2) && pDem && qD;
  obDTop = dTop;
  obDBot = dBot;
  obT1 = T.ago(2);
}

