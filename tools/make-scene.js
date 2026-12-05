// Draws the night-skyline scene for the Skyline desktop theme as one pure-vector SVG.
// usage: node tools/make-scene.js <preview.svg> [hooks/scene.js]
// The app never loads this file: it only rebuilds hooks/scene.js when the drawing changes.
const fs = require('fs');

const W = 1600;
const H = 1000;

// Seeded, so every run draws the same city.
let seed = 20261205;
const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const R = (a, b) => a + rnd() * (b - a);
const RI = (a, b) => Math.floor(R(a, b + 1));

const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;

// Taller toward both sides, low in the middle where the words and the message box sit.
const side = (x) => Math.pow(Math.min(1, Math.abs(x - 780) / 800), 1.25);

// ---------- silhouettes ------------------------------------------------------

function strip({ x0, x1, wMin, wMax, top, gap }) {
  const out = [];
  let x = x0;
  while (x < x1) {
    const w = RI(wMin, wMax);
    out.push({ x, w, y: Math.round(top(x + w / 2)) });
    x += w + (gap ? RI(0, gap) : 0);
  }
  return out;
}

function silhouette(b, opt) {
  const d = [rect(b.x, b.y, b.w, H - b.y)];
  b.top = b.y;
  if (rnd() < opt.crown && b.w > 26) {
    const inset = RI(4, Math.floor(b.w / 4));
    const h = RI(8, 24);
    d.push(rect(b.x + inset, b.y - h, b.w - inset * 2, h));
    b.top = b.y - h;
    if (rnd() < 0.4 && b.w - inset * 4 > 8) {
      const h2 = RI(6, 14);
      d.push(rect(b.x + inset * 2, b.y - h - h2, b.w - inset * 4, h2));
      b.top -= h2;
    }
  }
  if (rnd() < opt.antenna) {
    const h = RI(16, 44);
    d.push(rect(Math.round(b.x + b.w / 2) - 1, b.top - h, 2, h));
  }
  if (rnd() < opt.tank && b.w > 60) {
    const tx = b.x + RI(8, b.w - 30);
    d.push(rect(tx, b.y - 16, 16, 11), rect(tx + 2, b.y - 5, 2, 5), rect(tx + 12, b.y - 5, 2, 5));
  }
  return d.join('');
}

// ---------- windows ----------------------------------------------------------

function windows(b, opt, buckets) {
  const { cw, ch, ww, wh, padX, padTop, maxY, lit } = opt;
  const cols = Math.floor((b.w - padX * 2 + (cw - ww)) / cw);
  if (cols < 1) return;
  const used = cols * cw - (cw - ww);
  const startX = b.x + Math.round((b.w - used) / 2);
  const office = rnd() < 0.28;
  const cool = rnd() < 0.18;
  const litP = R(lit[0], lit[1]);
  for (let y = b.y + padTop; y + wh < maxY; y += ch) {
    const p = office ? (rnd() < 0.45 ? 0.9 : 0.06) : litP;
    for (let c = 0; c < cols; c++) {
      if (rnd() >= p) continue;
      const k = rnd();
      let name;
      if (cool) name = k < 0.55 ? 'cool' : 'dim';
      else name = k < 0.24 ? 'bright' : k < 0.68 ? 'warm' : 'dim';
      // A few windows go to the groups that switch on and off.
      if (opt.blink && rnd() < 0.045) name = 'blink' + RI(1, 6);
      buckets.push({ x: startX + c * cw, y, w: ww, h: wh, name });
    }
  }
}

// A building drawn later stands in front: drop the windows it covers.
function occlude(list, b) {
  for (let i = list.length - 1; i >= 0; i--) {
    const q = list[i];
    if (q.x + q.w > b.x && q.x < b.x + b.w && q.y + q.h > b.y) list.splice(i, 1);
  }
}

function bucketize(list) {
  const out = {};
  for (const q of list) (out[q.name] = out[q.name] || []).push(rect(q.x, q.y, q.w, q.h));
  return out;
}

// ---------- far layer --------------------------------------------------------

const far = { sil: [], win: [] };
for (const b of strip({ x0: -20, x1: W + 20, wMin: 24, wMax: 58, top: (x) => 712 - 120 * side(x) - R(0, 64) })) {
  far.sil.push(silhouette(b, { crown: 0.3, antenna: 0.08, tank: 0 }));
  windows(b, { cw: 6, ch: 8, ww: 2, wh: 3, padX: 4, padTop: 7, maxY: 752, lit: [0.08, 0.28] }, far.win);
}

// ---------- middle layer -----------------------------------------------------

