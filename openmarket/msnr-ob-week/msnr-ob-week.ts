//@lang=wrun-ts
// ════════════════════════════════════════════════════════════════
// MSNR × SMC + OB WEEK — OpenMarket (wrun) · 2026-11-29
// พอร์ตจาก indicators/msnr-smc-ob-week (Pine v6) ใน repo mubdee/Trading-view-Indy-
// Flow: เลเวล MSNR ของ HTF (H1/H4) ที่ยัง Fresh / OB TF ใหญ่ = POI
//       → ราคาแตะ → Sweep บน TF กราฟ → MSS (ปิดเนื้อเทียนทะลุ)
//       → Limit ที่เลเวล MSNR ในขา MSS (RBS/SBR ของแท่ง swing · A/V · OCL)
// ⛓ Chain (Quarter บรรจบกัน): เดือน-สัปดาห์-วัน-90m-Micro · A ตรวจ Chain · B ทิศตามเฟส (+1)
//   D Setup ต้องอยู่ใน Chain · E ไม่ตั้งไม้ Q1 สัปดาห์ (จันทร์) / ศุกร์ / Q1 เดือน
// TF ใหญ่ (H1 / H4 / D) สร้างจากแท่งของกราฟเอง (รวมแท่งตามเวลา · วันเทรดเริ่ม 18:00 NY)
// ใช้กราฟ ≤ H1 (Chain ต้องใช้กราฟ ≤ M30)
// ════════════════════════════════════════════════════════════════

// ───────── Settings ─────────
param.choice("htf1_tf", ["H1", "H4"], "H1", { label: "HTF 1 (เลเวล)" });
param.choice("htf2_tf", ["H4", "D"], "H4", { label: "HTF 2 (เลเวล + Storyline)" });
param.int("htf_pv_left", 3, { min: 1, max: 10, label: "HTF Pivot ซ้าย" });
param.int("htf_pv_right", 2, { min: 1, max: 5, label: "HTF Pivot ขวา" });
param.int("show_htf_n", 2, { min: 1, max: 5, label: "แสดงเลเวล HTF ใกล้ราคา (ฝั่งละ)" });
param.int("pv_left", 5, { min: 1, max: 20, label: "เลเวล MSNR TF กราฟ: Pivot ซ้าย" });
param.int("pv_right", 3, { min: 1, max: 10, label: "เลเวล MSNR TF กราฟ: Pivot ขวา" });

param.number("zone_sweep", 0.3, { min: 0, max: 3, step: 0.05, label: "Sweep ต้องเกิดใกล้เลเวล HTF ไม่เกิน (x ATR H1)" });
param.number("zone_hours", 3.0, { min: 0.25, max: 48, step: 0.25, label: "โซนรอ Sweep หลังแตะเลเวล HTF (ชั่วโมง)" });
param.number("zone_away", 1.0, { min: 0.1, max: 5, step: 0.1, label: "ยกเลิกโซนเมื่อราคาวิ่งออกเกิน (x ATR H1)" });
param.int("swing_len", 3, { min: 1, max: 10, label: "Swing length (liquidity)" });
param.int("liq_age", 25, { min: 5, max: 200, label: "Sweep เฉพาะ swing ที่เกิดภายใน (แท่ง)" });
param.int("sweep_gap", 1, { min: 0, max: 10, label: "แท่ง Sweep ต้องห่าง swing อย่างน้อย (แท่งคั่น)" });
param.int("mss_win", 20, { min: 2, max: 200, label: "MSS ต้องเกิดภายใน (แท่งหลัง Sweep)" });
param.bool("req_disp", false, { label: "แท่ง MSS ต้องมี Displacement" });
param.number("disp_atr", 0.8, { min: 0.1, max: 5, step: 0.1, label: "Displacement: body ≥ (x ATR)" });
param.bool("req_fvg", false, { label: "แท่ง MSS ต้องสร้าง FVG" });

param.bool("use_key", true, { label: "นับ Key liquidity: PDH/PDL · Asia H/L · EQH/EQL" });
param.number("eq_tol", 0.1, { min: 0.01, max: 1, step: 0.01, label: "EQH/EQL tolerance (x ATR)" });
param.int("min_miss", 2, { min: 0, max: 8, label: "จุดเข้าเข้ม (ไม่จาง) เมื่อขาดแต้มไม่เกิน" });

param.bool("need_story", true, { label: "เทรดเฉพาะทิศ Storyline" });
param.choice("entry_at", ["Nearest", "Deepest", "ใกล้ HTF ที่สุด"], "Nearest", { label: "เข้าที่เลเวล" });
param.number("conf_atr", 0.5, { min: 0, max: 3, step: 0.05, label: "ระยะที่นับว่าทับเส้น HTF (x ATR)" });
param.number("sl_atr", 0.1, { min: 0, max: 2, step: 0.05, label: "SL เลยปลายไส้ sweep (x ATR)" });
param.number("min_rr", 1.5, { min: 0.5, max: 10, step: 0.1, label: "TP ต้องห่างอย่างน้อย (R)" });
param.number("fb_rr", 2.0, { min: 0.5, max: 10, step: 0.1, label: "TP สำรองถ้าไม่มีเลเวล (R)" });
param.int("entry_exp_h", 72, { min: 1, max: 720, label: "จุดเข้าหมดอายุหลัง (ชั่วโมง)" });
param.bool("req_pd", false, { label: "บังคับ Entry อยู่ Discount (Buy) / Premium (Sell)" });
param.bool("show_weak", true, { label: "แสดงจุดเข้าที่จาง (Score ต่ำ / นอก Chain / Q1)" });
param.int("entry_keep", 10, { min: 1, max: 40, label: "จำนวนจุดเข้าที่แสดงย้อนหลัง" });

param.bool("ob_on", true, { label: "โซน OB (Supply / Demand)" });
param.choice("ob_poi", ["ปิด", "OB TF ใหญ่", "ทุก OB"], "OB TF ใหญ่", { label: "OB เป็น POI (เปิดโซนรอ Sweep)" });
param.int("ob_near", 2, { min: 0, max: 6, label: "แสดงโซน OB ใกล้ราคา (ฝั่งละ) · 0 = ไม่แสดง" });
param.int("ob_ext", 15, { min: 0, max: 200, label: "ยื่นโซนไปทางขวา (แท่ง)" });

param.bool("chain_on", true, { label: "⛓ Chain: ให้คะแนน (⛓ +1)" });
param.int("chain_min", 3, { min: 2, max: 5, label: "Chain ขั้นต่ำ (จำนวนระดับที่ Q ตรงกัน)" });
param.bool("chain_week", true, { label: "ระดับสัปดาห์ (จ. Q1 · อ. Q2 · พ. Q3 · พฤ. Q4)" });
param.bool("chain_month", true, { label: "ระดับเดือน (สัปดาห์ที่ 1-4 นับจากจันทร์แรก)" });
param.bool("chain_gate", true, { label: "D: Setup ต้องอยู่ใน Chain (นอก Chain = จาง)" });
param.bool("no_week_q1", true, { label: "E: ไม่ตั้งไม้ Q1 ของสัปดาห์ (วันจันทร์)" });
param.bool("no_friday", false, { label: "E: ไม่ตั้งไม้วันศุกร์ (นอก Quarter สัปดาห์)" });
param.bool("no_month_q1", false, { label: "E: ไม่ตั้งไม้ Q1 ของเดือน (สัปดาห์ที่ 1)" });
param.bool("chain_bridge", true, { label: "นับ Q4↔Q1 เป็น Chain (รอยต่อรอบ)" });
param.bool("chain_no_q1", true, { label: "Chain Q1 (สะสม) → จุดเข้าจาง" });
param.bool("chain_break", true, { label: "ไม่นับ Chain ช่วงพักตลาด 17:00-18:00 NY" });
param.bool("chain_label", true, { label: "ป้าย ⛓ ตอนเริ่ม Chain" });

param.number("tol_atr", 0.05, { min: 0, max: 1, step: 0.01, label: "Tolerance แตะ/ทะลุ (x ATR)" });
param.number("merge_atr", 0.25, { min: 0, max: 2, step: 0.05, label: "รวมเลเวลที่ใกล้กัน (x ATR)" });
param.number("gap_atr", 0.05, { min: 0, max: 1, step: 0.01, label: "Gap / OCL ขั้นต่ำ (x ATR)" });
param.bool("show_sm", true, { label: "แสดง Sweep / MSS" });
param.int("line_ext", 10, { min: 2, max: 60, label: "ยื่นเส้นไปทางขวา (แท่ง)" });
param.int("price_dec", 2, { min: 0, max: 6, label: "ทศนิยมราคาในป้าย" });

// ───────── Outputs · alerts ─────────
output("storyline", none, overlay, { description: "Storyline: 1 ขึ้น · -1 ลง · 0 ไม่มี" });
output("chain_len", none, overlay, { description: "ความยาว Chain ตอนนี้ (0 = ไม่อยู่ใน Chain)" });
const sigBuy = output("sig_buy", none);
const sigSell = output("sig_sell", none);
alert("entry_buy", { when: sigBuy, message: "{{symbol}}: MSNR OB WEEK ▲ เกิดจุดเข้า Buy ที่ {{close}}", description: "จุดเข้า Buy (ไม่จาง)" });
alert("entry_sell", { when: sigSell, message: "{{symbol}}: MSNR OB WEEK ▼ เกิดจุดเข้า Sell ที่ {{close}}", description: "จุดเข้า Sell (ไม่จาง)" });

// ───────── String slots (ป้าย + Dashboard) ─────────
string("tag", { max_bytes: 320 });
string("d_story", { max_bytes: 96 });
string("d_chain", { max_bytes: 256 });
string("d_wkmo", { max_bytes: 256 });
string("d_state", { max_bytes: 256 });
string("d_last", { max_bytes: 320 });
string("d_check", { max_bytes: 256 });
handles.label({ text: "tag", color: "#e5e7eb", size: 11 });
handles.box({ color: "#38bdf8", opacity: 0.2, borderWidth: 0 });
handles.line({ color: "#94a3b8", width: 1 });

render.hud("msnr_week_card", {
  position: "bottom_right",
  columns: 1,
  tiles: [
    tile.rows("MSNR OB WEEK", [
      ["Storyline", "d_story"],
      ["⛓ Chain", "d_chain"],
      ["QT สัปดาห์ · เดือน", "d_wkmo"],
      ["สถานะ", "d_state"],
      ["จุดเข้าล่าสุด", "d_last"],
      ["เช็กลิสต์", "d_check"],
    ], { leader: "dots" }),
  ],
});

