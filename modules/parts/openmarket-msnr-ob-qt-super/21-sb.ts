// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 21 · ข้อความ (sb_* ไม่จองหน่วยความจำ) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1960–2109) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–20 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// ข้อความ (sb_* ไม่จองหน่วยความจำ)
// ════════════════════════════════════════════════════════════════
function sbPrice(v: f64): void {
  if (isNaN(v)) sb_text("—");
  else sb_f64(v, pDec);
}
function sbTfCode(code: i32): void {
  if (code >= 10080) sb_text("W");
  else if (code >= 1440) sb_text("D");
  else if (code >= 60) { sb_text("H"); sb_int(i64(code / 60)); }
  else { sb_text("M"); sb_int(i64(code)); }
}
function chartCode(): i32 { return imax(1, chSec / 60); }
function srcCode(src: i32): i32 { return src == 0 ? chartCode() : src == 1 ? tf1Code : src == 3 ? 30 : tf2Code; }
function sbTags(m: i32): void {
  let first = true;
  if ((m & T_A) != 0) { sb_text("A"); first = false; }
  if ((m & T_V) != 0) { if (!first) sb_text("·"); sb_text("V"); first = false; }
  if ((m & T_RBS) != 0) { if (!first) sb_text("·"); sb_text("RBS"); first = false; }
  if ((m & T_SBR) != 0) { if (!first) sb_text("·"); sb_text("SBR"); first = false; }
  if ((m & T_QM) != 0) { if (!first) sb_text("·"); sb_text("QM"); first = false; }
  if ((m & T_OCL) != 0) { if (!first) sb_text("·"); sb_text("OCL"); }
}
// TF ของเลเวล HTF ที่รวมแล้ว (ตัวหลักก่อน เช่น H4·H1)
function sbTfm(tfm: i32, src: i32): void {
  if (tfm == 3) {
    sbTfCode(src == 2 ? tf2Code : tf1Code);
    sb_text("·");
    sbTfCode(src == 2 ? tf1Code : tf2Code);
  } else sbTfCode(tfm == 2 ? tf2Code : tf1Code);
}
function sbLvTf(i: i32): void { sbTfm(hTfm[i], hSrc[i]); }
function sbArw(d: i32): void {
  if (d == 1) sb_text("↑");
  else if (d == -1) sb_text("↓");
  else sb_text("·");
}
function sbQ1Ch(t: i32): void {
  if (t == 1) sb_text("A");
  else if (t == 2) sb_text("X");
  else if (t == 3) sb_text("M");
  else if (t == 4) sb_text("D");
}
function sbQ1s(): void {
  if (eQ1t == 1) sb_text("Q1 ↔ สะสม");
  else if (eQ1t == 2) { sb_text("Q1 "); sbArw(eXdir); sb_text(eReX ? " กวาดแล้ววิ่งต่อ" : " วิ่งต่อ"); }
  else if (eQ1t == 3) { sb_text("Q1 "); sbArw(eXdir); sb_text(" หลอก"); }
  else if (eQ1t == 4) { sb_text("Q1 "); sbArw(eXdir); sb_text(" วิ่งแรง"); }
  else sb_text("Q1 ข้อมูลไม่พอ");
}
function sbCand(c: i32): void {
  if (c == 1) sb_text("AMDX / AAMD");
  else if (c == 2) sb_text("MDAX");
  else if (c == 3) sb_text("XAMD / XXMD / DMDX");
  else if (c == 4) sb_text("AMDX (Q2 กวาด 2 ฝั่ง · ไม่ชัด)");
  else if (c == 5) sb_text("XXMD? (Q2 ยังไม่จบ)");
  else if (c == 7) sb_text("MDAX?");
}
function sbGrade(sc: i32, mx: i32): void {
  const m = mx - sc;
  if (m <= 1) sb_text("A+");
  else if (m == 2) sb_text("A");
  else if (m == 3) sb_text("B");
  else sb_text("C");
  sb_text(" ");
  sb_int(i64(sc));
  sb_text("/");
  sb_int(i64(mx));
}
// เหตุผลที่จาง
function sbWhy(w: i32): void {
  if (w == 1) sb_text("Score ต่ำ");
  else if (w == 2) sb_text("Chain Q1 (สะสม)");
  else if (w == 3) sb_text("นอก Chain");
  else if (w == 4) sb_text("Q1 สัปดาห์ (จันทร์)");
  else if (w == 5) sb_text("วันศุกร์");
  else if (w == 6) sb_text("Q1 เดือน (สัปดาห์แรก)");
  else if (w == 7) sb_text("AMDX: Q1 Asia (สะสม)");
  else if (w == 8) sb_text("AMDX: สวนทิศ QT");
  else if (w == 9) sb_text("ADR หมด (วิ่งครบระยะเฉลี่ยวัน)");
  else if (w == 10) sb_text("Storyline H1/H4 ไม่ตรงกัน");
  else if (w == 11) sb_text("สวน Daily Open (TDO)");
}
function sbPhase(p: i32): void {
  if (p == 0) sb_text("Q1 สะสม");
  else if (p == 1) sb_text("Q2 หลอก");
  else if (p == 2) sb_text("Q3 วิ่งจริง");
  else if (p == 3) sb_text("Q4 ต่อ/กลับ");
  else if (p == 4) sb_text("Q4↔Q1 รอยต่อรอบ");
}
function sbChQs(p: i32): void {
  if (p == 4) sb_text("4↔1");
  else if (p >= 0) { sb_text("Q"); sb_int(i64(p + 1)); }
}
function sbSwTag(t: i32): void {
  if (t == 1) sb_text("EQL");
  else if (t == 2) sb_text("PDL");
  else if (t == 3) sb_text("Asia L");
  else if (t == 4) sb_text("EQH");
  else if (t == 5) sb_text("PDH");
  else if (t == 6) sb_text("Asia H");
}
// Liquidity ที่ถูกกวาด (จุดสำคัญของ CISD)
function sbLiq(k: i32): void {
  if (k == 1) sb_text("PDL");
  else if (k == 2) sb_text("Asia L");
  else if (k == 3) sb_text("EQL");
  else if (k == 4) sb_text("Swing L");
  else if (k == 5) sb_text("PDH");
  else if (k == 6) sb_text("Asia H");
  else if (k == 7) sb_text("EQH");
  else if (k == 8) sb_text("Swing H");
}
function sb2(v: i32): void {
  if (v < 10) sb_text("0");
  sb_int(i64(v));
}
// เวลาไทย (UTC+7)
function sbThai(t: f64): void { sb_time(t, "HH:mm", 25200); }
function sbThaiDT(t: f64): void { sb_time(t, "dd/MM HH:mm", 25200); }
function sbDur(sec: i32): void {
  if (sec >= 3600) {
    sb_int(i64(sec / 3600));
    sb_text(" ชม. ");
    sb_int(i64((sec % 3600) / 60));
    sb_text(" นาที");
  } else {
    sb_int(i64(Math.max(1.0, Math.ceil(f64(sec) / 60.0))));
    sb_text(" นาที");
  }
}
function sbAge(sec: f64): void {
  const hh = sec / 3600.0;
  if (hh >= 24.0) { sb_f64(hh / 24.0, 1); sb_text(" วัน"); }
  else if (hh >= 1.0) { sb_f64(hh, 1); sb_text(" ชม."); }
  else { sb_int(i64(Math.round(hh * 60.0))); sb_text(" นาที"); }
}
function sbWkName(q: i32): void {
  if (q == 0) sb_text("จันทร์");
  else if (q == 1) sb_text("อังคาร");
  else if (q == 2) sb_text("พุธ");
  else if (q == 3) sb_text("พฤหัส");
  else sb_text("ศุกร์ / นอก Q");
}
// กันข้อความยาวเกิน slot (slot ปฏิเสธ = สคริปต์หยุด)
function sbFit(): void {
  if (sb_overflowed()) { sb_clear(); sb_text("…"); }
}

