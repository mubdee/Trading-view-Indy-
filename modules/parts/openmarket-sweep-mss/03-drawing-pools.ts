// ═══ MODULE PART: openmarket-sweep-mss · 03 · Drawing pools ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sweep-mss/main/sweep-mss-main.ts (บรรทัด 157–204) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–02 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Drawing pools ─────────
const N_SW: i32 = 150;   // เส้น + ป้าย Sweep
const N_MS: i32 = 100;   // เส้น + ป้าย MSS
const ID_SWL: i32 = 0;
const ID_SWB: i32 = 150;
const ID_MSL: i32 = 300;
const ID_MSB: i32 = 400;
const ID_PND: i32 = 500; // เส้นประระดับ MSS ระหว่างรอ (6 ชุด)
function mkL(f: i32, n: i32): LineHandle[] { const o: LineHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.line(f + i)); return o; }
function mkB(f: i32, n: i32): LabelHandle[] { const o: LabelHandle[] = []; for (let i: i32 = 0; i < n; i++) o.push(draw.label(f + i)); return o; }
const swL = mkL(ID_SWL, N_SW);
const swB = mkB(ID_SWB, N_SW);
const msL = mkL(ID_MSL, N_MS);
const msB = mkB(ID_MSB, N_MS);
const pnL = mkL(ID_PND, 6);
const swLive = new StaticArray<bool>(N_SW);
const swT2 = new StaticArray<f64>(N_SW);
const swUp = new StaticArray<bool>(N_SW);
const swP = new StaticArray<f64>(N_SW);
const swW = new StaticArray<f64>(N_SW);   // ราคาที่ป้ายวาง (ไส้)
const swTf = new StaticArray<i32>(N_SW);  // bit ของ TF ที่กวาด swing นี้
const swFail = new StaticArray<bool>(N_SW);
let swHead: i32 = 0;
const msLive = new StaticArray<bool>(N_MS);
const msP = new StaticArray<f64>(N_MS);
const msT = new StaticArray<f64>(N_MS);
const msUp = new StaticArray<bool>(N_MS);
const msTf = new StaticArray<i32>(N_MS);
const msBar = new StaticArray<i32>(N_MS);
let msHead: i32 = 0;
let tfCode = new StaticArray<i32>(3);

function tfList(mask: i32): void {
  let first = true;
  for (let k: i32 = 2; k >= 0; k--) {
    if ((mask & (1 << k)) == 0) continue;
    if (!first) sb_text(" · ");
    tfName(tfCode[k]);
    first = false;
  }
}
function swText(i: i32): void {
  sb_clear(); sb_text("Sweep "); tfList(swTf[i]); if (swFail[i]) sb_text(" ✗"); sbFit();
}
function msText(i: i32): void {
  sb_clear(); sb_text("MSS "); tfList(msTf[i]); sbFit();
}

