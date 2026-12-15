// ═══ MODULE PART: openmarket-sweep-mss · 01 · Inputs · outputs · alerts ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sweep-mss/main/sweep-mss-main.ts (บรรทัด 40–112) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–00 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Inputs · outputs · alerts ─────────
input("close", ohlcv.close);
const sigSwU = output("sw_bull", none, overlay, { description: "1 = Bullish Sweep (TF ใหญ่ปิด)" });
const sigSwD = output("sw_bear", none, overlay, { description: "1 = Bearish Sweep (TF ใหญ่ปิด)" });
const sigMsU = output("mss_bull", none, overlay, { description: "1 = Bullish MSS ✓" });
const sigMsD = output("mss_bear", none, overlay, { description: "1 = Bearish MSS ✓" });
alert("al_sweep_bull", { when: sigSwU, message: "{{symbol}}: Bullish Sweep (TF ใหญ่) · รอ MSS · {{close}}", description: "Bullish Sweep" });
alert("al_sweep_bear", { when: sigSwD, message: "{{symbol}}: Bearish Sweep (TF ใหญ่) · รอ MSS · {{close}}", description: "Bearish Sweep" });
alert("al_mss_bull", { when: sigMsU, message: "{{symbol}}: Bullish MSS ✓ (TF ใหญ่) · {{close}}", description: "Bullish MSS" });
alert("al_mss_bear", { when: sigMsD, message: "{{symbol}}: Bearish MSS ✓ (TF ใหญ่) · {{close}}", description: "Bearish MSS" });

string("tag", { max_bytes: 160 });
string("h0", { max_bytes: 32 });
string("h1", { max_bytes: 48 });
string("h2", { max_bytes: 32 });
string("h3", { max_bytes: 32 });
string("a0", { max_bytes: 32 });
string("a1", { max_bytes: 96 });
string("a2", { max_bytes: 48 });
string("a3", { max_bytes: 48 });
string("b0", { max_bytes: 32 });
string("b1", { max_bytes: 96 });
string("b2", { max_bytes: 48 });
string("b3", { max_bytes: 48 });
string("c0", { max_bytes: 32 });
string("c1", { max_bytes: 96 });
string("c2", { max_bytes: 48 });
string("c3", { max_bytes: 48 });
output("dash_pos_i", none, overlay, { description: "ตำแหน่ง Dashboard" });
output("dash_rows", none, overlay, { description: "จำนวนแถว Dashboard" });
output("ca", none, overlay, { description: "สีแถว TF 1" });
output("cb", none, overlay, { description: "สีแถว TF 2" });
output("cc", none, overlay, { description: "สีแถว TF 3" });

render.table("dash", {
  rows: 4,
  cols: 4,
  cells: ["h0", "h1", "h2", "h3", "a0", "a1", "a2", "a3", "b0", "b1", "b2", "b3", "c0", "c1", "c2", "c3"],
  position: "top_right",
  position_by: "dash_pos_i",
  positions: ["top_right", "bottom_right", "top_left", "bottom_left"],
  font_size: 11,
  rows_by: "dash_rows",
  cell_padding: 4,
  align: "left",
  valign: "middle",
  text_color: "theme.text",
  background_color: "theme.bg",
  background_opacity: 0.94,
  border_color: "theme.grid",
  border_width: 1,
  corner_radius: 6,
  grid_color: "theme.grid",
  grid_width: 1,
  grid_lines: "rows",
  styles: [
    { cell: "h0", text_color: "theme.muted" }, { cell: "h1", text_color: "theme.muted" },
    { cell: "h2", text_color: "theme.muted", align: "right" }, { cell: "h3", text_color: "theme.muted" },
    { cell: "a1", text_color_by: "ca", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"] },
    { cell: "a2", text_color_by: "ca", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"], align: "right" },
    { cell: "a3", text_color: "theme.muted" },
    { cell: "b1", text_color_by: "cb", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"] },
    { cell: "b2", text_color_by: "cb", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"], align: "right" },
    { cell: "b3", text_color: "theme.muted" },
    { cell: "c1", text_color_by: "cc", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"] },
    { cell: "c2", text_color_by: "cc", text_colors: ["theme.muted", "#f5c518", "#2962ff", "#e91e63"], align: "right" },
    { cell: "c3", text_color: "theme.muted" },
  ],
});

handles.line({ color: "#787b86", width: 1 });
handles.label({ text: "tag", color: "#d1d4dc", size: 11, style: "plain" });

