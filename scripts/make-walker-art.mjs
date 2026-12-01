// Generates the PLACEHOLDER Walker art in src/art/walker/:
//   idle.svg, walk-01..08.svg, climb-01..06.svg, sit-read.svg, apron.svg, sit-pier.svg, hang.svg, portrait.svg
// Every file follows the asset conventions: viewBox 120×360, feet at y=360, centre x=60,
// <g id="line|fill|shadow">, and <circle id="neck" r="0"> where code attaches the scarf.
// Exception: sit-pier's SEAT is at y=360 (the pier deck) and the legs hang below it.
// Final hand-drawn files replace these one for one; this script only exists for placeholders.
// Run: node scripts/make-walker-art.mjs
import { writeFileSync } from 'node:fs';

const r1 = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const P = ([x, y]) => `${r1(x)} ${r1(y)}`;
const line = (pts) => `M${pts.map(P).join(' L')}`;
const poly = (pts) => `${line(pts)} Z`;
const path = (d, attrs = '') => `<path d="${d}"${attrs}/>`;

/* ---------- shared body parts (standing, profile facing right) ---------- */

const HEAD = {
  hair: 'M52 41 C46 33 45 20 50 12 C55 5 63 2 70 3 C77 4 82 9 82 16 C79 14 75 14 72 17 C71 14 67 13 63 15 C59 18 58 24 59 31 C58 36 56 39 52 41 Z',
  eye: '<circle cx="75.5" cy="22.5" r="1.4"/>',
  line: 'M55 46.5 C49 40 47 28 50.5 18 C54 9 61 4.5 68 4.5 C76 5 81 11 81 19 L81 23.5 L85 31.5 L80.5 32.5 C80.5 36.5 79.5 40.5 76.5 44 C73.5 47.5 69.5 48.5 66 48',
  ear: 'M60.5 24 C57.5 24 56.5 29 59.5 31',
  neck: 'M62 46 L61.5 56.5 M70 47.5 L70.5 55.5',
  anchor: [66, 53],
};

/** Head + neck, optionally moved/rotated (rotation about the neck anchor). Returns fill/line parts. */
function head(tx = 0, ty = 0, rot = 0) {
  const t = `translate(${tx} ${ty}) rotate(${rot} ${HEAD.anchor[0]} ${HEAD.anchor[1]})`;
  return {
    fill: `<g transform="${t}">${path(HEAD.hair)}${HEAD.eye}</g>`,
    line: `<g transform="${t}">${path(HEAD.line)}${path(HEAD.ear)}${path(HEAD.neck)}</g>`,
    anchor: [HEAD.anchor[0] + tx, HEAD.anchor[1] + ty],
  };
}

// The lapel: a small solid triangle of coat lining at the open collar.
const LAPEL = 'M72.5 57.5 L77.5 77 L73.5 89 L72.5 70 Z';
const COLLAR = 'M60 56 C63 60 68 60 72 55.5 M72.5 57 L77.5 77 L73 90';

const THIGH = 80;
const SHIN = 81;
const HIP = [62, 182];
const HEM_Y = 258;

// Shoe outline relative to the ankle, toe toward +x.
const SHOE = [
  [-8, 16.5],
  [19.5, 16.5],
  [19, 12],
  [15, 8],
  [7.5, 6],
  [6, -0.5],
  [-5.5, -0.5],
  [-5.5, 5],
  [-7, 9],
  [-7.5, 16.5],
];
const SOLE = [
  [-7, 12],
  [19, 12.5],
];
const LACE = [
  [2.5, 2.5],
  [4.5, 4],
];

function shoe(ankle, f = 0) {
  const c = Math.cos(rad(f));
  const s = Math.sin(rad(f));
  const rot = ([x, y]) => [ankle[0] + x * c - y * s, ankle[1] + x * s + y * c];
  return { outline: SHOE.map(rot), sole: SOLE.map(rot), lace: LACE.map(rot) };
}
const shoeLines = (sh) =>
  [path(line(sh.outline)), path(line(sh.sole)), path(line(sh.lace))].join('');

/** A thick polyline as a closed polygon (for solid trousers). */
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

