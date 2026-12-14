#!/usr/bin/env python3
"""Build static/fonts/cs-asterisk.woff2: a one-glyph font for ✳ (U+2733).

Phones and some desktops draw ✳ as a colour emoji (a green tile on Apple,
other shapes elsewhere), because the site fonts have no glyph for it and the
browser falls back to the system emoji font. This font has exactly that one
glyph. It is first in every font stack (css/tokens.css) and declared with
unicode-range U+2733 (css/fonts.css), so browsers only download it on pages
that show ✳ and every other character still comes from Saira / Russo One.

The glyph: four bars through the centre (eight flat-ended spokes), drawn as one
outline without overlaps, from the baseline to the cap height of Saira (688).

Requires fontTools and brotli:  python scripts/build_asterisk.py
"""
from __future__ import annotations
import math
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM = 1000
CAP = 688            # Saira / Saira Extra Condensed cap height
RADIUS = CAP / 2     # spoke length from the centre
HALF_WIDTH = 58      # half the bar thickness
SIDE_BEARING = 40
ASCENT, DESCENT = 1135, 439  # Saira's, so ✳ never makes a line taller

OUT = Path(__file__).resolve().parent.parent / 'static' / 'fonts' / 'cs-asterisk.woff2'


def outline(cx: float, cy: float) -> list[tuple[int, int]]:
    """Counter-clockwise points of the eight-spoke star (union of four bars)."""
    inner = HALF_WIDTH / math.sin(math.radians(22.5))  # where neighbouring spokes meet
    pts = []
    for k in range(8):
        a = math.radians(90 + 45 * k)
        ux, uy = math.cos(a), math.sin(a)
        nx, ny = -uy, ux
        pts.append((cx + RADIUS * ux - HALF_WIDTH * nx, cy + RADIUS * uy - HALF_WIDTH * ny))
        pts.append((cx + RADIUS * ux + HALF_WIDTH * nx, cy + RADIUS * uy + HALF_WIDTH * ny))
        b = a + math.radians(22.5)
        pts.append((cx + inner * math.cos(b), cy + inner * math.sin(b)))
    return [(round(x), round(y)) for x, y in pts]


def glyph(points):
    pen = TTGlyphPen(None)
    if points:
        pen.moveTo(points[0])
        for p in points[1:]:
            pen.lineTo(p)
        pen.closePath()
    return pen.glyph()


def main() -> None:
    advance = round(2 * RADIUS + 2 * SIDE_BEARING)
    # TrueType outer contours run clockwise.
    star = list(reversed(outline(advance / 2, CAP / 2)))
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(['.notdef', 'uni2733'])
    fb.setupCharacterMap({0x2733: 'uni2733'})
    fb.setupGlyf({'.notdef': glyph([]), 'uni2733': glyph(star)})
    fb.setupHorizontalMetrics({'.notdef': (500, 0), 'uni2733': (advance, SIDE_BEARING)})
    fb.setupHorizontalHeader(ascent=ASCENT, descent=-DESCENT)
    fb.setupNameTable({'familyName': 'CS Asterisk', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=ASCENT, sTypoDescender=-DESCENT, sTypoLineGap=0,
                usWinAscent=ASCENT, usWinDescent=DESCENT, sCapHeight=CAP, sxHeight=510)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    fb.save(OUT)
    print(f'wrote {OUT} ({OUT.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