// ───────── Constants ─────────
const RING: i32 = 512;
const LV_CAP: i32 = 40;
const LQ_CAP: i32 = 60;
const OB_CAP: i32 = 24;
const EN_CAP: i32 = 40;
const EV_LINES: i32 = 60;
const EV_LABELS: i32 = 40;
const CH_LABELS: i32 = 12;

// tag bits ของเลเวล
const T_A: i32 = 1;
const T_V: i32 = 2;
const T_OCL: i32 = 4;
const T_RBS: i32 = 8;
const T_SBR: i32 = 16;

// ───────── Ring buffer ─────────
class Ring {
  buf: StaticArray<f64>;
  n: i32;
  idx: i32 = 0;
  cnt: i32 = 0;
  constructor(n: i32) {
    this.n = n;
    this.buf = new StaticArray<f64>(n);
  }
  push(v: f64): void {
    this.buf[this.idx] = v;
    this.idx = (this.idx + 1) % this.n;
    if (this.cnt < this.n) this.cnt += 1;
  }
  ago(k: i32): f64 {
    if (k < 0 || k >= this.cnt) return NaN;
    return this.buf[(this.idx - 1 - k + this.n * 2) % this.n];
  }
}

// pivot บน ring (ค่าที่ R แท่งก่อน สูง/ต่ำกว่าทั้งซ้ายและขวา) · NaN = ไม่ใช่ pivot
function pivotHi(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) >= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) > v) return NaN;
  return v;
}
function pivotLo(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) <= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) < v) return NaN;
  return v;
}

// ───────── Level pool (MSNR) ─────────
class LvPool {
  p: StaticArray<f64> = new StaticArray<f64>(LV_CAP);
  t0: StaticArray<f64> = new StaticArray<f64>(LV_CAP);
  kind: StaticArray<i32> = new StaticArray<i32>(LV_CAP); // 1 แนวรับ · -1 แนวต้าน
  base: StaticArray<i32> = new StaticArray<i32>(LV_CAP); // tag bit ของชนิดหลัก (A/V/OCL/RBS/SBR)
  tags: StaticArray<i32> = new StaticArray<i32>(LV_CAP);
  born: StaticArray<i32> = new StaticArray<i32>(LV_CAP);
  fresh: StaticArray<bool> = new StaticArray<bool>(LV_CAP);
  n: i32 = 0;
  cap: i32 = LV_CAP;
  removeAt(i: i32): void {
    for (let j: i32 = i; j < this.n - 1; j++) {
      this.p[j] = this.p[j + 1];
      this.t0[j] = this.t0[j + 1];
      this.kind[j] = this.kind[j + 1];
      this.base[j] = this.base[j + 1];
      this.tags[j] = this.tags[j + 1];
      this.born[j] = this.born[j + 1];
      this.fresh[j] = this.fresh[j + 1];
    }
    if (this.n > 0) this.n -= 1;
  }
  add(price: f64, t0: f64, kind: i32, tag: i32, born: i32, mt: f64): void {
    for (let i: i32 = 0; i < this.n; i++) {
      if (this.kind[i] == kind && Math.abs(this.p[i] - price) <= mt) {
        this.tags[i] = this.tags[i] | tag;
        return;
      }
    }
    if (this.n >= this.cap) this.removeAt(0);
    const k = this.n;
    this.p[k] = price;
    this.t0[k] = t0;
    this.kind[k] = kind;
    this.base[k] = tag;
    this.tags[k] = tag;
    this.born[k] = born;
    this.fresh[k] = true;
    this.n += 1;
  }
  // ปิดทะลุ → A กลายเป็น RBS / V กลายเป็น SBR · อื่น ๆ ลบ · ไส้แตะ = ไม่ Fresh (เฉพาะ markTouch)
  update(c: f64, hi: f64, lo: f64, tl: f64, now: i32, markTouch: bool): void {
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (now <= this.born[i]) continue;
      const pr = this.p[i];
      const k = this.kind[i];
      let r: i32 = 0;
      if (k == -1 && c > pr + tl) r = this.base[i] == T_A ? 1 : 2;
      else if (k == 1 && c < pr - tl) r = this.base[i] == T_V ? 1 : 2;
      if (r == 2) {
        this.removeAt(i);
      } else if (r == 1) {
        const nb = k == -1 ? T_RBS : T_SBR;
        this.kind[i] = -k;
        this.base[i] = nb;
        this.tags[i] = nb;
        this.born[i] = now;
        this.fresh[i] = true;
      } else if (markTouch && this.fresh[i] && (k == -1 ? hi >= pr - tl : lo <= pr + tl)) {
        this.fresh[i] = false;
      }
    }
  }
}

// ───────── OB pool (Supply / Demand 3 แท่ง) ─────────
class ObPool {
  top: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  bot: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  t: StaticArray<f64> = new StaticArray<f64>(OB_CAP);
  sup: StaticArray<bool> = new StaticArray<bool>(OB_CAP);
  mit: StaticArray<bool> = new StaticArray<bool>(OB_CAP);
  born: StaticArray<i32> = new StaticArray<i32>(OB_CAP);
  touch: StaticArray<i32> = new StaticArray<i32>(OB_CAP);
  n: i32 = 0;
  src: i32 = 0; // 0 = TF กราฟ · 1 = HTF 1 · 2 = HTF 2
  removeAt(i: i32): void {
    for (let j: i32 = i; j < this.n - 1; j++) {
      this.top[j] = this.top[j + 1];
      this.bot[j] = this.bot[j + 1];
      this.t[j] = this.t[j + 1];
      this.sup[j] = this.sup[j + 1];
      this.mit[j] = this.mit[j + 1];
      this.born[j] = this.born[j + 1];
      this.touch[j] = this.touch[j + 1];
    }
    if (this.n > 0) this.n -= 1;
  }
  push(isSup: bool, tp: f64, bt: f64, t1: f64, born: i32, capSide: i32): void {
    // โซนใหม่ทับโซนเดิมฝั่งเดียวกัน → ใช้โซนใหม่
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (this.sup[i] == isSup && bt <= this.top[i] && tp >= this.bot[i]) this.removeAt(i);
    }
    let c: i32 = 0;
    for (let i: i32 = 0; i < this.n; i++) if (this.sup[i] == isSup) c += 1;
    if (c >= capSide) {
      for (let i: i32 = 0; i < this.n; i++) {
        if (this.sup[i] == isSup) { this.removeAt(i); break; }
      }
    }
    if (this.n >= OB_CAP) this.removeAt(0);
    const k = this.n;
    this.top[k] = tp;
    this.bot[k] = bt;
    this.t[k] = t1;
    this.sup[k] = isSup;
    this.mit[k] = false;
    this.born[k] = born;
    this.touch[k] = -1;
    this.n += 1;
  }
  // ไส้ทะลุทั้งโซน = ลบ · ไส้แตะครั้งแรก = Mitigated (บันทึกแท่งที่แตะ)
  update(hi: f64, lo: f64, now: i32): void {
    for (let i: i32 = this.n - 1; i >= 0; i--) {
      if (now <= this.born[i]) continue;
      const s = this.sup[i];
      if (s ? hi > this.top[i] : lo < this.bot[i]) {
        this.removeAt(i);
      } else if (!this.mit[i] && (s ? hi >= this.bot[i] : lo <= this.top[i])) {
        this.mit[i] = true;
        this.touch[i] = now;
      }
    }
  }
  hit(price: f64): bool {
    for (let i: i32 = 0; i < this.n; i++) if (price <= this.top[i] && price >= this.bot[i]) return true;
    return false;
  }
}

// ผล OB detect (global แทน tuple)
let obS: bool = false;
let obSTop: f64 = NaN;
let obSBot: f64 = NaN;
let obD: bool = false;
let obDTop: f64 = NaN;
let obDBot: f64 = NaN;
let obT1: f64 = NaN;

// แท่ง OB = [2] · แท่ง 2 = [1] · แท่ง 3 = [0] (แท่งยืนยัน) · Wick to Wick · แท่งก่อนหน้า 2 แท่งห้ามไส้เกิน OB · OB กวาดแท่งก่อน · แท่ง 2 ปิดกลืน
function obDetect(O: Ring, H: Ring, Lw: Ring, C: Ring, T: Ring, a: f64, mh: f64, dw: bool): void {
  obS = false;
  obD = false;
  if (C.cnt < 6 || isNaN(a)) return;
  let pSup = true;
  let pDem = true;
  for (let k: i32 = 1; k <= 2; k++) {
    if (H.ago(2 + k) > H.ago(2)) pSup = false;
    if (Lw.ago(2 + k) < Lw.ago(2)) pDem = false;
  }
  const bTop = Math.max(O.ago(2), C.ago(2));
  const bBot = Math.min(O.ago(2), C.ago(2));
  // Supply
  const sTop = Math.max(H.ago(2), H.ago(1));
  const sBot = dw ? Lw.ago(2) : bBot;
  const qS = H.ago(2) > H.ago(3) && C.ago(1) < Lw.ago(2) && (mh <= 0 || sTop - sBot <= mh * a);
  obS = C.ago(1) < O.ago(1) && H.ago(0) < Lw.ago(2) && pSup && qS;
  obSTop = sTop;
  obSBot = sBot;
  // Demand
  const dBot = Math.min(Lw.ago(2), Lw.ago(1));
  const dTop = dw ? H.ago(2) : bTop;
  const qD = Lw.ago(2) < Lw.ago(3) && C.ago(1) > H.ago(2) && (mh <= 0 || dTop - dBot <= mh * a);
  obD = C.ago(1) > O.ago(1) && Lw.ago(0) > H.ago(2) && pDem && qD;
  obDTop = dTop;
  obDBot = dBot;
  obT1 = T.ago(2);
}

