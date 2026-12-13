#!/usr/bin/env python3
"""Shrink SVG files that embed raster images (typical Canva/Illustrator exports).

What it does, per SVG:
  1. Masked image pairs: a colour <image> shown through a <mask> that holds a
     greyscale <image> (luminance -> alpha) is merged into ONE RGBA image;
     the mask, its filters and the second image are dropped.
  2. Embedded PNG/JPEG images are downscaled to at most --scale x the SVG's
     intrinsic size (default 2x = sharp on retina) and re-encoded as WebP
     (lossy or lossless, whichever is smaller).
  3. Path data is rounded and compacted, unused defs and whitespace removed.

Images that are already WebP are left untouched, so running the script again
on its own output changes nothing (safe to run in CI on every build).
A file is only rewritten when the result is smaller.

Usage:
  python scripts/optimize_svg.py                     # all SVGs under static/images
  python scripts/optimize_svg.py path/a.svg dir/ ... # specific files / folders
  python scripts/optimize_svg.py --dry-run           # report only
Requires: Pillow (pip install Pillow)
"""
from __future__ import annotations

import argparse
import base64
import io
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

try:
    from PIL import Image, ImageChops
except ImportError:  # pragma: no cover
    sys.exit("optimize_svg.py needs Pillow: pip install Pillow")

SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"
HREFS = (f"{{{XLINK_NS}}}href", "href")
DATA_URI = re.compile(r"^data:image/(png|jpe?g|gif|bmp);base64,(.*)$", re.S)
NUM = re.compile(r"-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")
URL_REF = re.compile(r"url\(\s*['\"]?#([^)'\"]+)['\"]?\s*\)")
LUMINANCE = (0.2126, 0.7152, 0.0722)
TEXT_TAGS = {"text", "tspan", "textPath", "title", "desc", "style", "script"}
DEF_TAGS = {"mask", "filter", "clipPath", "linearGradient", "radialGradient", "pattern", "symbol"}


def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if isinstance(tag, str) else ""


def href(el: ET.Element) -> str | None:
    for key in HREFS:
        if key in el.attrib:
            return el.attrib[key]
    return None


def set_href(el: ET.Element, value: str) -> None:
    for key in HREFS:
        if key in el.attrib:
            el.attrib[key] = value
            return


def register_namespaces(text: str) -> None:
    ET.register_namespace("", SVG_NS)
    ET.register_namespace("xlink", XLINK_NS)
    for prefix, uri in re.findall(r'xmlns:([\w.-]+)="([^"]+)"', text):
        if prefix != "xml":
            ET.register_namespace(prefix, uri)


# ---------------------------------------------------------------- transforms
def transform_scale(value: str | None) -> float:
    """Area scale factor (sqrt|det|) of an SVG transform attribute."""
    if not value:
        return 1.0
    scale = 1.0
    for fn, args in re.findall(r"(\w+)\s*\(([^)]*)\)", value):
        n = [float(x) for x in NUM.findall(args)]
        if fn == "matrix" and len(n) == 6:
            scale *= math.sqrt(abs(n[0] * n[3] - n[1] * n[2]))
        elif fn == "scale" and n:
            scale *= math.sqrt(abs(n[0] * (n[1] if len(n) > 1 else n[0])))
    return scale


def cumulative_scale(el: ET.Element, parents: dict) -> float:
    scale = 1.0
    node = el
    while node is not None:
        scale *= transform_scale(node.get("transform"))
        node = parents.get(node)
    return scale


# ---------------------------------------------------------------- images
def decode(uri: str) -> Image.Image | None:
    m = DATA_URI.match(uri.strip())
    if not m:
        return None
    try:
        img = Image.open(io.BytesIO(base64.b64decode(m.group(2))))
        img.load()
        return img
    except Exception:
        return None


def encode_webp(img: Image.Image, quality: int) -> str:
    img = img.convert("RGBA") if img.mode in ("P", "LA", "PA", "1", "L", "RGBA") or "transparency" in img.info else img.convert("RGB")
    if img.mode == "RGBA" and img.getextrema()[3] == (255, 255):
        img = img.convert("RGB")  # fully opaque: drop the alpha plane
    candidates = []
    for opts in ({"quality": quality, "method": 6, "alpha_quality": 90},
                 {"lossless": True, "quality": 100, "method": 6}):
        buf = io.BytesIO()
        img.save(buf, "WEBP", **opts)
        candidates.append(buf.getvalue())
    best = min(candidates, key=len)
    return "data:image/webp;base64," + base64.b64encode(best).decode("ascii")


def mask_alpha(mask_img: Image.Image) -> Image.Image:
    """Luminance of the mask image as an 8-bit alpha channel."""
    if mask_img.mode in ("L", "1"):
        return mask_img.convert("L")
    rgba = mask_img.convert("RGBA")
    lum = rgba.convert("RGB").convert("L", matrix=(*LUMINANCE, 0))
    return ImageChops.multiply(lum, rgba.getchannel("A"))