/** Keeps the part of a polygon where a·x + b·y + c ≥ 0. */
function clip(polygon, a, b, c) {
  const f = ([x, y]) => a * x + b * y + c;
  const out = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i];
    const q = polygon[(i + 1) % polygon.length];
    const fp = f(p);
    const fq = f(q);
    if (fp >= 0) out.push(p);
    if (fp >= 0 !== fq >= 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

/** Trouser leg from hip via knee to just above the ankle, visible only below the coat hem. */
function trouser(hip, knee, ankle) {
  const shin = Math.atan2(ankle[0] - knee[0], ankle[1] - knee[1]);
  const end = [ankle[0] - 4 * Math.sin(shin), ankle[1] - 4 * Math.cos(shin)];
  return tube([hip, knee, end], [6.8, 6.3, 5.4]);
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

/** Standing coat whose hem is pushed open by the knees; arm swings about the shoulder. */
/** Coat hem corners: it gives a little to the knees but never flares into a triangle. */
function hem(knees) {
  const xs = knees.map((k) => k[0]);
  const front = knees.reduce((a, b) => (b[0] > a[0] ? b : a));
  const fx = 93.5 + Math.min(12, Math.max(0, (Math.max(...xs) + 7 - 93.5) * 0.55));
  const bx = 33.5 - Math.min(8, Math.max(0, (33.5 - (Math.min(...xs) - 7)) * 0.55));
  const fy = r1(Math.min(260.5, front[1] + 8));
  return { fx, bx, fy };
}

/** Clip a trouser polygon to what shows below the hem line (back corner → front corner). */
function belowHem(polygon, { fx, bx, fy }) {
  const m = (fy - 262) / (fx - bx);
  return clip(polygon, -m, 1, -262 + m * bx - 1.5);
}

function coat(knees, arm = 0) {
  const { fx, bx, fy } = hem(knees);
  return [
    path(
      `M${r1(bx)} 264 C${r1(36 + (bx - 33.5) * 0.5)} 200 39.5 125 44 72 C46.5 63 53 57.5 60 56 M72 55.5 C79.5 57.5 85 63 86 72 C${r1(89 + (fx - 93.5) * 0.3)} 130 ${r1(91.5 + (fx - 93.5) * 0.65)} 196 ${r1(fx)} ${fy} C${r1(fx - 20)} ${r1(Math.min(262.5, fy + 2))} ${r1(bx + 20)} 262.5 ${r1(bx - 2.5)} 263.5`,
    ),
    path(COLLAR),
    path(
      `M50.5 118 C49.5 160 ${r1(48.5 + (bx - 33.5) * 0.3)} 200 ${r1(46.5 + (bx - 33.5) * 0.6)} 241`,
    ),
    path(`M57 92 C56 120 55.5 150 56 170`),
    `<g transform="rotate(${r1(arm)} 73 72)">`,
    path('M80 69 C82.5 110 82 152 79 197.5 C74.5 199.5 69 199.5 64.5 198 C63 158 62.5 118 66 80'),
    path('M67.5 199 C67 206 72 209.5 75.5 200'),
    path('M70 186 C73 187.5 76 187.5 79 186'),
    path('M74 120 C75.5 126 76 132 75.5 138'),
    '</g>',
  ].join('');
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

/** A standing/walking/climbing figure from two legs. Lowest sole touches `groundY` when `settle`. */
function standingFigure(A, B, { arm = 0, settle = true, comment }) {
  const all = [...A.sh.outline, ...B.sh.outline];
  const dy = settle ? r1(359.5 - Math.max(...all.map((p) => p[1]))) : 0;
  const h = head();
  const H = hem([A.knee, B.knee]);
  const body =
    `<g transform="translate(0 ${dy})">` +
    shoeLines(B.sh) +
    shoeLines(A.sh) +
    coat([A.knee, B.knee], arm) +
    h.line +
    '</g>';
  const fill =
    `<g transform="translate(0 ${dy})">` +
    h.fill +
    path(LAPEL) +
    path(poly(belowHem(trouser(B.hip, B.knee, B.ankle), H))) +
    path(poly(belowHem(trouser(A.hip, A.knee, A.ankle), H))) +
    '</g>';
  return svg({
    comment,
    shadow: shadowUnder(all.map((p) => p[0])),
    fill,
    lineParts: body,
    anchor: [h.anchor[0], h.anchor[1] + dy],
  });
}

const files = {};

/* ---------- idle ---------- */
files.idle = standingFigure(legFK({ a: 4, k: 2, f: 0 }), legFK({ a: -4, k: 1, f: 0 }), {
  arm: 0,
  comment: 'idle pose, profile facing right',
});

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
  });
});