const HX = 432; // centre line of the hero tower
const mid = { sil: [], win: [] };
const midOpt = { cw: 8, ch: 11, ww: 4, wh: 6, padX: 5, padTop: 9, maxY: 892, lit: [0.16, 0.5], blink: true };

// Named towers first, so the strip can leave room around them.
const towers = [
  // left pair
  { x: 92, w: 46, y: 548 },
  { x: 188, w: 44, y: 590 },
  // right cluster
  { x: 1292, w: 38, y: 462 },
  { x: 1384, w: 24, y: 368 },
  { x: 1458, w: 52, y: 486 },
  { x: 1548, w: 56, y: 548 },
];
for (const b of towers) {
  mid.sil.push(rect(b.x, b.y, b.w, H - b.y));
  windows(b, midOpt, mid.win);
}
// a few tops for the towers
mid.sil.push(
  rect(100, 536, 30, 12), rect(114, 506, 2, 30),
  rect(196, 578, 28, 12),
  `M1292 462L1330 446V470H1292z`,
  rect(1388, 356, 16, 12), rect(1395, 330, 2, 26),
  rect(1468, 468, 32, 18), rect(1483, 440, 2, 28),
  rect(1558, 538, 36, 10),
);

for (const b of strip({ x0: -30, x1: W + 30, wMin: 38, wMax: 88, gap: 6, top: (x) => 772 - 150 * side(x) - R(0, 84) })) {
  // keep clear of the hero tower, which is drawn by hand below
  if (b.x < HX + 62 && b.x + b.w > HX - 62) b.y = Math.max(b.y, 700);
  occlude(mid.win, b);
  mid.sil.push(silhouette(b, { crown: 0.4, antenna: 0.16, tank: 0 }));
  windows(b, midOpt, mid.win);
}

// The hero: a stepped tower with a lit crown and a spire.
const hero = [
  { x: HX - 40, w: 80, y: 612, b: H },
  { x: HX - 30, w: 60, y: 528, b: 612 },
  { x: HX - 22, w: 44, y: 462, b: 528 },
  { x: HX - 14, w: 28, y: 424, b: 462 },
  { x: HX - 8, w: 16, y: 402, b: 424 },
  { x: HX - 3, w: 6, y: 374, b: 402 },
  { x: HX - 1, w: 2, y: 332, b: 374 },
];
for (const s of hero) occlude(mid.win, { x: s.x, w: s.w, y: s.y });
const heroSil = hero.map((s) => rect(s.x, s.y, s.w, s.b - s.y)).join('');
const heroWin = [];
for (const s of hero.slice(0, 3)) {
  const cols = Math.floor((s.w - 6) / 6);
  const startX = s.x + Math.round((s.w - (cols * 6 - 3)) / 2);
  for (let y = s.y + 8; y + 5 < Math.min(s.b, 905) - 2; y += 9) {
    for (let c = 0; c < cols; c++) {
      if (rnd() < 0.58) heroWin.push(rect(startX + c * 6, y, 3, 5));
    }
  }
}

// ---------- near layer -------------------------------------------------------

const near = { sil: [], win: [] };
for (const b of strip({ x0: -40, x1: W + 40, wMin: 70, wMax: 160, top: (x) => 902 - 46 * side(x) - R(0, 52) })) {
  near.sil.push(silhouette(b, { crown: 0.25, antenna: 0.1, tank: 0.45 }));
  windows(b, { cw: 13, ch: 16, ww: 6, wh: 8, padX: 9, padTop: 12, maxY: H, lit: [0.1, 0.3] }, near.win);
}

// ---------- sky --------------------------------------------------------------

const stars = { a: [], b: [], c: [] };
for (let i = 0; i < 90; i++) {
  const y = Math.round(Math.pow(rnd(), 1.6) * 470);
  const x = RI(0, W);
  const k = rnd();
  const s = k < 0.2 ? 2 : 1;
  (k < 0.2 ? stars.a : k < 0.55 ? stars.b : stars.c).push(rect(x, y, s, s));
}
const twinkle = [];
for (let i = 0; i < 7; i++) {
  twinkle.push(`<circle class="s${(i % 3) + 1}" cx="${RI(60, W - 60)}" cy="${RI(30, 330)}" r="1.4" fill="#eef2ff"/>`);
}