// ───────── TF ใหญ่: รวมแท่งกราฟเป็นแท่ง H1 / H4 / D ─────────
class Htf {
  on: bool = false;
  P: f64 = 3600.0;
  code: i32 = 1; // 1 = H1 · 4 = H4 · 24 = D
  src: i32 = 1;
  key: f64 = NaN;
  co: f64 = NaN;
  ch: f64 = NaN;
  cl: f64 = NaN;
  cc: f64 = NaN;
  ct: f64 = NaN;
  O: Ring = new Ring(16);
  H: Ring = new Ring(16);
  L: Ring = new Ring(16);
  C: Ring = new Ring(16);
  T: Ring = new Ring(16);
  atr: f64 = NaN;
  atrN: i32 = 0;
  atrSum: f64 = 0.0;
  story: i32 = 0;
  rH: f64 = NaN;
  rL: f64 = NaN;
  rHf: bool = false;
  rLf: bool = false;
  lv: LvPool = new LvPool();
  ob: ObPool = new ObPool();
  setup(P: f64, code: i32, src: i32): void {
    this.on = true;
    this.P = P;
    this.code = code;
    this.src = src;
    this.ob.src = src;
    this.lv.cap = 30;
  }
  // เรียกทุกแท่งกราฟ · คืน true เมื่อแท่ง TF ใหญ่ก่อนหน้าปิด (ประมวลผลแล้ว)
  feed(t: f64, nyOff: f64, o: f64, h: f64, l: f64, c: f64, now: i32): bool {
    if (!this.on) return false;
    const k = Math.floor((t + nyOff + 21600.0) / this.P);
    let closed = false;
    if (k != this.key) {
      if (!isNaN(this.key)) {
        this.close(now);
        closed = true;
      }
      this.key = k;
      this.co = o;
      this.ch = h;
      this.cl = l;
      this.ct = t;
    } else {
      if (h > this.ch) this.ch = h;
      if (l < this.cl) this.cl = l;
    }
    this.cc = c;
    return closed;
  }
  close(now: i32): void {
    const pc = this.C.ago(0);
    this.O.push(this.co);
    this.H.push(this.ch);
    this.L.push(this.cl);
    this.C.push(this.cc);
    this.T.push(this.ct);
    // ATR 14 (RMA)
    const tr = isNaN(pc) ? this.ch - this.cl : Math.max(this.ch - this.cl, Math.max(Math.abs(this.ch - pc), Math.abs(this.cl - pc)));
    if (this.atrN < 14) {
      this.atrSum += tr;
      this.atrN += 1;
      if (this.atrN == 14) this.atr = this.atrSum / 14.0;
    } else {
      this.atr = (this.atr * 13.0 + tr) / 14.0;
    }
    const a = isNaN(this.atr) ? (this.atrN > 0 ? this.atrSum / f64(this.atrN) : 0.0) : this.atr;
    const tl = a * tolA;
    const mt = Math.max(a * mrgHA, 1e-9);
    const c = this.cc;
    const ph = pivotHi(this.C, htfL, htfR);
    const pl = pivotLo(this.C, htfL, htfR);
    // Storyline: ปิดทะลุ swing = BOS · ไส้แตะ swing แล้วปิดแท่งกลับทิศ = Rejection
    if (!isNaN(this.rH)) {
      if (c > this.rH) { this.story = 1; this.rH = NaN; }
      else if (this.rHf && this.ch >= this.rH && c < this.co) { this.story = -1; this.rHf = false; }
    }
    if (!isNaN(this.rL)) {
      if (c < this.rL) { this.story = -1; this.rL = NaN; }
      else if (this.rLf && this.cl <= this.rL && c > this.co) { this.story = 1; this.rLf = false; }
    }
    if (!isNaN(ph)) { this.rH = ph; this.rHf = true; }
    if (!isNaN(pl)) { this.rL = pl; this.rLf = true; }
    // เลเวล MSNR ของ TF นี้
    this.lv.update(c, this.ch, this.cl, tl, now, true);
    if (!isNaN(ph)) this.lv.add(ph, this.T.ago(htfR), -1, T_A, now, mt);
    if (!isNaN(pl)) this.lv.add(pl, this.T.ago(htfR), 1, T_V, now, mt);
    const o1 = this.O.ago(1);
    const c1 = this.C.ago(1);
    if (!isNaN(c1)) {
      const g = Math.abs(this.co - c1) >= Math.max(gapA * a, 1e-9);
      const bg = c1 < o1 && c < this.co && g;
      const ug = c1 > o1 && c > this.co && g;
      if (bg || ug) this.lv.add(c1, this.T.ago(1), ug ? 1 : -1, T_OCL, now, mt);
    }
    // OB ของ TF นี้ (วาดจาก Open · สูงไม่เกิน 1.5 ATR ของ TF นั้น)
    if (obOn) {
      obDetect(this.O, this.H, this.L, this.C, this.T, a, 1.5, false);
      if (obS) this.ob.push(true, obSTop, obSBot, obT1, now, 4);
      if (obD) this.ob.push(false, obDTop, obDBot, obT1, now, 4);
    }
  }
}

// ───────── State ─────────
let ny = new Clock("America/New_York");
let nyT = new Clock("America/New_York"); // เวลา + 6 ชม. = วันที่ของวันเทรด (เริ่ม 18:00 NY)
let nyF = new Clock("America/New_York"); // ใช้หา Chain ถัดไป
let nyF2 = new Clock("America/New_York");

let bO = new Ring(RING);
let bH = new Ring(RING);
let bL = new Ring(RING);
let bC = new Ring(RING);
let bT = new Ring(RING);

let h1 = new Htf();
let h2 = new Htf();
let lvL = new LvPool();
let obC = new ObPool();

// params
let htfL: i32 = 3;
let htfR: i32 = 2;
let pvL: i32 = 5;
let pvR: i32 = 3;
let zoneSw: f64 = 0.3;
let zoneH: f64 = 3.0;
let zAway: f64 = 1.0;
let sLen: i32 = 3;
let liqAge: i32 = 25;
let sGap: i32 = 1;
let mssWin: i32 = 20;
let reqDisp = false;
let dispAtr: f64 = 0.8;
let reqFvg = false;
let useKey = true;
let eqTol: f64 = 0.1;
let minMiss: i32 = 2;
let needStory = true;
let entryAt: i32 = 0;
let confA: f64 = 0.5;
let slA: f64 = 0.1;
let minRR: f64 = 1.5;
let fbR: f64 = 2.0;
let enExpH: f64 = 72.0;
let reqPD = false;
let showWeak = true;
let enKeep: i32 = 10;
let obOn = true;
let obPoi: i32 = 1;
let obNear: i32 = 2;
let obExt: i32 = 15;
let chMode = true;
let chMin: i32 = 3;
let chW = true;
let chMo = true;
let chGate = true;
let chWQ1 = true;
let chFri = false;
let chMQ1 = false;
let chBrg = true;
let chNoQ1 = true;
let chBrk = true;
let chLab = true;
let tolA: f64 = 0.05;
let mrgA: f64 = 0.25;
let mrgHA: f64 = 0.1;
let gapA: f64 = 0.05;
let showSM = true;
let offs: i32 = 10;
let pDec: i32 = 2;
let showN: i32 = 2;
let htf1Sel: i32 = 0;
let htf2Sel: i32 = 0;

// chart / config
let nBar: i32 = 0;
let iv: f64 = Infinity;
let prevT: f64 = NaN;
let configured = false;
let kzOn = false;
let asiaOn = false;
let qtDayOk = false;
let qt90Ok = false;
let qtUOk = false;
let chOn = false;
let chNAv: i32 = 0;
let chMinE: i32 = 0;
let stySrc: i32 = 2;

// ATR TF กราฟ
let atr: f64 = NaN;
let atrN: i32 = 0;
let atrSum: f64 = 0.0;

// PDH/PDL · Asia
let dayKeyP: i32 = -1;
let dayHi: f64 = NaN;
let dayLo: f64 = NaN;
let pdh: f64 = NaN;
let pdl: f64 = NaN;
let usedPDH: f64 = NaN;
let usedPDL: f64 = NaN;
let inAsiaP = false;
let curAH: f64 = NaN;
let curAL: f64 = NaN;
let aH: f64 = NaN;
let aL: f64 = NaN;

// Liquidity swings
let sHP = new StaticArray<f64>(LQ_CAP);
let sHB = new StaticArray<i32>(LQ_CAP);
let sHT = new StaticArray<f64>(LQ_CAP);
let sHE = new StaticArray<bool>(LQ_CAP);
let sHn: i32 = 0;
let sLP = new StaticArray<f64>(LQ_CAP);
let sLB = new StaticArray<i32>(LQ_CAP);
let sLT = new StaticArray<f64>(LQ_CAP);
let sLE = new StaticArray<bool>(LQ_CAP);
let sLn: i32 = 0;
let lsHT: f64 = NaN;
let lsLT: f64 = NaN;

// Engine
let ss: i32 = 0;      // 0 ว่าง · 1 รอ Sweep · 2 รอ MSS · 3 รอ FVG · 31 MSS ยืนยัน
let dir: i32 = 0;
let zP: f64 = NaN;
let zTime: f64 = NaN;
let zSrc: i32 = 0;    // tf code ของ POI
let zTag: i32 = 0;    // tag bits · -1 = OB
let swWk: f64 = NaN;
let swBar: i32 = 0;
let swTm: f64 = NaN;
let mLvl: f64 = NaN;
let mT: f64 = NaN;
let mBody: f64 = NaN;
let mDisp: f64 = 0.0;
let swKey = false;
let swTag: i32 = 0;   // 0 · 1 EQL · 2 PDL · 3 Asia L · 4 EQH · 5 PDH · 6 Asia H
let kzHit = false;
let swChN: i32 = 0;
let swChP: i32 = -1;
let msId: i32 = -1;   // id เส้น MSS ที่กำลังรอ
let skipCode: i32 = 0; // 1 ยกเลิก Chain จบก่อน MSS · 2 ไม่มีเลเวลใน PD · 3 ข้ามจุดจาง
let skipDir: i32 = 0;

// Chain ของแท่งนี้
let chN: i32 = 0;
let chS: i32 = -1;
let chP: i32 = -1;
let chAct = false;
let chSig: i32 = -1;
let chT0: f64 = NaN;
let chWQ: i32 = -1;
let chMQ: i32 = -1;
let chSec: i32 = 0;
const chV = new StaticArray<i32>(5);
const chAv = new StaticArray<bool>(5);
// ผลจาก chainOf()
let rN: i32 = 0;
let rS: i32 = -1;
let rP: i32 = -1;

