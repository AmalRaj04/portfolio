"""Traces the editorial view's room figures (art-source/editorial/*.png) into self-contained SVGs in
src/art/editorial/. Unlike the Walker frames these are one-off stills: each keeps its own
proportions (viewBox = the drawing's bounding box), carries its colours inline (it is shown as an
<img>), and has a paper silhouette behind the ink so the room doesn't show through.

Sources: about.png (sitting on the floor, reading), experience.png (stepping up onto a block),
projects.png (standing, turned away, looking at a wall).
Run: python3 scripts/trace-editorial-art.py   (needs opencv-python and numpy)
It prints, for experience.png, where the raised front foot sits (as fractions of the image), so
the page can put the first step under it.
"""

import json
import cv2
import numpy as np

SRC = 'art-source/editorial'
OUT = 'src/art/editorial'
PAPER = '#f1ede6'
INK = '#1b1b1b'


def smooth_path(pts, ox, oy):
    P = [(x - ox, y - oy) for x, y in pts]
    n = len(P)
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    f = lambda p: f'{p[0]:.0f} {p[1]:.0f}'
    d = [f'M{f(mid(P[-1], P[0]))}']
    for i in range(n):
        d.append(f'Q{f(P[i])} {f(mid(P[i], P[(i + 1) % n]))}')
    return ''.join(d) + 'Z'


def trace(mask, ox, oy, eps, min_area):
    contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in contours:
        if abs(cv2.contourArea(c)) < min_area:
            continue
        a = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
        if len(a) >= 3:
            out.append(smooth_path(a.tolist(), ox, oy))
    return ''.join(out)


def silhouette(ink):
    closed = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    h, w = closed.shape
    pad = np.zeros((h + 2, w + 2), np.uint8)
    pad[1:-1, 1:-1] = closed
    cv2.floodFill(pad, np.zeros((h + 4, w + 4), np.uint8), (0, 0), 2)
    return cv2.erode((pad[1:-1, 1:-1] != 2).astype(np.uint8), np.ones((3, 3), np.uint8))


meta = {}
for name in ['about', 'experience', 'projects']:
    im = cv2.imread(f'{SRC}/{name}.png', cv2.IMREAD_GRAYSCALE)
    ink = (im < 140).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 20:
            ink[lab == i] = 0
    ys, xs = np.nonzero(ink)
    x0, y0, x1, y1 = int(xs.min()) - 4, int(ys.min()) - 4, int(xs.max()) + 5, int(ys.max()) + 5
    W, H = x1 - x0, y1 - y0
    paper = trace(silhouette(ink), x0, y0, 2.0, 60)
    lines = trace(ink, x0, y0, 1.2, 8)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">'
        f'<!-- Editorial figure: {name}. Traced from art-source/editorial by scripts/trace-editorial-art.py. -->'
        f'<path fill="{PAPER}" d="{paper}"/>'
        f'<path fill="{INK}" fill-rule="evenodd" d="{lines}"/>'
        '</svg>\n'
    )
    with open(f'{OUT}/{name}.svg', 'w') as fh:
        fh.write(svg)
    meta[name] = {'w': W, 'h': H}

    if name == 'experience':
        # The raised front foot: the lowest ink in the right half that sits well above the bottom.
        crop = ink[y0:y1, x0:x1]
        right = crop[:, W // 2 :]
        rows = np.nonzero(right[: int(H * 0.85)].sum(1))[0]
        sole = int(rows.max())
        cols = np.nonzero(right[sole - 40 : sole + 1].sum(0))[0] + W // 2
        meta[name]['foot'] = {
            'y': round(1 - sole / H, 3),  # height of the sole above the bottom, as a fraction
            'x0': round(int(cols.min()) / W, 3),
            'x1': round(int(cols.max()) / W, 3),
        }

print(json.dumps(meta))
