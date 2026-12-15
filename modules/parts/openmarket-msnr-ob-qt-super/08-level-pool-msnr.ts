// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 08 · Level pool (MSNR) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 428–494) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–07 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Level pool (MSNR) ─────────
class LvPool {
  p: StaticArray<f64> = new StaticArray<f64>(LV_CAP);
  t0: StaticArray<f64> = new StaticArray<f64>(LV_CAP);
  kind: StaticArray<i32> = new StaticArray<i32>(LV_CAP); // 1 แนวรับ · -1 แนวต้าน
  base: StaticArray<i32> = new StaticArray<i32>(LV_CAP); // ชนิดหลัก (A/V/QM/OCL/RBS/SBR)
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
  // รวมกับเลเวลชนิดเดียวกันที่ใกล้กัน (ต่อ tag) · ไม่มี → เพิ่มใหม่ (เกิน cap ลบตัวเก่าสุด)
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
  // ปิดทะลุ → A กลายเป็น RBS / V กลายเป็น SBR · ชนิดอื่นลบ · ไส้แตะ = ไม่ Fresh (markTouch)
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

