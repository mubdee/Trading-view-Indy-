// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 10 · TF ใหญ่: รวมแท่งกราฟเป็นแท่ง M15 / M30 / H1 / H4 / D (วันเทรดเริ่ม 18:00 NY) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 591–928) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–09 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── TF ใหญ่: รวมแท่งกราฟเป็นแท่ง M15 / M30 / H1 / H4 / D (วันเทรดเริ่ม 18:00 NY) ─────────
class Agg {
  on: bool = false;
  P: f64 = 3600.0;
  code: i32 = 60;        // นาที (15 · 30 · 60 · 240 · 1440)
  key: f64 = NaN;
  co: f64 = NaN;
  ch: f64 = NaN;
  cl: f64 = NaN;
  cc: f64 = NaN;
  ct: f64 = NaN;
  xch: f64 = NaN;
  xcl: f64 = NaN;
  O: Ring = new Ring(48);
  H: Ring = new Ring(48);
  L: Ring = new Ring(48);
  C: Ring = new Ring(48);
  T: Ring = new Ring(48);
  XH: Ring = new Ring(48);
  XL: Ring = new Ring(48);
  n: i32 = 0;            // จำนวนแท่ง TF นี้ที่ปิดแล้ว
  justClosed: bool = false;
  atr: f64 = NaN;
  atrPrev: f64 = NaN;
  atrN: i32 = 0;
  atrSum: f64 = 0.0;
  // ตัวเลือกการคำนวณ
  fLv: bool = false;     // เลเวล MSNR + Storyline + OB
  fSw: bool = false;     // Sweep ของ TF นี้
  fSmt: bool = false;    // swing ของ SMT
  // Storyline
  story: i32 = 0;
  rH: f64 = NaN;
  rL: f64 = NaN;
  rHf: bool = false;
  rLf: bool = false;
  // CRT (แท่ง 2 กวาด High/Low ของแท่ง 1 แล้วปิดกลับเข้ากรอบ) · crD 1 ขึ้น · -1 ลง · 0 ไม่มี
  crD: i32 = 0;
  crH: f64 = NaN;     // High แท่ง 1
  crL: f64 = NaN;     // Low แท่ง 1
  crX: f64 = NaN;     // ปลายไส้ที่กวาด (แท่ง 2)
  crT: f64 = NaN;     // เวลาเปิดแท่ง 1
  crSt: i32 = 0;      // 0 ทำงาน · 1 ถึง 50% · 2 ถึงเป้า · -1 ล้ม
  sh: f64 = 0.0;      // เลื่อนจุดเริ่มแท่ง (Weekly เริ่มอาทิตย์ 18:00 NY)
  keyT: bool = false; // CRT: แท่ง 2 ต้องเปิด 01:00 / 05:00 / 09:00 NY
  lastOff: f64 = 0.0; // offset NY ล่าสุดที่ป้อน (คำนวณชั่วโมง NY ของแท่ง)
  lv: LvPool = new LvPool();
  ob: ObPool = new ObPool();
  // Sweep ของ TF นี้ (ไส้ทะลุ swing แล้วปิดกลับ)
  hP: f64 = NaN;
  hT: f64 = NaN;
  hB: i32 = 0;
  lP: f64 = NaN;
  lT: f64 = NaN;
  lB: i32 = 0;
  swH: f64 = NaN;
  swHT: f64 = NaN;
  swWH: f64 = NaN;
  swL: f64 = NaN;
  swLT: f64 = NaN;
  swWL: f64 = NaN;
  swT: f64 = NaN;
  // swing ของ SMT TF นี้ (ทอง pivot · เงิน ต่ำ/สูงสุดรอบ pivot)
  gL: f64 = NaN;
  gH: f64 = NaN;
  gT: f64 = NaN;
  gxL: f64 = NaN;
  gxH: f64 = NaN;
  // สถานะ SMT ของ TF นี้ (นับจากประวัติของ stream ด้วย)
  sGl: f64 = NaN;
  sGlt: f64 = NaN;
  sXl: f64 = NaN;
  sGh: f64 = NaN;
  sGht: f64 = NaN;
  sXh: f64 = NaN;
  pGl: f64 = NaN;
  pGh: f64 = NaN;
  smtBullNew: bool = false;
  smtBearNew: bool = false;
  newPivL: bool = false;
  newPivH: bool = false;
  // stream
  streamMode: bool = false;
  lastClosedT: f64 = NaN;
  fStart: f64 = NaN;
  // แท่งที่ปิดล่าสุด (ใช้คำนวณ)
  lo: f64 = NaN;
  lh: f64 = NaN;
  ll: f64 = NaN;
  lc: f64 = NaN;
  lt: f64 = NaN;

