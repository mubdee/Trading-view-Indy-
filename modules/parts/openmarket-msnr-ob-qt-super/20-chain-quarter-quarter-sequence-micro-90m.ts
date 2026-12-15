// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 20 · ⛓ CHAIN: Quarter บรรจบกัน (Quarter Sequence) · ระดับ Micro · 90m · วัน · สัปดาห์ · เดือน ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 1877–1959) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–19 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// ⛓ CHAIN: Quarter บรรจบกัน (Quarter Sequence) · ระดับ Micro · 90m · วัน · สัปดาห์ · เดือน
// ════════════════════════════════════════════════════════════════
// Quarter สัปดาห์จากวันในสัปดาห์ของวันเทรด: จ. 0 · อ. 1 · พ. 2 · พฤ. 3 · อื่น ๆ -1
function wkQOf(wd: i32): i32 {
  return wd >= 1 && wd <= 4 ? wd - 1 : -1;
}
// Quarter เดือน: สัปดาห์ที่ 1-4 นับจากวันจันทร์แรก (0-3) · ก่อนจันทร์แรก / สัปดาห์ที่ 5 = -1
function moQOf(wd: i32, dom: i32): i32 {
  const w1 = ((wd - (dom - 1)) % 7 + 7) % 7; // วันในสัปดาห์ของวันที่ 1 (0 = อาทิตย์)
  const fm = 1 + (8 - w1) % 7;               // วันที่ของจันทร์แรก
  if (dom < fm) return -1;
  const k = (dom - fm) / 7;
  return k > 3 ? -1 : k;
}
function chLink(a: i32, b: i32): bool {
  return a == b || (chBrg && ((a == 0 && b == 3) || (a == 3 && b == 0)));
}
// chV (เล็ก → ใหญ่) → rN ความยาวที่ยาวสุด · rS ตำแหน่งเริ่ม · rP เฟส (0-3 = Q1-Q4 · 4 = Q4↔Q1)
function chainOf(): void {
  let bN: i32 = 0;
  let bS: i32 = -1;
  let cN: i32 = 0;
  let cS: i32 = -1;
  for (let i: i32 = 0; i < 5; i++) {
    const a = chV[i];
    const p = i > 0 ? chV[i - 1] : -1;
    if (a < 0) cN = 0;
    else if (cN > 0 && p >= 0 && chLink(p, a)) cN += 1;
    else { cN = 1; cS = i; }
    if (cN > bN) { bN = cN; bS = cS; }
  }
  let ph: i32 = -1;
  if (bN >= 1) {
    ph = chV[bS];
    for (let i: i32 = bS; i < bS + bN; i++) if (chV[i] != ph) ph = 4;
  }
  rN = bN;
  rS = bS;
  rP = ph;
}
// เติม chV จากวินาทีในวันเทรด (s) + Q สัปดาห์ / เดือน
function fillChain(s: i32, wq: i32, mq: i32): void {
  const pz = s >= 82800; // ไม่นับช่วงพักตลาด 17:00-18:00 NY
  chV[0] = qtUOk && !pz ? (s % 5400) / 1350 : -1;
  chV[1] = qt90Ok && !pz ? (s % 21600) / 5400 : -1;
  chV[2] = qtDayOk && !pz ? s / 21600 : -1;
  chV[3] = chW && !pz ? wq : -1;
  chV[4] = chMo && !pz ? mq : -1;
}
// ตัวเลข Chain (ใหญ่ → เล็ก) packed: 5 หลัก ฐาน 6 (0 = ไม่มีระดับ · 1 = x · 2-5 = Q1-Q4)
function chPack(): i32 {
  let v: i32 = 0;
  for (let i: i32 = 4; i >= 0; i--) v = v * 6 + (chAv[i] ? (chV[i] < 0 ? 1 : chV[i] + 2) : 0);
  return v;
}
function sbChainPk(v: i32): void {
  // ถอด packed (หลักแรก = ระดับใหญ่สุด)
  let first = true;
  let div: i32 = 1296; // 6^4
  for (let i: i32 = 0; i < 5; i++) {
    const d = (v / div) % 6;
    div = div / 6;
    if (d == 0) continue;
    if (!first) sb_text("-");
    if (d == 1) sb_text("x");
    else sb_int(i64(d - 1));
    first = false;
  }
}
// เวลาที่เหลือของ Chain (วินาที) = ระดับที่สั้นที่สุดใน Chain จบก่อน
function chRem(s: i32, st: i32, n: i32): i32 {
  let r: i32 = 604800;
  for (let i: i32 = st; i < st + n; i++) {
    const rm = i == 0 ? 1350 - s % 1350 : i == 1 ? 5400 - s % 5400 : i == 2 ? 21600 - s % 21600 : 86400 - s;
    if (rm < r) r = rm;
  }
  return r;
}
function secOfTradeDay(c: Clock): i32 {
  return (c.hour() * 3600 + c.minute() * 60 + c.second() + 21600) % 86400;
}

