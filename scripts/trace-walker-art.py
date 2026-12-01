"""Traces the Walker's line-art drawings (art-source/walker/*.png) into the frame SVGs in
src/art/walker/, following the asset conventions: viewBox 120x360, feet at y=360, centre x=60,
<g id="shadow|fill|line">, and <circle id="neck" r="0"> where code attaches the scarf (its
data-span holds the neck's back and front edges, so the scarf fits the drawing).

The ink is traced as filled shapes (smoothed contours, even-odd), with a paper-coloured silhouette
behind it so scenery doesn't show through the figure. The portrait's head is traced as its own
group (anim-head-fill) so Chapter I can turn it toward the cursor.

Sources (one character, drawn in one session so he stays the same):
  portrait.png  three-quarter, hands in pockets (Chapter I)
  walk.png      8 poses, side profile facing right: one full stride, on a ground line
  climb.png     6 poses, side profile facing right: one climbing cycle (two steps), no ground line
  poses.png     5 poses on a ground line: standing, reading on a bench, sitting on a ledge with the
                legs hanging, behind a counter in an apron, hanging under a paraglider (arms up)
Run: python3 scripts/trace-walker-art.py   (needs opencv-python and numpy)
It prints the numbers code needs (portrait neck, paraglider grip); keep those in sync.
"""

import json
import cv2
import numpy as np

SRC = 'art-source/walker'
OUT = 'src/art/walker'


def load(name):
    im = cv2.imread(f'{SRC}/{name}', cv2.IMREAD_GRAYSCALE)
    ink = (im < 140).astype(np.uint8)
    # Drop the drawn ground line (rows that are mostly ink).
    rows = ink.sum(1)
    line = np.where(rows > ink.shape[1] * 0.5)[0]
    ground = int(line.min()) if len(line) else None
    ink[rows > ink.shape[1] * 0.5] = 0
    n, lab, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 12:
            ink[lab == i] = 0
    return ink, ground


def columns(ink, min_w=30):
    cols = ink.sum(0)
    runs, start = [], None
    for x, v in enumerate(cols):
        if v > 0 and start is None:
            start = x
        if v == 0 and start is not None:
            runs.append((start, x))
            start = None
    if start is not None:
        runs.append((start, len(cols)))
    return [(max(0, a - 6), b + 6) for a, b in runs if b - a > min_w]


def smooth_path(pts, k, ox, oy, dp):
    """Closed polygon -> smooth quadratic path through edge midpoints, mapped to frame units."""
    P = [((x - ox) * k, (y - oy) * k) for x, y in pts]
    n = len(P)
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    f = lambda p: f'{p[0]:.{dp}f} {p[1]:.{dp}f}'
    d = [f'M{f(mid(P[-1], P[0]))}']
    for i in range(n):
        d.append(f'Q{f(P[i])} {f(mid(P[i], P[(i + 1) % n]))}')
    return ''.join(d) + 'Z'


def trace(mask, k, ox, oy, eps, dp, min_area=6):
    contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in contours:
        if abs(cv2.contourArea(c)) < min_area:
            continue
        a = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
        if len(a) >= 3:
            out.append(smooth_path(a.tolist(), k, ox, oy, dp))
    return ''.join(out)


def silhouette(ink):
    """Everything enclosed by the drawing (background flood-filled from the border)."""
    closed = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    h, w = closed.shape
    pad = np.zeros((h + 2, w + 2), np.uint8)
    pad[1:-1, 1:-1] = closed
    cv2.floodFill(pad, np.zeros((h + 4, w + 4), np.uint8), (0, 0), 2)
    inside = (pad[1:-1, 1:-1] != 2).astype(np.uint8)
    return cv2.erode(inside, np.ones((3, 3), np.uint8))


