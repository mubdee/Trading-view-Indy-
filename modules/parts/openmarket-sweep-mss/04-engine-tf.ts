// ═══ MODULE PART: openmarket-sweep-mss · 04 · Engine ต่อ TF ใหญ่ (รวมแท่งจากกราฟ · ใช้แท่งที่ปิดแล้วเท่านั้น) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sweep-mss/main/sweep-mss-main.ts (บรรทัด 205–506) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–03 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Engine ต่อ TF ใหญ่ (รวมแท่งจากกราฟ · ใช้แท่งที่ปิดแล้วเท่านั้น) ─────────
class Eng {
  on: bool = false; k: i32 = 0; code: i32 = 60; P: f64 = 3600.0; key: f64 = NaN;
  co: f64 = NaN; ch: f64 = NaN; cl: f64 = NaN; cc: f64 = NaN; ct: f64 = NaN; cht: f64 = NaN; clt: f64 = NaN;
  H: Ring = new Ring(RN); L: Ring = new Ring(RN); C: Ring = new Ring(RN); T: Ring = new Ring(RN); HT: Ring = new Ring(RN); LT: Ring = new Ring(RN);
  n: i32 = 0; atr: f64 = NaN; atrN: i32 = 0; atrS: f64 = 0.0;
  // liquidity
  hP: StaticArray<f64> = new StaticArray<f64>(100); hB: StaticArray<i32> = new StaticArray<i32>(100); hX: StaticArray<f64> = new StaticArray<f64>(100); hT0: StaticArray<f64> = new StaticArray<f64>(100); hN: i32 = 0;
  lP: StaticArray<f64> = new StaticArray<f64>(100); lB: StaticArray<i32> = new StaticArray<i32>(100); lX: StaticArray<f64> = new StaticArray<f64>(100); lT0: StaticArray<f64> = new StaticArray<f64>(100); lN: i32 = 0;
  // setup ▲ (u) / ▼ (d)
  uSt: i32 = 0; uWick: f64 = NaN; uSBar: i32 = 0; uMss: f64 = NaN; uMX: f64 = NaN; uIsw: bool = false;
  dSt: i32 = 0; dWick: f64 = NaN; dSBar: i32 = 0; dMss: f64 = NaN; dMX: f64 = NaN; dIsw: bool = false;
  // ภาพบนกราฟของแต่ละฝั่ง
  uSw: i32 = -1; dSw: i32 = -1; uSwP: f64 = NaN; dSwP: f64 = NaN; uMP: f64 = NaN; dMP: f64 = NaN; uPend: bool = false; dPend: bool = false;
  // สถานะล่าสุด (Dashboard)
  stCode: i32 = 0; stBull: bool = true; stLv: f64 = NaN; stT: f64 = NaN;
  setup(k: i32, code: i32): void { this.on = true; this.k = k; this.code = code; this.P = f64(code) * 60.0; }
  feed(t: f64, o: f64, h: f64, l: f64, c: f64): void {
    if (!this.on) return;
    const kk = Math.floor((t + nyOff + 21600.0) / this.P);
    if (kk != this.key) {
      if (!isNaN(this.key)) this.close(t);
      this.key = kk; this.co = o; this.ch = h; this.cl = l; this.ct = t; this.cht = t; this.clt = t;
    } else {
      if (h > this.ch) { this.ch = h; this.cht = t; }
      if (l < this.cl) { this.cl = l; this.clt = t; }
    }
    this.cc = c;
  }
  close(tNow: f64): void {
    const pcl = this.C.ago(0);
    this.H.push(this.ch); this.L.push(this.cl); this.C.push(this.cc); this.T.push(this.ct); this.HT.push(this.cht); this.LT.push(this.clt);
    const tr = isNaN(pcl) ? this.ch - this.cl : Math.max(this.ch - this.cl, Math.max(Math.abs(this.ch - pcl), Math.abs(this.cl - pcl)));
    if (this.atrN < 14) { this.atrS += tr; this.atrN++; this.atr = this.atrS / f64(this.atrN); }
    else this.atr = (this.atr * 13.0 + tr) / 14.0;
    this.n++;
    this.step(tNow);
  }
  step(tNow: f64): void {
    const h = this.ch; const l = this.cl; const c = this.cc; const now = this.n - 1;
    const len = pivLen;
    // swing (pivot len · len) ของแท่งที่ปิด len แท่งก่อน
    if (this.H.cnt >= 2 * len + 1) {
      const vh = this.H.ago(len); const vl = this.L.ago(len);
      let isH = true; let isL = true;
      for (let j: i32 = 0; j <= 2 * len; j++) {
        if (j == len) continue;
        const hj = this.H.ago(j); const lj = this.L.ago(j);
        if (j < len ? hj >= vh : hj > vh) isH = false;
        if (j < len ? lj <= vl : lj < vl) isL = false;
      }
      if (isH) this.addH(vh, now - len, this.HT.ago(len), this.T.ago(len));
      if (isL) this.addL(vl, now - len, this.LT.ago(len), this.T.ago(len));
    }
    let uOk = false; let uFail = false; let uOkM: f64 = NaN; let uOkX: f64 = NaN; let uOkI = false;
    let dOk = false; let dFail = false; let dOkM: f64 = NaN; let dOkX: f64 = NaN; let dOkI = false;
    // ── เดิน setup เดิม
    if (this.uSt == 1 && now > this.uSBar) {
      if (l < this.uWick) { this.uSt = 0; uFail = true; }
      else if (c > this.uMss) { this.uSt = 0; uOk = true; uOkM = this.uMss; uOkX = this.uMX; uOkI = this.uIsw; }
      else { if (h > this.uMss) this.uIsw = true; if (now - this.uSBar > mssWin) { this.uSt = 0; uFail = true; } }
    }
    if (this.dSt == 1 && now > this.dSBar) {
      if (h > this.dWick) { this.dSt = 0; dFail = true; }
      else if (c < this.dMss) { this.dSt = 0; dOk = true; dOkM = this.dMss; dOkX = this.dMX; dOkI = this.dIsw; }
      else { if (l < this.dMss) this.dIsw = true; if (now - this.dSBar > mssWin) { this.dSt = 0; dFail = true; } }
    }
    // ── หา Sweep ใหม่ (v3: ไส้ต้องลึก sw_min..sw_max ATR)
    const a = isNaN(this.atr) ? h - l : this.atr;
    let uP: f64 = NaN; let uT: f64 = NaN; let uX: f64 = NaN;
    for (let i: i32 = this.lN - 1; i >= 0; i--) {
      const p = this.lP[i];
      if (now - this.lB[i] > liqAge) { this.rmL(i); continue; }
      if (l < p) {
        const dp = p - l;
        if (c > p && now - this.lB[i] >= gapN && dp >= swMin * a && (swMax <= 0.0 || dp <= swMax * a) && (isNaN(uP) || p < uP)) { uP = p; uT = this.lT0[i]; uX = this.lX[i]; }
        this.rmL(i);
      }
    }
    let dP: f64 = NaN; let dT: f64 = NaN; let dX: f64 = NaN;
    for (let i: i32 = this.hN - 1; i >= 0; i--) {
      const p = this.hP[i];
      if (now - this.hB[i] > liqAge) { this.rmH(i); continue; }
      if (h > p) {
        const dp = h - p;
        if (c < p && now - this.hB[i] >= gapN && dp >= swMin * a && (swMax <= 0.0 || dp <= swMax * a) && (isNaN(dP) || p > dP)) { dP = p; dT = this.hT0[i]; dX = this.hX[i]; }
        this.rmH(i);
      }
    }
    // ── ผลของ setup เดิม → วาด
    if (uFail) this.onFail(true);
    if (dFail) this.onFail(false);
    if (uOk) this.onOk(true, uOkM, uOkX, uOkI, tNow);
    if (dOk) this.onOk(false, dOkM, dOkX, dOkI, tNow);
    // ── Sweep ใหม่ → ระดับ MSS = สุดขั้วของขาที่ส่งราคาไป sweep (ตั้งแต่ swing ถึงแท่งก่อน sweep)
    if (!isNaN(uP)) {
      let m: f64 = NaN; let mx: f64 = NaN;
      for (let j: i32 = 1; j < 300; j++) { const tj = this.T.ago(j); if (isNaN(tj) || tj < uT) break; const hj = this.H.ago(j); if (isNaN(m) || hj > m) { m = hj; mx = this.HT.ago(j); } }
      if (!isNaN(m)) {
        if (this.uSt == 1) this.onFail(true);
        this.uSt = 1; this.uWick = l; this.uSBar = now; this.uMss = m; this.uMX = mx; this.uIsw = false;
        this.onSweep(true, uP, uX, this.clt, l, m, mx, tNow);
      }
    }
    if (!isNaN(dP)) {
      let m: f64 = NaN; let mx: f64 = NaN;
      for (let j: i32 = 1; j < 300; j++) { const tj = this.T.ago(j); if (isNaN(tj) || tj < dT) break; const lj = this.L.ago(j); if (isNaN(m) || lj < m) { m = lj; mx = this.LT.ago(j); } }
      if (!isNaN(m)) {
        if (this.dSt == 1) this.onFail(false);
        this.dSt = 1; this.dWick = h; this.dSBar = now; this.dMss = m; this.dMX = mx; this.dIsw = false;
        this.onSweep(false, dP, dX, this.cht, h, m, mx, tNow);
      }
    }
    // ไส้ทะลุระดับ MSS แต่ยังไม่ปิดผ่าน
    if (this.uSt == 1 && this.uIsw && this.stBull && this.stCode == 1) this.stCode = 2;
    if (this.dSt == 1 && this.dIsw && !this.stBull && this.stCode == 1) this.stCode = 2;
  }
  addH(p: f64, b: i32, x: f64, t0: f64): void {
    if (this.hN >= 100) this.rmH(0);
    this.hP[this.hN] = p; this.hB[this.hN] = b; this.hX[this.hN] = x; this.hT0[this.hN] = t0; this.hN++;
  }
  addL(p: f64, b: i32, x: f64, t0: f64): void {
    if (this.lN >= 100) this.rmL(0);
    this.lP[this.lN] = p; this.lB[this.lN] = b; this.lX[this.lN] = x; this.lT0[this.lN] = t0; this.lN++;
  }
  rmH(i: i32): void { for (let j: i32 = i; j < this.hN - 1; j++) { this.hP[j] = this.hP[j + 1]; this.hB[j] = this.hB[j + 1]; this.hX[j] = this.hX[j + 1]; this.hT0[j] = this.hT0[j + 1]; } if (this.hN > 0) this.hN--; }
  rmL(i: i32): void { for (let j: i32 = i; j < this.lN - 1; j++) { this.lP[j] = this.lP[j + 1]; this.lB[j] = this.lB[j + 1]; this.lX[j] = this.lX[j + 1]; this.lT0[j] = this.lT0[j + 1]; } if (this.lN > 0) this.lN--; }
  setSt(code: i32, bull: bool, lv: f64, t: f64): void { this.stCode = code; this.stBull = bull; this.stLv = lv; this.stT = t; }
  onFail(bull: bool): void {
    const pi = this.k * 2 + (bull ? 0 : 1);
    if (bull ? this.uPend : this.dPend) { pnL[pi].delete(); if (bull) this.uPend = false; else this.dPend = false; }
    const i = bull ? this.uSw : this.dSw;
    if (i >= 0 && swLive[i]) {
      if (showFail) { swFail[i] = true; swL[i].color(alpha(cWait, 0.3)); swText(i); swB[i].text(str_tag_sb).color(alpha(cWait, 0.4)); }
      else { swTf[i] = swTf[i] & ~(1 << this.k); if (swTf[i] == 0) { swL[i].delete(); swB[i].delete(); swLive[i] = false; } else { swText(i); swB[i].text(str_tag_sb); } }
    }
    if (bull) this.uSw = -1; else this.dSw = -1;
    if ((this.stCode == 1 || this.stCode == 2) && this.stBull == bull) this.stCode = 5;
  }
  onOk(bull: bool, m: f64, x: f64, isw: bool, tNow: f64): void {
    const pi = this.k * 2 + (bull ? 0 : 1);
    if (bull ? this.uPend : this.dPend) { pnL[pi].delete(); if (bull) this.uPend = false; else this.dPend = false; }
    const col = bull ? cBull : cBear;
    const i = bull ? this.uSw : this.dSw;
    if (i >= 0 && swLive[i]) { swL[i].color(alpha(col, 0.7)); swB[i].color(alpha(col, 0.9)); }
    if (bull) this.uSw = -1; else this.dSw = -1;
    const tol = mrgK * (isNaN(atrC) ? 0.0 : atrC);
    let merged = false;
    for (let q: i32 = 1; q <= 40; q++) {
      const j = (msHead - q + N_MS * 2) % N_MS;
      if (msLive[j] && msUp[j] == bull && Math.abs(msP[j] - m) <= tol && bi - msBar[j] <= 500) {
        msTf[j] = msTf[j] | (1 << this.k); msText(j); msB[j].text(str_tag_sb); merged = true; break;
      }
    }
    if (!merged) {
      const j = msHead; msHead = (msHead + 1) % N_MS;
      if (msLive[j]) { msL[j].delete(); msB[j].delete(); }
      msP[j] = m; msT[j] = this.cht; msUp[j] = bull; msTf[j] = 1 << this.k; msBar[j] = bi;
      const bx = bull ? this.cht : this.clt;
      msL[j].set(x, m, bx, m).color(col).width(this.k == 0 ? 2 : 3).style(LineStyle.Solid);
      msText(j);
      msB[j].set(bx, m).text(str_tag_sb).color(col).size(txtSz).align(ALIGN_LEFT).valign(VALIGN_MIDDLE);
      msLive[j] = true;
    }
    this.setSt(isw ? 4 : 3, bull, m, tNow);
    if (bull) evMsU = true; else evMsD = true;
  }
  onSweep(bull: bool, p: f64, swX: f64, wkX: f64, wick: f64, m: f64, mx: f64, tNow: f64): void {
    const tol = mrgK * (isNaN(atrC) ? 0.0 : atrC);
    // swing เดียวกันถูกกวาดใน TF อื่นแล้ว → ต่อชื่อ TF ในป้ายเดิม
    let host: i32 = -1;
    for (let q: i32 = 1; q <= 30; q++) {
      const j = (swHead - q + N_SW * 2) % N_SW;
      if (swLive[j] && !swFail[j] && swUp[j] == bull && Math.abs(swP[j] - p) <= tol) { host = j; break; }
    }
    if (host >= 0) {
      swTf[host] = swTf[host] | (1 << this.k); swText(host); swB[host].text(str_tag_sb);
      if (bull) this.uSw = host; else this.dSw = host;
    } else {
      const j = swHead; swHead = (swHead + 1) % N_SW;
      if (swLive[j]) { swL[j].delete(); swB[j].delete(); }
      swP[j] = p; swT2[j] = wkX; swUp[j] = bull; swW[j] = wick; swTf[j] = 1 << this.k; swFail[j] = false;
      swL[j].set(swX, p, wkX, p).color(cWait).width(this.k == 0 ? 1 : 2).style(LineStyle.Solid);
      swText(j);
      swB[j].set(wkX, wick).text(str_tag_sb).color(cWait).size(txtSz).align(ALIGN_DEFAULT).valign(bull ? VALIGN_TOP : VALIGN_BOTTOM);
      swLive[j] = true;
      if (bull) this.uSw = j; else this.dSw = j;
    }
    // เส้นประระดับ MSS ระหว่างรอ (ถ้า TF อื่นรอระดับเดียวกันอยู่แล้ว ไม่วาดซ้ำ)
    if (showPend && !samePend(this.k, bull, m, tol)) {
      const pi = this.k * 2 + (bull ? 0 : 1);
      pnL[pi].set(mx, m, tNow, m).color(alpha(bull ? cBull : cBear, 0.6)).width(1).style(LineStyle.Dashed);
      if (bull) { this.uPend = true; this.uMP = m; } else { this.dPend = true; this.dMP = m; }
    }
    if (bull) this.uSwP = p; else this.dSwP = p;
    this.setSt(1, bull, m, tNow);
    if (bull) evSwU = true; else evSwD = true;
  }
  extendPend(t: f64): void {
    if (this.uPend) pnL[this.k * 2].setXy2(t, this.uMP);
    if (this.dPend) pnL[this.k * 2 + 1].setXy2(t, this.dMP);
  }
}
const E = [new Eng(), new Eng(), new Eng()];
function samePend(k: i32, bull: bool, m: f64, tol: f64): bool {
  for (let q: i32 = 0; q < 3; q++) {
    if (q == k) continue;
    const e = E[q];
    if (bull && e.uPend && Math.abs(e.uMP - m) <= tol) return true;
    if (!bull && e.dPend && Math.abs(e.dMP - m) <= tol) return true;
  }
  return false;
}
function codeOf(v: f64, pfx: i32): i32 {
  const i = i32(v);
  if (pfx == 1) return i == i32(pc_tf1_m15) ? 15 : i == i32(pc_tf1_m30) ? 30 : i == i32(pc_tf1_h1) ? 60 : i == i32(pc_tf1_h4) ? 240 : 1440;
  if (pfx == 2) return i == i32(pc_tf2_m15) ? 15 : i == i32(pc_tf2_m30) ? 30 : i == i32(pc_tf2_h1) ? 60 : i == i32(pc_tf2_h4) ? 240 : 1440;
  return i == i32(pc_tf3_m15) ? 15 : i == i32(pc_tf3_m30) ? 30 : i == i32(pc_tf3_h1) ? 60 : i == i32(pc_tf3_h4) ? 240 : 1440;
}
let uOn = new StaticArray<bool>(3);
let configured = false;

