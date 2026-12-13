#!/usr/bin/env python3
"""Draw the Coolsounds snowflake from parameters and write every copy of it.

The flake is built from one arm (pointing up) that is rotated six times.
Each arm has a spine with a hexagon tip, an outer and an inner pair of
branches; the inner branches of neighbouring arms close the six diamonds
around the centre. Every line is drawn in three layers: a black contour,
an ice-blue band and a black core. The diamonds are left open unless
diamond_fill is set.

Edit PARAMS below and run:
  python scripts/build_snowflake.py              # update all outputs (see below)
  python scripts/build_snowflake.py --stdout     # print the logo's <g> only

Outputs: the flake inside both logo variants (<g id="cs-snowflake"> in the
festival and the Kulturverein logo), the favicon SVG, the apple-touch-icon PNG
and the 1200px share image of the festival logo (PNGs need rsvg-convert or
ImageMagick).

The numbers were measured from the original (raster) logo artwork after
straightening it to exact 60 degree symmetry. Units are SVG user units of
the logo (the logo's viewBox is 638 wide).
"""
from __future__ import annotations

import argparse
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

BRAND = Path(__file__).resolve().parent.parent / "static/images/brand"
LOGO_FESTIVAL = BRAND / "coolsounds-logo-festival.svg"   # header, hero
LOGO_VEREIN = BRAND / "coolsounds-logo-verein.svg"       # footer, "Der Verein" section
LOGOS = (LOGO_FESTIVAL, LOGO_VEREIN)
FAVICON = BRAND / "coolsounds-snowflake.svg"
TOUCH_ICON = BRAND / "apple-touch-icon.png"   # 180x180, white background (iOS has no transparency)
TOUCH_SIZE, TOUCH_PAD = 180, 0.12             # pixels, padding as share of the icon
SHARE_LOGO = LOGO_FESTIVAL
SHARE_IMAGE = BRAND / "coolsounds-logo-1200.png"  # og:image, whole festival logo on white
SHARE_SIZE = 1200

PARAMS = dict(
    cx=324.5,          # flake centre in the logo's inner group (x = logo centre line,
    cy=157.7,          #   y = halfway between the ring's inner edge and the bar)
    scale=0.935,       # overall size; 1 = measured size, 0.935 leaves ~4 units to ring and bar
    core_w=4.2,        # black core stroke width
    band_w=9.8,        # ice-blue band width (core + blue on both sides)
    line_w=1.0,        # black contour width around the band
    spine_core=61.2,   # spine: black core ends here (distance from centre)
    hex_c=71.8,        # spine: centre of the hexagon tip; the blue band runs up to it
    hex_r=10.0,        # hexagon tip circumradius (flat side faces outward)
    out_j=41.2,        # outer branches: junction distance on the spine
    out_l=18.6,        # outer branches: length (to the end of the black core)
    in_j=22.4,         # inner branches: junction distance on the spine
    in_l=10.6,         # inner branches: length
    angle=60.0,        # branch angle against the spine
    ink="#000",
    ice="#bddaf5",
    diamond_fill=None,  # colour for the six diamonds between the arms, None = open
)


def _f(v: float) -> str:
    s = f"{v:.1f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def _rot(pt, k):
    a = math.radians(60 * k)
    x, y = pt
    return x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)


def _path(points, close=False):
    return "M" + "L".join(f"{_f(x)},{_f(y)}" for x, y in points) + ("Z" if close else "")


