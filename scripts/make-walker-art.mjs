// Generates the PLACEHOLDER Walker art in src/art/walker/:
//   idle.svg, walk-01..08.svg, climb-01..06.svg, sit-read.svg, apron.svg, sit-pier.svg, hang.svg, portrait.svg
// Every file follows the asset conventions: viewBox 120×360, feet at y=360, centre x=60,
// <g id="line|fill|shadow">, and <circle id="neck" r="0"> where code attaches the scarf.
// Exception: sit-pier's SEAT is at y=360 (the pier deck) and the legs hang below it.
// The look: a loose sketch, outline only: an oversized crewneck sweatshirt, wide straight trousers,
// chunky sneakers, and a pen-sketch head: wavy hair in flowing strokes with soft shadow patches.
// Outline shapes that must hide what is behind them carry class="paper" (filled with paper by CSS).
// Final hand-drawn files replace these one for one; this script only exists for placeholders.
// Run: node scripts/make-walker-art.mjs
import { writeFileSync } from 'node:fs';

const r1 = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const P = ([x, y]) => `${r1(x)} ${r1(y)}`;
const line = (pts) => `M${pts.map(P).join(' L')}`;
const poly = (pts) => `${line(pts)} Z`;
const path = (d, attrs = '') => `<path d="${d}"${attrs}/>`;
const paper = (d) => path(d, ' class="paper"');
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/* ---------- the head (profile facing right) ---------- */

// Drawn like a pen sketch: wavy hair in flowing strokes from the crown, falling forward over the
// forehead in curls, with soft shadow patches (ink at low opacity, class="shade") and realistic
// features: a nose bridge and nostril, lips, a lidded eye with an iris, a heavy brow, a jaw angle.
const shade = (d) => path(d, ' class="shade"');

const HEAD = {
  hair: [
    // silhouette: back of the head, crown, and the front lock curling down over the brow
    'M55 45 C47.5 40 42.5 31 42.5 22 C42.5 12 48 4 57 0.5 C64 -2 73 -1.8 79.5 1.5 C85 4.5 88.5 9.5 88 15 C87.8 18.5 86.4 21.2 84.4 22.6',
    // flowing strokes from the crown, sweeping forward and down
    'M60 2 C66 1.5 71 4.5 74.5 8.5 C77.5 12 81.5 12.5 83.6 16.5 C84.8 19 84.6 21.5 83.4 23.4',
    'M56.5 5.5 C62 6 66.5 9.5 69.5 13.5 C72 17 75.5 17.5 77.2 20.5 C78 22 78 23.2 77.4 24',
    'M53.5 9.5 C57.5 11.5 60.5 14.5 62.5 18 C64 20.5 66 21.5 67 23.5',
    'M50 14 C53 16.5 55 19.5 56 23 C56.6 25 58.2 25.8 59.4 26',
    // back and nape, with loose wisps
    'M47 18 C45.5 24 46.5 29 48.5 33 C50 36 49.8 39 50.5 41.5',
    'M51.5 28 C50.8 33 52.6 36.5 54.5 39.5 C55.6 41.2 55.8 42.6 56 44',
    // the front lock curls under at the brow
    'M84.4 22.6 C85.8 23.8 85.6 25.8 84 26.4',
    'M55.5 44 C56.5 47 58 49.5 60.5 51.2',
    'M52 42 C52.5 45.5 53.6 48 55.2 50',
    // flyaways on top
    'M66 -1.5 C70 -3.6 75 -3.6 79 -1.8',
    'M45 8 C43 5 42.6 2.5 43.6 0',
  ],
  shades: [
    'M70 17.5 C75 16.5 80 17 84 19 C82 21 79 22 76 22 C73.5 21.8 71.5 20 70 17.5 Z',
    'M44.5 22 C44.5 30 47 37 52 43 L50 36 C48 31 47 27 46.6 21 Z',
    'M58.6 27.4 C57.6 29.4 57.8 32 59.2 33.6 L60.8 31.4 C60 30 59.8 28.8 60.2 27.6 Z',
    'M66 42.5 C70 45 75 46 79.6 45.4 L74.4 47.8 C71 47.2 68 45.6 66 42.5 Z',
    'M81 42.6 L80 44.4 L81.8 44.2 Z',
  ],
  face: 'M81 19.5 C81.8 21.5 82.4 23 82 25 C81.8 26.2 82.3 27.5 83 28.6 L86.4 32.2 C86.6 33 85.6 33.8 84.2 33.8 C83.2 33.8 82.6 34.2 82.8 35 C83.2 35.8 83.3 36.4 82.6 37.2 C83.2 37.8 83.2 38.6 82.6 39.4 C81.8 40 81.6 41 82 42.2 C82.2 43.8 81.4 45 79.6 45.4 C75 46 70 45 66 42.5 C64.6 41.6 63.8 40.4 63.6 39',
  nostril: 'M84.4 31.6 C83.6 31.4 83 32 83.4 32.8',
  lips: 'M82.6 37.2 L80.4 37.5',
  lids: 'M76.4 25.7 C77.8 24.6 79.6 24.6 80.6 25.6 L81.4 25.2 M77.4 27.4 C78.4 27.8 79.6 27.6 80.3 26.8',
  iris: '<circle cx="79.1" cy="26.2" r="1.05"/>',
  brow: 'M75.5 22.6 C77.5 21 80.4 20.6 82.2 21.8 C81.6 22.6 80.6 22.6 79.8 22.4 C78.4 22.2 77 22.6 75.9 23.6 Z',
  ear: 'M63.5 27.5 C60 26 57 28.5 57.5 32.5 C58 35.5 60.4 37.5 63 37 M60.2 29.6 C59.4 31 59.6 32.6 60.8 33.6',
  neck: 'M73 45.8 C73.6 49.5 74 53 74.6 57 M57 44.5 C57.6 48 57.4 52.5 57 57 M74 50 C74.8 50.8 74.8 51.8 74.2 52.4',
  anchor: [66, 53],
};

