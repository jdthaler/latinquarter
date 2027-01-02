"""make-numbers.py: the outlines of the numbers in js/lines.js, from Hind.

Run it from the top folder, and paste what it prints over SHAPES:
    pip install fonttools brotli
    python3 tools/make-numbers.py

Each number is drawn in a 48 by 48 square. It is centred by its own shape, not
by the space the typeface leaves around it: halfway between the middle of its box
and the middle of its hull, the shape of a band stretched around it, which is where
a 1, a 3, a 4 or a 7 looks centred. (Its centre of weight won't do: a 3 has all of
its weight on the right, and would sit too far left.) The question mark is centred
so up and down too, and the numbers stand on one line. Numbers of two digits keep
their proportions, a little smaller and closer together.
"""
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

font = TTFont('fonts/hind-600.woff2')
glyphs, names = font.getGlyphSet(), font.getBestCmap()
TALL, SHORTER, APART = 28, 24, 62   # the height of one digit and of two, and the gap between two in font units


def box(name):
    pen = BoundsPen(glyphs); glyphs[name].draw(pen); return pen.bounds


height = box(names[ord('1')])[3]   # a digit with a flat top and foot; round ones reach a little past both


class Points(BasePen):
    """Points all along an outline."""
    def __init__(self): super().__init__(glyphs); self.all = []
    def _moveTo(self, p): self.all.append(p)
    def _lineTo(self, p): self.all.append(p)
    def _curveToOne(self, a, b, c):
        o = self._getCurrentPoint()
        for t in (i / 20 for i in range(1, 21)): self.all.append(tuple((1 - t) ** 3 * o[k] + 3 * (1 - t) ** 2 * t * a[k] + 3 * (1 - t) * t * t * b[k] + t ** 3 * c[k] for k in (0, 1)))


def hull(name):
    """The middle of the band stretched around a glyph."""
    pen = Points(); glyphs[name].draw(pen); points = sorted(set(pen.all))
    def side(points):
        found = []
        for p in points:
            while len(found) > 1 and (found[-1][0] - found[-2][0]) * (p[1] - found[-2][1]) <= (found[-1][1] - found[-2][1]) * (p[0] - found[-2][0]): found.pop()
            found.append(p)
        return found[:-1]
    band = side(points) + side(points[::-1]); area = x = y = 0
    for (a, b), (c, d) in zip(band, band[1:] + band[:1]): k = a * d - b * c; area += k; x += (a + c) * k; y += (b + d) * k
    return x / 3 / area, y / 3 / area


def outline(text, tall):
    parts, x = [], 0
    for c in text:
        name = names[ord(c)]; left, _, right, _ = box(name)
        parts.append((name, x - left)); x += right - left + APART
    wide, k, up, out = x - APART, tall / height, 24 + tall / 2, []
    middle = (wide / 2 + hull(name)[0] + parts[0][1]) / 2 if len(text) == 1 else wide / 2
    if text == '?': low, high = box(name)[1], box(name)[3]; up = 24 + k * ((low + high) / 2 + hull(name)[1]) / 2
    for name, dx in parts:
        pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
        glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, 24 + (dx - middle) * k, up))); out.append(pen.getCommands())
    return ''.join(out)


print('const SHAPES = [null,')
for v in range(1, 13): print(f"  '{outline(str(v), TALL if v < 10 else SHORTER)}',")
print('];')
q = box(names[ord('?')])
print(f"const QUESTION = '{outline('?', TALL * height / q[3])}';")
