"""
Makes the trimmed fonts in public/fonts (PageSpeed, 1 Dec 2026).

Input: the two "latin" files next/font downloads from Google (after a build, the preloaded
.woff2 files in out/_next/static/media; or with `preload: false`, pick them by size: Archivo
~90 KB, Rethink Sans ~35 KB). Output: public/fonts/archivo-zf.woff2 and rethink-zf.woff2.

Keeps only what the site uses (measured on every page at 412 and 1350 px):
  Archivo       weight 400-600, width 100-125% (headings use 112-125%)
  Rethink Sans  weight 400-700
and the characters in CHARS. Anything outside CHARS still renders: the unicode-range in
app/globals.css sends it to Google's full files, which are downloaded only then.
If you change CHARS, paste the printed unicode-range into the four @font-face rules there.

Needs fonttools and brotli:  pip install fonttools brotli
Usage: python3 scripts/make-font-subsets.py <archivo-latin.woff2> <rethink-latin.woff2>
"""
import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

CHARS = (
    "U+0020-007E,U+00A0,U+00A9,U+00AE,U+00B0,U+00B7,U+00D7,U+00E0-00E1,U+00E4,U+00E7-00EB,"
    "U+00ED,U+00F1,U+00F3,U+00F6,U+00FA,U+00FC,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,"
    "U+2026,U+20B9,U+2122,U+2190-2193,U+2197"
)
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "fonts"


def make(src: str, out: str, axes: dict) -> None:
    font = TTFont(src)
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=subset.parse_unicodes(CHARS))
    sub.subset(font)  # subset first: instancing first fails on Rethink's wordmark glyph
    font = instancer.instantiateVariableFont(font, axes)
    font.flavor = "woff2"
    path = OUT / out
    font.save(path)
    cps = sorted(c for c in TTFont(path).getBestCmap() if c >= 0x20)
    ranges, start, prev = [], cps[0], cps[0]
    for c in cps[1:] + [None]:
        if c is not None and c == prev + 1:
            prev = c
            continue
        ranges.append(f"U+{start:04X}" if start == prev else f"U+{start:04X}-{prev:04X}")
        if c is not None:
            start = prev = c
    print(f"{out}: {path.stat().st_size} bytes\n  unicode-range: {', '.join(ranges)};")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    make(sys.argv[1], "archivo-zf.woff2", {"wght": (400, 600), "wdth": (100, 125)})
    make(sys.argv[2], "rethink-zf.woff2", {"wght": (400, 700)})
