# HTF-sweep-CDIS — OpenMarket (wrun)

พอร์ตจากอินดี้ TradingView ที่อัปเดตเทคนิค v3 (เส้น MSNR ตรงแท่งจริง · Sweep สะอาด/ลึก 0.05–2 ATR · OB/FVG สด · SMT ที่จุด Sweep · ADR / TDO / Storyline H1+H4)
ไม่แตะไฟล์ OpenMarket เดิมใน `openmarket/msnr-ob-qt-super/`

วิธีใช้: OpenMarket → New indicator → Blank → วางโค้ดทั้งไฟล์ `main/…-main.ts` → Run · ไฟล์ `…-dev.ts` = สำรองสำหรับแก้

| อินดี้ | ไฟล์หลัก | หมายเหตุ |
|---|---|---|
| MSNR × SMC + OB DAY v3 | [msnr-ob-day/main/msnr-ob-day-main.ts](msnr-ob-day/main/msnr-ob-day-main.ts) | เหมือน WEEK v3 แต่ค่าเริ่มเป็นแบบ DAY (Chain วัน-90m-Micro · ปิดระดับสัปดาห์/เดือน · ไม่มี D/E) · 2 slots · ไม่มี Alert |
| Sweep + MSS v3 | [sweep-mss/main/sweep-mss-main.ts](sweep-mss/main/sweep-mss-main.ts) | Sweep → MSS บน TF ใหญ่ 3 ชุด (M30/H1/H4) วาดบนกราฟเล็ก · ไส้ลึก 0.05–2 ATR · รวมป้ายข้าม TF · Dashboard · ลบเส้นเก่าได้ · 1 slot · **ตั้ง Alert ได้** (Sweep / MSS ทั้งสองทิศ) |
| SFP SBR/RBS v3 | [sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts](sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts) | Sweep liquidity (Swing · EQH/EQL · PDH/PDL · PWH/PWL · Asia · HTF) → MSS + FVG → Limit ที่ SBR/RBS · SL 1000 pts / ปลายไส้ · TP = liquidity · สถิติ W/L · Funnel · 1 slot · **ตั้ง Alert ได้** · ไม่มีตัวกรอง Volume LTF |
