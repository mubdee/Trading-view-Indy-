# MSNR × SMC + OB WEEK — OpenMarket (wrun)

> ⚠️ ใช้กับ **OpenMarket (openmarket.xyz)** เท่านั้น — ภาษา wrun (TypeScript → WebAssembly) · **ใช้กับ TradingView ไม่ได้**
> ตัว TradingView (Pine) อยู่ที่ [indicators/msnr-smc-ob-week](../../indicators/msnr-smc-ob-week/README.md)

- ไฟล์: [`msnr-ob-week.ts`](./msnr-ob-week.ts)
- วิธีใช้: OpenMarket → เมนูสคริปต์ → **New indicator** → วางโค้ดทั้งไฟล์ → **Run**
- กราฟ ≤ H1 (⛓ Chain ใช้กราฟ ≤ M30) · ทอง spot (XAU/USD) · futures CME รันสคริปต์ของเราเองไม่ได้

## 2026-11-29 · v1 (พอร์ตจาก Pine WEEK (1))
- เลเวล MSNR H1 / H4 (A/V · OCL · Flip เป็น RBS/SBR · Fresh) + Storyline H4 — **สร้างแท่ง TF ใหญ่จากแท่งกราฟเอง** (วันเทรดเริ่ม 18:00 NY)
- OB 3 แท่ง (TF กราฟ + TF ใหญ่) · เป็น POI ได้ · Score +1 ถ้าจุดเข้าทับ OB
- Sweep → MSS → จุดเข้า (RBS/SBR หรือเลเวลในขา MSS) · SL / TP · ติดตามผล ✓ TP · ✗ SL · ✗ ล้ม · หมดอายุ
- Key liquidity: PDH/PDL · Asia H/L · EQH/EQL · Killzone
- ⛓ Chain 5 ระดับ (เดือน-สัปดาห์-วัน-90m-Micro) · A · B · D · E
- Dashboard (HUD) ล่างขวา · Alert จุดเข้า Buy / Sell
- แก้: ประกาศ `handles.line` (error `wrun_draw_kind_undeclared`)

## ยังไม่มี (เทียบกับ Pine)
SMT / SSMT / PSP · qCISD / tCISD · AMDX / PO3 · Flip (Breaker) · แท่งเทียน TF ใหญ่ทางขวา · แรเงาช่วง Chain
Chain B ช่วง Q3 / Q4 ใช้ทิศ Storyline แทนทิศ QT · Score เต็ม 8 (ค่าเริ่ม 'ขาดแต้มไม่เกิน' = 2)