/* ---------- climb: 6 frames per two treads ---------- */
// Tread size in Walker units (world units × 2). Keep in sync with STAIRS in src/walk/config.ts.
const RUN = 58;
const RISE = 36;
for (let i = 0; i < 6; i++) {
  const phi = i / 6;
  // The frame origin rides the stair line; tread j's foot centre relative to it:
  const tread = (j) => [60 + j * RUN - phi * 2 * RUN, 360 - j * RISE + phi * 2 * RISE];
  const ankleOn = ([x, y]) => [x - 6, y - 16.5];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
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
  });
}

/* ---------- apron: shopkeeper behind the counter, hands forward ---------- */
{
  const A = legFK({ a: 3, k: 2, f: 0 });
  const B = legFK({ a: -3, k: 1, f: 0 });
  const h = head(0, 0, 6);
  const arm =
    path(
      'M80 69 C84 92 84 118 79 140 C88 152 100 166 112 178 C110 184 106 187 101 186 C90 176 78 166 66 152 C64 126 63 100 66 80',
    ) + path('M104 185 C109 191 116 190 116 183');
  const apron =
    path('M71 56 C76 70 80 88 82 108') +
    path('M82 108 L87 110 C90 150 94 200 97 256 L80 259 C78 210 76 160 76 112') +
    path(
      'M84 172 C70 171 56 171 45 173 C40 168 36 170 38 175 C40 179 44 177 45 173 C42 180 41 186 43 190',
    ) +
    path('M80 200 L93 199 L94 214 L81 215 Z');
  const lineParts =
    shoeLines(B.sh) +
    shoeLines(A.sh) +
    path(
      'M33.5 264 C36 200 39.5 125 44 72 C46.5 63 53 57.5 60 56 M72 55.5 C79.5 57.5 85 63 86 72 C89 130 91.5 196 93.5 260.5 C73 262.5 52 262.5 31 263.5',
    ) +
    path(COLLAR) +
    path('M50.5 118 C49.5 160 48.5 200 46.5 241') +
    apron +
    arm +
    h.line;
  const fill =
    h.fill +
    path(LAPEL) +
    path(poly(clip(trouser(B.hip, B.knee, B.ankle), 0, 1, -HEM_Y))) +
    path(poly(clip(trouser(A.hip, A.knee, A.ankle), 0, 1, -HEM_Y)));
  files.apron = svg({
    comment: 'apron pose: behind the stall counter, hands on the counter (counter top ≈ y 186)',
    shadow: shadowUnder([...A.sh.outline, ...B.sh.outline].map((p) => p[0])),
    fill,
    lineParts,
    anchor: h.anchor,
  });
}

