"""Replace every <text> element of a generator-made SVG by an outlined <path>, so the picture
renders the same everywhere (no dependency on installed fonts).

Fonts: DM Sans (variable, instanced at the requested weight and at an optical size equal to the font size) for sans text,
Latin Modern Roman Bold for the Sigma and Gamma state labels.
Shaping (glyph choice, advances, kerning) is done with HarfBuzz.

Usage: python outline_text.py FILE.svg [FILE.svg ...]   (files are rewritten in place)
Env:   DMSANS=/path/DMSans[opsz,wght].ttf  LMROMAN=/path/lmroman10-bold.otf
"""
import html
import io
import os
import re
import sys

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

DMSANS = os.environ.get("DMSANS", "/usr/share/fonts/truetype/google-fonts/ofl/dmsans/DMSans[opsz,wght].ttf")
LMROMAN = os.environ.get("LMROMAN", "/usr/share/texmf/fonts/opentype/public/lm/lmroman10-bold.otf")

_cache = {}


def load(family, weight, opsz):
    """Return (hb.Font, glyphSet, unitsPerEm, glyphOrder) for a family string, a weight and an optical size."""
    serif = "Latin Modern" in family
    key = ("lm",) if serif else ("dm", weight, opsz)
    if key in _cache:
        return _cache[key]
    path = LMROMAN if serif else DMSANS
    data = open(path, "rb").read()
    tt = TTFont(io.BytesIO(data))
    if not serif:
        tt = instantiateVariableFont(tt, {"wght": weight, "opsz": opsz})
        buf = io.BytesIO()
        tt.save(buf)
        data = buf.getvalue()
        tt = TTFont(io.BytesIO(data))
    font = hb.Font(hb.Face(data))
    _cache[key] = (font, tt.getGlyphSet(), tt["head"].unitsPerEm, tt.getGlyphOrder())
    return _cache[key]


def outline(attrs, text):
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', attrs))
    family = html.unescape(a.get("font-family", ""))
    weight = 700 if a.get("font-weight") in ("700", "bold") else 400
    size = float(a["font-size"])
    x, y = float(a.get("x", 0)), float(a.get("y", 0))
    font, gs, upem, order = load(family, weight, min(40.0, max(9.0, size)))  # CSS auto optical sizing
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": True})
    s = size / upem
    width = sum(p.x_advance for p in buf.glyph_positions) * s
    anchor = a.get("text-anchor", "start")
    x0 = x - (width / 2 if anchor == "middle" else width if anchor == "end" else 0)
    pen = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}")
    pen_x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        ox = x0 + (pen_x + pos.x_offset) * s
        oy = y - pos.y_offset * s
        gs[name].draw(TransformPen(pen, (s, 0, 0, -s, ox, oy)))
        pen_x += pos.x_advance
    keep = "".join(f' {k}="{v}"' for k, v in a.items() if k in ("fill", "opacity", "fill-opacity"))
    return f'<path d="{pen.getCommands()}"{keep}/>'


def process(path):
    svg = open(path, encoding="utf-8").read()
    out, n = re.subn(r"<text ([^>]*)>([^<]*)</text>", lambda m: outline(m.group(1), html.unescape(m.group(2))), svg)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(out)
    print(f"{path}: {n} text elements outlined")


if __name__ == "__main__":
    for p in sys.argv[1:]:
        process(p)
