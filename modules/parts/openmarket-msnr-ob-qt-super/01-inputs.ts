// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 01 · Inputs ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 171–182) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–00 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Inputs ─────────
input("open", ohlcv.open);
input("high", ohlcv.high);
input("low", ohlcv.low);
input("close", ohlcv.close);
input("x_open", ohlcv.open, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: Open" });
input("x_high", ohlcv.high, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: High" });
input("x_low", ohlcv.low, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: Low" });
input("x_close", ohlcv.close, { symbol: "@smt_sym", missing: "nan", description: "สินทรัพย์เทียบ SMT: Close" });
// แท่ง H1 จริงย้อนหลัง 5000 แท่ง (~7-8 เดือน) → H1 · H4 · D มีเลเวลครบตั้งแต่เปิดกราฟ (ใช้ 1 slot · รวมตัวอินดี้ = 2 slots)
input("g1h", candles.cells, { interval: "1h", bars: 5000, max_cells: 5010, chart_interval_below: "1h", description: "แท่ง H1 ย้อนหลัง" });

