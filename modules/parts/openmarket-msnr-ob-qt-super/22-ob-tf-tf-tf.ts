// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 22 · โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดจากสถานะของ TF นั้น) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 2110–2223) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–21 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// โซน OB บนกราฟ (TF กราฟ + TF ใหญ่ที่โหลดจากสถานะของ TF นั้น)
// ════════════════════════════════════════════════════════════════
function zRemove(i: i32): void {
  for (let j: i32 = i; j < zN - 1; j++) {
    zTop[j] = zTop[j + 1];
    zBot[j] = zBot[j + 1];
    zT1[j] = zT1[j + 1];
    zSup[j] = zSup[j + 1];
    zSrc[j] = zSrc[j + 1];
    zMit[j] = zMit[j + 1];
    zBorn[j] = zBorn[j + 1];
    zTouch[j] = zTouch[j + 1];
    zkUsed[j] = zkUsed[j + 1];
  }
  if (zN > 0) zN -= 1;
}
function zPush(isSup: bool, src: i32, top: f64, bot: f64, t1: f64, mit: bool): i32 {
  if (zN >= ZN_CAP) {
    // เต็ม → ลบโซน TF กราฟที่เก่าสุด (ไม่มี → ตัวแรก)
    let k: i32 = 0;
    for (let i: i32 = 0; i < zN; i++) if (zSrc[i] == 0) { k = i; break; }
    zRemove(k);
  }
  const k = zN;
  zTop[k] = top;
  zBot[k] = bot;
  zT1[k] = t1;
  zSup[k] = isSup;
  zSrc[k] = src;
  zMit[k] = mit;
  zBorn[k] = bi;
  zTouch[k] = -1;
  zkUsed[k] = true;
  zN += 1;
  return k;
}
// โซนใหม่ TF กราฟ: ทับโซนเดิม (ฝั่ง/TF เดียวกัน) → ลบโซนเดิม · เกินจำนวน/ฝั่ง → ลบเก่าสุด
function zCreate(isSup: bool, top: f64, bot: f64, t1: f64): void {
  for (let i: i32 = zN - 1; i >= 0; i--) {
    if (zSup[i] == isSup && zSrc[i] == 0 && bot <= zTop[i] && top >= zBot[i]) zRemove(i);
  }
  zPush(isSup, 0, top, bot, t1, false);
  let n: i32 = 0;
  for (let i: i32 = 0; i < zN; i++) if (zSup[i] == isSup && zSrc[i] == 0) n += 1;
  if (n > obMaxC) {
    for (let i: i32 = 0; i < zN; i++) {
      if (zSup[i] == isSup && zSrc[i] == 0) { zRemove(i); break; }
    }
  }
}
// โหลดโซน TF ใหญ่ · โซนเดิมที่ตรงกันใช้ต่อ (เก็บสถานะแตะบนกราฟ) · ไม่อยู่ในชุดใหม่ = ลบ
function zLoad(src: i32, pool: ObPool): void {
  for (let i: i32 = 0; i < zN; i++) zkUsed[i] = zSrc[i] != src;
  for (let j: i32 = 0; j < pool.n; j++) {
    const top = pool.top[j];
    const bot = pool.bot[j];
    const sup = pool.sup[j];
    let found = -1;
    for (let i: i32 = 0; i < zN; i++) {
      if (zkUsed[i] || zSrc[i] != src || zSup[i] != sup) continue;
      if (Math.abs(zTop[i] - top) <= mint && Math.abs(zBot[i] - bot) <= mint) { found = i; break; }
    }
    if (found >= 0) {
      zkUsed[found] = true;
      if (pool.mit[j]) zMit[found] = true;
    } else {
      zPush(sup, src, top, bot, pool.t[j], pool.mit[j]);
    }
  }
  for (let i: i32 = zN - 1; i >= 0; i--) if (!zkUsed[i]) zRemove(i);
}
// ทุกแท่ง: ไส้แตะครั้งแรก = Mitigated (บันทึกแท่งที่แตะ = เปิด POI) · TF กราฟ: ทะลุ = ลบ
function zUpdate(h: f64, l: f64, c: f64): void {
  for (let i: i32 = zN - 1; i >= 0; i--) {
    if (bi <= zBorn[i]) continue;
    let rm = false;
    if (zSup[i]) {
      rm = zSrc[i] == 0 && (obWickRm ? h > zTop[i] : c > zTop[i]);
      if (!rm && !zMit[i] && h >= zBot[i]) { zMit[i] = true; zTouch[i] = bi; }
    } else {
      rm = zSrc[i] == 0 && (obWickRm ? l < zBot[i] : c < zBot[i]);
      if (!rm && !zMit[i] && l <= zTop[i]) { zMit[i] = true; zTouch[i] = bi; }
    }
    if (rm) {
      if (zSup[i]) { brUT = zTop[i]; brUB = zBot[i]; } else { brDT = zTop[i]; brDB = zBot[i]; }
      zRemove(i);
    }
  }
  // Breaker หมดเมื่อปิดทะลุกลับ
  if (!isNaN(brUB) && c < brUB) { brUT = NaN; brUB = NaN; }
  if (!isNaN(brDT) && c > brDT) { brDT = NaN; brDB = NaN; }
}
// FVG → IFVG (TF กราฟ): FVG ที่ถูกปิดทะลุทั้งช่อง = กลับขั้ว
function ifvgUpdate(h: f64, l: f64, c: f64): void {
  const h2 = bH.ago(2);
  const l2 = bL.ago(2);
  if (!isNaN(h2) && l > h2) { fvBT = l; fvBB = h2; }
  if (!isNaN(l2) && h < l2) { fvST = l2; fvSB = h; }
  if (!isNaN(fvBB) && c < fvBB) { ifDT = fvBT; ifDB = fvBB; fvBT = NaN; fvBB = NaN; }
  if (!isNaN(fvST) && c > fvST) { ifUT = fvST; ifUB = fvSB; fvST = NaN; fvSB = NaN; }
  if (!isNaN(ifUB) && c < ifUB) { ifUT = NaN; ifUB = NaN; }
  if (!isNaN(ifDT) && c > ifDT) { ifDT = NaN; ifDB = NaN; }
}
// Entry ทับโซน OB ทิศเดียวกัน → tf code ของ OB (TF ใหญ่ก่อน) · -1 = ไม่ทับ
function obHitCode(d: i32, e: f64): i32 {
  if (isNaN(e)) return -1;
  let best: i32 = -1;
  for (let i: i32 = 0; i < zN; i++) {
    if (zSup[i] == (d == -1) && (!zMit[i] || zTouch[i] >= swBar) && e <= zTop[i] + tol && e >= zBot[i] - tol && (best < 0 || srcCode(zSrc[i]) > srcCode(best))) best = zSrc[i];
  }
  return best < 0 ? -1 : srcCode(best);
}