// จุดเข้า
let enN: i32 = 0;
let enHead: i32 = 0;
const enD = new StaticArray<i32>(EN_CAP);
const enEp = new StaticArray<f64>(EN_CAP);
const enSl = new StaticArray<f64>(EN_CAP);
const enTp = new StaticArray<f64>(EN_CAP);
const enT = new StaticArray<f64>(EN_CAP);
const enBar = new StaticArray<i32>(EN_CAP);
const enSt = new StaticArray<i32>(EN_CAP);   // 0 เปิด · 1 TP · -1 SL · -2 ล้ม · -3 TP ไม่แตะ · 2 หมดอายุ
const enTouch = new StaticArray<bool>(EN_CAP);
const enWeak = new StaticArray<bool>(EN_CAP);
const enWhy = new StaticArray<i32>(EN_CAP);
const enSc = new StaticArray<i32>(EN_CAP);
const enMax = new StaticArray<i32>(EN_CAP);
const enName = new StaticArray<i32>(EN_CAP); // -1 RBS/SBR · อื่น = tag bits
const enZSrc = new StaticArray<i32>(EN_CAP);
const enZTag = new StaticArray<i32>(EN_CAP);
const enLive = new StaticArray<bool>(EN_CAP);
const epOvArr = new StaticArray<bool>(EN_CAP);
let lastIdx: i32 = -1;
let lastCheck: i32 = 0; // bit mask เช็กลิสต์ของจุดล่าสุด
let lastKz = false;

// ───────── Drawing handles ─────────
const ID_LV_LINE: i32 = 0;     // 0..19
const ID_LV_LAB: i32 = 20;     // 20..39
const ID_OB_BOX: i32 = 40;     // 40..55
const ID_EV_LINE: i32 = 60;    // 60..119
const ID_EV_LAB: i32 = 120;    // 120..159
const ID_EN_LINE: i32 = 160;   // 160..279
const ID_EN_LAB: i32 = 280;    // 280..319
const ID_CH_LAB: i32 = 320;    // 320..331

let lvLines = new Array<LineHandle>(0);
let lvLabs = new Array<LabelHandle>(0);
let obBoxes = new Array<BoxHandle>(0);
let evLines = new Array<LineHandle>(0);
let evLabs = new Array<LabelHandle>(0);
let enLines = new Array<LineHandle>(0);
let enLabs = new Array<LabelHandle>(0);
let chLabs = new Array<LabelHandle>(0);
const lvLineLive = new StaticArray<bool>(20);
const lvLabLive = new StaticArray<bool>(20);
const obLive = new StaticArray<bool>(16);
const evLineLive = new StaticArray<bool>(EV_LINES);
const evLabLive = new StaticArray<bool>(EV_LABELS);
const enLineLive = new StaticArray<bool>(EN_CAP * 3);
const enLabLive = new StaticArray<bool>(EN_CAP);
const chLabLive = new StaticArray<bool>(CH_LABELS);
let evLineHead: i32 = 0;
let evLabHead: i32 = 0;
let chLabHead: i32 = 0;

function onStart(): void {
  htf1Sel = i32(p_htf1_tf());
  htf2Sel = i32(p_htf2_tf());
  htfL = i32(p_htf_pv_left());
  htfR = i32(p_htf_pv_right());
  showN = i32(p_show_htf_n());
  pvL = i32(p_pv_left());
  pvR = i32(p_pv_right());
  zoneSw = p_zone_sweep();
  zoneH = p_zone_hours();
  zAway = p_zone_away();
  sLen = i32(p_swing_len());
  liqAge = i32(p_liq_age());
  sGap = i32(p_sweep_gap());
  mssWin = i32(p_mss_win());
  reqDisp = pb_req_disp();
  dispAtr = p_disp_atr();
  reqFvg = pb_req_fvg();
  useKey = pb_use_key();
  eqTol = p_eq_tol();
  minMiss = i32(p_min_miss());
  needStory = pb_need_story();
  entryAt = i32(p_entry_at());
  confA = p_conf_atr();
  slA = p_sl_atr();
  minRR = p_min_rr();
  fbR = p_fb_rr();
  enExpH = p_entry_exp_h();
  reqPD = pb_req_pd();
  showWeak = pb_show_weak();
  enKeep = i32(p_entry_keep());
  obOn = pb_ob_on();
  obPoi = i32(p_ob_poi());
  obNear = i32(p_ob_near());
  obExt = i32(p_ob_ext());
  chMode = pb_chain_on();
  chMin = i32(p_chain_min());
  chW = pb_chain_week();
  chMo = pb_chain_month();
  chGate = pb_chain_gate();
  chWQ1 = pb_no_week_q1();
  chFri = pb_no_friday();
  chMQ1 = pb_no_month_q1();
  chBrg = pb_chain_bridge();
  chNoQ1 = pb_chain_no_q1();
  chBrk = pb_chain_break();
  chLab = pb_chain_label();
  tolA = p_tol_atr();
  mrgA = p_merge_atr();
  gapA = p_gap_atr();
  showSM = pb_show_sm();
  offs = i32(p_line_ext());
  pDec = i32(p_price_dec());

  ny = new Clock("America/New_York");
  nyT = new Clock("America/New_York");
  nyF = new Clock("America/New_York");
  nyF2 = new Clock("America/New_York");
  lvLines = new Array<LineHandle>(0);
  lvLabs = new Array<LabelHandle>(0);
  obBoxes = new Array<BoxHandle>(0);
  evLines = new Array<LineHandle>(0);
  evLabs = new Array<LabelHandle>(0);
  enLines = new Array<LineHandle>(0);
  enLabs = new Array<LabelHandle>(0);
  chLabs = new Array<LabelHandle>(0);
  for (let i: i32 = 0; i < 20; i++) { lvLines.push(draw.line(ID_LV_LINE + i)); lvLabs.push(draw.label(ID_LV_LAB + i)); }
  for (let i: i32 = 0; i < 16; i++) obBoxes.push(draw.box(ID_OB_BOX + i));
  for (let i: i32 = 0; i < EV_LINES; i++) evLines.push(draw.line(ID_EV_LINE + i));
  for (let i: i32 = 0; i < EV_LABELS; i++) evLabs.push(draw.label(ID_EV_LAB + i));
  for (let i: i32 = 0; i < EN_CAP * 3; i++) enLines.push(draw.line(ID_EN_LINE + i));
  for (let i: i32 = 0; i < EN_CAP; i++) enLabs.push(draw.label(ID_EN_LAB + i));
  for (let i: i32 = 0; i < CH_LABELS; i++) chLabs.push(draw.label(ID_CH_LAB + i));
}