function onStart(): void {
  uOn[0] = pb_u1(); uOn[1] = pb_u2(); uOn[2] = pb_u3();
  tfCode[0] = codeOf(p_tf1(), 1); tfCode[1] = codeOf(p_tf2(), 2); tfCode[2] = codeOf(p_tf3(), 3);
  pivLen = i32(p_piv_len()); liqAge = i32(p_liq_age()); gapN = i32(p_gap()); mssWin = i32(p_mss_win());
  swMin = p_sw_min(); swMax = p_sw_max(); mrgK = p_mrg_k();
  showPend = pb_show_pend(); showFail = pb_show_fail(); keepS = f64(p_keep_h()) * 3600.0;
  txtSz = i32(p_txt_size());
  showDash = pb_show_dash();
  dashPos = i32(p_dash_pos());   // ลำดับเดียวกับ positions ของตาราง
  cBull = fromPacked(p_c_bull()); cBear = fromPacked(p_c_bear()); cWait = fromPacked(p_c_wait());
}
function configure(): void {
  configured = true;
  for (let k: i32 = 0; k < 3; k++) if (uOn[k] && f64(tfCode[k]) * 60.0 > chSec) E[k].setup(k, tfCode[k]);
}
function prune(t: f64): void {
  if (keepS <= 0.0) return;
  const lim = t - keepS;
  for (let i: i32 = 0; i < N_SW; i++) if (swLive[i] && swT2[i] < lim) { swL[i].delete(); swB[i].delete(); swLive[i] = false; }
  for (let i: i32 = 0; i < N_MS; i++) if (msLive[i] && msT[i] < lim) { msL[i].delete(); msB[i].delete(); msLive[i] = false; }
}
function row(k: i32): void {
  const e = E[k];
  sb_clear(); tfName(tfCode[k]); sbFit();
  if (k == 0) str_a0_sb(); else if (k == 1) str_b0_sb(); else str_c0_sb();
  sb_clear();
  let col: f64 = 0.0;
  if (!e.on) sb_text(uOn[k] ? "ต้องใหญ่กว่ากราฟ" : "ปิด");
  else if (e.stCode == 0) sb_text("—");
  else {
    sb_text(e.stBull ? "▲ " : "▼ ");
    const s = e.stCode;
    sb_text(s == 1 ? "Sweep · รอ MSS" : s == 2 ? "ไส้ทะลุ · รอปิดด้วยเนื้อ" : s == 3 ? "MSS ✓" : s == 4 ? "MSS ✓ หลัง sweep" : "ไม่เกิด MSS");
    col = s == 1 || s == 2 ? 1.0 : s == 5 ? 0.0 : (e.stBull ? 2.0 : 3.0);
  }
  sbFit();
  if (k == 0) str_a1_sb(); else if (k == 1) str_b1_sb(); else str_c1_sb();
  sb_clear(); if (e.on && e.stCode != 0 && !isNaN(e.stLv)) sb_f64(e.stLv, 2); sbFit();
  if (k == 0) str_a2_sb(); else if (k == 1) str_b2_sb(); else str_c2_sb();
  sb_clear(); if (e.on && e.stCode != 0) sb_time(e.stT, "dd/MM HH:mm", 25200); sbFit();
  if (k == 0) str_a3_sb(); else if (k == 1) str_b3_sb(); else str_c3_sb();
  if (k == 0) out_ca(col); else if (k == 1) out_cb(col); else out_cc(col);
}

