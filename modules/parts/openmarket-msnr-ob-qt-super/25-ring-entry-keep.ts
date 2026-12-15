// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 25 · จุดเข้า (ring ขนาด entry_keep) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 2833–3107) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–24 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ════════════════════════════════════════════════════════════════
// จุดเข้า (ring ขนาด entry_keep)
// ════════════════════════════════════════════════════════════════
const enLive = new StaticArray<bool>(EN_CAP);
const enD = new StaticArray<i32>(EN_CAP);
const enEp = new StaticArray<f64>(EN_CAP);
const enSl = new StaticArray<f64>(EN_CAP);
const enTp = new StaticArray<f64>(EN_CAP);
const enT = new StaticArray<f64>(EN_CAP);
const enBar = new StaticArray<i32>(EN_CAP);
const enSt = new StaticArray<i32>(EN_CAP);    // 0 เปิด · 1 TP · -1 SL · -2 ล้ม · -3 TP ไม่ย่อมา · 2 หมดอายุ
const enTouch = new StaticArray<bool>(EN_CAP);
const enWeak = new StaticArray<bool>(EN_CAP);
const enFlip = new StaticArray<bool>(EN_CAP);
const enFlipW = new StaticArray<i32>(EN_CAP); // Flip: 0 · 1 สวน Storyline · 2 จากจุดจาง
const enWhy = new StaticArray<i32>(EN_CAP);
const enSc = new StaticArray<i32>(EN_CAP);
const enMax = new StaticArray<i32>(EN_CAP);
const enName = new StaticArray<i32>(EN_CAP);  // -1 RBS/SBR · อื่น = tag bits
const enOv = new StaticArray<bool>(EN_CAP);
const enZK = new StaticArray<i32>(EN_CAP);
const enZTf = new StaticArray<i32>(EN_CAP);
const enZTag = new StaticArray<i32>(EN_CAP);
const enZSrc = new StaticArray<i32>(EN_CAP);
const enOb = new StaticArray<i32>(EN_CAP);    // tf code ของ OB ที่ทับ · -1 = ไม่ทับ
const enCk = new StaticArray<i32>(EN_CAP);    // bit เช็กลิสต์
const enCdQ = new StaticArray<bool>(EN_CAP);
const enCdOb = new StaticArray<i32>(EN_CAP);
const enCdFv = new StaticArray<i32>(EN_CAP);
const enCdLvI = new StaticArray<i32>(EN_CAP); // tf mask*1000 + src*100 ของเลเวล (0 = ไม่มี)
const enCdLvG = new StaticArray<i32>(EN_CAP);
const enCdLq = new StaticArray<i32>(EN_CAP);
const enChV = new StaticArray<i32>(EN_CAP);
const enChP = new StaticArray<i32>(EN_CAP);
const enInCh = new StaticArray<bool>(EN_CAP);
const enOD = new StaticArray<i32>(EN_CAP);    // Flip: ทิศ / เกรดของจุดเข้าเดิม
const enOSc = new StaticArray<i32>(EN_CAP);
const enOMx = new StaticArray<i32>(EN_CAP);
const enDrawn = new StaticArray<bool>(EN_CAP);
let enHead: i32 = 0;
let lastIdx: i32 = -1;

// bit เช็กลิสต์
const CK_KEY: i32 = 0;
const CK_DISP: i32 = 1;
const CK_FVG: i32 = 2;
const CK_HTF: i32 = 3;
const CK_PD: i32 = 4;
const CK_KZ: i32 = 5;
const CK_SMT: i32 = 6;
const CK_SSMT: i32 = 7;
const CK_PO3: i32 = 8;
const CK_OB: i32 = 9;
const CK_AMDX: i32 = 10;
const CK_PSP: i32 = 11;
const CK_CD: i32 = 12;
const CK_CH: i32 = 13;
const CK_CHS: i32 = 14;
const CK_STY: i32 = 15;
const CK_MSS: i32 = 16;