const clouds = [
  // [cx, cy, rx, ry, fill, opacity]
  [1180, 470, 420, 30, 'cv', 0.55],
  [1090, 498, 330, 20, 'cr', 0.4],
  [330, 520, 380, 26, 'cv', 0.5],
  [420, 545, 300, 16, 'cr', 0.42],
  [820, 590, 460, 22, 'cr', 0.5],
  [760, 565, 380, 24, 'cv', 0.45],
  [1420, 600, 300, 18, 'cr', 0.32],
  [120, 615, 260, 16, 'cr', 0.3],
].map(([cx, cy, rx, ry, f, o]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${f})" opacity="${o}"/>`).join('');

far.win = bucketize(far.win);
mid.win = bucketize(mid.win);
near.win = bucketize(near.win);

// ---------- assemble ---------------------------------------------------------

const path = (d, attrs) => (d && d.length ? `<path ${attrs} d="${Array.isArray(d) ? d.join('') : d}"/>` : '');

const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">`,
  '<style>',
  '.bc{animation:bc 3.8s ease-in-out infinite}',
  '@keyframes bc{0%,100%{opacity:1}50%{opacity:.18}}',
  '.k1{animation:ka 17s steps(1) infinite}',
  '.k2{animation:kb 23s steps(1) infinite}',
  '.k3{animation:ka 29s steps(1) -11s infinite}',
  '.k4{animation:kb 19s steps(1) -6s infinite}',
  '.k5{animation:ka 31s steps(1) -19s infinite}',
  '.k6{animation:kb 37s steps(1) -9s infinite}',
  '@keyframes ka{0%{opacity:1}58%{opacity:.1}100%{opacity:1}}',
  '@keyframes kb{0%{opacity:.1}36%{opacity:1}100%{opacity:.1}}',
  '.s1{animation:tw 6s ease-in-out infinite}',
  '.s2{animation:tw 8s ease-in-out -3s infinite}',
  '.s3{animation:tw 11s ease-in-out -5s infinite}',
  '@keyframes tw{0%,100%{opacity:.9}50%{opacity:.25}}',
  '</style>',
  '<defs>',
  '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">',
  '<stop offset="0" stop-color="#070a20"/>',
  '<stop offset="0.24" stop-color="#0d1133"/>',
  '<stop offset="0.42" stop-color="#181b4e"/>',
  '<stop offset="0.54" stop-color="#2b266a"/>',
  '<stop offset="0.62" stop-color="#4d3376"/>',
  '<stop offset="0.68" stop-color="#8a476c"/>',
  '<stop offset="0.73" stop-color="#cc6a40"/>',
  '<stop offset="1" stop-color="#cc6a40"/>',
  '</linearGradient>',
  '<radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">',
  '<stop offset="0" stop-color="#ffb25c" stop-opacity="0.82"/>',
  '<stop offset="0.45" stop-color="#f08a48" stop-opacity="0.36"/>',
  '<stop offset="1" stop-color="#f08a48" stop-opacity="0"/>',
  '</radialGradient>',
  '<radialGradient id="cv" cx="0.5" cy="0.5" r="0.5">',
  '<stop offset="0" stop-color="#1a1b4c"/>',
  '<stop offset="1" stop-color="#1a1b4c" stop-opacity="0"/>',
  '</radialGradient>',
  '<radialGradient id="cr" cx="0.5" cy="0.5" r="0.5">',
  '<stop offset="0" stop-color="#c06a5c"/>',
  '<stop offset="1" stop-color="#8a4a6a" stop-opacity="0"/>',
  '</radialGradient>',
  '<radialGradient id="haze" cx="0.5" cy="0.5" r="0.5">',
  '<stop offset="0" stop-color="#ff9d5c" stop-opacity="0.5"/>',
  '<stop offset="1" stop-color="#ff9d5c" stop-opacity="0"/>',
  '</radialGradient>',
  '<radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">',
  '<stop offset="0" stop-color="#ffd9a0" stop-opacity="0.55"/>',
  '<stop offset="1" stop-color="#ffb25c" stop-opacity="0"/>',
  '</radialGradient>',
  '<linearGradient id="far" gradientUnits="userSpaceOnUse" x1="0" y1="560" x2="0" y2="900">',
  '<stop offset="0" stop-color="#211d4e"/>',
  '<stop offset="1" stop-color="#3a2756"/>',
  '</linearGradient>',
  '<linearGradient id="mid" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="1000">',
  '<stop offset="0" stop-color="#12153c"/>',
  '<stop offset="1" stop-color="#1c1846"/>',
  '</linearGradient>',
  '<linearGradient id="near" gradientUnits="userSpaceOnUse" x1="0" y1="820" x2="0" y2="1000">',
  '<stop offset="0" stop-color="#080a1c"/>',
  '<stop offset="1" stop-color="#05060f"/>',
  '</linearGradient>',
  '<linearGradient id="crown" gradientUnits="userSpaceOnUse" x1="0" y1="372" x2="0" y2="474">',
  '<stop offset="0" stop-color="#fff0cf" stop-opacity="0.95"/>',
  '<stop offset="0.5" stop-color="#ffc27a" stop-opacity="0.6"/>',
  '<stop offset="1" stop-color="#ffb25c" stop-opacity="0"/>',
  '</linearGradient>',
  '<linearGradient id="foot" x1="0" y1="0" x2="0" y2="1">',
  '<stop offset="0" stop-color="#050716" stop-opacity="0"/>',
  '<stop offset="1" stop-color="#050716" stop-opacity="0.6"/>',
  '</linearGradient>',
  '</defs>',

  `<rect width="${W}" height="${H}" fill="url(#sky)"/>`,
  path(stars.a, 'fill="#eef2ff" opacity="0.8"'),
  path(stars.b, 'fill="#dfe6ff" opacity="0.5"'),
  path(stars.c, 'fill="#cfd8ff" opacity="0.28"'),
  twinkle.join(''),
  '<ellipse cx="700" cy="722" rx="760" ry="170" fill="url(#sun)"/>',
  clouds,

  path(far.sil, 'fill="url(#far)"'),
  path(far.win.bright, 'fill="#ffd9a0" opacity="0.55"'),
  path(far.win.warm, 'fill="#ffb25c" opacity="0.45"'),
  path(far.win.dim, 'fill="#e89a5a" opacity="0.3"'),
  path(far.win.cool, 'fill="#cfe0ff" opacity="0.4"'),
  '<ellipse cx="800" cy="830" rx="1000" ry="150" fill="url(#haze)" opacity="0.5"/>',

  `<ellipse cx="${HX}" cy="430" rx="62" ry="84" fill="url(#halo)" opacity="0.5"/>`,
  path(mid.sil, 'fill="url(#mid)"'),
  path(heroSil, 'fill="url(#mid)"'),
  path(mid.win.bright, 'fill="#ffe2b0"'),
  path(mid.win.warm, 'fill="#ffb25c" opacity="0.85"'),
  path(mid.win.dim, 'fill="#d98a4e" opacity="0.5"'),
  path(mid.win.cool, 'fill="#d6e4ff" opacity="0.75"'),
  [1, 2, 3, 4, 5, 6].map((i) => path(mid.win['blink' + i], `class="k${i}" fill="#ffc27a"`)).join(''),
  path(heroWin, 'fill="#ffc27a" opacity="0.8"'),
  `<path fill="url(#crown)" d="${rect(HX - 22, 462, 44, 12)}${rect(HX - 14, 424, 28, 38)}${rect(HX - 8, 402, 16, 22)}${rect(HX - 3, 374, 6, 28)}"/>`,
  `<circle cx="${HX}" cy="330" r="8" fill="#ff5a4d" opacity="0.28"/>`,
  `<circle class="bc" cx="${HX}" cy="330" r="2.6" fill="#ff6a5c"/>`,
  '<circle class="bc" cx="1396" cy="328" r="2" fill="#ff6a5c"/>',
  '<ellipse cx="800" cy="930" rx="1000" ry="110" fill="url(#haze)" opacity="0.28"/>',

  path(near.sil, 'fill="url(#near)"'),
  path(near.win.bright, 'fill="#ffe2b0" opacity="0.95"'),
  path(near.win.warm, 'fill="#ffb25c" opacity="0.8"'),
  path(near.win.dim, 'fill="#c97a44" opacity="0.5"'),
  path(near.win.cool, 'fill="#d6e4ff" opacity="0.6"'),
  `<rect y="840" width="${W}" height="160" fill="url(#foot)"/>`,
  '</svg>',
].join('');

const [, , outSvg, outModule] = process.argv;
fs.writeFileSync(outSvg, svg);
if (outModule) {
  fs.writeFileSync(
    outModule,
    '// The night skyline, drawn as one pure-vector SVG. Generated by tools/make-scene.js: change that file, not this string.\n' +
      'export const SCENE = ' + JSON.stringify(svg) + '\n',
  );
}

const count = (o) => Object.values(o).reduce((n, a) => n + a.length, 0);
console.log(JSON.stringify({
  chars: svg.length,
  farWindows: count(far.win),
  midWindows: count(mid.win) + heroWin.length,
  nearWindows: count(near.win),
  tags: (svg.match(/<[a-zA-Z]/g) || []).length,
  backslash: svg.includes('\\'),
}));
