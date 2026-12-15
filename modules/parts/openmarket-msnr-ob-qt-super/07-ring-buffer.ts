// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 07 · Ring buffer ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 369–427) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–06 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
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
  // แก้ค่าตัวล่าสุด (แท่ง TF ใหญ่ที่ยังไม่ปิด)
  setLast(v: f64): void {
    if (this.cnt == 0) return;
    this.buf[(this.idx - 1 + this.n) % this.n] = v;
  }
  ago(k: i32): f64 {
    if (k < 0 || k >= this.cnt) return NaN;
    return this.buf[(this.idx - 1 - k + this.n * 2) % this.n];
  }
  // ต่ำสุด / สูงสุดของ len ตัวล่าสุด เริ่มที่ k แท่งก่อน (ข้าม NaN)
  lowest(len: i32, k: i32): f64 {
    let r: f64 = NaN;
    for (let j: i32 = k; j < k + len; j++) r = nmin(r, this.ago(j));
    return r;
  }
  highest(len: i32, k: i32): f64 {
    let r: f64 = NaN;
    for (let j: i32 = k; j < k + len; j++) r = nmax(r, this.ago(j));
    return r;
  }
  reset(): void {
    this.idx = 0;
    this.cnt = 0;
  }
}

// pivot บน ring (ค่าที่ R แท่งก่อน สูง/ต่ำกว่าทั้งซ้ายและขวา) · NaN = ไม่ใช่ pivot
function pivotHi(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  if (isNaN(v)) return NaN;
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) >= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) > v) return NaN;
  return v;
}
function pivotLo(r: Ring, L: i32, R: i32): f64 {
  if (r.cnt < L + R + 1) return NaN;
  const v = r.ago(R);
  if (isNaN(v)) return NaN;
  for (let k: i32 = 0; k < R; k++) if (r.ago(k) <= v) return NaN;
  for (let k: i32 = R + 1; k <= R + L; k++) if (r.ago(k) < v) return NaN;
  return v;
}