/** Head + neck, optionally moved/rotated (rotation about the neck anchor). Returns fill/line parts. */
function head(tx = 0, ty = 0, rot = 0) {
  const t = `translate(${tx} ${ty}) rotate(${rot} ${HEAD.anchor[0]} ${HEAD.anchor[1]})`;
  const H = HEAD;
  return {
    fill: `<g transform="${t}">${H.shades.map(shade).join('')}${path(H.brow)}${H.iris}</g>`,
    line:
      `<g transform="${t}">${H.hair.map((d) => path(d)).join('')}` +
      [H.face, H.nostril, H.lips, H.lids, H.ear, H.neck].map((d) => path(d)).join('') +
      '</g>',
    anchor: [HEAD.anchor[0] + tx, HEAD.anchor[1] + ty],
  };
}

/* ---------- legs ---------- */

const THIGH = 80;
const SHIN = 81;
const HIP = [62, 182];

// Chunky sneaker relative to the ankle, toe toward +x: a thick sole and a rounded toe box.
const SHOE = [
  [-9, 18],
  [24, 18],
  [24.5, 12.5],
  [21, 7.5],
  [12, 4],
  [8, -1.5],
  [-6.5, -1.5],
  [-7.5, 5],
  [-9.5, 11],
];
const SOLE = [
  [-9.3, 13],
  [24.4, 13.2],
];
const LACE = [
  [1.5, 1.5],
  [5, 4],
  [9, 3.5],
];

function shoe(ankle, f = 0) {
  const c = Math.cos(rad(f));
  const s = Math.sin(rad(f));
  const rot = ([x, y]) => [ankle[0] + x * c - y * s, ankle[1] + x * s + y * c];
  return { outline: SHOE.map(rot), sole: SOLE.map(rot), lace: LACE.map(rot) };
}
const shoeLines = (sh) =>
  [paper(poly(sh.outline)), path(line(sh.sole)), path(line(sh.lace))].join('');

/** A thick polyline as a closed polygon. */
function tube(pts, w) {
  const left = [];
  const right = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) / len;
    const ny = (b[0] - a[0]) / len;
    left.push([p[0] + nx * w[i], p[1] + ny * w[i]]);
    right.push([p[0] - nx * w[i], p[1] - ny * w[i]]);
  });
  return [...left, ...right.reverse()];
}

