// ═══ MODULE PART: openmarket-msnr-ob-day · 27 · SMT ของ TF ใหญ่ (แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น = ไม่ repaint) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts (บรรทัด 3138–3234) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–26 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// SMT ของ TF ใหญ่ (แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น = ไม่ repaint)
// ════════════════════════════════════════════════════════════════
// ทอง LL + เงิน HL = Bullish · ทอง HH + เงิน LH = Bearish → วาดเส้นบนกราฟเล็ก
function smtTF(s: i32, a: Agg, roleOn: bool): void {
  if (!(roleOn && a.code * 60 > chSec)) return;
  if (!a.justClosed && stSync[s]) return;
  const first = !stSync[s];
  stSync[s] = true;
  const ms = a.P;
  if (!isNaN(a.sGl) && (first || a.newPivL)) {
    const tL = exactT(a.sGlt, ms, true, a.sGl);
    if (!first && a.smtBullNew) {
      stUb[s] = bi;
      if (showSMT && inHsWin && !isNaN(stGl[s])) hsMark(stGlt[s], stGl[s], tL, a.sGl, s, true);
    }
    stGl[s] = a.sGl;
    stGlt[s] = tL;
    stXl[s] = a.sXl;
    stRgl[s] = NaN;
    stRxl[s] = NaN;
  }
  if (!isNaN(a.sGh) && (first || a.newPivH)) {
    const tH = exactT(a.sGht, ms, false, a.sGh);
    if (!first && a.smtBearNew) {
      stDb[s] = bi;
      if (showSMT && inHsWin && !isNaN(stGh[s])) hsMark(stGht[s], stGh[s], tH, a.sGh, s, false);
    }
    stGh[s] = a.sGh;
    stGht[s] = tH;
    stXh[s] = a.sXh;
    stRgh[s] = NaN;
    stRxh[s] = NaN;
  }
}
// SMT ของ TF ใหญ่ยังสด (เกิดไม่เกิน SMT_LIVE แท่งของ TF นั้น) · 1 / -1 / 0 (ล่าสุดชนะ)
function smtAct(s: i32, a: Agg): i32 {
  const w = i32(Math.round(f64(SMT_LIVE) * f64(a.code * 60) / f64(imax(chSec, 1))));
  const ok = a.on && useSMT && a.code * 60 > chSec;
  const u = ok && bi - stUb[s] <= w;
  const d = ok && bi - stDb[s] <= w;
  return u && d ? (stUb[s] >= stDb[s] ? 1 : -1) : u ? 1 : d ? -1 : 0;
}
// SMT เรียลไทม์ ณ ตอนนี้ของ TF ใหญ่ (ใช้นับแต้มตอน Sweep) · 1 / -1 / 0
function smtNow(s: i32, a: Agg, l: f64, h: f64, xl0: f64, xh0: f64): i32 {
  if (!(a.on && useSMT && smtRT && a.code * 60 > chSec)) return 0;
  const gl = nmin(stRgl[s], l);
  const gh = nmax(stRgh[s], h);
  const xl = nmin(stRxl[s], xl0);
  const xh = nmax(stRxh[s], xh0);
  if (!isNaN(stGl[s]) && !isNaN(stXl[s]) && !isNaN(xl) && gl < stGl[s] && xl > stXl[s]) return 1;
  if (!isNaN(stGh[s]) && !isNaN(stXh[s]) && !isNaN(xh) && gh > stGh[s] && xh < stXh[s]) return -1;
  return 0;
}
// SMT เรียลไทม์: ทองทะลุ swing ล่าสุดที่ยืนยันแล้ว แต่เงินยังไม่ทะลุ swing เดียวกัน → เส้นจาง อัปเดตตามราคา
function smtLive(s: i32, ok: bool, rL: f64, rLT: f64, rXL: f64, rH: f64, rHT: f64, rXH: f64, htf: bool, t: f64, h: f64, l: f64, xh0: f64, xl0: f64): void {
  let u = false;
  let d = false;
  if (ok) {
    if (isNaN(stRgl[s]) || l < stRgl[s]) { stRgl[s] = l; stRglt[s] = t; }
    if (!isNaN(xl0)) stRxl[s] = nmin(stRxl[s], xl0);
    if (isNaN(stRgh[s]) || h > stRgh[s]) { stRgh[s] = h; stRght[s] = t; }
    if (!isNaN(xh0)) stRxh[s] = nmax(stRxh[s], xh0);
    u = !isNaN(rL) && !isNaN(rXL) && !isNaN(stRxl[s]) && stRgl[s] < rL && stRxl[s] > rXL;
    d = !isNaN(rH) && !isNaN(rXH) && !isNaN(stRxh[s]) && stRgh[s] > rH && stRxh[s] < rXH;
  }
  stLU[s] = u;
  stLD[s] = d;
  // เส้นวาดเฉพาะแท่งล่าสุด (ไม่กินจำนวนเส้นในประวัติ)
  if (!isLastBar) return;
  const c = alpha(cSMT, 0.5);
  const iu = s * 2;
  const id = s * 2 + 1;
  if (u && smtRT && showSMT && !isNaN(rLT)) {
    if (smLnLive[iu]) smLn[iu].delete();
    smLn[iu].set(rLT, rL, stRglt[s], stRgl[s]).color(c).width(lw);
    lnStyle(smLn[iu], htf ? 1 : 2);
    smLnLive[iu] = true;
  } else if (smLnLive[iu]) { smLn[iu].delete(); smLnLive[iu] = false; }
  if (d && smtRT && showSMT && !isNaN(rHT)) {
    if (smLnLive[id]) smLn[id].delete();
    smLn[id].set(rHT, rH, stRght[s], stRgh[s]).color(c).width(lw);
    lnStyle(smLn[id], htf ? 1 : 2);
    smLnLive[id] = true;
  } else if (smLnLive[id]) { smLn[id].delete(); smLnLive[id] = false; }
}

// Flip ที่รอสร้าง (ข้อมูลของจุดเข้าเดิม)
const fqD = new StaticArray<i32>(EN_CAP);
const fqEp = new StaticArray<f64>(EN_CAP);
const fqBar = new StaticArray<i32>(EN_CAP);
const fqWeak = new StaticArray<bool>(EN_CAP);
const fqSc = new StaticArray<i32>(EN_CAP);
const fqMx = new StaticArray<i32>(EN_CAP);
let fqN: i32 = 0;
let flipSig: i32 = 0;