// ───────── Helpers: ข้อความ ─────────
function sbPrice(v: f64): void { sb_f64(v, pDec); }
function sbTf(code: i32): void {
  if (code == 0) sb_text("TF กราฟ");
  else if (code == 24) sb_text("D");
  else { sb_text("H"); sb_int(i64(code)); }
}
function sbTags(m: i32): void {
  let first = true;
  if ((m & T_A) != 0) { sb_text("A"); first = false; }
  if ((m & T_V) != 0) { if (!first) sb_text("·"); sb_text("V"); first = false; }
  if ((m & T_RBS) != 0) { if (!first) sb_text("·"); sb_text("RBS"); first = false; }
  if ((m & T_SBR) != 0) { if (!first) sb_text("·"); sb_text("SBR"); first = false; }
  if ((m & T_OCL) != 0) { if (!first) sb_text("·"); sb_text("OCL"); }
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
function sbWhy(w: i32): void {
  if (w == 1) sb_text("Score ต่ำ");
  else if (w == 2) sb_text("Chain Q1 (สะสม)");
  else if (w == 3) sb_text("นอก Chain");
  else if (w == 4) sb_text("Q1 สัปดาห์ (จันทร์)");
  else if (w == 5) sb_text("วันศุกร์");
  else if (w == 6) sb_text("Q1 เดือน (สัปดาห์ที่ 1)");
}
function sbPhase(p: i32): void {
  if (p == 0) sb_text("Q1 สะสม");
  else if (p == 1) sb_text("Q2 หลอก");
  else if (p == 2) sb_text("Q3 วิ่งจริง");
  else if (p == 3) sb_text("Q4 ต่อ/กลับ");
  else if (p == 4) sb_text("Q4↔Q1 รอยต่อรอบ");
}
function sbSwTag(t: i32): void {
  if (t == 1) sb_text(" EQL");
  else if (t == 2) sb_text(" PDL");
  else if (t == 3) sb_text(" Asia L");
  else if (t == 4) sb_text(" EQH");
  else if (t == 5) sb_text(" PDH");
  else if (t == 6) sb_text(" Asia H");
}
function sbZone(src: i32, tag: i32): void {
  sbTf(src);
  sb_text(" ");
  if (tag < 0) sb_text("OB");
  else sbTags(tag);
}
function sb2(v: i32): void {
  if (v < 10) sb_text("0");
  sb_int(i64(v));
}
// เวลาไทย (UTC+7) HH:MM
function sbThai(t: f64): void {
  const s: i64 = (i64(t) + 25200) % 86400;
  sb2(i32(s / 3600));
  sb_text(":");
  sb2(i32((s % 3600) / 60));
}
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
function sbWkName(q: i32): void {
  if (q == 0) sb_text("จันทร์");
  else if (q == 1) sb_text("อังคาร");
  else if (q == 2) sb_text("พุธ");
  else if (q == 3) sb_text("พฤหัส");
  else sb_text("ศุกร์ / นอก Q");
}

// ───────── Helpers: Quarter / Chain ─────────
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
  const pz = chBrk && s >= 82800;
  chV[0] = qtUOk && !pz ? (s % 5400) / 1350 : -1;
  chV[1] = qt90Ok && !pz ? (s % 21600) / 5400 : -1;
  chV[2] = qtDayOk && !pz ? s / 21600 : -1;
  chV[3] = chW && !pz ? wq : -1;
  chV[4] = chMo && !pz ? mq : -1;
}
function sbChainTx(): void {
  let first = true;
  for (let i: i32 = 4; i >= 0; i--) {
    if (!chAv[i]) continue;
    if (!first) sb_text("-");
    if (chV[i] < 0) sb_text("x");
    else sb_int(i64(chV[i] + 1));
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

// ───────── Helpers: วาด ─────────
function colLine(h: LineHandle, kind: i32, a: i32): void {
  if (kind == 1) h.color(rgba(38, 166, 154, a));
  else if (kind == -1) h.color(rgba(239, 83, 80, a));
  else h.color(rgba(149, 152, 161, a));
}
function colLab(h: LabelHandle, kind: i32, a: i32): void {
  if (kind == 1) h.color(rgba(38, 166, 154, a));
  else if (kind == -1) h.color(rgba(239, 83, 80, a));
  else h.color(rgba(149, 152, 161, a));
}
function evLine(x1: f64, y1: f64, x2: f64, y2: f64, kind: i32, a: i32, style: i32): i32 {
  const id = evLineHead;
  evLineHead = (evLineHead + 1) % EV_LINES;
  const h = evLines[id];
  if (evLineLive[id]) h.delete();
  h.set(x1, y1, x2, y2);
  colLine(h, kind, a);
  h.width(1);
  if (style == 1) h.style(LineStyle.Dashed);
  else if (style == 2) h.style(LineStyle.Dotted);
  else h.style(LineStyle.Solid);
  evLineLive[id] = true;
  return id;
}
function evLineDel(id: i32): void {
  if (id >= 0 && evLineLive[id]) {
    evLines[id].delete();
    evLineLive[id] = false;
  }
}
// ข้อความต้องอยู่ใน sb แล้ว
function evLabel(x: f64, y: f64, kind: i32, a: i32): void {
  const id = evLabHead;
  evLabHead = (evLabHead + 1) % EV_LABELS;
  const h = evLabs[id];
  if (evLabLive[id]) h.delete();
  h.set(x, y).text(str_tag_sb);
  colLab(h, kind, a);
  h.size(10);
  evLabLive[id] = true;
}

// ───────── ATR · เป้าหมาย · จุดเข้า ─────────
function zAtrNow(): f64 {
  if (h1.on && h1.code == 1 && !isNaN(h1.atr)) return h1.atr;
  return atr;
}
// TP: เลเวล HTF Fresh ฝั่งตรงข้ามที่ห่างจาก Entry อย่างน้อย md
function targetOf(d: i32, md: f64, ref: f64): f64 {
  let t: f64 = NaN;
  for (let s: i32 = 0; s < 2; s++) {
    const pool = s == 0 ? h1.lv : h2.lv;
    if ((s == 0 && !h1.on) || (s == 1 && !h2.on)) continue;
    for (let i: i32 = 0; i < pool.n; i++) {
      if (!pool.fresh[i] || pool.kind[i] != -d) continue;
      const pr = pool.p[i];
      if (Math.abs(pr - ref) < md) continue;
      if (d == 1 && pr > ref && (isNaN(t) || pr < t)) t = pr;
      if (d == -1 && pr < ref && (isNaN(t) || pr > t)) t = pr;
    }
  }
  return t;
}
let epName: i32 = -1;
let epOv = false;
// Entry: เลือกเลเวล MSNR ในขา MSS (ระหว่างไส้ sweep กับราคาปัจจุบัน) · RBS/SBR = body ของแท่ง swing ที่ระดับ MSS
function entryOf(d: i32, wick: f64, rbs: f64, zp: f64, eq: f64, close: f64): f64 {
  let best: f64 = NaN;
  let bn: i32 = -1;
  for (let i: i32 = -1; i < lvL.n; i++) {
    let p: f64 = rbs;
    let nm: i32 = -1;
    if (i >= 0) {
      if (lvL.kind[i] != d || !lvL.fresh[i]) continue;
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
  const ct = Math.max(atr * confA, 1e-9);
  epName = bn;
  epOv = !isNaN(best) && Math.abs(best - zp) <= ct;
  return best;
}
function obHit(price: f64): bool {
  if (!obOn) return false;
  return obC.hit(price) || (h1.on && h1.ob.hit(price)) || (h2.on && h2.ob.hit(price));
}

// ───────── จุดเข้า: ป้าย + เส้น ─────────
function sbEntryText(i: i32): void {
  const d = enD[i];
  sb_text(d == 1 ? "▲ " : "▼ ");
  sbPrice(enEp[i]);
  sb_text(" · ");
  sbGrade(enSc[i], enMax[i]);
  sb_text(" · ");
  if (enName[i] < 0) sb_text(d == 1 ? "RBS" : "SBR");
  else sbTags(enName[i]);
  if (epOvArr[i]) sb_text(" ✦");
  sb_text(" · ");
  sbZone(enZSrc[i], enZTag[i]);
  if (enWeak[i]) { sb_text(" · "); sbWhy(enWhy[i]); }
  const st = enSt[i];
  if (st == 1) sb_text(" · ✓ TP");
  else if (st == -1) sb_text(" · ✗ SL");
  else if (st == -2) sb_text(" · ✗ ล้ม");
  else if (st == -3) sb_text(" · TP ไม่แตะ Entry");
  else if (st == 2) sb_text(" · หมดอายุ");
}
function enDraw(i: i32, x2: f64): void {
  const d = enD[i];
  const closed = enSt[i] != 0;
  const a: i32 = enWeak[i] ? 90 : closed ? 120 : 255;
  const a2: i32 = enWeak[i] ? 60 : closed ? 80 : 150;
  const x1 = enT[i];
  for (let k: i32 = 0; k < 3; k++) {
    const id = i * 3 + k;
    const h = enLines[id];
    if (enLineLive[id]) h.delete();
    const y = k == 0 ? enEp[i] : k == 1 ? enSl[i] : enTp[i];
    h.set(x1, y, x2, y);
    if (k == 0) colLine(h, d, a);
    else if (k == 1) colLine(h, -1, a2);
    else colLine(h, 1, a2);
    h.width(1);
    if (k == 0) h.style(LineStyle.Solid);
    else h.style(LineStyle.Dotted);
    enLineLive[id] = true;
  }
  const lb = enLabs[i];
  if (enLabLive[i]) lb.delete();
  sb_clear();
  sbEntryText(i);
  lb.set(x1, enEp[i]).text(str_tag_sb);
  colLab(lb, d, a);
  lb.size(10);
  enLabLive[i] = true;
}
function enClose(i: i32, st: i32): void {
  enSt[i] = st;
  enDraw(i, enT[i] + f64(offs) * iv);
}

// ───────── Main ─────────
function onBar(): void {
  const t = bar.time();
  const o = bar.open();
  const h = bar.high();
  const l = bar.low();
  const c = bar.close();
  const last = bar.isLast();

  ny.update(t);
  nyT.update(t + 21600.0);
  chSec = secOfTradeDay(ny);

  if (!last) {
    if (!isNaN(prevT) && t - prevT > 0 && t - prevT < iv) iv = t - prevT;
    prevT = t;
    nBar += 1;
    bO.push(o);
    bH.push(h);
    bL.push(l);
    bC.push(c);
    bT.push(t);
    if (!configured && nBar >= 12 && iv < Infinity) configure();
    if (configured) engine(t, o, h, l, c);
  }

  out_storyline(f64(storyNow()));
  out_chain_len(chAct ? f64(chN) : 0.0);
  if (last && configured) drawLast(t, c);
}

function configure(): void {
  configured = true;
  kzOn = iv <= 1800.0;
  asiaOn = iv <= 3600.0;
  qtDayOk = iv <= 3600.0 && i32(21600.0) % i32(iv) == 0;
  qt90Ok = iv <= 1800.0 && i32(5400.0) % i32(iv) == 0;
  qtUOk = iv <= 300.0;
  // HTF ต้องใหญ่กว่ากราฟ · ไม่ใหญ่กว่า → เลื่อนขึ้นอัตโนมัติ
  let p1: f64 = htf1Sel == 0 ? 3600.0 : 14400.0;
  if (p1 <= iv) p1 = iv < 14400.0 ? 14400.0 : 86400.0;
  let p2: f64 = htf2Sel == 0 ? 14400.0 : 86400.0;
  if (p2 <= p1) p2 = p1 < 14400.0 ? 14400.0 : 86400.0;
  if (p1 > iv && p1 < 86400.0 + 1.0) h1.setup(p1, p1 == 3600.0 ? 1 : p1 == 14400.0 ? 4 : 24, 1);
  if (p2 > iv && p2 > p1) h2.setup(p2, p2 == 14400.0 ? 4 : 24, 2);
  stySrc = h2.on ? 2 : 1;
  chAv[0] = qtUOk;
  chAv[1] = qt90Ok;
  chAv[2] = qtDayOk;
  chAv[3] = chW;
  chAv[4] = chMo;
  chNAv = (qtUOk ? 1 : 0) + (qt90Ok ? 1 : 0) + (qtDayOk ? 1 : 0) + (chW ? 1 : 0) + (chMo ? 1 : 0);
  chMinE = chMin < chNAv ? chMin : chNAv;
  chOn = chMode && qt90Ok;
}

function storyNow(): i32 {
  const a = stySrc == 2 ? h2.story : h1.story;
  if (a != 0) return a;
  return stySrc == 2 ? h1.story : h2.story;
}

function scMaxNow(): i32 {
  return 6 + (kzOn ? 1 : 0) + (chOn ? 1 : 0);
}

function engine(t: f64, o: f64, h: f64, l: f64, c: f64): void {
  const now = nBar;
  // ── ATR TF กราฟ
  const pc = bC.ago(1);
  const tr = isNaN(pc) ? h - l : Math.max(h - l, Math.max(Math.abs(h - pc), Math.abs(l - pc)));
  if (atrN < 14) {
    atrSum += tr;
    atrN += 1;
    atr = atrSum / f64(atrN);
  } else {
    atr = (atr * 13.0 + tr) / 14.0;
  }
  const tol = atr * tolA;
  const mt = Math.max(atr * mrgA, 1e-9);

  // ── TF ใหญ่ (แท่งก่อนหน้าปิด → คำนวณเลเวล / Storyline / OB ของ TF นั้น)
  const nyOff = f64(ny.offsetSec());
  h1.feed(t, nyOff, o, h, l, c, now);
  h2.feed(t, nyOff, o, h, l, c, now);

  // ── Chain ของแท่งนี้
  chWQ = wkQOf(nyT.weekday());
  chMQ = moQOf(nyT.weekday(), nyT.dayOfMonth());
  fillChain(chSec, chWQ, chMQ);
  chainOf();
  chN = rN;
  chS = rS;
  chP = rP;
  chAct = chOn && chMinE >= 2 && chN >= chMinE;
  let sig: i32 = -1;
  if (chAct) {
    sig = chS * 10 + chN;
    for (let i: i32 = 0; i < 5; i++) sig = sig * 5 + (chV[i] + 1);
  }
  const chNew = chAct && sig != chSig;
  chSig = sig;
  if (chNew) {
    chT0 = t;
    if (chLab) {
      const id = chLabHead;
      chLabHead = (chLabHead + 1) % CH_LABELS;
      const lb = chLabs[id];
      if (chLabLive[id]) lb.delete();
      sb_clear();
      sb_text("⛓ ");
      sbChainTx();
      lb.set(t, h + atr * 0.6).text(str_tag_sb);
      if (chP == 0) lb.color(rgba(149, 152, 161, 255));
      else if (chP == 1) lb.color(rgba(239, 83, 80, 255));
      else if (chP == 2) lb.color(rgba(38, 166, 154, 255));
      else if (chP == 3) lb.color(rgba(41, 98, 255, 255));
      else lb.color(rgba(255, 152, 0, 255));
      lb.size(10);
      chLabLive[id] = true;
    }
  }

  // ── PDH/PDL (วันเทรดเริ่ม 18:00 NY) · Asia H/L (19:00-02:00 NY)
  const dk = nyT.dayKey();
  if (dk != dayKeyP) {
    if (dayKeyP >= 0) { pdh = dayHi; pdl = dayLo; }
    dayKeyP = dk;
    dayHi = h;
    dayLo = l;
  } else {
    if (h > dayHi) dayHi = h;
    if (l < dayLo) dayLo = l;
  }
  const mN = ny.hour() * 60 + ny.minute();
  const inAsia = asiaOn && (mN >= 1140 || mN < 120);
  if (inAsia) {
    curAH = inAsiaP ? Math.max(curAH, h) : h;
    curAL = inAsiaP ? Math.min(curAL, l) : l;
  } else if (inAsiaP) {
    aH = curAH;
    aL = curAL;
  }
  inAsiaP = inAsia;
  const inKz = kzOn && ((mN >= 120 && mN < 300) || (mN >= 420 && mN < 600));
  const sty = storyNow();
  const zAtr = zAtrNow();

  // ── LTF MSNR levels (Pivot จาก Close · OCL)
  const ph = pivotHi(bC, pvL, pvR);
  const pl = pivotLo(bC, pvL, pvR);
  lvL.update(c, h, l, tol, now, false);
  // touch ของเลเวล LTF (ไส้แตะ = ไม่ Fresh)
  for (let i: i32 = 0; i < lvL.n; i++) {
    if (lvL.fresh[i] && now > lvL.born[i] && (lvL.kind[i] == -1 ? h >= lvL.p[i] - tol : l <= lvL.p[i] + tol)) lvL.fresh[i] = false;
  }
  if (!isNaN(ph)) lvL.add(ph, bT.ago(pvR), -1, T_A, now, mt);
  if (!isNaN(pl)) lvL.add(pl, bT.ago(pvR), 1, T_V, now, mt);
  const o1 = bO.ago(1);
  const c1 = bC.ago(1);
  if (!isNaN(c1)) {
    const g = Math.abs(o - c1) >= Math.max(gapA * atr, 1e-9);
    if (c1 < o1 && c < o && g) lvL.add(c1, bT.ago(1), -1, T_OCL, now, mt);
    if (c1 > o1 && c > o && g) lvL.add(c1, bT.ago(1), 1, T_OCL, now, mt);
  }

  // ── OB TF กราฟ + อัปเดตทุกโซน
  if (obOn) {
    obDetect(bO, bH, bL, bC, bT, atr, 3.0, true);
    if (obS) obC.push(true, obSTop, obSBot, obT1, now, 5);
    if (obD) obC.push(false, obDTop, obDBot, obT1, now, 5);
    obC.update(h, l, now);
    if (h1.on) h1.ob.update(h, l, now);
    if (h2.on) h2.ob.update(h, l, now);
  }

  // ── ติดตามผลจุดเข้า
  for (let i: i32 = 0; i < EN_CAP; i++) {
    if (!enLive[i] || enSt[i] != 0 || now <= enBar[i]) continue;
    const up = enD[i] == 1;
    if (!enTouch[i] && (up ? l <= enEp[i] : h >= enEp[i])) enTouch[i] = true;
    const slHit = up ? l <= enSl[i] : h >= enSl[i];
    const tpHit = up ? h >= enTp[i] : l <= enTp[i];
    if (slHit) enClose(i, -1);
    else if (tpHit) enClose(i, enTouch[i] ? 1 : -3);
    else if (t - enT[i] >= enExpH * 3600.0) enClose(i, 2);
  }

  // ── รอ MSS / เช็ก FVG
  const zoneAlive = !isNaN(zTime) && t - zTime <= zoneH * 3600.0;
  if (ss == 3) {
    const fvgOk = dir == 1 ? l > bH.ago(2) : h < bL.ago(2);
    if (fvgOk) ss = 31;
    else { evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0; }
  }
  if (ss == 2 && now > swBar) {
    if ((dir == 1 && l < swWk) || (dir == -1 && h > swWk)) {
      evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0;
    } else if ((dir == 1 && c > mLvl) || (dir == -1 && c < mLvl)) {
      const dispOk = !reqDisp || Math.abs(c - o) >= dispAtr * atr;
      if (dispOk) {
        mDisp = Math.abs(c - o);
        kzHit = kzHit || inKz;
        ss = reqFvg ? 3 : 31;
      } else { evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0; }
    } else if (now - swBar > mssWin) {
      evLineDel(msId); msId = -1; ss = zoneAlive ? 1 : 0;
    } else if (msId >= 0 && evLineLive[msId]) {
      evLines[msId].setXy2(t, mLvl);
    }
  }
  // ── D: Sweep เกิดใน Chain แล้ว Chain จบก่อน MSS → ยกเลิก Setup
  if (ss == 2 && chOn && chGate && swChN > 0 && !chAct) {
    evLineDel(msId); msId = -1;
    skipCode = 1; skipDir = dir;
    ss = zoneAlive ? 1 : 0;
  }

  // ── MSS ยืนยัน → จุดเข้าที่เลเวล MSNR
  if (ss == 31) {
    const mx = reqFvg ? bT.ago(1) : t;
    if (showSM) {
      evLineDel(msId);
      evLine(mT, mLvl, mx, mLvl, dir, 255, 0);
      sb_clear();
      sb_text("MSS");
      evLabel(mx, mLvl, dir, 255);
    }
    msId = -1;
    // ขาของ MSS: ไส้ sweep → จุดสุดหลัง sweep · 50% = Premium / Discount
    let legX = swWk;
    const back = now - swBar < 300 ? now - swBar : 300;
    for (let j: i32 = 0; j <= back; j++) legX = dir == 1 ? Math.max(legX, bH.ago(j)) : Math.min(legX, bL.ago(j));
    const eq = (swWk + legX) / 2.0;
    const ep = entryOf(dir, swWk, mBody, zP, eq, c);
    const inPD = !isNaN(ep) && (dir == 1 ? ep <= eq : ep >= eq);
    const dOk = mDisp >= dispAtr * atr;
    const fOk = reqFvg || (dir == 1 ? l > bH.ago(2) : h < bL.ago(2));
    const kzOk = kzOn && kzHit;
    const obOk = !isNaN(ep) && obHit(ep);
    // ⛓ Chain B: อยู่ใน Chain ตอน Sweep หรือตอน MSS · Q2 / Q4↔Q1 = Sweep ต้องเกิดใน Chain · Q3 / Q4 = ตามทิศ Storyline
    const chSw = swChN > 0;
    const inCh = chOn && (chAct || chSw);
    const chPU = chAct ? chP : swChP;
    const chB = inCh && ((chPU == 1 || chPU == 4) ? chSw && swChP == chPU : (chPU == 2 || chPU == 3) ? sty == dir : false);
    let sc: i32 = (swKey ? 1 : 0) + (dOk ? 1 : 0) + (fOk ? 1 : 0) + (epOv ? 1 : 0) + (inPD ? 1 : 0) + (kzOk ? 1 : 0) + (obOk ? 1 : 0) + (chB ? 1 : 0);
    const mx2 = scMaxNow();
    // D: แท่ง MSS อยู่ใน Chain + Sweep เกิดก่อน Chain เริ่มไม่เกิน 90 นาที · E: Q1 สัปดาห์ / ศุกร์ / Q1 เดือน
    const chGOk = chAct && !isNaN(swTm) && !isNaN(chT0) && swTm >= chT0 - 5400.0;
    let why: i32 = 0;
    if (chOn && chNoQ1 && inCh && chPU == 0) why = 2;
    else if (chOn && chGate && !chGOk) why = 3;
    else if (chWQ1 && chWQ == 0) why = 4;
    else if (chFri && chWQ == -1) why = 5;
    else if (chMQ1 && chMQ == 0) why = 6;
    const isLow = sc < mx2 - minMiss;
    if (isLow) why = 1;
    lastCheck = (swKey ? 1 : 0) | (dOk ? 2 : 0) | (fOk ? 4 : 0) | (epOv ? 8 : 0) | (inPD ? 16 : 0) | (kzOk ? 32 : 0) | (obOk ? 64 : 0) | (chB ? 128 : 0);
    lastKz = kzOn;
    if (isNaN(ep)) {
      skipCode = 2; skipDir = dir;
      ss = 0;
    } else {
      const weak = why != 0;
      if (weak && !showWeak) {
        skipCode = 3; skipDir = dir;
        ss = 0;
      } else {
        skipCode = 0;
        const sl = dir == 1 ? swWk - slA * atr : swWk + slA * atr;
        const risk = Math.max(Math.abs(ep - sl), 1e-9);
        let tp = targetOf(dir, risk * minRR, ep);
        if (isNaN(tp)) tp = ep + f64(dir) * risk * fbR;
        // MSS ฝั่งตรงข้ามเกิดแล้ว → จุดเข้าเดิมที่ยังเปิดฝั่งตรงข้าม = ล้ม
        for (let i: i32 = 0; i < EN_CAP; i++) {
          if (enLive[i] && enSt[i] == 0 && enD[i] == -dir) enClose(i, -2);
        }
        // เก็บจุดเข้า (ring ขนาด entry_keep)
        const keep = enKeep < EN_CAP ? enKeep : EN_CAP;
        const k = enHead;
        enHead = (enHead + 1) % keep;
        if (enLive[k]) {
          for (let q: i32 = 0; q < 3; q++) { const id = k * 3 + q; if (enLineLive[id]) { enLines[id].delete(); enLineLive[id] = false; } }
          if (enLabLive[k]) { enLabs[k].delete(); enLabLive[k] = false; }
        }
        enLive[k] = true;
        enD[k] = dir;
        enEp[k] = ep;
        enSl[k] = sl;
        enTp[k] = tp;
        enT[k] = t;
        enBar[k] = now;
        enSt[k] = 0;
        enTouch[k] = false;
        enWeak[k] = weak;
        enWhy[k] = why;
        enSc[k] = sc;
        enMax[k] = mx2;
        enName[k] = epName;
        epOvArr[k] = epOv;
        enZSrc[k] = zSrc;
        enZTag[k] = zTag;
        if (enN < keep) enN += 1;
        lastIdx = k;
        enDraw(k, t + f64(offs) * iv);
        if (!weak) {
          if (dir == 1) out_sig_buy(1.0);
          else out_sig_sell(1.0);
        }
        ss = 0;
      }
    }
  }

  // ── โซนหมดอายุ / ราคาวิ่งทะลุโซน / วิ่งออก
  if (ss == 1) {
    const runThrough = dir == 1 ? c < zP - zoneSw * zAtr - tol : c > zP + zoneSw * zAtr + tol;
    const runAway = dir == 1 ? c > zP + zAway * zAtr : c < zP - zAway * zAtr;
    if (!zoneAlive || runThrough || runAway) ss = 0;
  }

  // ── แตะเลเวล HTF Fresh → เปิดโซนรอ Sweep
  for (let s: i32 = 0; s < 2; s++) {
    const hf = s == 0 ? h1 : h2;
    if (!hf.on) continue;
    const pool = hf.lv;
    const tlH = isNaN(hf.atr) ? tol : hf.atr * tolA;
    for (let i: i32 = 0; i < pool.n; i++) {
      if (!pool.fresh[i] || now <= pool.born[i]) continue;
      const k = pool.kind[i];
      const pr = pool.p[i];
      if ((k == -1 && h >= pr - tlH) || (k == 1 && l <= pr + tlH)) {
        pool.fresh[i] = false;
        if (ss <= 1 && (!needStory || sty == k)) {
          ss = 1;
          dir = k;
          zP = pr;
          zTime = t;
          zSrc = hf.code;
          zTag = pool.tags[i];
          skipCode = 0;
        }
      }
    }
  }
  // ── แตะโซน OB (TF ใหญ่ / ทุก OB) → เปิดโซนรอ Sweep · ขอบใกล้ราคา = zP
  if (obOn && obPoi > 0 && ss <= 1) {
    for (let s: i32 = 0; s < 3; s++) {
      if (s == 0 && obPoi != 2) continue;
      const pool = s == 0 ? obC : s == 1 ? h1.ob : h2.ob;
      if (s == 1 && !h1.on) continue;
      if (s == 2 && !h2.on) continue;
      for (let i: i32 = 0; i < pool.n; i++) {
        if (pool.touch[i] != now) continue;
        const od = pool.sup[i] ? -1 : 1;
        if (needStory && sty != od) continue;
        ss = 1;
        dir = od;
        zP = pool.sup[i] ? pool.bot[i] : pool.top[i];
        zTime = t;
        zSrc = s == 0 ? 0 : s == 1 ? h1.code : h2.code;
        zTag = -1;
        skipCode = 0;
      }
    }
  }

  // ── Liquidity swings (ไส้) + Sweep
  const sph = pivotHi(bH, sLen, sLen);
  const spl = pivotLo(bL, sLen, sLen);
  const eqT = Math.max(eqTol * atr, 1e-9);
  if (!isNaN(sph)) {
    let isEq = false;
    for (let i: i32 = 0; i < sHn; i++) if (Math.abs(sHP[i] - sph) <= eqT) { sHE[i] = true; isEq = true; }
    if (sHn >= LQ_CAP) lqRemoveH(0);
    sHP[sHn] = sph; sHB[sHn] = now - sLen; sHT[sHn] = bT.ago(sLen); sHE[sHn] = isEq; sHn += 1;
    lsHT = bT.ago(sLen);
  }
  if (!isNaN(spl)) {
    let isEq = false;
    for (let i: i32 = 0; i < sLn; i++) if (Math.abs(sLP[i] - spl) <= eqT) { sLE[i] = true; isEq = true; }
    if (sLn >= LQ_CAP) lqRemoveL(0);
    sLP[sLn] = spl; sLB[sLn] = now - sLen; sLT[sLn] = bT.ago(sLen); sLE[sLn] = isEq; sLn += 1;
    lsLT = bT.ago(sLen);
  }
  let uSwP: f64 = NaN;
  let uSwT: f64 = NaN;
  let uKey = false;
  let uTag: i32 = 0;
  let dSwP: f64 = NaN;
  let dSwT: f64 = NaN;
  let dKey = false;
  let dTag: i32 = 0;
  for (let i: i32 = sLn - 1; i >= 0; i--) {
    const p = sLP[i];
    if (now - sLB[i] > liqAge) { lqRemoveL(i); continue; }
    if (l < p) {
      if (c > p && now - sLB[i] - 1 >= sGap) {
        if (sLE[i]) { uKey = true; uTag = 1; }
        if (isNaN(uSwP) || p < uSwP) { uSwP = p; uSwT = sLT[i]; }
      }
      lqRemoveL(i);
    }
  }
  for (let i: i32 = sHn - 1; i >= 0; i--) {
    const p = sHP[i];
    if (now - sHB[i] > liqAge) { lqRemoveH(i); continue; }
    if (h > p) {
      if (c < p && now - sHB[i] - 1 >= sGap) {
        if (sHE[i]) { dKey = true; dTag = 4; }
        if (isNaN(dSwP) || p > dSwP) { dSwP = p; dSwT = sHT[i]; }
      }
      lqRemoveH(i);
    }
  }
  // Key liquidity: PDH/PDL · Asia H/L (ไส้ทะลุแล้วปิดกลับ)
  const pdOn = iv < 86400.0;
  const hitPDL = useKey && pdOn && !isNaN(pdl) && l < pdl && c > pdl && (isNaN(usedPDL) || pdl != usedPDL);
  const hitAL = useKey && asiaOn && !isNaN(aL) && !inAsia && l < aL && c > aL;
  const hitPDH = useKey && pdOn && !isNaN(pdh) && h > pdh && c < pdh && (isNaN(usedPDH) || pdh != usedPDH);
  const hitAH = useKey && asiaOn && !isNaN(aH) && !inAsia && h > aH && c < aH;
  if (hitPDL || hitAL) {
    const kp = hitPDL ? pdl : aL;
    uKey = true;
    uTag = hitPDL ? 2 : 3;
    if (isNaN(uSwP) || kp < uSwP) uSwP = kp;
    if (isNaN(uSwT)) uSwT = isNaN(lsHT) ? bT.ago(20) : lsHT;
  }
  if (hitPDH || hitAH) {
    const kp = hitPDH ? pdh : aH;
    dKey = true;
    dTag = hitPDH ? 5 : 6;
    if (isNaN(dSwP) || kp > dSwP) dSwP = kp;
    if (isNaN(dSwT)) dSwT = isNaN(lsLT) ? bT.ago(20) : lsLT;
  }
  // Sweep นับเฉพาะในโซน HTF และตรงทิศ · ระดับ MSS = high/low สุดของขาที่ส่งราคาไป sweep
  const bullSw = ss == 1 && dir == 1 && !isNaN(uSwP) && l <= zP + zoneSw * zAtr;
  const bearSw = ss == 1 && dir == -1 && !isNaN(dSwP) && h >= zP - zoneSw * zAtr;
  if (bullSw || bearSw) {
    const swT = bullSw ? uSwT : dSwT;
    const swP = bullSw ? uSwP : dSwP;
    let m: f64 = NaN;
    let mtm: f64 = NaN;
    let mb: f64 = NaN;
    for (let j: i32 = 1; j <= 300; j++) {
      const tj = bT.ago(j);
      if (isNaN(tj) || isNaN(swT) || tj < swT) break;
      if (bullSw && (isNaN(m) || bH.ago(j) > m)) { m = bH.ago(j); mtm = tj; mb = Math.max(bO.ago(j), bC.ago(j)); }
      if (bearSw && (isNaN(m) || bL.ago(j) < m)) { m = bL.ago(j); mtm = tj; mb = Math.min(bO.ago(j), bC.ago(j)); }
    }
    if (!isNaN(m) && ((bullSw && m > c) || (bearSw && m < c))) {
      ss = 2;
      swWk = bullSw ? l : h;
      swBar = now;
      mLvl = m;
      mT = mtm;
      mBody = mb;
      swKey = bullSw ? uKey : dKey;
      swTag = bullSw ? uTag : dTag;
      kzHit = inKz;
      swChN = chAct ? chN : 0;
      swChP = chAct ? chP : -1;
      swTm = t;
      if (bullSw && hitPDL) usedPDL = pdl;
      if (bullSw && hitAL) aL = NaN;
      if (bearSw && hitPDH) usedPDH = pdh;
      if (bearSw && hitAH) aH = NaN;
      if (showSM) {
        evLine(swT, swP, t, swP, 0, 255, 2);
        sb_clear();
        sb_text("Sweep");
        sbSwTag(swTag);
        evLabel(t, swWk, 0, 255);
        msId = evLine(mtm, m, t, m, bullSw ? 1 : -1, 150, 1);
      }
    }
  }
}

function lqRemoveH(i: i32): void {
  for (let j: i32 = i; j < sHn - 1; j++) { sHP[j] = sHP[j + 1]; sHB[j] = sHB[j + 1]; sHT[j] = sHT[j + 1]; sHE[j] = sHE[j + 1]; }
  if (sHn > 0) sHn -= 1;
}
function lqRemoveL(i: i32): void {
  for (let j: i32 = i; j < sLn - 1; j++) { sLP[j] = sLP[j + 1]; sLB[j] = sLB[j + 1]; sLT[j] = sLT[j + 1]; sLE[j] = sLE[j + 1]; }
  if (sLn > 0) sLn -= 1;
}

// ───────── Render (แท่งสุดท้าย): เลเวล HTF ใกล้ราคา · โซน OB · Dashboard ─────────
// เลือกเลเวล HTF ใกล้ราคาที่สุด n ตัวต่อฝั่ง (ไม่ซ้ำ)
const pickSrc = new StaticArray<i32>(20);
const pickIdx = new StaticArray<i32>(20);
let pickN: i32 = 0;

function pickLevels(c: f64, side: i32): void {
  let prevD: f64 = -1.0;
  for (let r: i32 = 0; r < showN; r++) {
    let bestD: f64 = Infinity;
    let bs: i32 = -1;
    let bi: i32 = -1;
    for (let s: i32 = 0; s < 2; s++) {
      const hf = s == 0 ? h1 : h2;
      if (!hf.on) continue;
      const pool = hf.lv;
      for (let i: i32 = 0; i < pool.n; i++) {
        if (!pool.fresh[i] || pool.kind[i] != side) continue;
        const pr = pool.p[i];
        if (side == 1 && pr > c) continue;
        if (side == -1 && pr < c) continue;
        const d = Math.abs(pr - c);
        if (d <= prevD) continue;
        if (d < bestD) { bestD = d; bs = s; bi = i; }
      }
    }
    if (bi < 0) break;
    prevD = bestD;
    pickSrc[pickN] = bs;
    pickIdx[pickN] = bi;
    pickN += 1;
  }
}

function drawLast(t: f64, c: f64): void {
  const xR = t + f64(offs) * iv;
  // ── เลเวล HTF
  pickN = 0;
  pickLevels(c, 1);
  pickLevels(c, -1);
  for (let i: i32 = 0; i < 20; i++) {
    if (i < pickN) {
      const hf = pickSrc[i] == 0 ? h1 : h2;
      const pool = hf.lv;
      const j = pickIdx[i];
      const pr = pool.p[j];
      const k = pool.kind[j];
      const ln = lvLines[i];
      if (lvLineLive[i]) ln.delete();
      ln.set(pool.t0[j], pr, xR, pr);
      if ((pool.tags[j] & T_OCL) != 0 && pool.tags[j] == T_OCL) ln.color(rgba(171, 71, 188, 255));
      else colLine(ln, k, 255);
      ln.width(1);
      lvLineLive[i] = true;
      const lb = lvLabs[i];
      if (lvLabLive[i]) lb.delete();
      sb_clear();
      sbTf(hf.code);
      sb_text(" ");
      sbTags(pool.tags[j]);
      if (ss == 1 && Math.abs(zP - pr) <= 1e-9) sb_text(" ◎");
      lb.set(xR, pr).text(str_tag_sb);
      colLab(lb, k, 255);
      lb.size(10);
      lvLabLive[i] = true;
    } else {
      if (lvLineLive[i]) { lvLines[i].delete(); lvLineLive[i] = false; }
      if (lvLabLive[i]) { lvLabs[i].delete(); lvLabLive[i] = false; }
    }
  }
  // ── โซน OB ใกล้ราคา (ฝั่งละ ob_near)
  let used: i32 = 0;
  if (obOn && obNear > 0) {
    for (let side: i32 = 0; side < 2; side++) {
      const wantSup = side == 0;
      let prevD: f64 = -1.0;
      for (let r: i32 = 0; r < obNear && used < 16; r++) {
        let bestD: f64 = Infinity;
        let bs: i32 = -1;
        let bi: i32 = -1;
        for (let s: i32 = 0; s < 3; s++) {
          const pool = s == 0 ? obC : s == 1 ? h1.ob : h2.ob;
          if (s == 1 && !h1.on) continue;
          if (s == 2 && !h2.on) continue;
          for (let i: i32 = 0; i < pool.n; i++) {
            if (pool.sup[i] != wantSup) continue;
            const mid = (pool.top[i] + pool.bot[i]) / 2.0;
            const d = Math.abs(mid - c);
            if (d <= prevD) continue;
            if (d < bestD) { bestD = d; bs = s; bi = i; }
          }
        }
        if (bi < 0) break;
        prevD = bestD;
        const pool = bs == 0 ? obC : bs == 1 ? h1.ob : h2.ob;
        const bx = obBoxes[used];
        if (obLive[used]) bx.delete();
        const right = t + f64(obExt) * iv;
        bx.set(pool.t[bi], pool.top[bi], right, pool.bot[bi]);
        if (pool.mit[bi]) bx.fill(rgba(149, 152, 161, 30));
        else if (bs == 0) { if (wantSup) bx.fill(rgba(239, 83, 80, 30)); else bx.fill(rgba(38, 166, 154, 30)); }
        else { if (wantSup) bx.fill(rgba(156, 39, 176, 45)); else bx.fill(rgba(0, 150, 136, 45)); }
        sb_clear();
        sbTf(bs == 0 ? 0 : bs == 1 ? h1.code : h2.code);
        sb_text(wantSup ? " Supply OB" : " Demand OB");
        bx.text(str_tag_sb).textColor(rgba(200, 200, 200, 255)).fontSize(9);
        obLive[used] = true;
        used += 1;
      }
    }
  }
  for (let i: i32 = used; i < 16; i++) if (obLive[i]) { obBoxes[i].delete(); obLive[i] = false; }

  // ── Dashboard
  const sty = storyNow();
  sb_clear();
  if (sty == 1) sb_text("▲ ขาขึ้น");
  else if (sty == -1) sb_text("▼ ขาลง");
  else sb_text("— ยังไม่มี");
  sb_text(" (");
  sbTf(stySrc == 2 ? h2.code : h1.code);
  sb_text(")");
  str_d_story_sb();

  // ⛓ Chain ตอนนี้ (เวลาจริง) + Chain ถัดไป
  sb_clear();
  if (!chOn) {
    sb_text(chMode ? "ใช้กราฟ ≤ M30" : "ปิด");
  } else {
    nyF.update(t);
    nyF2.update(t + 21600.0);
    const s0 = secOfTradeDay(nyF);
    fillChain(s0, wkQOf(nyF2.weekday()), moQOf(nyF2.weekday(), nyF2.dayOfMonth()));
    chainOf();
    const nowAct = chMinE >= 2 && rN >= chMinE;
    if (nowAct) {
      sbChainTx();
      sb_text(" · ");
      sbPhase(rP);
      sb_text(" · เหลือ ");
      sbDur(chRem(s0, rS, rN));
    } else {
      sb_text("ไม่อยู่ใน Chain");
    }
    // หา Chain ถัดไป: ไล่ทีละช่วงของระดับเล็กสุด (ข้ามเสาร์-อาทิตย์) ภายใน 8 วัน
    const step: f64 = qtUOk ? 1350.0 : 5400.0;
    let tk = t - f64(s0 % i32(step)) + step;
    let found = false;
    let inCur = nowAct;
    for (let k: i32 = 0; k < 520 && !found; k++) {
      nyF.update(tk);
      nyF2.update(tk + 21600.0);
      const wd = nyF2.weekday();
      if (wd != 0 && wd != 6) {
        const s1 = secOfTradeDay(nyF);
        fillChain(s1, wkQOf(wd), moQOf(wd, nyF2.dayOfMonth()));
        chainOf();
        const act = chMinE >= 2 && rN >= chMinE;
        if (act && !inCur) {
          found = true;
          sb_text(" · ถัดไป ");
          sbChainTx();
          sb_text(" ");
          sbThai(tk);
          sb_text(" น.");
          if (tk - t > 86400.0) { sb_text(" (อีก "); sb_int(i64((tk - t) / 86400.0)); sb_text(" วัน)"); }
        }
        if (!act) inCur = false;
      }
      tk += step;
    }
  }
  str_d_chain_sb();

  // QT สัปดาห์ · เดือน
  sb_clear();
  const wq = wkQOf(nyT.weekday());
  const mq = moQOf(nyT.weekday(), nyT.dayOfMonth());
  sbWkName(wq);
  if (wq >= 0) { sb_text(" = Q"); sb_int(i64(wq + 1)); }
  sb_text(" · เดือน ");
  if (mq >= 0) { sb_text("สัปดาห์ที่ "); sb_int(i64(mq + 1)); sb_text(" = Q"); sb_int(i64(mq + 1)); }
  else sb_text("นอก Q");
  if ((chWQ1 && wq == 0) || (chFri && wq == -1) || (chMQ1 && mq == 0)) sb_text(" · ⚠ ไม่ตั้งไม้");
  str_d_wkmo_sb();

  // สถานะ Engine
  sb_clear();
  if (ss == 1) {
    sb_text(dir == 1 ? "◎ รอ Sweep ▲ " : "◎ รอ Sweep ▼ ");
    sbPrice(zP);
    sb_text(" (");
    sbZone(zSrc, zTag);
    sb_text(")");
  } else if (ss == 2 || ss == 3) {
    sb_text(dir == 1 ? "รอ MSS ▲ ปิดเหนือ " : "รอ MSS ▼ ปิดใต้ ");
    sbPrice(mLvl);
    sbSwTag(swTag);
  } else if (skipCode == 1) {
    sb_text(skipDir == 1 ? "▲ " : "▼ ");
    sb_text("ยกเลิก · Chain จบก่อน MSS");
  } else if (skipCode == 2) {
    sb_text(skipDir == 1 ? "▲ " : "▼ ");
    sb_text("ข้าม · ไม่มีเลเวลใน Discount/Premium");
  } else if (skipCode == 3) {
    sb_text(skipDir == 1 ? "▲ " : "▼ ");
    sb_text("ข้าม · จุดเข้าจาง (ปิดการแสดงไว้)");
  } else {
    sb_text("รอราคาแตะเลเวล HTF / OB");
  }
  str_d_state_sb();

  // จุดเข้าล่าสุด
  sb_clear();
  if (lastIdx >= 0 && enLive[lastIdx]) {
    sbEntryText(lastIdx);
    sb_text(" · SL ");
    sbPrice(enSl[lastIdx]);
    sb_text(" · TP ");
    sbPrice(enTp[lastIdx]);
    sb_text(" · ");
    sbThai(enT[lastIdx]);
  } else {
    sb_text("ยังไม่มี");
  }
  str_d_last_sb();

  // เช็กลิสต์ของจุดล่าสุด
  sb_clear();
  if (lastIdx >= 0) {
    sb_text((lastCheck & 1) != 0 ? "✓Key " : "✗Key ");
    sb_text((lastCheck & 2) != 0 ? "✓Disp " : "✗Disp ");
    sb_text((lastCheck & 4) != 0 ? "✓FVG " : "✗FVG ");
    sb_text((lastCheck & 8) != 0 ? "✓HTF " : "✗HTF ");
    sb_text((lastCheck & 16) != 0 ? "✓PD " : "✗PD ");
    if (lastKz) sb_text((lastCheck & 32) != 0 ? "✓KZ " : "✗KZ ");
    sb_text((lastCheck & 64) != 0 ? "✓OB " : "✗OB ");
    if (chOn) sb_text((lastCheck & 128) != 0 ? "✓⛓" : "✗⛓");
  } else {
    sb_text("—");
  }
  str_d_check_sb();
}