/** A wide trouser leg from above the hip to just over the shoe, with a crease and a break. */
function trouserLeg({ hip, knee, ankle }, w = [17, 16.5, 15, 14], top = 16) {
  const shin = Math.atan2(ankle[0] - knee[0], ankle[1] - knee[1]);
  const end = [ankle[0] + 3 * Math.sin(shin), ankle[1] + 3 * Math.cos(shin)];
  const waist = [hip[0], hip[1] - top];
  const crease = [lerp(hip, knee, 0.35), knee, lerp(knee, end, 0.9)];
  const b = lerp(knee, end, 0.86);
  const breakLine = `M${P([b[0] - 9 * Math.cos(shin), b[1] + 9 * Math.sin(shin)])} Q${P([b[0] + 2 * Math.sin(shin), b[1] + 3])} ${P([b[0] + 9 * Math.cos(shin), b[1] - 9 * Math.sin(shin)])}`;
  return paper(poly(tube([waist, hip, knee, end], w))) + path(line(crease)) + path(breakLine);
}

function legFK({ a, k, f }, hip = HIP) {
  const knee = [hip[0] + THIGH * Math.sin(rad(a)), hip[1] + THIGH * Math.cos(rad(a))];
  const s = a - k;
  const ankle = [knee[0] + SHIN * Math.sin(rad(s)), knee[1] + SHIN * Math.cos(rad(s))];
  return { hip, knee, ankle, sh: shoe(ankle, f) };
}

/** Two-bone IK with the knee bending forward (+x). */
function legIK(hip, target, f = 0) {
  const dx = target[0] - hip[0];
  const dy = target[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.01);
  const theta = Math.atan2(dx, dy);
  const alpha = Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
  const a = theta + alpha;
  const knee = [hip[0] + THIGH * Math.sin(a), hip[1] + THIGH * Math.cos(a)];
  const ankle = [hip[0] + d * Math.sin(theta), hip[1] + d * Math.cos(theta)];
  return { hip, knee, ankle, sh: shoe(ankle, f) };
}

/* ---------- the sweatshirt ---------- */

// Oversized crewneck, dropped shoulders, a ribbed hem over the hips.
const TORSO = [
  paper(
    'M60 56.5 C53 58.5 47 63 44.5 71 C42.5 100 41.5 135 42 166 L42.5 178 C57 180.5 74 180.5 89 178 L88.5 166 C89.5 135 89 100 86.5 72 C84 63.5 78.5 58.5 72 56 C68 59.5 63.5 59.5 60 56.5 Z',
  ),
  path('M58.5 58.5 C62.5 64.5 69.5 64.5 73.5 58'),
  path('M42 166 C57 168.5 74 168.5 88.5 166'),
  path('M48 150 C54 154 60 156 66 156'),
  path('M47 96 C46 108 46 118 46.5 128'),
].join('');

const SHOULDER = [70, 78];
// A loose sleeve with a ribbed cuff, hanging from the dropped shoulder; the hand peeks out below.
const SLEEVE =
  paper(
    'M79 72 C84.5 98 85.5 126 83.5 152 L84 164 C78 166.5 69.5 166.5 63 164.5 L63.5 152 C61 126 60.5 100 63 80 C66 74 72 70.5 79 72 Z',
  ) +
  path('M63.5 152 C70 154.5 77 154.5 83.5 152') +
  path('M72 108 C74 117 75 126 74.5 135') +
  path('M65.5 165 C64.5 172 67.5 177.5 72.5 177 C77 176.5 79.5 172 79 166');
/** The hand's tip in the sleeve's own (unrotated) frame. */
const HAND_TIP = [72.5, 177];

function sleeve(arm) {
  return `<g transform="rotate(${r1(arm)} ${SHOULDER[0]} ${SHOULDER[1]})">${SLEEVE}</g>`;
}

function shadowUnder(xs, y = 358) {
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  return path(
    `M${r1(x0)} ${y + 0.5} L${r1(x1 + 4)} ${y} L${r1(x1 + 32)} ${y + 4.5} L${r1(x0 + 18)} ${y + 5} Z`,
  );
}

