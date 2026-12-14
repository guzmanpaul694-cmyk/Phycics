// Usage: node scripts/typeface.mjs <font.otf|ttf> <out.json>
// Converts a font into the three.js typeface JSON format used by drei's Text3D.
import fs from "node:fs";
import opentype from "opentype.js";

const [src, out] = process.argv.slice(2);
const font = opentype.loadSync(src);
const chars =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !?#.,:;'\"-–+=&%()/↓→";
function reverseContours(cmds) {
  const out = [];
  let contour = [];
  const flush = () => {
    if (!contour.length) return;
    const start = contour[0];
    const segs = contour.slice(1);
    const pts = [start, ...segs]; // pts[i] = end point of segment i-1
    const last = pts[pts.length - 1];
    out.push({ type: "M", x: last.x, y: last.y });
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      const to = pts[i];
      if (s.type === "L") out.push({ type: "L", x: to.x, y: to.y });
      else if (s.type === "Q") out.push({ type: "Q", x: to.x, y: to.y, x1: s.x1, y1: s.y1 });
      else if (s.type === "C")
        out.push({ type: "C", x: to.x, y: to.y, x1: s.x2, y1: s.y2, x2: s.x1, y2: s.y1 });
    }
    contour = [];
  };
  for (const c of cmds) {
    if (c.type === "M") {
      flush();
      contour.push(c);
    } else if (c.type === "Z") flush();
    else contour.push(c);
  }
  flush();
  return out;
}

const scale = 1000 / font.unitsPerEm;
const r = (v) => Math.round(v * scale);
const glyphs = {};
for (const ch of chars) {
  const g = font.charToGlyph(ch);
  if (!g || (g.index === 0 && ch !== " ")) continue;
  // CFF (.otf) outlines wind the opposite way to what three.js expects for
  // holes, so reverse every contour.
  const cmds = reverseContours(g.getPath(0, 0, font.unitsPerEm).commands);
  // opentype paths are y-down; three typeface is y-up.
  let o = "";
  for (const c of cmds) {
    if (c.type === "M") o += `m ${r(c.x)} ${r(-c.y)} `;
    else if (c.type === "L") o += `l ${r(c.x)} ${r(-c.y)} `;
    else if (c.type === "Q") o += `q ${r(c.x)} ${r(-c.y)} ${r(c.x1)} ${r(-c.y1)} `;
    else if (c.type === "C")
      o += `b ${r(c.x)} ${r(-c.y)} ${r(c.x1)} ${r(-c.y1)} ${r(c.x2)} ${r(-c.y2)} `;
  }
  const bb = g.getBoundingBox();
  glyphs[ch] = { ha: r(g.advanceWidth), x_min: r(bb.x1), x_max: r(bb.x2), o: o.trim() };
}
const json = {
  glyphs,
  familyName: font.names.fontFamily?.en ?? "Font",
  ascender: r(font.ascender),
  descender: r(font.descender),
  underlinePosition: r(font.tables.post.underlinePosition),
  underlineThickness: r(font.tables.post.underlineThickness),
  boundingBox: { xMin: r(font.tables.head.xMin), yMin: r(font.tables.head.yMin), xMax: r(font.tables.head.xMax), yMax: r(font.tables.head.yMax) },
  resolution: 1000,
  original_font_information: { license: "SIL Open Font License 1.1" },
};
fs.writeFileSync(out, JSON.stringify(json));
console.log(`${Object.keys(glyphs).length} glyphs -> ${out}`);
