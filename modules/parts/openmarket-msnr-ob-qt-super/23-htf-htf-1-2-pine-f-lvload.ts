// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 23 · เลเวล HTF ที่รวม HTF 1 + 2 (Pine f_lvLoad) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 2224–2357) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–22 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// เลเวล HTF ที่รวม HTF 1 + 2 (Pine f_lvLoad)
// ════════════════════════════════════════════════════════════════
function lvhLoad(pool: LvPool, src: i32, mtH: f64): void {
  for (let i: i32 = 0; i < pool.n; i++) {
    const p = pool.p[i];
    const k = pool.kind[i];
    let fr = pool.fresh[i];
    if (fr) {
      for (let j: i32 = 0; j < oN; j++) {
        if (oKind[j] == k && oSrc[j] == src && Math.abs(oP[j] - p) <= mint && !oFresh[j]) { fr = false; break; }
      }
    }
    let merged = false;
    for (let j: i32 = 0; j < hN; j++) {
      if (hSrc[j] != src && hKind[j] == k && Math.abs(hP[j] - p) <= mtH) {
        hTag[j] = hTag[j] | pool.tags[i];
        hTfm[j] = hTfm[j] | src;
        merged = true;
        break;
      }
    }
    if (merged || hN >= LH_CAP) continue;
    const n = hN;
    hP[n] = p;
    hT0[n] = pool.t0[i];
    hBorn[n] = bi - 1;
    hKind[n] = k;
    hBase[n] = pool.base[i];
    hTag[n] = pool.tags[i];
    hSrc[n] = src;
    hTfm[n] = src;
    hFresh[n] = fr;
    hN += 1;
  }
}
function lvhReload(): void {
  oN = 0;
  for (let i: i32 = 0; i < hN; i++) {
    oP[oN] = hP[i];
    oKind[oN] = hKind[i];
    oSrc[oN] = hSrc[i];
    oFresh[oN] = hFresh[i];
    oN += 1;
  }
  hN = 0;
  const aa = h1On ? aT1.atr : aT2.atr;
  const mtH = Math.max((isNaN(aa) ? 0.0 : aa) * MRG_HA, mint);
  if (h2On) lvhLoad(aT2.lv, 2, mtH);
  if (h1On) lvhLoad(aT1.lv, 1, mtH);
  lvBuilt = true;
}
// true = ไส้แตะเลเวล HTF Fresh ครั้งแรก
function lvhTouch(i: i32, h: f64, l: f64): bool {
  if (!hFresh[i] || bi <= hBorn[i]) return false;
  if ((hKind[i] == -1 && h >= hP[i] - tol) || (hKind[i] == 1 && l <= hP[i] + tol)) {
    hFresh[i] = false;
    return true;
  }
  return false;
}
// TP: เลเวล HTF Fresh ฝั่งตรงข้ามที่ห่างจาก Entry อย่างน้อย md
function targetOf(d: i32, md: f64, ref: f64): f64 {
  let t: f64 = NaN;
  for (let i: i32 = 0; i < hN; i++) {
    if (!hFresh[i] || hKind[i] != -d) continue;
    const pr = hP[i];
    if (Math.abs(pr - ref) < md) continue;
    if (d == 1 && pr > ref && (isNaN(t) || pr < t)) t = pr;
    if (d == -1 && pr < ref && (isNaN(t) || pr > t)) t = pr;
  }
  return t;
}
// เลเวล TF กราฟที่ทับเลเวล HTF นี้ (✦) → tags · 0 = ไม่มี
function confOf(kind: i32, p: f64): i32 {
  const ct = Math.max(atr * confA, mint);
  for (let i: i32 = 0; i < lvL.n; i++) if (lvL.kind[i] == kind && Math.abs(lvL.p[i] - p) <= ct) return lvL.tags[i];
  return 0;
}
// Entry: RBS/SBR (body แท่ง swing ที่ระดับ MSS) หรือเลเวล MSNR Fresh ในขา MSS
let epName: i32 = -1;
let epOv = false;
function entryOf(d: i32, wick: f64, rbs: f64, zp: f64, eq: f64, close: f64): f64 {
  let best: f64 = NaN;
  let bn: i32 = -1;
  for (let i: i32 = -1; i < lvL.n; i++) {
    let p: f64 = rbs;
    let nm: i32 = -1;
    if (i >= 0) {
      if (lvL.kind[i] != d || !lvL.fresh[i]) continue;
      if ((lvL.tags[i] & ~(T_A | T_V)) == 0) continue;   // A/V ใช้ของ H1/H4 (ลูปล่าง)
      p = lvL.p[i];
      if (!((d == 1 && p > wick && p < close) || (d == -1 && p < wick && p > close))) continue;
      nm = lvL.tags[i];
    }
    if (isNaN(p)) continue;
    const inPD = d == 1 ? p <= eq : p >= eq;
    if (reqPD && !inPD) continue;
    let pick = isNaN(best);
    if (!pick) {
      if (entryAt == 0) pick = d == 1 ? p > best : p < best;
      else if (entryAt == 1) pick = d == 1 ? p < best : p > best;
      else pick = Math.abs(p - zp) < Math.abs(best - zp);
    }
    if (pick) { best = p; bn = nm; }
  }
  // เลเวล MSNR ของ H1/H4 (A · V · QM · RBS/SBR · OCL) ที่ยัง Fresh ในขา
  for (let i: i32 = 0; i < hN; i++) {
    if (hKind[i] != d || !hFresh[i]) continue;
    const p = hP[i];
    if (!((d == 1 && p > wick && p < close) || (d == -1 && p < wick && p > close))) continue;
    const inPD = d == 1 ? p <= eq : p >= eq;
    if (reqPD && !inPD) continue;
    let pick = isNaN(best);
    if (!pick) {
      if (entryAt == 0) pick = d == 1 ? p > best : p < best;
      else if (entryAt == 1) pick = d == 1 ? p < best : p > best;
      else pick = Math.abs(p - zp) < Math.abs(best - zp);
    }
    if (pick) { best = p; bn = 4096 + ((hTfm[i] & 15) << 8) + ((hSrc[i] & 3) << 6) + (hTag[i] & 63); }
  }
  const ct = Math.max(atr * confA, mint);
  epName = bn;
  epOv = !isNaN(best) && Math.abs(best - zp) <= ct;
  return best;
}
// ขอบโซนที่ใกล้ราคา (ฝั่งรอ Sweep)
function sbZone(kind: i32, tfm: i32, tag: i32, src: i32): void {
  if (kind == 1) { sbTfCode(tfm); sb_text(" OB"); }
  else { sbTfm(tfm, src); sb_text(" "); sbTags(tag); }
}

let zPSrc: i32 = 1;     // เลเวล: TF หลักของโซนที่รอ Sweep