def luminance_filter_chain(mask: ET.Element, image: ET.Element, parents: dict, by_id: dict) -> bool:
    """True if every filter between <mask> and its <image> is a plain
    feColorMatrix that only turns colour into white and/or luminance into
    alpha (the pattern Canva and friends emit), so merging is lossless."""
    node = parents.get(image)
    while node is not None and node is not mask:
        ref = node.get("filter")
        if ref:
            m = URL_REF.search(ref)
            flt = by_id.get(m.group(1)) if m else None
            if flt is None or len(flt) != 1 or local(flt[0].tag) != "feColorMatrix":
                return False
            vals = [float(v) for v in NUM.findall(flt[0].get("values", ""))]
            if len(vals) != 20 or flt[0].get("type", "matrix") != "matrix":
                return False
            rgb_white = all(vals[i * 5:i * 5 + 3] == [0, 0, 0] and vals[i * 5 + 4] == 1 for i in range(3))
            alpha_row = vals[15:20]
            alpha_ok = alpha_row in ([0, 0, 0, 1, 0], [*LUMINANCE, 0, 0])
            if not (rgb_white and alpha_ok):
                return False
        node = parents.get(node)
    return node is mask


def merge_masks(root: ET.Element, stats: dict) -> None:
    parents = {c: p for p in root.iter() for c in p}
    by_id = {el.get("id"): el for el in root.iter() if el.get("id")}
    for el in list(root.iter()):
        ref = el.get("mask")
        m = URL_REF.search(ref or "")
        if not m:
            continue
        mask = by_id.get(m.group(1))
        if mask is None or local(mask.tag) != "mask":
            continue
        mask_imgs = [n for n in mask.iter() if local(n.tag) == "image"]
        target_imgs = [n for n in el.iter() if local(n.tag) == "image"]
        if len(mask_imgs) != 1 or len(target_imgs) != 1:
            continue
        mi, ti = mask_imgs[0], target_imgs[0]
        same_geometry = all(mi.get(a) == ti.get(a) for a in ("x", "y", "width", "height", "preserveAspectRatio"))
        same_transform = parents.get(mi).get("transform") == parents.get(ti).get("transform")
        if not (same_geometry and same_transform and luminance_filter_chain(mask, mi, parents, by_id)):
            continue
        color, alpha_src = decode(href(ti) or ""), decode(href(mi) or "")
        if color is None or alpha_src is None:
            continue
        color = color.convert("RGBA")
        alpha = mask_alpha(alpha_src)
        if alpha.size != color.size:
            alpha = alpha.resize(color.size, Image.LANCZOS)
        color.putalpha(ImageChops.multiply(color.getchannel("A"), alpha))
        buf = io.BytesIO()
        color.save(buf, "PNG")  # lossless hand-off to the WebP step
        set_href(ti, "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii"))
        del el.attrib["mask"]
        stats["masks merged"] = stats.get("masks merged", 0) + 1


def optimize_images(root: ET.Element, px_per_unit: float, quality: int, stats: dict) -> None:
    parents = {c: p for p in root.iter() for c in p}
    for el in root.iter():
        if local(el.tag) != "image":
            continue
        img = decode(href(el) or "")
        if img is None:
            continue
        try:
            w_attr, h_attr = float(el.get("width")), float(el.get("height"))
        except (TypeError, ValueError):
            w_attr = h_attr = None
        if w_attr and h_attr:
            shown_w = w_attr * cumulative_scale(el, parents)
            max_px = max(1, math.ceil(shown_w * px_per_unit))
            if img.width > max_px:
                exact_box = (img.width, img.height) == (round(w_attr), round(h_attr))
                new_h = max(1, round(img.height * max_px / img.width))
                img = img.resize((max_px, new_h), Image.LANCZOS)
                if exact_box:  # pixels filled the box exactly; keep that after rounding
                    el.set("preserveAspectRatio", "none")
                stats["images downscaled"] = stats.get("images downscaled", 0) + 1
        set_href(el, encode_webp(img, quality))
        stats["images -> webp"] = stats.get("images -> webp", 0) + 1


# ---------------------------------------------------------------- cleanup
def remove_unused_defs(root: ET.Element) -> None:
    while True:
        text_refs = set()
        for el in root.iter():
            for key, val in el.attrib.items():
                text_refs.update(URL_REF.findall(val))
                if key in HREFS and val.startswith("#"):
                    text_refs.add(val[1:])
            if local(el.tag) == "style" and el.text:
                text_refs.update(URL_REF.findall(el.text))
        removed = False
        for parent in list(root.iter()):
            for child in list(parent):
                if local(child.tag) in DEF_TAGS and child.get("id") not in text_refs:
                    parent.remove(child)
                    removed = True
                elif local(child.tag) in ("g", "defs") and len(child) == 0 and not child.attrib.get("id"):
                    parent.remove(child)
                    removed = True
        if not removed:
            return


