// ═══ MODULE PART: openmarket-msnr-ob-qt-super · 04 · Dashboard (ตาราง 2 คอลัมน์ · สีตัวอักษรตามค่า) ═══
// ที่มา: openmarket/msnr-ob-qt-super/main/msnr-ob-qt-super-main.ts (บรรทัด 241–319) · โค้ดเดิมทุกบรรทัด ไม่ได้แก้ logic
// ต้องมีก่อน: ส่วน 00–03 ในโฟลเดอร์นี้ (ต่อไฟล์ตามเลข = อินดี้ตัวเต็ม)
// ─────────────────────────────────────
// ───────── Dashboard (ตาราง 2 คอลัมน์ · สีตัวอักษรตามค่า) ─────────
output("dash_pos_i", none, overlay, { description: "ตำแหน่ง Dashboard" });
output("dash_fs", none, overlay, { description: "ขนาดตัวอักษร Dashboard" });
output("dash_rows", none, overlay, { description: "จำนวนแถว Dashboard ที่แสดง" });
output("dc0", none, overlay, { description: "สีแถว 0" });
output("dc1", none, overlay, { description: "สีแถว 1" });
output("dc2", none, overlay, { description: "สีแถว 2" });
output("dc3", none, overlay, { description: "สีแถว 3" });
output("dc4", none, overlay, { description: "สีแถว 4" });
output("dc5", none, overlay, { description: "สีแถว 5" });
output("dc6", none, overlay, { description: "สีแถว 6" });
output("dc7", none, overlay, { description: "สีแถว 7" });
output("dc8", none, overlay, { description: "สีแถว 8" });
output("dc9", none, overlay, { description: "สีแถว 9" });
output("dc10", none, overlay, { description: "สีแถว 10" });
output("dc11", none, overlay, { description: "สีแถว 11" });
output("dc12", none, overlay, { description: "สีแถว 12" });
output("dc13", none, overlay, { description: "สีแถว 13" });
output("dc14", none, overlay, { description: "สีแถว 14" });
output("dc15", none, overlay, { description: "สีแถว 15" });
// ลำดับสี: 0 ตัวอักษร · 1 จาง · 2 ขึ้น · 3 ลง · 4 SMT · 5 น้ำเงิน · 6 ส้ม · 7 ฟ้า
render.table("dash", {
  rows: 16,
  cols: 2,
  cells: ["k0", "v0", "k1", "v1", "k2", "v2", "k3", "v3", "k4", "v4", "k5", "v5", "k6", "v6", "k7", "v7", "k8", "v8", "k9", "v9", "k10", "v10", "k11", "v11", "k12", "v12", "k13", "v13", "k14", "v14", "k15", "v15"],
  position: "bottom_right",
  position_by: "dash_pos_i",
  positions: ["bottom_right", "top_right", "bottom_left", "top_left"],
  font_size: 11,
  font_size_by: "dash_fs",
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
    { cell: "k0", align: "left", text_color: "theme.muted" },
    { cell: "k1", align: "left", text_color: "theme.muted" },
    { cell: "k2", align: "left", text_color: "theme.muted" },
    { cell: "k3", align: "left", text_color: "theme.muted" },
    { cell: "k4", align: "left", text_color: "theme.muted" },
    { cell: "k5", align: "left", text_color: "theme.muted" },
    { cell: "k6", align: "left", text_color: "theme.muted" },
    { cell: "k7", align: "left", text_color: "theme.muted" },
    { cell: "k8", align: "left", text_color: "theme.muted" },
    { cell: "k9", align: "left", text_color: "theme.muted" },
    { cell: "k10", align: "left", text_color: "theme.muted" },
    { cell: "k11", align: "left", text_color: "theme.muted" },
    { cell: "k12", align: "left", text_color: "theme.muted" },
    { cell: "k13", align: "left", text_color: "theme.muted" },
    { cell: "k14", align: "left", text_color: "theme.muted" },
    { cell: "k15", align: "left", text_color: "theme.muted" },
    { cell: "v0", text_color_by: "dc0", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v1", text_color_by: "dc1", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v2", text_color_by: "dc2", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v3", text_color_by: "dc3", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v4", text_color_by: "dc4", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t4" },
    { cell: "v5", text_color_by: "dc5", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t5" },
    { cell: "v6", text_color_by: "dc6", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v7", text_color_by: "dc7", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v8", text_color_by: "dc8", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t8" },
    { cell: "v9", text_color_by: "dc9", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t9" },
    { cell: "v10", text_color_by: "dc10", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t10" },
    { cell: "v11", text_color_by: "dc11", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v12", text_color_by: "dc12", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t12" },
    { cell: "v13", text_color_by: "dc13", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t13" },
    { cell: "v14", text_color_by: "dc14", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"] },
    { cell: "v15", text_color_by: "dc15", text_colors: ["theme.text", "theme.muted", "#26a69a", "#ef5350", "#b388ff", "#5b8cff", "#ff9800", "#29b6f6"], tooltip: "t15" },
  ],
});

