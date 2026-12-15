// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 03 · Liquidity levels (tag: 0 Swing · 1 EQ · 2 PD · 3 PW · 4 HTF · 5 Asia) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 289–332) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–02 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Liquidity levels (tag: 0 Swing · 1 EQ · 2 PD · 3 PW · 4 HTF · 5 Asia) ─────────
const LV_CAP: i32 = 40;
const hiP = new StaticArray<f64>(LV_CAP);
const hiB = new StaticArray<i32>(LV_CAP);
const hiG = new StaticArray<i32>(LV_CAP);
let hiN: i32 = 0;
const loP = new StaticArray<f64>(LV_CAP);
const loB = new StaticArray<i32>(LV_CAP);
const loG = new StaticArray<i32>(LV_CAP);
let loN: i32 = 0;
function lvPush(hi: bool, p: f64, b: i32, g: i32): void {
  if (hi) {
    if (hiN >= maxLv) lvRm(true, 0);
    hiP[hiN] = p; hiB[hiN] = b; hiG[hiN] = g; hiN++;
  } else {
    if (loN >= maxLv) lvRm(false, 0);
    loP[loN] = p; loB[loN] = b; loG[loN] = g; loN++;
  }
}
function lvRm(hi: bool, i: i32): void {
  if (hi) { for (let j: i32 = i; j < hiN - 1; j++) { hiP[j] = hiP[j + 1]; hiB[j] = hiB[j + 1]; hiG[j] = hiG[j + 1]; } if (hiN > 0) hiN--; }
  else { for (let j: i32 = i; j < loN - 1; j++) { loP[j] = loP[j + 1]; loB[j] = loB[j + 1]; loG[j] = loG[j + 1]; } if (loN > 0) loN--; }
}
function sbTag(g: i32, hi: bool): void {
  if (g == 0) sb_text(hi ? "Swing H" : "Swing L");
  else if (g == 1) sb_text(hi ? "EQH" : "EQL");
  else if (g == 2) sb_text(hi ? "PDH" : "PDL");
  else if (g == 3) sb_text(hi ? "PWH" : "PWL");
  else if (g == 4) sb_text(hi ? "HTF H" : "HTF L");
  else sb_text(hi ? "Asia H" : "Asia L");
}
// internal swings (MSS · TP iH/iL)
const IN_CAP: i32 = 30;
const ihP = new StaticArray<f64>(IN_CAP);
const ihB = new StaticArray<i32>(IN_CAP);
let ihN: i32 = 0;
const ilP = new StaticArray<f64>(IN_CAP);
const ilB = new StaticArray<i32>(IN_CAP);
let ilN: i32 = 0;
function inPush(hi: bool, p: f64, b: i32): void {
  if (hi) { if (ihN >= IN_CAP) { for (let j: i32 = 0; j < ihN - 1; j++) { ihP[j] = ihP[j + 1]; ihB[j] = ihB[j + 1]; } ihN--; } ihP[ihN] = p; ihB[ihN] = b; ihN++; }
  else { if (ilN >= IN_CAP) { for (let j: i32 = 0; j < ilN - 1; j++) { ilP[j] = ilP[j + 1]; ilB[j] = ilB[j + 1]; } ilN--; } ilP[ilN] = p; ilB[ilN] = b; ilN++; }
}

