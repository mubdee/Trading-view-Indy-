// ═══ MODULE PART: openmarket-sweep-mss · 00 · ส่วนหัว / ตั้งค่า (ก่อนหัวข้อแรก) ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sweep-mss/main/sweep-mss-main.ts (บรรทัด 1–39) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: —
// ─────────────────────────────────────
//@lang=wrun-ts
// ════════════════════════════════════════════════════════════════
// Sweep + MSS — OpenMarket (wrun) · v3 · 2026-11-29
// พอร์ตจาก Pine: tradingview/sweep-mss/main (v6 + อัปเดต v3)
// repo mubdee/Trading-view-Indy- · ใช้กับ OpenMarket (openmarket.xyz) เท่านั้น
//
// เปิดกราฟเล็ก (เช่น M5) → ตรวจจับโครงสร้างบน TF ใหญ่ 3 ชุด (ค่าเริ่ม M30 · H1 · H4)
//   Sweep = ไส้ของแท่ง TF ใหญ่เลย swing แล้วปิดกลับ (ไส้ต้องลึก 0.05–2 ATR ของ TF นั้น · v3)
//   MSS   = แท่ง TF ใหญ่ปิดด้วยเนื้อทะลุ high/low ต้นขาที่ส่งราคาไป sweep ภายใน N แท่ง
//   ไส้เลยปลายไส้แท่ง Sweep ก่อน MSS = ยกเลิก · ไส้ทะลุระดับ MSS แต่ปิดไม่ผ่าน = รอปิดด้วยเนื้อ
// · ใช้แท่ง TF ใหญ่ที่ปิดแล้วเท่านั้น (ไม่ repaint) · เส้น/ป้ายวางที่แท่งจริงบนกราฟเล็ก
// · swing / ระดับ MSS เดียวกันหลาย TF → รวมเป็นป้ายเดียว (TF ใหญ่เป็นเส้นหลัก)
// · ใช้ 1 slot · ตั้ง Alert บน cloud ได้ (Sweep / MSS ทั้งสองทิศ)
// ════════════════════════════════════════════════════════════════

// ───────── Settings ─────────
param.bool("u1", true, { label: "TF 1", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t1" });
param.choice("tf1", ["M15", "M30", "H1", "H4", "D"], "M30", { label: "", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t1", when: "u1" });
param.bool("u2", true, { label: "TF 2", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t2" });
param.choice("tf2", ["M15", "M30", "H1", "H4", "D"], "H1", { label: "", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t2", when: "u2" });
param.bool("u3", true, { label: "TF 3", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t3" });
param.choice("tf3", ["M15", "M30", "H1", "H4", "D"], "H4", { label: "", group: "Setup/ทามเฟรมที่ตรวจจับ (เปิดกราฟเล็ก เช่น M5)", row: "t3", when: "u3" });
param.int("piv_len", 3, { min: 1, max: 10, label: "Swing length", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.int("liq_age", 60, { min: 5, max: 300, label: "กวาดเฉพาะ swing ที่เกิดภายใน (แท่ง)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.int("gap", 2, { min: 1, max: 20, label: "แท่ง Sweep ต้องห่างจากแท่ง swing อย่างน้อย (แท่ง)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.int("mss_win", 20, { min: 2, max: 200, label: "MSS ต้องเกิดภายใน (แท่งหลัง Sweep)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)" });
param.number("sw_min", 0.05, { min: 0, max: 2, step: 0.05, label: "ไส้ Sweep ลึกอย่างน้อย (x ATR)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)", row: "dp" });
param.number("sw_max", 2.0, { min: 0, max: 10, step: 0.1, label: "ลึกไม่เกิน (x ATR · 0 = ไม่จำกัด)", group: "Setup/Sweep · MSS (นับเป็นแท่งของ TF นั้นๆ)", row: "dp" });
param.number("mrg_k", 0.5, { min: 0, max: 3, step: 0.1, label: "รวมเส้นที่ซ้อนกันระหว่าง TF ถ้าห่างไม่เกิน (x ATR กราฟ)", group: "แสดงผล/บนกราฟ" });
param.bool("show_pend", true, { label: "แสดงระดับ MSS ระหว่างรอ (เส้นประ)", group: "แสดงผล/บนกราฟ" });
param.bool("show_fail", false, { label: "แสดง Sweep ที่ไม่เกิด MSS (จาง)", group: "แสดงผล/บนกราฟ" });
param.int("keep_h", 0, { min: 0, max: 720, label: "ลบเส้นที่เก่ากว่า (ชั่วโมง · 0 = เก็บทั้งหมด)", group: "แสดงผล/บนกราฟ" });
param.int("txt_size", 11, { min: 8, max: 16, label: "ขนาดตัวอักษรป้าย (px)", group: "แสดงผล/บนกราฟ" });
param.bool("show_dash", true, { label: "Dashboard", group: "แสดงผล/Dashboard" });
param.choice("dash_pos", ["บนขวา", "ล่างขวา", "บนซ้าย", "ล่างซ้าย"], "บนขวา", { label: "ตำแหน่ง", group: "แสดงผล/Dashboard", when: "show_dash" });
param.color("c_bull", "#2962ff", { label: "Bullish (Sweep low → MSS ขึ้น)", group: "สี/เส้นและป้าย" });
param.color("c_bear", "#e91e63", { label: "Bearish (Sweep high → MSS ลง)", group: "สี/เส้นและป้าย" });
param.color("c_wait", "#787b86", { label: "Sweep ที่รอ MSS", group: "สี/เส้นและป้าย" });

