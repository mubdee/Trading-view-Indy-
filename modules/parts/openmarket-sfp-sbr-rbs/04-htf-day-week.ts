// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 04 · HTF / day / week (สร้างจากแท่งกราฟ) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 333–375) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–03 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── HTF / day / week (สร้างจากแท่งกราฟ) ─────────
let hKey: f64 = NaN;
let hCur: f64 = NaN; let hHiC: f64 = NaN; let hLoC: f64 = NaN;
let hClose: f64 = NaN; let hEma: f64 = NaN; let hEmaN: i32 = 0; let hH1: f64 = NaN; let hL1: f64 = NaN;
const hHr = new Ring(210);
const hLr = new Ring(210);
let newHtf = false;
let dKey: f64 = NaN; let dHi: f64 = NaN; let dLo: f64 = NaN; let pdh: f64 = NaN; let pdl: f64 = NaN; let newDay = false;
let wKey: f64 = NaN; let wHi: f64 = NaN; let wLo: f64 = NaN; let pwh: f64 = NaN; let pwl: f64 = NaN; let newWk = false;
function htfFeed(t: f64, h: f64, l: f64, c: f64): void {
  const P = f64(htfCode) * 60.0;
  const k = Math.floor((t + nyOff + 21600.0) / P);
  newHtf = false;
  if (k != hKey) {
    if (!isNaN(hKey)) {
      hClose = hCur; hH1 = hHiC; hL1 = hLoC; hHr.push(hHiC); hLr.push(hLoC);
      const a = 2.0 / f64(htfEma + 1);
      hEma = hEmaN == 0 ? hCur : hEma + a * (hCur - hEma); hEmaN++;
      newHtf = true;
    }
    hKey = k; hHiC = h; hLoC = l;
  } else { if (h > hHiC) hHiC = h; if (l < hLoC) hLoC = l; }
  hCur = c;
  // วัน (17:00 NY) · สัปดาห์ (อาทิตย์ 17:00 NY)
  const sd = t + nyOff + 25200.0;
  const dk = Math.floor(sd / 86400.0);
  newDay = false; newWk = false;
  if (dk != dKey) {
    if (!isNaN(dKey)) { pdh = dHi; pdl = dLo; newDay = true; }
    dKey = dk; dHi = h; dLo = l;
  } else { if (h > dHi) dHi = h; if (l < dLo) dLo = l; }
  const wk = Math.floor((dk + 3.0) / 7.0);   // วันที่ 0 (1970-01-01) = พฤหัส → สัปดาห์เริ่มจันทร์ (วันเทรดจันทร์เริ่มอาทิตย์ 17:00)
  if (wk != wKey) {
    if (!isNaN(wKey)) { pwh = wHi; pwl = wLo; newWk = true; }
    wKey = wk; wHi = h; wLo = l;
  } else { if (h > wHi) wHi = h; if (l < wLo) wLo = l; }
}
function pdMid(): f64 {
  let hi: f64 = NaN; let lo: f64 = NaN;
  for (let k: i32 = 0; k < pdLen; k++) { const a = hHr.ago(k); const b = hLr.ago(k); if (isNaN(a)) break; hi = isNaN(hi) ? a : Math.max(hi, a); lo = isNaN(lo) ? b : Math.min(lo, b); }
  return isNaN(hi) ? NaN : (hi + lo) / 2.0;
}

