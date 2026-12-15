// ═══ MODULE PART: openmarket-msnr-ob-day · 02 · Outputs · alerts ═══
// ที่มา: openmarket/HTF-sweep-CDIS/msnr-ob-day/main/msnr-ob-day-main.ts (บรรทัด 171–184) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–01 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Outputs · alerts ─────────
output("storyline", none, overlay, { description: "Storyline: 1 ขึ้น · -1 ลง · 0 ไม่มี" });
output("chain_len", none, overlay, { description: "ความยาว Chain ของแท่งนี้ (0 = ไม่อยู่ใน Chain)" });
output("sig_buy", none, overlay, { description: "1 = เกิดจุดเข้า Buy (ไม่จาง)" });
output("sig_sell", none, overlay, { description: "1 = เกิดจุดเข้า Sell (ไม่จาง)" });

// แรเงา ⛓ Chain / Quarter ของวัน
output("ch_on", none, overlay, { description: "1 = แรเงา Chain บนแท่งนี้" });
output("ch_ph", none, overlay, { description: "เฟส Chain: 0 Q1 · 1 Q2 · 2 Q3 · 3 Q4 · 4 Q4↔Q1" });
output("qt_on", none, overlay, { description: "1 = แรเงา Quarter ของวัน" });
output("qt_dq", none, overlay, { description: "Quarter ของวัน 0-3" });
render.bgcolor("chain_tint", { where: "ch_on", color_by: "ch_ph", colors: ["#787b861c", "#ef53501c", "#26a69a1c", "#2962ff1c", "#ff98001c"], label: "⛓ Chain" });
render.bgcolor("qt_tint", { where: "qt_on", color_by: "qt_dq", colors: ["#787b8610", "#ef535010", "#26a69a10", "#2962ff10"], label: "Quarter ของวัน" });