function onBar(): void {
  const t = bar.time();
  const o = bar.open();
  const h = bar.high();
  const l = bar.low();
  const c = bar.close();
  if (isNaN(t) || isNaN(c)) return;
  evSwU = false; evSwD = false; evMsU = false; evMsD = false;
  ny.update(t);
  nyOff = f64(ny.offsetSec());
  if (!isNaN(prevT) && t > prevT && (chSec == 0.0 || t - prevT < chSec)) chSec = t - prevT;
  prevT = t;
  bi++;
  // ATR 14 ของกราฟ (ใช้รวมเส้นที่ซ้อนกัน)
  const tr = isNaN(pc) ? h - l : Math.max(h - l, Math.max(Math.abs(h - pc), Math.abs(l - pc)));
  if (atrN < 14) { atrS += tr; atrN++; atrC = atrS / f64(atrN); } else atrC = (atrC * 13.0 + tr) / 14.0;
  pc = c;
  if (!configured && bi >= 3 && chSec > 0.0) configure();
  // แท่ง TF ใหญ่ปิด → คำนวณตอนแท่งแรกของแท่ง TF ใหม่ (ไม่ repaint) · ไม่คำนวณบนแท่งที่กำลังเดิน
  if (configured && !bar.isLast()) {
    for (let k: i32 = 2; k >= 0; k--) E[k].feed(t, o, h, l, c);
  }
  if (configured) for (let k: i32 = 0; k < 3; k++) E[k].extendPend(t);
  prune(t);
  out_sw_bull(evSwU ? 1.0 : 0.0);
  out_sw_bear(evSwD ? 1.0 : 0.0);
  out_mss_bull(evMsU ? 1.0 : 0.0);
  out_mss_bear(evMsD ? 1.0 : 0.0);
  out_dash_pos_i(f64(dashPos));
  out_dash_rows(showDash ? 4.0 : 0.0);
  if (showDash && bar.isLast()) {
    str_h0("TF"); str_h1("สถานะล่าสุด"); str_h2("ระดับ"); str_h3("เวลา (ไทย)");
    row(0); row(1); row(2);
  }
}