  setup(P: f64, code: i32): void {
    this.on = true;
    this.P = P;
    this.code = code;
    this.lv.cap = 40;
  }
  // เวลาปิดของแท่ง TF นี้ที่กำลังเดิน (UTC วินาที)
  endTime(off: f64): f64 {
    if (this.streamMode) return this.ct + this.P;
    return (this.key + 1.0) * this.P + this.sh - 21600.0 - off;
  }
  beginBar(): void {
    this.justClosed = false;
    this.smtBullNew = false;
    this.smtBearNew = false;
    this.newPivL = false;
    this.newPivH = false;
  }
  // โหมดสำรอง (ไม่มีข้อมูล candles stream): รวมแท่งกราฟเป็นแท่ง TF นี้ · วันเทรดเริ่ม 18:00 NY
  feed(t: f64, off: f64, o: f64, h: f64, l: f64, c: f64, xh: f64, xl: f64): bool {
    if (!this.on || this.streamMode) return false;
    const k = Math.floor((t + off + 21600.0 - this.sh) / this.P);
    this.lastOff = off;
    if (k != this.key) {
      if (!isNaN(this.key)) {
        this.close(this.ct, this.co, this.ch, this.cl, this.cc, this.xch, this.xcl);
        this.justClosed = true;
      }
      this.key = k;
      this.co = o;
      this.ch = h;
      this.cl = l;
      this.ct = t;
      this.xch = xh;
      this.xcl = xl;
    } else {
      if (h > this.ch) this.ch = h;
      if (l < this.cl) this.cl = l;
      this.xch = nmax(this.xch, xh);
      this.xcl = nmin(this.xcl, xl);
    }
    this.cc = c;
    return this.justClosed;
  }
  // แท่งที่ปิดแล้วจาก candles stream ของ OpenMarket (แท่งจริงของ TF นี้ · ย้อนหลังได้ไกลกว่ากราฟ)
  pushClosed(t: f64, o: f64, h: f64, l: f64, c: f64, xh: f64, xl: f64): void {
    if (!this.on) return;
    if (!isNaN(this.lastClosedT) && t <= this.lastClosedT) return;
    this.streamMode = true;
    this.close(t, o, h, l, c, xh, xl);
    this.lastClosedT = t;
    this.justClosed = true;
    this.co = NaN;
    this.fStart = NaN;
  }
  // stream: แท่งที่กำลังเดิน (แสดงผล / PO3) สร้างจากแท่งกราฟหลังแท่งที่ปิดล่าสุด
  formTick(t: f64, o: f64, h: f64, l: f64, c: f64): void {
    if (!this.on || !this.streamMode || isNaN(this.lastClosedT)) return;
    const k = Math.floor((t - this.lastClosedT) / this.P);
    if (k < 1.0) { this.co = NaN; return; }
    const st = this.lastClosedT + k * this.P;
    if (st != this.fStart) {
      this.fStart = st;
      this.co = o;
      this.ch = h;
      this.cl = l;
      this.ct = st;
    } else {
      if (h > this.ch) this.ch = h;
      if (l < this.cl) this.cl = l;
    }
    this.cc = c;
  }
  close(ct: f64, co: f64, ch: f64, cl: f64, cc: f64, xch: f64, xcl: f64): void {
    const pc = this.C.ago(0);
    this.O.push(co);
    this.H.push(ch);
    this.L.push(cl);
    this.C.push(cc);
    this.T.push(ct);
    this.XH.push(xch);
    this.XL.push(xcl);
    this.lo = co;
    this.lh = ch;
    this.ll = cl;
    this.lc = cc;
    this.lt = ct;
    const now = this.n;
    this.n += 1;
    // ATR 14 (RMA) · atrPrev = ATR ของแท่งก่อนหน้า
    this.atrPrev = this.atr;
    const tr = isNaN(pc) ? ch - cl : Math.max(ch - cl, Math.max(Math.abs(ch - pc), Math.abs(cl - pc)));
    if (this.atrN < 14) {
      this.atrSum += tr;
      this.atrN += 1;
      this.atr = this.atrSum / f64(this.atrN);
    } else {
      this.atr = (this.atr * 13.0 + tr) / 14.0;
    }
    this.crtStep(ct, ch, cl, cc);
    if (this.fLv) this.calcLv(now);
    if (this.fSw) this.calcSw(now);
    if (this.fSmt) this.calcSmt();
  }
  // ทิศของ TF นี้: CRT ที่ยังทำงาน → ไม่มี → Storyline (Rejection / BOS)
  sty(): i32 { return crtOn && this.live() ? this.crD : this.story; }
  // CRT ที่ยังไม่จบ (ยังไม่ถึงเป้าอีกฝั่ง · ยังไม่ล้ม)
  live(): bool { return this.crD != 0 && this.crSt != 2; }
  crtStep(ct: f64, ch: f64, cl: f64, cc: f64): void {
    if (this.crD != 0) {
      const md = (this.crH + this.crL) * 0.5;
      if (this.crD == 1) {
        if (cc < this.crX) { this.crD = 0; this.crSt = -1; }
        else if (ch >= this.crH) this.crSt = 2;
        else if (this.crSt < 1 && ch >= md) this.crSt = 1;
      } else {
        if (cc > this.crX) { this.crD = 0; this.crSt = -1; }
        else if (cl <= this.crL) this.crSt = 2;
        else if (this.crSt < 1 && cl <= md) this.crSt = 1;
      }
    }
    const ph = this.H.ago(1);
    const pl = this.L.ago(1);
    if (isNaN(ph) || isNaN(pl)) return;
    // แท่ง 2 ต้องเปิดเวลาสำคัญ 01:00 / 05:00 / 09:00 NY (เปิดในตั้งค่า)
    if (this.keyT && crtKeyOnly) {
      const sec = ((ct + this.lastOff) % 86400.0 + 86400.0) % 86400.0;
      const hr = i32(Math.floor(sec / 3600.0 + 0.01));
      if (hr != 1 && hr != 5 && hr != 9) return;
    }
    // กวาดฝั่งเดียว (อีกฝั่งไม่แตะ) แล้วปิดกลับเข้ากรอบแท่ง 1
    const bu = cl < pl && ch <= ph && cc > pl && cc < ph;
    const be = ch > ph && cl >= pl && cc < ph && cc > pl;
    let d: i32 = 0;
    if (bu) d = 1;
    else if (be) d = -1;
    if (d != 0) {
      this.crD = d;
      this.crH = ph;
      this.crL = pl;
      this.crX = d == 1 ? cl : ch;
      this.crT = this.T.ago(1);
      this.crSt = 0;
    }
  }
  calcLv(now: i32): void {
    const a = this.atr;
    const tl = a * TOL_A;
    const mt = Math.max(a * MRG_HA, 1e-9);
    const c = this.lc;
    // OB ของ TF นี้ (ATR แท่งก่อนหน้า · ความสูงไม่เกิน ob_max_hah ATR · วาดจาก Wick/Open ตามตั้งค่า)
    if (obOn) {
      obDetect(this.O, this.H, this.L, this.C, this.T, isNaN(this.atrPrev) ? a : this.atrPrev, obMaxHAH, obDrawHW);
      this.ob.update(this.lh, this.ll, c, now, obWickRm);
      if (obS) this.ob.push(true, obSTop, obSBot, obT1, now, obMaxH);
      if (obD) this.ob.push(false, obDTop, obDBot, obT1, now, obMaxH);
    }
    const ph = pivotHi(this.C, htfL, htfR);
    const pl = pivotLo(this.C, htfL, htfR);
    // Storyline: ไส้แตะ swing แล้วปิดแท่งกลับทิศ = Rejection · ปิดทะลุ swing = BOS (เปิดในตั้งค่า) · swing ใช้ไส้ (ค่าเริ่ม) หรือราคาปิด
    const sph = styWick ? pivotHi(this.H, htfL, htfR) : ph;
    const spl = styWick ? pivotLo(this.L, htfL, htfR) : pl;
    if (!isNaN(this.rH)) {
      if (c > this.rH) { if (styBos) this.story = 1; this.rH = NaN; }
      else if (this.rHf && this.lh >= this.rH && c < this.lo) { this.story = -1; this.rHf = false; }
    }
    if (!isNaN(this.rL)) {
      if (c < this.rL) { if (styBos) this.story = -1; this.rL = NaN; }
      else if (this.rLf && this.ll <= this.rL && c > this.lo) { this.story = 1; this.rLf = false; }
    }
    if (!isNaN(sph)) { this.rH = sph; this.rHf = true; }
    if (!isNaN(spl)) { this.rL = spl; this.rLf = true; }
    // เลเวล MSNR ของ TF นี้: ปิดทะลุ → Flip / ลบ · ไส้แตะ = ไม่ Fresh
    this.lv.update(c, this.lh, this.ll, tl, now, true);
    if (!isNaN(ph)) this.lv.add(ph, lvT(this.T.ago(htfR), this.P, false, ph), -1, T_A, now, mt);
    if (!isNaN(pl)) this.lv.add(pl, lvT(this.T.ago(htfR), this.P, true, pl), 1, T_V, now, mt);
    const o1 = this.O.ago(1);
    const c1 = this.C.ago(1);
    if (!isNaN(c1)) {
      const g = Math.abs(this.lo - c1) >= Math.max(GAP_A * a, 1e-9);
      const bg = c1 < o1 && c < this.lo && g;
      const ug = c1 > o1 && c > this.lo && g;
      if (bg || ug) this.lv.add(c1, f64(chSec) < this.P ? exactTC(this.T.ago(1), this.P, c1) : this.T.ago(1), ug ? 1 : -1, T_OCL, now, mt);
    }
  }
  // Pine f_hSw: ไส้ทะลุ swing ล่าสุด (เว้น ≥ 1 แท่งคั่น · swing ไม่เก่าเกิน HSW_AGE) แล้วปิดกลับ = Sweep · ปิดทะลุ = swing ใช้แล้ว
  calcSw(now: i32): void {
    const L = HSW_LEN;
    this.swH = NaN;
    this.swHT = NaN;
    this.swL = NaN;
    this.swLT = NaN;
    this.swWH = this.lh;
    this.swWL = this.ll;
    this.swT = this.lt;
    const p1 = pivotHi(this.H, L, L);
    const p2 = pivotLo(this.L, L, L);
    if (!isNaN(this.hP) && this.lh > this.hP) {
      if (this.lc < this.hP && now - this.hB <= HSW_AGE && now - this.hB >= 2) {
        this.swH = this.hP;
        this.swHT = this.hT;
      }
      this.hP = NaN;
    }
    if (!isNaN(this.lP) && this.ll < this.lP) {
      if (this.lc > this.lP && now - this.lB <= HSW_AGE && now - this.lB >= 2) {
        this.swL = this.lP;
        this.swLT = this.lT;
      }
      this.lP = NaN;
    }
    if (!isNaN(p1)) { this.hP = p1; this.hT = this.T.ago(L); this.hB = now - L; }
    if (!isNaN(p2)) { this.lP = p2; this.lT = this.T.ago(L); this.lB = now - L; }
  }
  // Pine f_gSw / f_xSw: pivot ของทอง (แท่งปิดล่าสุด) + ต่ำ/สูงสุดของเงิน 2L+1 แท่ง
  calcSmt(): void {
    const L = SMT_LEN_H;
    this.gL = pivotLo(this.L, L, L);
    this.gH = pivotHi(this.H, L, L);
    this.gT = this.T.ago(L);
    this.gxL = this.XL.lowest(2 * L + 1, 0);
    this.gxH = this.XH.highest(2 * L + 1, 0);
    // SMT ของ TF นี้: ทอง LL + เงิน HL = Bullish · ทอง HH + เงิน LH = Bearish
    if (!isNaN(this.gL) && !isNaN(this.gxL)) {
      if (!isNaN(this.sGl) && !isNaN(this.sXl) && this.gL < this.sGl && this.gxL > this.sXl) {
        this.smtBullNew = true;
        this.pGl = this.sGl;
      }
      this.sGl = this.gL;
      this.sGlt = this.gT;
      this.sXl = this.gxL;
      this.newPivL = true;
    }
    if (!isNaN(this.gH) && !isNaN(this.gxH)) {
      if (!isNaN(this.sGh) && !isNaN(this.sXh) && this.gH > this.sGh && this.gxH < this.sXh) {
        this.smtBearNew = true;
        this.pGh = this.sGh;
      }
      this.sGh = this.gH;
      this.sGht = this.gT;
      this.sXh = this.gxH;
      this.newPivH = true;
    }
  }
}