function ck(i: i32, b: i32): void {
  sb_text(hasBit(enCk[i], b) ? "✓" : "✗");
}
// เช็กลิสต์ของจุดเข้า (Pine ckTxt)
function sbCheck(i: i32): void {
  if (enFlip[i]) {
    sb_text("Flip · ไม่คิด Score (จุดเข้าเดิม ");
    sbGrade(enOSc[i], enOMx[i]);
    sb_text(" โดน SL → Breaker)");
    return;
  }
  ck(i, CK_KEY); sb_text("Key ");
  ck(i, CK_DISP); sb_text("Disp ");
  ck(i, CK_FVG); sb_text("FVG ");
  ck(i, CK_HTF); sb_text("HTF ");
  ck(i, CK_PD); sb_text("PD");
  if (kzOn) { sb_text(" "); ck(i, CK_KZ); sb_text("KZ"); }
  sb_text(" ");
  if (ssmtPt) { ck(i, CK_SMT); sb_text("SMT "); ck(i, CK_SSMT); sb_text("SSMT"); }
  else { sb_text(hasBit(enCk[i], CK_SMT) ? "✓" : hasBit(enCk[i], CK_SSMT) ? "✓S" : "✗"); sb_text("SMT"); }
  if (po3On) { sb_text(" "); ck(i, CK_PO3); sb_text("PO3"); }
  if (obOn && obScore) {
    sb_text(" ");
    if (enOb[i] >= 0) { sb_text("✓OB "); sbTfCode(enOb[i]); }
    else sb_text("✗OB");
  }
  if (amdOn) { sb_text(" "); ck(i, CK_AMDX); sb_text("AMDX"); }
  if (pspOn && useSMT) { sb_text(" "); ck(i, CK_PSP); sb_text("PSP"); }
  if (cisdOn) {
    sb_text(" ");
    if (hasBit(enCk[i], CK_CD)) {
      sb_text(enCdQ[i] ? "✓qCISD" : "✓tCISD");
      if (cdKeyAny(enCdOb[i], enCdFv[i], enCdLvI[i], enCdLq[i])) { sb_text("@"); sbCdKey(enCdOb[i], enCdFv[i], enCdLvI[i], enCdLvG[i], enCdLq[i]); }
    } else sb_text("✗CISD");
  }
  if (chOn) {
    sb_text(" ");
    ck(i, CK_CH);
    sb_text("⛓");
    if (enInCh[i]) { sbChainPk(enChV[i]); sb_text(" "); sbChQs(enChP[i]); }
  }
  if (chSOn) { sb_text(" "); ck(i, CK_CHS); sb_text("⛓S"); }
  if (storyPt) { sb_text(" "); ck(i, CK_STY); sb_text("Story"); }
  if (trigCd) { sb_text(" "); ck(i, CK_MSS); sb_text("MSS"); }
}
// แบบย่อ: แสดงเฉพาะข้อที่ไม่ผ่าน (ข้อความเต็มอยู่ใน tooltip)
function ckF(i: i32, b: i32, nm: string): i32 {
  if (hasBit(enCk[i], b)) return 0;
  sb_text("✗"); sb_text(nm); sb_text(" ");
  return 1;
}
function sbCheckFails(i: i32): void {
  if (enFlip[i]) { sb_text("Flip"); return; }
  let n: i32 = 0;
  n += ckF(i, CK_KEY, "Key");
  n += ckF(i, CK_DISP, "Disp");
  n += ckF(i, CK_FVG, "FVG");
  n += ckF(i, CK_HTF, "HTF");
  n += ckF(i, CK_PD, "PD");
  if (kzOn) n += ckF(i, CK_KZ, "KZ");
  if (!hasBit(enCk[i], CK_SMT) && !hasBit(enCk[i], CK_SSMT)) { sb_text("✗SMT "); n++; }
  if (po3On) n += ckF(i, CK_PO3, "PO3");
  if (obOn && obScore && enOb[i] < 0) { sb_text("✗OB "); n++; }
  if (amdOn) n += ckF(i, CK_AMDX, "AMDX");
  if (pspOn && useSMT) n += ckF(i, CK_PSP, "PSP");
  if (cisdOn) n += ckF(i, CK_CD, "CISD");
  if (chOn) n += ckF(i, CK_CH, "⛓");
  if (chSOn) n += ckF(i, CK_CHS, "⛓S");
  if (storyPt) n += ckF(i, CK_STY, "Story");
  if (trigCd) n += ckF(i, CK_MSS, "MSS");
  if (n == 0) sb_text("ผ่านครบ ✓");
}
// ข้อความป้ายจุดเข้า (Pine txt)
function sbEntry(i: i32): void {
  const d = enD[i];
  if (enFlip[i]) {
    sb_text(d == 1 ? "▲ Flip · Breaker" : "▼ Flip · Breaker");
    if (enFlipW[i] == 1) sb_text(" · สวน Storyline");
    else if (enFlipW[i] == 2) sb_text(" · จากจุดจาง");
  } else {
    sb_text(d == 1 ? "▲ จุดเข้า " : "▼ จุดเข้า ");
    sbPrice(enEp[i]);
    sb_text(" · ");
    sbGrade(enSc[i], enMax[i]);
    sb_text(" · ");
    if (enName[i] == -2) sb_text("CE 50%");
    else if (enName[i] < 0) sb_text(d == 1 ? "RBS" : "SBR");
    else if (enName[i] >= 4096) { const nm = enName[i]; sbTfm((nm >> 8) & 15, (nm >> 6) & 3); sb_text(" "); sbTags(nm & 63); }
    else sbTags(enName[i]);
    if (enOv[i]) sb_text(" ✦");
    sb_text(" · ");
    sbZone(enZK[i], enZTf[i], enZTag[i], enZSrc[i]);
    if (enOb[i] >= 0) { sb_text(" · OB "); sbTfCode(enOb[i]); }
    if (enWeak[i]) { sb_text(" · "); sbWhy(enWhy[i]); }
  }
  const st = enSt[i];
  if (st == 1) sb_text(" · ✓ ถึง TP");
  else if (st == -1) sb_text(" · ✗ โดน SL");
  else if (st == -2) sb_text(" · ✗ ล้ม (MSS สวน)");
  else if (st == -3) sb_text(" · ✗ ไม่ย่อมาถึง (ถึง TP ก่อน)");
  else if (st == 2) sb_text(" · หมดอายุ");
}
function sbEnStatS(i: i32): void {
  const st = enSt[i];
  if (st == 1) sb_text("✓TP");
  else if (st == -1) sb_text("✗SL");
  else if (st == -2) sb_text("✗ล้ม");
  else if (st == -3) sb_text("✗ไม่ย่อมา");
  else if (st == 2) sb_text("หมดอายุ");
  else sb_text(enTouch[i] ? "ถึงจุดเข้า·รอผล" : "รอย่อ");
}
function enKill(i: i32): void {
  for (let q: i32 = 0; q < 3; q++) {
    const id = i * 3 + q;
    if (enLnLive[id]) { enLn[id].delete(); enLnLive[id] = false; }
    if (enLbLive[id]) { enLb[id].delete(); enLbLive[id] = false; }
  }
  enDrawn[i] = false;
}
// วาดจุดเข้า: เส้น Entry + SL/TP อ้างอิงจาง + ป้าย 3 อัน
function enDraw(i: i32): void {
  if (!enShow) { if (enDrawn[i]) enKill(i); return; }
  if (!inDraw && !enDrawn[i]) return;
  const d = enD[i];
  const st = enSt[i];
  const weak = enWeak[i];
  const dc = d == 1 ? cS : cR;
  let ec = weak ? alpha(dc, 0.35) : dc;
  if (st == 1) ec = alpha(dc, weak ? 0.5 : 0.8);
  else if (st != 0) ec = alpha(dc, 0.3);
  const x1 = enT[i];
  const x2 = enT[i] + f64(offs) * iv;
  for (let q: i32 = 0; q < 3; q++) {
    const id = i * 3 + q;
    const y = q == 0 ? enEp[i] : q == 1 ? enSl[i] : enTp[i];
    const h = enLn[id];
    if (enLnLive[id]) h.delete();
    h.set(x1, y, x2, y);
    if (q == 0) { h.color(ec).width(lw); lnStyle(h, st != 0 && st != 1 ? 1 : 0); }
    else if (q == 1) { h.color(alpha(cR, weak ? 0.2 : 0.45)).width(1); lnStyle(h, 2); }
    else { h.color(alpha(cS, weak ? 0.2 : 0.45)).width(1); lnStyle(h, 2); }
    enLnLive[id] = true;
    const lb = enLb[id];
    if (enLbLive[id]) lb.delete();
    sb_clear();
    if (q == 0) sbEntry(i);
    else if (q == 1) sb_text("SL");
    else {
      const rk = Math.max(Math.abs(enEp[i] - enSl[i]), mint);
      sb_text("TP 1:");
      sb_f64(Math.abs(enTp[i] - enEp[i]) / rk, 1);
    }
    sbFit();
    lb.set(x2, y).text(str_tag_sb);
    if (q == 0) lb.color(ec);
    else lb.color(alpha(q == 1 ? cR : cS, weak ? 0.25 : 0.55));
    lb.size(txtSz).align(ALIGN_LEFT).valign(q == 0 && enFlip[i] ? VALIGN_TOP : VALIGN_BOTTOM);
    if (q == 0) {
      sb_clear();
      sbCheck(i);
      sb_text(" · SL ");
      sbPrice(enSl[i]);
      sb_text(" · TP ");
      sbPrice(enTp[i]);
      sbFit();
      lb.tooltip(str_tip_sb);
    }
    enLbLive[id] = true;
  }
  enDrawn[i] = true;
}
// สถิติย้อนหลัง: เก็บผลของจุดเข้าเข้มทุกจุด (ไม่จำกัดตามจำนวนที่วาด)
const SR_CAP: i32 = 4000;
const srT = new StaticArray<f64>(SR_CAP);
const srO = new StaticArray<i32>(SR_CAP);
let srHead: i32 = 0;
let srN: i32 = 0;
function enClose(i: i32, st: i32): void {
  enSt[i] = st;
  if (!enWeak[i]) {
    srT[srHead] = enT[i];
    srO[srHead] = st;
    srHead = (srHead + 1) % SR_CAP;
    if (srN < SR_CAP) srN++;
  }
  if (enDrawn[i]) enDraw(i);
}
// ช่องใหม่ใน ring (ลบช่องเก่าที่ถูกแทน)
function enAlloc(): i32 {
  const keep = imin(enKeep, EN_CAP);
  const k = enHead % keep;
  enHead = (k + 1) % keep;
  if (enLive[k]) enKill(k);
  enLive[k] = true;
  enSt[k] = 0;
  enTouch[k] = false;
  enFlip[k] = false;
  enFlipW[k] = 0;
  enWhy[k] = 0;
  enCk[k] = 0;
  enOb[k] = -1;
  enCdQ[k] = false;
  enCdOb[k] = -1;
  enCdFv[k] = -1;
  enCdLvI[k] = 0;
  enCdLvG[k] = 0;
  enCdLq[k] = 0;
  enChV[k] = 0;
  enChP[k] = -1;
  enInCh[k] = false;
  enDrawn[k] = false;
  return k;
}