def fmt(value: float, decimals: int) -> str:
    s = f"{value:.{decimals}f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def compact_path(d: str, decimals: int) -> str:
    d = NUM.sub(lambda m: fmt(float(m.group()), decimals), d)
    d = re.sub(r"\s*,\s*", ",", d)
    d = re.sub(r"\s*([A-Za-z])\s*", r"\1", d)
    d = re.sub(r"\s+", " ", d).strip()
    return re.sub(r" (?=-)", "", d)  # "1 -2" -> "1-2"


def compact_transform(t: str) -> str:
    t = NUM.sub(lambda m: f"{float(m.group()):.6g}", t)
    t = re.sub(r"\s*,\s*", ",", t)
    return re.sub(r"\(\s*|\s*\)", lambda m: m.group().strip(), t)


def tidy(root: ET.Element, decimals: int) -> None:
    for el in root.iter():
        tag = local(el.tag)
        if tag not in TEXT_TAGS:
            if el.text is not None and not el.text.strip():
                el.text = None
        for child in el:
            if child.tail is not None and not child.tail.strip() and tag not in TEXT_TAGS:
                child.tail = None
        if "d" in el.attrib and tag in ("path", "glyph", "missing-glyph"):
            el.set("d", compact_path(el.get("d"), decimals))
        if "points" in el.attrib:
            el.set("points", compact_path(el.get("points"), decimals))
        for key in ("transform", "gradientTransform", "patternTransform"):
            if key in el.attrib:
                el.set(key, compact_transform(el.get(key)))


# ---------------------------------------------------------------- driver
def decimals_for(root: ET.Element) -> int:
    vb = [float(x) for x in NUM.findall(root.get("viewBox", ""))]
    size = max(vb[2:4]) if len(vb) == 4 else 1000.0
    return max(1, 3 - int(math.floor(math.log10(max(size, 1)))))


def px_per_unit(root: ET.Element, scale: float) -> float:
    vb = [float(x) for x in NUM.findall(root.get("viewBox", ""))]
    width = NUM.match(root.get("width", "") or "")
    if len(vb) == 4 and vb[2] > 0 and width and not root.get("width", "").endswith("%"):
        return scale * float(width.group()) / vb[2]
    return scale


def optimize_file(path: Path, scale: float, quality: int, dry_run: bool) -> tuple[int, int, dict]:
    raw = path.read_text(encoding="utf-8")
    register_namespaces(raw)
    root = ET.fromstring(raw)
    stats: dict = {}
    merge_masks(root, stats)
    remove_unused_defs(root)  # drop now-unused masks before encoding their images
    optimize_images(root, px_per_unit(root, scale), quality, stats)
    tidy(root, decimals_for(root))
    out = ET.tostring(root, encoding="unicode", short_empty_elements=True) + "\n"
    before, after = len(raw.encode()), len(out.encode())
    if after < before and not dry_run:
        path.write_text(out, encoding="utf-8")
    return before, after, stats


def collect(targets: list[str]) -> list[Path]:
    files: list[Path] = []
    for t in targets:
        p = Path(t)
        if p.is_dir():
            files.extend(sorted(p.rglob("*.svg")))
        elif p.is_file():
            files.append(p)
        else:
            print(f"skip  {p}: not found", file=sys.stderr)
    return files


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("targets", nargs="*", default=["static/images"], help="SVG files or folders (default: static/images)")
    ap.add_argument("--scale", type=float, default=2.0, help="max raster density as multiple of the SVG's intrinsic size (default 2 = retina)")
    ap.add_argument("--quality", type=int, default=82, help="lossy WebP quality (default 82)")
    ap.add_argument("--min-size", type=int, default=10_240, help="skip files smaller than this many bytes (default 10 KiB)")
    ap.add_argument("--dry-run", action="store_true", help="report savings without writing")
    args = ap.parse_args()

    total_before = total_after = 0
    failed = False
    for path in collect(args.targets):
        if path.stat().st_size < args.min_size:
            continue
        try:
            before, after, stats = optimize_file(path, args.scale, args.quality, args.dry_run)
        except ET.ParseError as exc:
            print(f"skip  {path}: not parseable XML ({exc})", file=sys.stderr)
            continue
        except Exception as exc:  # never break the build over a logo
            print(f"FAIL  {path}: {exc}", file=sys.stderr)
            failed = True
            continue
        if after >= before:
            print(f"ok    {path}: {before / 1024:.1f} KiB (already optimal)")
            continue
        total_before += before
        total_after += after
        details = ", ".join(f"{v} {k}" for k, v in stats.items())
        verb = "would" if args.dry_run else "saved"
        print(f"{verb} {path}: {before / 1024:.1f} -> {after / 1024:.1f} KiB ({100 - after * 100 / before:.0f}% smaller{'; ' + details if details else ''})")
    if total_before:
        print(f"total: {total_before / 1024:.1f} -> {total_after / 1024:.1f} KiB")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