def _geometry(p: dict):
    """Layers of the flake, centred on (0,0), plus its bounding half-extents."""
    a = math.radians(p["angle"])

    def branch(j, length, side):
        return [(0, -j), (side * length * math.sin(a), -j - length * math.cos(a))]

    branches = [branch(p["out_j"], p["out_l"], s) for s in (-1, 1)]
    branches += [branch(p["in_j"], p["in_l"], s) for s in (-1, 1)]
    spine_band = [(0, 0), (0, -(p["hex_c"] - p["band_w"] / 2))]  # square cap reaches the hex centre
    spine_core = [(0, 0), (0, -p["spine_core"])]

    # diamond between this arm and its neighbour: inside the band edges of both
    # spines and both inner branches (parallelogram in the two arm directions)
    inset = p["band_w"] / 2 / math.sin(math.radians(60))
    lo, hi = inset, p["in_j"] - inset
    ua, ub = (0, -1), _rot((0, -1), -1)
    diamond = [(s * ua[0] + t * ub[0], s * ua[1] + t * ub[1]) for s, t in ((lo, lo), (hi, lo), (hi, hi), (lo, hi))]

    hexagon = [(p["hex_r"] * math.cos(math.radians(t)), -p["hex_c"] + p["hex_r"] * math.sin(math.radians(t)))
               for t in range(0, 360, 60)]

    def six(shapes, close=False):
        return "".join(_path([_rot(pt, k) for pt in s], close) for k in range(6) for s in shapes)

    lines = six([spine_band] + branches)
    layers = []
    if p.get("diamond_fill"):
        layers.append(f'<path fill="{p["diamond_fill"]}" d="{six([diamond], True)}"/>')
    layers += [
        f'<path fill="none" stroke="{p["ink"]}" stroke-width="{_f(p["band_w"] + 2 * p["line_w"])}" stroke-linecap="square" d="{lines}"/>',
        f'<path fill="{p["ink"]}" d="{six([hexagon], True)}"/>',
        f'<path fill="none" stroke="{p["ice"]}" stroke-width="{_f(p["band_w"])}" stroke-linecap="square" d="{lines}"/>',
        f'<path fill="none" stroke="{p["ink"]}" stroke-width="{_f(p["core_w"])}" d="{six([spine_core] + branches)}"/>',
    ]

    # extent: hexagon corners and (generously) the squared line ends
    reach = (p["band_w"] / 2 + p["line_w"]) * math.sqrt(2)
    pts = [_rot(pt, k) for k in range(6) for pt in hexagon]
    pts += [(x + dx, y + dy) for k in range(6) for seg in branches for x, y in (_rot(seg[1], k),)
            for dx in (-reach, reach) for dy in (-reach, reach)]
    half_w = max(abs(x) for x, _ in pts)
    half_h = max(abs(y) for _, y in pts)
    return "".join(layers), half_w, half_h


def snowflake(p: dict) -> str:
    """The flake as placed in the logo."""
    body, _, _ = _geometry(p)
    return (f'<g id="cs-snowflake" transform="translate({_f(p["cx"])},{_f(p["cy"])}) scale({p["scale"]:g})">'
            f"{body}</g>")


def standalone(p: dict, square: float | None = None, background: str | None = None) -> str:
    """The flake as its own SVG; square=padding share gives a square canvas."""
    body, hw, hh = _geometry(p)
    hw, hh = math.ceil(hw + 1), math.ceil(hh + 1)
    if square is not None:
        hw = hh = math.ceil(max(hw, hh) / (1 - 2 * square))
    bg = f'<rect x="{-hw}" y="{-hh}" width="{2 * hw}" height="{2 * hh}" fill="{background}"/>' if background else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-hw} {-hh} {2 * hw} {2 * hh}" '
            f'width="{2 * hw}" height="{2 * hh}"><title>Coolsounds snowflake</title>{bg}{body}</svg>\n')


def render_png(svg: str, out: Path, size: int, background: str = "none") -> bool:
    for cmd in (["rsvg-convert", "-b", background, "-w", str(size), "-h", str(size), "-o", str(out)],
                ["magick", "-background", background, "-density", "300", "svg:-", "-resize", f"{size}x{size}", str(out)]):
        if shutil.which(cmd[0]):
            subprocess.run(cmd, input=svg.encode(), check=True)
            return True
    return False


def write_if_changed(path: Path, text: str) -> None:
    if path.exists() and path.read_text(encoding="utf-8") == text:
        print(f"up to date  {path.name}")
    else:
        path.write_text(text, encoding="utf-8")
        print(f"updated     {path.name}")


FLAKE_RE = re.compile(r'<g id="cs-snowflake"[^>]*/>|<g id="cs-snowflake"[^>/]*>(?:\s*<path[^>]*/>)*\s*</g>')


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--stdout", action="store_true", help="print the logo's snowflake group instead of writing")
    ap.add_argument("--no-png", action="store_true", help="skip the PNG outputs")
    args = ap.parse_args()

    group = snowflake(PARAMS)
    if args.stdout:
        print(group)
        return 0

    logos = {}
    for logo in LOGOS:
        text = logo.read_text(encoding="utf-8")
        new, count = FLAKE_RE.subn(lambda _: group, text)
        if count != 1:
            sys.exit(f'{logo}: expected one <g id="cs-snowflake">, found {count}')
        write_if_changed(logo, new)
        logos[logo] = new
    write_if_changed(FAVICON, standalone(PARAMS))
    if not args.no_png:
        icon = standalone(PARAMS, square=TOUCH_PAD, background="#fff")
        for svg, out, size, bg in ((icon, TOUCH_ICON, TOUCH_SIZE, "none"),
                                   (logos[SHARE_LOGO], SHARE_IMAGE, SHARE_SIZE, "#fff")):
            if render_png(svg, out, size, bg):
                print(f"rendered    {out.name}")
            else:
                print(f"skipped     {out.name}: needs rsvg-convert or ImageMagick", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
