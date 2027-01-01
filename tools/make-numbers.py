"""make-numbers.py: the outlines of the numbers in js/lines.js, from Hind.

Run it from the top folder, and paste what it prints over SHAPES:
    pip install fonttools brotli
    python3 tools/make-numbers.py

Each number is drawn in a 48 by 48 square. It is centred by its own shape, not
by the space the typeface leaves around it: halfway between the middle of its box
and its centre of weight, which is where a 1, a 4 or a 7 looks centred. Numbers of
two digits keep their proportions, a little smaller and closer together.
"""
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.momentsPen import MomentsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

font = TTFont('fonts/hind-600.woff2')
glyphs, names = font.getGlyphSet(), font.getBestCmap()
TALL, SHORTER, APART = 28, 24, 62   # the height of one digit and of two, and the gap between two in font units


def box(name):
    pen = BoundsPen(glyphs); glyphs[name].draw(pen); return pen.bounds


height = box(names[ord('1')])[3]   # a digit with a flat top and foot; round ones reach a little past both


def outline(text, tall):
    parts, x = [], 0
    for c in text:
        name = names[ord(c)]; left, _, right, _ = box(name)
        parts.append((name, x - left)); x += right - left + APART
    wide = x - APART
    area = weight = 0
    for name, dx in parts:
        pen = MomentsPen(glyphs); glyphs[name].draw(TransformPen(pen, (1, 0, 0, 1, dx, 0))); area += pen.area; weight += pen.momentX
    middle = (wide / 2 + weight / area) / 2 if len(text) == 1 else wide / 2
    k, out = tall / height, []
    for name, dx in parts:
        pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
        glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, 24 + (dx - middle) * k, 24 + tall / 2))); out.append(pen.getCommands())
    return ''.join(out)


print('const SHAPES = [null,')
for v in range(1, 13): print(f"  '{outline(str(v), TALL if v < 10 else SHORTER)}',")
print('];')
q = box(names[ord('?')])
print(f"const QUESTION = '{outline('?', TALL * height / q[3])}';")
