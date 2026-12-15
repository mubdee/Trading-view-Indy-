// ═══ MODULE PART: openmarket-sfp-sbr-rbs · 01 · Inputs · outputs · alerts ═══
// ที่มา: openmarket/HTF-sweep-CDIS/sfp-sbr-rbs/main/sfp-sbr-rbs-main.ts (บรรทัด 87–176) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–00 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Inputs · outputs · alerts ─────────
input("close", ohlcv.close);
const oSwU = output("sweep_up", none, overlay, { description: "1 = Bullish Sweep (รอ MSS)" });
const oSwD = output("sweep_dn", none, overlay, { description: "1 = Bearish Sweep (รอ MSS)" });
const oCfU = output("sfp_up", none, overlay, { description: "1 = Bullish SFP + MSS (ตั้ง Buy Limit)" });
const oCfD = output("sfp_dn", none, overlay, { description: "1 = Bearish SFP + MSS (ตั้ง Sell Limit)" });
const oRtU = output("retest_up", none, overlay, { description: "1 = ราคากลับมาแตะ Entry ฝั่ง Buy" });
const oRtD = output("retest_dn", none, overlay, { description: "1 = ราคากลับมาแตะ Entry ฝั่ง Sell" });
alert("al_sweep_up", { when: oSwU, message: "{{symbol}}: Bullish liquidity sweep — รอ MSS · {{close}}", description: "Bullish Sweep (รอ MSS)" });
alert("al_sweep_dn", { when: oSwD, message: "{{symbol}}: Bearish liquidity sweep — รอ MSS · {{close}}", description: "Bearish Sweep (รอ MSS)" });
alert("al_sfp_up", { when: oCfU, message: "{{symbol}}: Bullish SFP + MSS → Buy Limit ที่ RBS · {{close}}", description: "Bullish SFP + MSS" });
alert("al_sfp_dn", { when: oCfD, message: "{{symbol}}: Bearish SFP + MSS → Sell Limit ที่ SBR · {{close}}", description: "Bearish SFP + MSS" });
alert("al_retest_up", { when: oRtU, message: "{{symbol}}: ราคากลับมาแตะ Entry Buy · {{close}}", description: "Retest Bull Entry" });
alert("al_retest_dn", { when: oRtD, message: "{{symbol}}: ราคากลับมาแตะ Entry Sell · {{close}}", description: "Retest Bear Entry" });

string("tag", { max_bytes: 200 });
string("k0", { max_bytes: 64 });
string("v0", { max_bytes: 64 });
string("k1", { max_bytes: 48 });
string("v1", { max_bytes: 96 });
string("k2", { max_bytes: 48 });
string("v2", { max_bytes: 96 });
string("k3", { max_bytes: 48 });
string("v3", { max_bytes: 96 });
string("k4", { max_bytes: 48 });
string("v4", { max_bytes: 96 });
string("k5", { max_bytes: 48 });
string("v5", { max_bytes: 128 });
string("k6", { max_bytes: 48 });
string("v6", { max_bytes: 128 });
string("k7", { max_bytes: 48 });
string("v7", { max_bytes: 160 });
string("k8", { max_bytes: 48 });
string("v8", { max_bytes: 96 });
string("k9", { max_bytes: 48 });
string("v9", { max_bytes: 96 });
string("k10", { max_bytes: 48 });
string("v10", { max_bytes: 200 });
string("k11", { max_bytes: 48 });
string("v11", { max_bytes: 160 });
string("k12", { max_bytes: 48 });
string("v12", { max_bytes: 200 });
output("dash_pos_i", none, overlay, { description: "ตำแหน่ง Dashboard" });
output("dash_rows", none, overlay, { description: "จำนวนแถว Dashboard" });
output("dc1", none, overlay, { description: "สีแถว HTF Bias" });
output("dc3", none, overlay, { description: "สีแถว Last" });

render.table("dash", {
  rows: 13,
  cols: 2,
  cells: ["k0", "v0", "k1", "v1", "k2", "v2", "k3", "v3", "k4", "v4", "k5", "v5", "k6", "v6", "k7", "v7", "k8", "v8", "k9", "v9", "k10", "v10", "k11", "v11", "k12", "v12"],
  position: "top_right",
  position_by: "dash_pos_i",
  positions: ["top_right", "bottom_right", "top_left", "bottom_left"],
  font_size: 11,
  rows_by: "dash_rows",
  cell_padding: 4,
  align: "right",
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
    { cell: "k0", align: "left", text_color: "#5b8cff" },
    { cell: "k1", align: "left", text_color: "theme.muted" },
    { cell: "v1", text_color_by: "dc1", text_colors: ["theme.text", "#089981", "#f23645"] },
    { cell: "k2", align: "left", text_color: "theme.muted" },
    { cell: "k3", align: "left", text_color: "theme.muted" },
    { cell: "v3", text_color_by: "dc3", text_colors: ["theme.text", "#089981", "#f23645"] },
    { cell: "k4", align: "left", text_color: "theme.muted" },
    { cell: "k5", align: "left", text_color: "theme.muted" },
    { cell: "k6", align: "left", text_color: "theme.muted" },
    { cell: "k7", align: "left", text_color: "theme.muted" },
    { cell: "k8", align: "left", text_color: "theme.muted" },
    { cell: "k9", align: "left", text_color: "theme.muted" },
    { cell: "k10", align: "left", text_color: "theme.muted" },
    { cell: "k11", align: "left", text_color: "theme.muted" },
    { cell: "k12", align: "left", text_color: "theme.muted" },
  ],
});

handles.line({ color: "#787b86", width: 1 });
handles.label({ text: "tag", color: "#d1d4dc", size: 11, style: "plain" });