/* ---------- sit-read: on the bench (seat top y=270), legs crossed, reading ---------- */
{
  const hip = [42, 262];
  const farKnee = [116, 257];
  const farAnkle = [113, 343];
  const nearKnee = [111, 242];
  const nearAnkle = [138, 316];
  // Trousers show only beyond the coat, which ends at the knees (x ≈ 106).
  const legsFill =
    path(poly(clip(tube([hip, farKnee, farAnkle], [6.8, 6.3, 5.4]), 1, 0, -104))) +
    path(poly(clip(tube([hip, nearKnee, nearAnkle], [6.8, 6.3, 5.4]), 1, 0, -104)));
  const farShoe = shoe([farAnkle[0], farAnkle[1] + 0.5], 0);
  const nearShoe = shoe(nearAnkle, 22);
  const h = head(-16, 82, 16);
  const coatLines =
    path('M24 302 C27 280 29 262 31 240 C33 200 36 170 40 150 C42 143 46 139 50 138') +
    path(
      'M58 137 C64 140 69 146 71 156 C74 186 76 214 76 236 C88 236 100 237 108 240 C112 244 113 251 110 258 C96 264 70 268 40 270 C38 282 36 292 35 301 C30 302 26 302 21 302.5',
    ) +
    path('M50 138 C53 142 57 142 59 136.5 M60 138 L64 154 L61 165') +
    path('M44 190 C43 220 42 245 42 262');
  const arms =
    path(
      'M64 148 C68 172 70 192 70 210 C80 206 92 202 102 199 C104 193 101 188 97 189 C88 191 79 194 72 196',
    ) +
    path('M58 160 C60 180 62 198 64 214 C66 218 70 218 72 214') +
    path('M100 199 C104 201 108 199 108 195');
  const book =
    path('M88 192 L104 172 L108 174 L94 196 Z') +
    path('M104 172 L122 180 L111 200 L94 196') +
    path('M98 187 L106 178 M101 190 L108 181');
  const bookmark =
    '\n  <g id="anim-thread-bookmark"><path d="M106 196 C107 206 104 214 107 224 C109 230 107 236 108 240"/></g>';
  files['sit-read'] = svg({
    comment:
      'sit-read pose: on the bench (seat top ≈ y 270), legs crossed, reading; ribbon is the red thread',
    shadow: path('M20 358.5 L150 358 L178 362.5 L40 363 Z'),
    fill:
      h.fill +
      path('M60 138 L64 154 L61 165 L60 146 Z') +
      legsFill +
      path('M88 192 L104 172 L106 173 L91 195 Z'),
    lineParts: shoeLines(farShoe) + coatLines + shoeLines(nearShoe) + arms + book + h.line,
    extra: bookmark,
    anchor: h.anchor,
  });
}

/* ---------- sit-pier: sitting on the deck edge; SEAT at y=360, legs hang below ---------- */
{
  const hip = [44, 352];
  const kneeA = [112, 350];
  const kneeB = [108, 347];
  const ankleA = [116, 430];
  const ankleB = [104, 426];
  const legsFill =
    path(poly(clip(tube([hip, kneeB, ankleB], [6.8, 6.3, 5.4]), 1, 0, -100))) +
    path(poly(clip(tube([hip, kneeA, ankleA], [6.8, 6.3, 5.4]), 1, 0, -100)));
  const h = head(-14, 172, -6);
  const coatLines =
    path('M6 360 C12 340 20 300 30 260 C34 246 40 234 48 228') +
    path(
      'M56 226 C63 229 68 235 70 245 C74 272 76 300 78 336 C88 338 98 339 104 340 C106 346 106 352 103 358 C80 360 40 360 4 360.5',
    ) +
    path('M48 228 C51 232 55 232 57 226.5 M58 228 L62 244 L59 255') +
    path('M38 280 C35 300 33 320 32 345');
  const arms =
    path(
      'M60 240 C54 270 40 300 26 340 C24 348 20 356 18 359.5 L10 359.5 C13 350 16 340 22 326 C30 300 40 274 50 250',
    ) + path('M18 359.5 C17 364 12 364 10 360');
  files['sit-pier'] = svg({
    comment: 'sit-pier pose: SEAT on the deck at y=360, legs hanging over the edge below it',
    shadow: path('M2 359 L104 359 L132 363 L20 363.5 Z'),
    fill: h.fill + path('M58 228 L62 244 L59 255 L58 236 Z') + legsFill,
    lineParts:
      coatLines + shoeLines(shoe(ankleB, 28)) + shoeLines(shoe(ankleA, 24)) + arms + h.line,
    anchor: h.anchor,
  });
}