function svg({ comment, shadow = '', fill, lineParts, extra = '', anchor }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 360" overflow="visible">
  <!-- PLACEHOLDER: ${comment}. Generated by scripts/make-walker-art.mjs.
       Replace with final hand-drawn art; keep ids, viewBox and the neck anchor. -->
  <g id="shadow">${shadow}</g>
  <g id="fill">${fill}</g>
  <g id="line">${lineParts}</g>${extra}
  <circle id="neck" cx="${r1(anchor[0])}" cy="${r1(anchor[1])}" r="0"/>
</svg>
`;
}

/**
 * A standing/walking/climbing figure from two legs (A in front). Lowest sole touches the ground when
 * `settle`. `arms` replaces the hanging sleeve (e.g. reaching forward); `over` draws on top of the body.
 */
function standingFigure(A, B, { arm = 0, settle = true, arms, over = '', headAt, comment }) {
  const all = [...A.sh.outline, ...B.sh.outline];
  const dy = settle ? r1(359.5 - Math.max(...all.map((p) => p[1]))) : 0;
  const h = headAt ?? head();
  const body =
    `<g transform="translate(0 ${dy})">` +
    shoeLines(B.sh) +
    trouserLeg(B) +
    shoeLines(A.sh) +
    trouserLeg(A) +
    TORSO +
    over +
    (arms ?? sleeve(arm)) +
    h.line +
    '</g>';
  return {
    svg: svg({
      comment,
      shadow: shadowUnder(all.map((p) => p[0])),
      fill: `<g transform="translate(0 ${dy})">${h.fill}</g>`,
      lineParts: body,
      anchor: [h.anchor[0], h.anchor[1] + dy],
    }),
    dy,
  };
}

const files = {};

/* ---------- idle ---------- */
files.idle = standingFigure(legFK({ a: 4, k: 2, f: 0 }), legFK({ a: -4, k: 1, f: 0 }), {
  arm: 0,
  comment: 'idle pose, profile facing right',
}).svg;

/* ---------- walk: contact, down, pass, up × 2 legs ---------- */
const HALF = [
  { A: { a: 20, k: 3, f: -10 }, B: { a: -17, k: 12, f: 18 } },
  { A: { a: 12, k: 10, f: 0 }, B: { a: -18, k: 22, f: 32 } },
  { A: { a: 2, k: 6, f: 0 }, B: { a: 10, k: 46, f: 12 } },
  { A: { a: -12, k: 2, f: 6 }, B: { a: 28, k: 26, f: -4 } },
];
[...HALF, ...HALF.map(({ A, B }) => ({ A: B, B: A }))].forEach(({ A, B }, i) => {
  files[`walk-0${i + 1}`] = standingFigure(legFK(A), legFK(B), {
    arm: Math.max(-10, Math.min(10, A.a * 0.45)),
    comment: `walk frame ${i + 1}/8`,
  }).svg;
});

/* ---------- climb: 6 frames per two treads ---------- */
// Tread size in Walker units (world units × 2). Keep in sync with STAIRS in src/walk/config.ts.
const RUN = 58;
const RISE = 36;
for (let i = 0; i < 6; i++) {
  const phi = i / 6;
  // The frame origin rides the stair line; tread j's foot centre relative to it:
  const tread = (j) => [60 + j * RUN - phi * 2 * RUN, 360 - j * RISE + phi * 2 * RISE];
  const ankleOn = ([x, y]) => [x - 6, y - 18];
  let swing;
  let plant;
  let s;
  if (phi < 0.5) {
    s = phi / 0.5;
    plant = tread(1);
    swing = lerp(tread(0), tread(2), s);
  } else {
    s = (phi - 0.5) / 0.5;
    plant = tread(2);
    swing = lerp(tread(1), tread(3), s);
  }
  swing = [swing[0], swing[1] - Math.sin(Math.PI * s) * 30];
  const hip = [68, 186];
  const P1 = legIK(hip, ankleOn(plant), 0);
  const P2 = legIK(hip, ankleOn(swing), -10 * Math.sin(Math.PI * s));
  const [A, B] = phi < 0.5 ? [P2, P1] : [P1, P2];
  files[`climb-0${i + 1}`] = standingFigure(A, B, {
    arm: (phi < 0.5 ? -1 : 1) * 6 * Math.sin(Math.PI * s),
    settle: false,
    comment: `climb frame ${i + 1}/6 (feet on treads ${RUN}×${RISE} units, origin on the stair line)`,
  }).svg;
}

/* ---------- apron: shopkeeper behind the counter, hands forward ---------- */
{
  const arms =
    paper(
      'M80 70 C85 92 85 118 80 140 C89 152 100 165 111 176 C109 183 105 186 100 185 C89 175 78 165 66 152 C64 126 63 100 66 80 C70 73 75 70 80 70 Z',
    ) +
    path('M99 166 C103 171 106 175 108.5 179') +
    path('M103 184 C108 190.5 115.5 189.5 115.5 182.5 C115 179 112.5 177 110 177');
  const apron =
    path('M71 57 C76 71 80 89 82 108') +
    paper('M82 108 L88 110 C91 150 94 200 97 256 L79 259 C77 210 75.5 160 76 112 Z') +
    path(
      'M84 172 C70 171 56 171 45 173 C40 168 36 170 38 175 C40 179 44 177 45 173 C42 180 41 186 43 190',
    ) +
    path('M80 200 L93 199 L94 214 L81 215 Z');
  files.apron = standingFigure(legFK({ a: 3, k: 2, f: 0 }), legFK({ a: -3, k: 1, f: 0 }), {
    arms,
    over: apron,
    headAt: head(0, 0, 6),
    comment: 'apron pose: behind the stall counter, hands on the counter (counter top ≈ y 186)',
  }).svg;
}

/* ---------- sit-read: on the bench (seat top y=270), legs crossed, reading ---------- */
{
  const hip = [42, 262];
  const far = { hip, knee: [116, 257], ankle: [113, 343] };
  const near = { hip, knee: [111, 242], ankle: [138, 316] };
  const W = [13, 13, 12, 11];
  const h = head(-16, 82, 16);
  const torso =
    paper(
      'M50 138 C44 140.5 40 146 38.5 155 C36 185 34.5 215 34.5 246 L35.5 258 C49 260.5 63 260.5 76 257.5 L75.5 246 C75 214 73.5 184 71 156 C69.5 146 65 140 59 136.5 C56 141.5 52.5 141.5 50 138 Z',
    ) +
    path('M48.5 140 C52 146 57 146 60.5 139') +
    path('M34.5 246 C48 249 62 249 75.5 246');
  const arms =
    paper(
      'M64 148 C68 172 70 190 70 208 C80 204 92 200 102 197 C104 191 101 186 97 187 C88 189 80 192 73 194 C72 176 69 160 64 148 Z',
    ) +
    paper('M57 160 C59 180 61 198 63 214 C65 219 71 219 73 214 C71 196 68 178 65 162 Z') +
    path('M100 197 C104 199 108 197 108 193');
  const book =
    paper('M88 192 L104 172 L108 174 L94 196 Z') +
    paper('M104 172 L122 180 L111 200 L94 196 Z') +
    path('M98 187 L106 178 M101 190 L108 181');
  const bookmark =
    '\n  <g id="anim-thread-bookmark"><path d="M106 196 C107 206 104 214 107 224 C109 230 107 236 108 240"/></g>';
  files['sit-read'] = svg({
    comment:
      'sit-read pose: on the bench (seat top ≈ y 270), legs crossed, reading; ribbon is the red thread',
    shadow: path('M20 358.5 L150 358 L178 362.5 L40 363 Z'),
    fill: h.fill,
    lineParts:
      shoeLines(shoe([far.ankle[0], far.ankle[1] - 1.5], 0)) +
      trouserLeg(far, W, 4) +
      shoeLines(shoe(near.ankle, 22)) +
      trouserLeg(near, W, 4) +
      torso +
      arms +
      book +
      h.line,
    extra: bookmark,
    anchor: h.anchor,
  });
}

/* ---------- sit-pier: sitting on the deck edge; SEAT at y=360, legs hang below ---------- */
{
  const hip = [44, 350];
  const A = { hip, knee: [112, 348], ankle: [116, 428] };
  const B = { hip, knee: [108, 345], ankle: [104, 424] };
  const W = [13, 13, 12, 11];
  const h = head(-14, 172, -6);
  const torso =
    paper(
      'M48 228 C41 231 35.5 238 33.5 250 C31 282 30 312 30.5 338 L31.5 350 C46 352.5 62 352.5 76 350 L75.5 338 C75.5 302 74 270 71 248 C69 237 64 230 57 226.5 C54.5 231.5 50.5 231.5 48 228 Z',
    ) +
    path('M46.5 230 C50 236 55 236 58.5 229') +
    path('M30.5 338 C46 341 62 341 75.5 338');
  const arm =
    paper(
      'M60 240 C54 270 40 300 26 340 C24 348 20 355 18 359.5 L9 359.5 C12 350 15 340 21 326 C29 300 39 274 50 250 C53 244 56 241 60 240 Z',
    ) + path('M18 359.5 C17 364 11 364 9 360');
  files['sit-pier'] = svg({
    comment: 'sit-pier pose: SEAT on the deck at y=360, legs hanging over the edge below it',
    shadow: path('M2 359 L104 359 L132 363 L20 363.5 Z'),
    fill: h.fill,
    lineParts:
      shoeLines(shoe(B.ankle, 28)) +
      trouserLeg(B, W, 4) +
      shoeLines(shoe(A.ankle, 24)) +
      trouserLeg(A, W, 4) +
      torso +
      arm +
      h.line,
    anchor: h.anchor,
  });
}

/* ---------- portrait: Chapter I, three-quarter view, hands in the pockets ---------- */
{
  // Hair in flowing strokes: parted on the left, sweeping right and down over the forehead in waves.
  const hair = [
    'M43 36 C40 30 39.5 22 41.5 15 C43.5 7 50 1.5 58 0 C66 -1.2 74 0.5 79.5 5 C84 9 85.5 15 83.5 20.5 C82.8 22.5 81.5 24 80 25',
    'M52 2.5 C60 4 68 7.5 74 13 C77 16 78.6 19.5 78.4 23',
    'M53.5 5.5 C59 8.5 64 12.5 67 18 C68 20 68.4 21.5 68 23',
    'M55 8 C58 12 59.8 16 60 20.5',
    'M51 3 C47 6 44.5 11 44 16.5',
    'M49 9 C46.5 14 46 20 47.5 23.5',
    'M44 18 C42.8 24 43 30 45 35',
    'M42 33 C42.5 36 43.5 38.5 45.5 40.5',
    'M60 -1.5 C64 -3.5 69 -3.5 73 -2',
    'M80 6 C83 6.5 85.5 8.5 86.5 11',
  ];
  const shades = [
    'M57 16.5 C63 15 72 16.5 79 21 C76 22.2 72.5 22 69.5 21 C65 19.6 60.5 18.4 57 16.5 Z',
    'M53 46 C57 49 62 50 66 49 L68 47.5 L68.5 54 C63 53.5 57 51 53 46 Z',
    'M71.8 25 C72.4 28 73.4 31 74.6 32.8 L72.8 32.4 C72 30 71.6 27.5 71.8 25 Z',
    'M45.6 27 C45 28.6 45.4 30.6 46.6 31.6 L47.6 30 C47 29 47 28 47.4 27.2 Z',
  ];
  // Head parts are grouped so Chapter I can turn the head toward the cursor and blink the eye.
  const fill =
    `<g id="anim-head-fill">${shades.map(shade).join('')}` +
    path(
      'M56.5 22.4 C59 20.6 62.6 20.4 65.2 21.6 C64.6 22.3 63.6 22.4 62.8 22.2 C60.8 21.9 58.6 22.4 57 23.4 Z',
    ) +
    path(
      'M70.6 21.6 C72.6 20.6 75.2 20.6 77 21.6 C76.4 22.2 75.6 22.3 74.8 22.1 C73.4 21.9 72 22.2 71 22.8 Z',
    ) +
    '<circle cx="73.9" cy="25.7" r="0.95"/><circle id="anim-eye" cx="60.8" cy="26.4" r="1.25"/></g>';
  const lines =
    // chunky sneakers, three-quarter
    paper('M23.5 359.5 C22.5 350 26.5 343 33 339.5 L52 339.5 C57.5 343.5 59.5 351 58.5 359.5 Z') +
    path('M24 354 L58 354.5 M37 343.5 L42 346 M42 342 L47 344.5') +
    paper('M63.5 359.5 C63 351 65.5 343.5 71 339.5 L90 339.5 C96.5 342.5 99.5 350 98.5 359.5 Z') +
    path('M64 354 L98.5 354.5 M75 343.5 L80 346 M80 342 L85 344.5') +
    // wide trousers with creases and a break over the shoes
    paper('M28 192 C27 240 26 290 25 340 C33 343 46 343 55.5 340 C56.5 290 58 240 60.5 196 Z') +
    paper('M60.5 196 C62.5 240 64 290 65.5 340 C75 343 88 343 97 340 C96 290 95 240 93.5 192 Z') +
    path('M42 214 C42 254 41 300 40 336 M80 214 C80 254 81 300 81.5 336') +
    path('M30 330 C37 334.5 46 334.5 53 330 M68 330 C75 334.5 84 334.5 91 330') +
    // the sweatshirt: dropped shoulders, ribbed collar and hem, a few folds
    paper(
      'M50.5 59.5 C40 62 30 66 26 74 C23 110 22 150 24 184 L26 196 C45 199 75 199 95 195 L95 183 C96 150 96 110 94 74 C90 66 80 62 70.5 60 C64 64.5 56 64.5 50.5 59.5 Z',
    ) +
    path('M52 58 C56 63.5 64.5 64 69 58.5') +
    path('M24 184 C45 187.5 75 187.5 95 183') +
    path('M46 150 C51 160 56 168 60 173 M79 118 C77 138 75 150 71 160') +
    // sleeves, hands tucked into the trouser pockets
    path('M26 74 C20 100 18 130 19 160 C20 172 24 182 30 190') +
    path('M34 92 C32 120 31 145 33 165 C34 175 37 183 41 189') +
    path('M27.5 176 C32 180 37 181 40.5 179') +
    path('M94 74 C100 100 102 130 101 160 C100 172 96 182 90 190') +
    path('M86 92 C88 120 89 145 87 165 C86 175 83 183 79 189') +
    path('M80 179 C84 181.5 89 181 92.5 176') +
    // head, three-quarter
    '<g id="anim-head">' +
    hair.map((d) => path(d)).join('') +
    // jaw from the ear down to the chin and up the far cheek
    path(
      'M48.5 33 C49.5 39 53 44.5 58.5 47.5 C61 48.8 63.5 49 65.5 48.2 C70.5 45.8 74.5 41 76.5 36 C77.4 33 77.8 30 78.4 28 C78.8 26 79 24 78.6 22',
    ) +
    path(
      'M71.8 25 C72.4 28 73.4 31 74.6 32.8 C74.2 33.8 72.8 34 71.6 33.6 M69.6 33.6 C70.2 34.2 71 34.2 71.6 33.6',
    ) +
    path('M66.5 39.4 C68.5 39 70.5 39 72 39.4 M68 41.2 C69 41.5 70 41.5 70.8 41.2') +
    path(
      'M57.5 26 C59.2 24.6 62 24.4 64 25.6 M58.4 27.6 C60 28.4 62 28.4 63.4 27.4 M71.8 25.2 C73 24.4 74.8 24.4 75.8 25.2 M72.4 26.6 C73.4 27 74.6 26.9 75.4 26.3',
    ) +
    path(
      'M48.5 24 C45.5 23 44 26.5 44.8 30 C45.4 32.6 47 34 48.8 33.6 M47.2 26.6 C46.4 28 46.6 29.8 47.6 30.8',
    ) +
    '</g>' +
    path('M53 46 C52.6 50 52.2 54 52 58.5 M68 47.5 C68.2 51 68.6 55 69 58.5');
  files.portrait = svg({
    comment: 'portrait for Chapter I: three-quarter view, hands in the pockets',
    shadow: path('M22 358.5 L98 358 L124 363 L44 363.5 Z'),
    fill,
    lineParts: lines,
    anchor: [60.5, 55],
  });
}

/* ---------- hang: under the paraglider, one arm up on the risers, legs dangling ---------- */
{
  const arm = -150;
  const fig = standingFigure(legFK({ a: 9, k: 16, f: 24 }), legFK({ a: -3, k: 8, f: 14 }), {
    arm,
    settle: false,
    comment: 'hang pose: under the paraglider, arm raised on the risers',
  });
  files.hang = fig.svg;
  // src/walk/chute.ts hangs the canopy from this point; keep them in sync.
  const c = Math.cos(rad(arm));
  const s = Math.sin(rad(arm));
  const [dx, dy] = [HAND_TIP[0] - SHOULDER[0], HAND_TIP[1] - SHOULDER[1]];
  const hand = [SHOULDER[0] + dx * c - dy * s, SHOULDER[1] + dx * s + dy * c + fig.dy];
  console.log('hang: raised hand at frame', hand.map(r1).join(', '));
}

for (const [name, content] of Object.entries(files)) {
  writeFileSync(`src/art/walker/${name}.svg`, content);
  console.log('wrote', name);
}