def svg(comment, fill, anchor, shadow, lines='', extra='', span=(-8, 8)):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 360" overflow="visible">
  <!-- {comment}. Traced from art-source/walker by scripts/trace-walker-art.py. -->
  <g id="shadow">{shadow}</g>
  <g id="fill">{fill}</g>
  <g id="line">{lines}</g>{extra}
  <circle id="neck" cx="{anchor[0]:.1f}" cy="{anchor[1]:.1f}" r="0" data-span="{span[0]:.1f} {span[1]:.1f}"/>
</svg>
"""


class Pose:
    """One pose cut from a sheet. `ref` = the source height (px) that becomes 360 frame units."""

    def __init__(self, ink, box, ref, base=None):
        x0, x1 = box
        self.ink = np.ascontiguousarray(ink[:, x0:x1])
        ys = np.nonzero(self.ink.sum(1))[0]
        self.top, self.bottom = int(ys.min()), int(ys.max())
        self.ref = ref
        self.k = 360 / ref

        def cx(y0, y1):
            band = self.ink[int(self.top + ref * y0) : int(self.top + ref * y1)]
            return float(np.nonzero(band)[1].mean())

        self.torso_x = cx(0.2, 0.42)
        self.neck = (cx(0.15, 0.18), self.top + ref * 0.165)
        base = self.bottom if base is None else base
        self.ox = self.torso_x - 60 / self.k
        self.oy = base - 360 / self.k

    def to_frame(self, x, y):
        """Pose-local px -> frame units."""
        return ((x - self.ox) * self.k, (y - self.oy) * self.k)

    def seat(self):
        """The lowest ink at the back of a sitting pose (where he sits)."""
        cols = np.nonzero(self.ink.sum(0))[0]
        back = self.ink[:, cols.min() : cols.min() + max(8, (cols.max() - cols.min()) // 4)]
        return int(np.nonzero(back.sum(1))[0].max())

    def render(self, comment, *, eps=1.3, dp=0, head_split=None, extra=''):
        crop = cv2.dilate(self.ink, np.ones((3, 3), np.uint8))
        tr = lambda m: trace(m, self.k, self.ox, self.oy, eps, dp)
        sil = silhouette(crop)
        fill = f'<path class="paper" d="{trace(sil, self.k, self.ox, self.oy, 2, 0, 40)}"/>'
        # The neck's width where the scarf goes: its back and front edges, relative to the anchor.
        ax, ay = self.to_frame(*self.neck)
        c = int(round(self.neck[0]))

        def run(y):
            # The solid run through the neck on this row (not an arm or a book beside it).
            row = sil[y]
            if not row[c]:
                return None
            a = b = c
            while a > 0 and row[a - 1]:
                a -= 1
            while b < len(row) - 1 and row[b + 1]:
                b += 1
            return a, b

        y0 = int(self.neck[1] - self.ref * 0.02)
        runs = [r for r in (run(y) for y in range(y0, int(self.neck[1] + self.ref * 0.02))) if r]
        a, b = min(runs, key=lambda r: r[1] - r[0])  # the neck is the narrowest part here
        span = (self.to_frame(a, 0)[0] - ax, self.to_frame(b, 0)[0] - ax)
        if head_split is not None:
            cut = int(self.top + self.ref * head_split)
            head, body = crop.copy(), crop.copy()
            head[cut:] = 0
            body[:cut] = 0
            fill += f'<path fill-rule="evenodd" d="{tr(body)}"/>'
            fill += f'<g id="anim-head-fill"><path fill-rule="evenodd" d="{tr(head)}"/></g>'
        else:
            fill += f'<path fill-rule="evenodd" d="{tr(crop)}"/>'
        low = self.ink[max(0, self.bottom - 25) : self.bottom + 1]
        xs = np.nonzero(low.sum(0))[0]
        (sx0, gy), (sx1, _) = self.to_frame(xs.min(), self.bottom), self.to_frame(xs.max(), self.bottom)
        gy = min(358, gy)
        shadow = (
            f'<path d="M{sx0:.0f} {gy + 0.5:.0f} L{sx1 + 4:.0f} {gy:.0f} '
            f'L{sx1 + 32:.0f} {gy + 4.5:.0f} L{sx0 + 18:.0f} {gy + 5:.0f} Z"/>'
        )
        return svg(comment, fill, (ax, ay), shadow, extra=extra, span=span)


def height(ink, box):
    ys = np.nonzero(ink[:, box[0] : box[1]].sum(1))[0]
    return int(ys.min()), int(ys.max())


files, meta = {}, {}

# ---------- walk: one full stride ----------
walk, wg = load('walk.png')
wb = columns(walk)
assert len(wb) == 8, wb
wref = max(wg - height(walk, b)[0] for b in wb)
for i, b in enumerate(wb):
    files[f'walk-0{i + 1}'] = Pose(walk, b, wref, base=wg).render(f'walk frame {i + 1}/8')

# ---------- climb: one cycle of two steps (each aligned by its lowest foot) ----------
climb, _ = load('climb.png')
cb = columns(climb)
assert len(cb) == 6, cb
cref = max(h1 - h0 for h0, h1 in (height(climb, b) for b in cb))
for i, b in enumerate(cb):
    files[f'climb-0{i + 1}'] = Pose(climb, b, cref).render(f'climb frame {i + 1}/6')

# ---------- scene poses ----------
poses, pg = load('poses.png')
pb = columns(poses)
assert len(pb) == 5, pb
stand_box, read_box, ledge_box, apron_box, hang_box = pb
pref = pg - height(poses, stand_box)[0]

files['idle'] = Pose(poses, stand_box, pref, base=pg).render('standing profile, facing right')
files['apron'] = Pose(poses, apron_box, pref, base=pg).render(
    'behind the stall counter in an apron, hands on the counter (counter top ≈ y 186)'
)

# Bench: placed by his seat; the bench's seat top is 90 units above the ground (y=270).
read = Pose(poses, read_box, pref)
read = Pose(poses, read_box, pref, base=read.seat() + 90 / read.k)
files['sit-read'] = read.render(
    'on the bench (seat top ≈ y 270), legs crossed, reading',
)

# Pier: the ledge pose with his seat on the deck edge (y=360), legs hanging below.
ledge = Pose(poses, ledge_box, pref)
ledge = Pose(poses, ledge_box, pref, base=ledge.seat())
files['sit-pier'] = ledge.render('sitting on the pier edge (seat at y=360), legs hanging below')

# Paraglider: arms up; the canopy's lines meet his two fists.
hang = Pose(poses, hang_box, pref, base=pg)
band = hang.ink[hang.top : int(hang.top + pref * 0.07)]
ys, xs = np.nonzero(band)
mid = np.median(xs)
grip_y = hang.top + float(np.percentile(ys, 30))
gl = hang.to_frame(float(xs[xs < mid].mean()), grip_y)
gr = hang.to_frame(float(xs[xs >= mid].mean()), grip_y)
meta['hang_grip'] = {
    'x': round((gl[0] + gr[0]) / 2, 1),
    'y': round(gl[1], 1),
    'spread': round((gr[0] - gl[0]) / 2, 1),
}
files['hang'] = hang.render('hanging under the paraglider, arms raised on the risers')

# ---------- portrait ----------
por, pog = load('portrait.png')
pbx = columns(por)[0]
p = Pose(por, pbx, pog - height(por, pbx)[0], base=pog)
files['portrait'] = p.render(
    'portrait for Chapter I: three-quarter view, hands in the pockets', eps=0.9, dp=1, head_split=0.125
).replace('<g id="anim-head-fill">', '<g id="anim-head"></g><g id="anim-head-fill">')
meta['portrait_neck'] = [round(v, 1) for v in p.to_frame(*p.neck)]

for name, content in files.items():
    with open(f'{OUT}/{name}.svg', 'w') as fh:
        fh.write(content)
print(json.dumps(meta))