/* ---------- portrait: Chapter I, three-quarter view, one hand in the coat pocket ---------- */
{
  const hair =
    'M44 33 C40 19 47 4 61 2.5 C73 1.5 80 8 80 17 C75 13.5 69 12.5 63 15 C58 17.5 53.5 19 50.5 23.5 C48.5 27 47.5 32 47 39 C45.5 37 44.5 35 44 33 Z';
  // Head parts are grouped so Chapter I can turn the head toward the cursor and blink the eye.
  const fill =
    `<g id="anim-head-fill">${path(hair)}<circle id="anim-eye" cx="70" cy="22.5" r="1.4"/></g>` +
    path('M54.5 60 L46 78 L50.5 101 L52 76 Z') +
    path('M66.5 60 L76 78 L72 99 L70 76 Z') +
    path('M53 184 L69 184 L70 262 L52 262 Z') +
    path('M40.5 262 L56.5 262 L55 340 L43.5 340 Z') +
    path('M61 262 L77.5 262 L76 340 L64 340 Z') +
    path('M56 262 L61 262 L58.5 271 Z');
  const lines =
    // shoes, three-quarter
    path('M36.5 359.5 C36 352 39 346 43.5 342.5 L55 342.5 C57.5 347 58.5 353 58 359.5 Z') +
    path('M37.5 355 L57.5 355.5 M44 347 L47 349') +
    path(
      'M62 359.5 L88.5 359.5 C88 355 84 351 77.5 349 L76.5 342.5 L64 342.5 C63.5 348 62.5 352 62 359.5',
    ) +
    path('M62.5 355 L88 355.5 M68 346 L70.5 348') +
    // coat panels, open front, hem
    path(
      'M27 263.5 C29 200 30 130 34 74 C38 66 46 61 54 58.5 L50 100 C50.5 150 51.5 210 52.5 262.5 C44 263 35 263.5 25 264',
    ) +
    path(
      'M66.5 58.5 C76 60 84 64 86.5 70 C90 130 92.5 200 95 261 C87 261.5 79 262 70 262.5 C69.5 210 70 150 72 99 L66.5 58.5',
    ) +
    path('M53 184 C59 185.5 64 185.5 69.5 184 M60 186 L60.5 194') +
    path('M37 120 C35 170 34 212 34.5 250 M87 140 C89 186 90 220 91 252') +
    // right arm hanging, hand peeking
    path('M86.5 70 C91 105 93 150 94.5 205.5 C90 207.5 84.5 207.5 80 206 C79.5 160 79 120 79 92') +
    path('M82.5 207 C82 214 88.5 216.5 91 207.5 M80.5 192 C85 193.5 89.5 193.5 94 192') +
    // left arm bent, hand in the pocket
    path('M34 74 C28 106 25 136 26 158 C27.5 174 33 186 40 196') +
    path('M45 92 C41 118 39 140 40.5 158 C42 170 46 178 50.5 184') +
    path('M37 197 L53 190 M30 166 C34 168 37 168 41 166') +
    // head, three-quarter
    '<g id="anim-head">' +
    path(
      'M57 49 C49 47 44.5 38 44.5 27 C44.5 13 52 4.5 62 4.5 C72 4.5 78 12 78 22 L80.5 29.5 L76.5 30.5 C76 39 71.5 47.5 63 49.5',
    ) +
    path('M50.5 26 C47.5 26 47 31 50 33') +
    '</g>' +
    path('M54.5 47 L54.5 58.5 M66 48.5 L66.5 58.5') +
    path('M54.5 58.5 C58 63 63 63 66.5 58.5');
  files.portrait = svg({
    comment: 'portrait for Chapter I: three-quarter view, one hand in the coat pocket',
    shadow: path('M34 358.5 L92 358 L120 363 L54 363.5 Z'),
    fill,
    lineParts: lines,
    anchor: [60.5, 55],
  });
}

/* ---------- hang: under the parachute, one arm up on the straps, legs dangling ---------- */
// The raised hand is at frame (136, -37): src/walk/chute.ts hangs the canopy from that point.
files.hang = standingFigure(legFK({ a: 9, k: 16, f: 24 }), legFK({ a: -3, k: 8, f: 14 }), {
  arm: -150,
  settle: false,
  comment: 'hang pose: under the parachute, arm raised on the straps (hand ≈ frame 136,-37)',
});

for (const [name, content] of Object.entries(files)) {
  writeFileSync(`src/art/walker/${name}.svg`, content);
  console.log('wrote', name);
}
