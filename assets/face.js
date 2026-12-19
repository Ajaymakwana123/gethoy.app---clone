(() => {
  'use strict';

  const U64 = (1n << 64n) - 1n;

  const fnv = text => {
    let h = 0xcbf29ce484222325n;
    for (const byte of new TextEncoder().encode(text)) h = ((h ^ BigInt(byte)) * 0x100000001b3n) & U64;
    return h;
  };

  // SplitMix64: "well-spread numbers from one seed, the same everywhere"
  const draws = seed => {
    let state = seed & U64;
    return bound => {
      state = (state + 0x9E3779B97F4A7C15n) & U64;
      let z = state;
      z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & U64;
      z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & U64;
      return Number((z ^ (z >> 31n)) % BigInt(bound));
    };
  };

  const palette = Object.freeze([
    ['red', '#FF383C', '#FF4245'], ['orange', '#FF8D28', '#FF9230'], ['yellow', '#FFCC00', '#FFD600'],
    ['green', '#34C759', '#30D158'], ['mint', '#00C8B3', '#00DAC3'], ['teal', '#00C3D0', '#00D2E0'],
    ['cyan', '#00C0E8', '#3CD3FE'], ['blue', '#0088FF', '#0091FF'], ['indigo', '#6155F5', '#6D7CFF'],
    ['purple', '#CB30E0', '#DB34F2'], ['pink', '#FF2D55', '#FF375F'], ['brown', '#AC7F5E', '#B78A66'],
    ['gray', '#8E8E93', '#98989D'],
  ].map(([name, light, dark]) => Object.freeze({ name, light, dark })));
  const GRAY = palette.length - 1, PINK = 10, INK = '#1D1D1F', SMALL_BELOW = 36;
  const MOUTHS = ['smile', 'grin', 'open', 'smirk'];
  const UNKNOWN = '??';

  const chars = text => {
    text = String(text == null ? '' : text);
    const split = typeof Intl !== 'undefined' && Intl.Segmenter
      ? [...new Intl.Segmenter().segment(text)].map(s => s.segment) : Array.from(text);
    return split.slice(0, 2);
  };

  const head = seed => {
    const next = draws(seed ^ 0xB10Bn);
    const squash = 0.94 + next(13) / 100;
    const waves = [[2, 1.2, 1.6], [3, 0.4, 0.9], [4, 0.0, 0.6]].map(([k, least, spread]) =>
      ({ k, size: least + spread * next(101) / 100, phase: next(360) * Math.PI / 180 }));
    const points = [];
    for (let step = 0; step < 96; step++) {
      const angle = step / 96 * 2 * Math.PI;
      let r = 42;
      for (const wave of waves) r = r + wave.size * Math.cos(wave.k * angle + wave.phase);
      // "Below its widest the head runs on down, so it fills the frame's bottom as a portrait does."
      const down = Math.sin(angle) > 0 ? 1.5 : 1;
      points.push([50 + r * Math.cos(angle) * squash, 66 + r * Math.sin(angle) / squash * down]);
    }
    return points;
  };

  const resolve = ({ seed = '', initials = '', shuffle = 0, state = 'person' } = {}) => {
    // "A channel everyone left: gray, X X for eyes, a ghostly 'oh', still. The same face for every such channel." (:71-72)
    if (state === 'ghost') return { seed: 0x6057n, hue: GRAY, mouth: 'open', cheeks: false, initials: 'XX', still: true };
    const name = String(seed);
    shuffle = Math.max(0, Math.floor(shuffle) || 0);
    initials = state === 'unknown' ? UNKNOWN : chars(initials).join('');
    const named = fnv(name);
    // "Each shuffle steps the colour 7 along, so every one is new and twelve go through them all."
    const colour = (draws(named)(GRAY) + 7 * (shuffle % GRAY)) % GRAY;
    const own = shuffle === 0 ? named : fnv(`${name}|${shuffle}`);
    const next = draws(own);
    next(GRAY);
    next(2); // "The coloured ground faces once had, still drawn so everyone keeps their mouth and cheeks."
    const mouth = MOUTHS[next(MOUTHS.length)];
    const cheeks = next(2) === 0;
    // "Without a name the colour waits in gray; the head and mouth are already the ones it will have."
    return { seed: own, hue: initials === UNKNOWN ? GRAY : colour, mouth, cheeks, initials, still: false };
  };

  /* the eyes' type (:223-272) ---------------------------------------- */
  const FAMILY = "ui-rounded,'SF Pro Rounded',system-ui,sans-serif";
  // .AppleSystemUIFontRounded-Black at 100 pt, as CoreText measures it (CTLineGetBoundsWithOptions, glyph path
  // bounds): cap height, then each ASCII character's ink from "!" to "~" as left edge, width.
  const CAP = 70.459;
  const SF = [7.91, 20.75, 3.96, 43.36, -.15, 67.24, 5.52, 58.11, 2.59, 93.9, 2.59, 64.06, 3.96, 16.6, 8.5, 30.03, 5.62, 30.03, 5.76,
    38.28, 6.35, 56.25, 4.88, 18.75, 5.66, 34.13, 4.93, 20.31, 2.69, 38.87, 3.71, 63.04, 1.95, 40.23, 4.25, 56.93, 4.54, 58.74, 3.22,
    63.82, 6.2, 57.32, 3.52, 61.43, 1.76, 55.13, 3.71, 63.13, 3.96, 61.43, 4.93, 20.31, 4.3, 20.95, 6.35, 57.23, 6.35, 56.25, 5.37,
    57.23, 3.56, 50.78, 3.03, 81.88, 3.42, 68.02, 4.88, 60.64, 3.17, 66.31, 4.88, 64.06, 4.88, 50.68, 4.88, 50.49, 3.17, 68.21, 4.88,
    66.21, 4.88, 20.7, 1.95, 54.15, 4.88, 63.48, 4.88, 49.32, 4.88, 79.74, 4.88, 63.18, 3.17, 71, 4.88, 58.4, 3.17, 70.95, 4.88, 59.77,
    4.15, 59.91, 1.22, 59.77, 4.88, 62.11, 2.44, 67.68, 4.15, 92.38, 5.37, 62.84, 3.17, 65.43, 3.22, 58.35, 9.77, 33.4, 2.69, 38.87,
    .98, 33.4, 4.88, 40.04, -2.83, 48.93, 15.97, 18.85, 1.76, 53.71, 4, 57.57, 2.39, 54, 2.39, 57.57, 2.39, 55.03, .49, 39.7, 2.39,
    57.57, 4, 55.37, 3.76, 20.02, -6.2, 29.74, 4, 52.93, 4, 20.02, 3.76, 85.01, 3.76, 55.22, 2.39, 56.69, 3.76, 57.57, 2.39, 57.57,
    3.76, 37.74, 1.66, 53.17, .2, 39.26, 3.52, 55.22, 1.81, 53.81, 1.76, 83.01, 3.17, 51.86, 1.46, 57.47, 2.64, 49.76, .24, 45.61,
    12.3, 19.53, -1.71, 45.61, 7.18, 54.59];

  // A canvas to measure with, and whether this browser sets the eyes in the rounded face: there "M" is three times
  // as wide as "I", in the monospace it would otherwise fall back to here they are equal.
  let pen;
  const type = () => {
    if (pen !== undefined) return pen;
    pen = null;
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      const set = family => { ctx.font = `900 100px ${family}`; ctx.font = `1000 100px ${family}`; };
      set("ui-rounded,'SF Pro Rounded',monospace");
      const rounded = Math.abs(ctx.measureText('M').width - 89) < 3 && Math.abs(ctx.measureText('I').width - 30.5) < 3;
      set(FAMILY);
      const h = ctx.measureText('H');
      pen = { ctx, rounded, cap: (h.actualBoundingBoxAscent - h.actualBoundingBoxDescent) / 2 };
    } catch (e) { /* no document, no canvas: the rounded face is assumed */ }
    return pen;
  };

  // One letter's ink at 100 pt: left edge, width, and the height (above its baseline) that goes on the eye line.
  // "Latin letters share a cap height, an accent rising above it; any other script centres its ink."
  const boxes = new Map();
  const box = ch => {
    let b = boxes.get(ch);
    if (b) return b;
    const t = type(), base = ch.normalize('NFD').codePointAt(0), latin = base < 128, at = (base - 33) * 2;
    if ((!t || t.rounded) && latin && at >= 0 && at < SF.length) {
      b = { x: SF[at], w: SF[at + 1], mid: CAP / 2 };
    } else if (t) {
      const m = t.ctx.measureText(ch), mid = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      b = { x: -m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, mid: latin ? t.cap : mid };
    } else {
      b = { x: 4, w: 62, mid: CAP / 2 };
    }
    boxes.set(ch, b);
    return b;
  };

  /* drawing (:140-221) ----------------------------------------------- */
  const n = v => String(+v.toFixed(2));
  const at = p => `${n(p[0])} ${n(p[1])}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // One fill for both appearances, or the pair for the page's color-scheme to pick from.
  const fill = (light, dark, mode, what = 'fill') => mode === true ? `${what}="${dark}"` : mode === false || light === dark
    ? `${what}="${light}"` : `${what}="${light}" style="${what}:light-dark(${light},${dark})"`;

  // The head's corners that fall inside the frame, joined along the frame where it leaves: the app clips a bitmap,
  // this cuts the shape itself, so it stays cut wherever the markup goes (inline, an <img>, a canvas).
  const cutTo = (points, inside, cut, join) => {
    const count = points.length, first = points.findIndex(inside);
    if (first < 0) return '';
    let d = 'M' + at(points[first]), was = true, left;
    for (let i = 1; i <= count; i++) {
      const a = points[(first + i - 1) % count], b = points[(first + i) % count], is = inside(b);
      if (was && !is) { left = cut(a, b); d += 'L' + at(left); }
      else if (!was && is) d += join(left, cut(b, a)) + (i < count ? 'L' + at(b) : '');
      else if (is && i < count) d += 'L' + at(b);
      was = is;
    }
    return d + 'Z';
  };
  const inCircle = p => (p[0] - 50) ** 2 + (p[1] - 50) ** 2 <= 2500;
  const toCircle = (a, b) => { // from a, inside, toward b, outside: where the line meets the circle
    const ux = a[0] - 50, uy = a[1] - 50, vx = b[0] - a[0], vy = b[1] - a[1];
    const vv = vx * vx + vy * vy, uv = ux * vx + uy * vy;
    const t = (-uv + Math.sqrt(uv * uv - vv * (ux * ux + uy * uy - 2500))) / vv;
    return [a[0] + vx * t, a[1] + vy * t];
  };
  const alongCircle = (from, to) => {
    const turn = Math.atan2(to[1] - 50, to[0] - 50) - Math.atan2(from[1] - 50, from[0] - 50);
    return `A50 50 0 ${(turn + 2 * Math.PI) % (2 * Math.PI) > Math.PI ? 1 : 0} 1 ${at(to)}`;
  };
  const inSquare = p => p[1] <= 100; // the head only ever leaves through the bottom
  const toSquare = (a, b) => [a[0] + (b[0] - a[0]) * (100 - a[1]) / (b[1] - a[1]), 100];
  const alongSquare = (from, to) => 'L' + at(to);

  const features = (face, small, dark) => {
    const y = small ? 81 : 79.5, s = small ? 1.2 : 1, line = small ? 4.6 : 3.2;
    const p = (x, dy) => `${n(50 + x * s)} ${n(y + dy * s)}`;
    let out = '';
    if (face.cheeks && !small) {
      // "White on the reds, which a pink blush would vanish into."
      const warm = face.hue === 0 || face.hue === PINK;
      const blush = warm ? 'fill="#FFF"' : fill(palette[PINK].light, palette[PINK].dark, dark);
      for (const side of [-1, 1]) out += `<ellipse cx="${50 + side * 27}" cy="${n(y - 6 + 3.1)}" rx="5" ry="3.1" ${blush} fill-opacity=".42"/>`;
    }
    const stroke = w => `stroke="${INK}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"`;
    switch (face.mouth) {
      case 'smile': out += `<path d="M${p(-6, -1.8)}Q${p(0, 5.2)} ${p(6, -1.8)}" fill="none" ${stroke(line)}/>`; break;
      case 'smirk': out += `<path d="M${p(-5, 1.4)}Q${p(1.5, 3.6)} ${p(6, -2.4)}" fill="none" ${stroke(line)}/>`; break;
      // "The grin's thin edge only rounds its corners."
      case 'grin': out += `<path d="M${p(-7, -2.4)}Q${p(0, 10.5)} ${p(7, -2.4)}" fill="${INK}" ${stroke(line * 0.55)}/>`; break;
      default: out += `<ellipse cx="50" cy="${n(y + 0.6 * s)}" rx="${n(2.9 * s)}" ry="${n(3.4 * s)}" fill="${INK}"/>`;
    }
    return out;
  };

  // "The initials in SF Pro Rounded at its heaviest, laid out at 100 points and scaled to one size for both eyes."
  const eyes = (face, small) => {
    const letters = chars(face.initials), inks = letters.map(box);
    const pair = letters.length > 1, gap = small ? 16.5 : 15.5;
    const widest = Math.max(1, ...inks.map(b => b.w));
    // "A wide pair shrinks to keep its gap."
    const height = small ? 39 : 29, alone = pair ? 1 : 1.25, room = pair ? (small ? 28 : 22) : 40;
    const scale = Math.min(height * alone / 100, room / widest);
    // "Where the eyes sit in the 100-unit face, the same height on every face as in a passport photo: a blink closes to it."
    const eyeLine = small ? 59 : 56.5;
    const text = letters.map((letter, index) => {
      const b = inks[index], apart = pair ? (index === 0 ? -gap : gap) : 0;
      return `<text x="${n(50 + apart - (b.x + b.w / 2) * scale)}" y="${n(eyeLine + b.mid * scale)}">${esc(letter)}</text>`;
    }).join('');
    const live = face.still ? '' : ` data-seed="${face.seed}"`; // the ghost has no seed here: blink() leaves it be
    return `<g class="hoy-face-eyes"${live} fill="${INK}" style="font:900 ${n(scale * 100)}px/1 ${FAMILY};`
      + `font-weight:1000;-webkit-font-smoothing:auto;-moz-osx-font-smoothing:auto;font-feature-settings:normal;letter-spacing:0;text-anchor:start;transform-origin:50px ${eyeLine}px;`
      + `pointer-events:none;-webkit-user-select:none;user-select:none">${text}</g>`;
  };

  // "Someone not here yet, an invited address or a channel nobody joined: the face's outline, dashed."
  // (HoyDesign.swift:259-272, :866-880) The line is 1 pt on the 40 pt row and scales above it; dashes and gaps of
  // about three lines each, evened so a whole number go round. Its colour is the system's secondary label.
  const pending = (size, dark) => {
    const line = size > 0 ? Math.max(1, size / 40) * 100 / size : 2.5, round = 100 * Math.PI;
    const even = round / (2 * Math.max(1, Math.round(round / (2 * 3 * line))));
    return `<circle cx="50" cy="50" r="50" fill="none" ${fill('rgba(0,0,0,.5)', 'rgba(255,255,255,.55)', dark, 'stroke')} `
      + `stroke-width="${n(line)}" stroke-dasharray="${+even.toFixed(4)}"/>`;
  };

  const letter = (options = {}) => {
    const { state = 'person', size, dark, round = true, label } = options;
    const small = options.small != null ? !!options.small : size > 0 && size < SMALL_BELOW;
    const says = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
    const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="hoy-face" ${says}`;
    // The dashed line is centred on the outline, so half of it lies past the frame, as in the app.
    if (state === 'pending') return `${open} style="overflow:visible">${pending(size, dark)}</svg>`;
    const face = resolve(options), points = head(face.seed), hue = palette[face.hue];
    // "See-through, so it takes on what it's drawn over: a little darker in light, lighter in dark."
    const tint = fill('rgba(0,0,0,.12)', 'rgba(255,255,255,.15)', dark);
    return open + '>'
      + (round ? `<circle cx="50" cy="50" r="50" ${tint}/>` : `<rect width="100" height="100" ${tint}/>`)
      + `<path d="${round ? cutTo(points, inCircle, toCircle, alongCircle) : cutTo(points, inSquare, toSquare, alongSquare)}" ${fill(hue.light, hue.dark, dark)}/>`
      + `<g class="hoy-face-look">${features(face, small, dark)}${eyes(face, small)}</g></svg>`;
  };

  /* live (:277-299, :308-361) ---------------------------------------- */
  // "What a face does on one beat of the shared clock, the same on every device: blink, and now and then glance away
  // (each axis -1...1) or back ahead." seed is a face's own (face().seed, data-seed), beat a whole number.
  const moves = (seed, beat) => {
    const next = draws(BigInt(seed) ^ ((BigInt.asUintN(64, BigInt(beat)) * 0xD6E8FEB86659FD93n) & U64));
    const blinks = next(100) < 42, delay = next(30) / 100;
    let glance = null;
    if (next(100) < 24) {
      if (next(100) < 35) glance = { x: 0, y: 0 };
      else {
        const angle = next(360) * Math.PI / 180, reach = 0.45 + next(56) / 100;
        glance = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.75 };
      }
    }
    return { blinks, delay, glance };
  };

  // The app's clock: TimelineView(.periodic(from: .distantPast, by: 2.2)), numbered Int(secondsSince2001 / 2.2).
  // The year 1 isn't a whole number of beats before 2001, so each tick lands 1.6 s into the beat it is numbered by:
  // beat n plays at 2.2 n + 1.6 s after 1 January 2001, here as in Hoy, on every device at once.
  const BEAT = 2.2, INTO = 1.6, Y2001 = 978307200;
  // CubicKeyframe with no speed at either end is a plain ease in and out: 3t² - 2t³.
  const EASE = 'cubic-bezier(.3333,0,.6667,1)';

  // Whether a face's lids go on this beat, and how long after it, or -1. The app shows the latest blink of the last
  // eight beats and plays when that changes: on a beat that blinks, and once more, at once, when its last blink is
  // nine beats old and nothing has followed it.
  const lids = (seed, beat) => {
    const now = moves(seed, beat);
    if (now.blinks) return now.delay;
    for (let b = beat - 1; b >= beat - 7; b--) if (moves(seed, b).blinks) return -1;
    return moves(seed, beat - 8).blinks ? 0 : -1;
  };

  const blink = (root = document) => {
    const none = () => { };
    if (typeof window === 'undefined' || !root || !window.matchMedia || !Element.prototype.animate) return none;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return none;
    const seeds = new WeakMap();
    let timer = 0;
    const tick = beat => {
      // "Still below 24 points, … under Reduce Motion, … and while its window isn't in use."
      if (!document.hidden && !reduce.matches) {
        const due = [];
        for (const el of root.querySelectorAll('.hoy-face-eyes[data-seed]')) {
          const svg = el.ownerSVGElement, r = svg ? svg.getBoundingClientRect() : null;
          if (!r || r.width < 24 || r.bottom < 0 || r.top > innerHeight) continue;
          let seed = seeds.get(el);
          if (seed === undefined) { try { seed = BigInt(el.dataset.seed); } catch (e) { seed = null; } seeds.set(el, seed); }
          if (seed === null) continue;
          const delay = lids(seed, beat);
          if (delay >= 0) due.push([el, delay]);
        }
        // Only the eyes, about the eye line: to 8% of their height in 0.07 s, open again in 0.11 s.
        for (const [el, delay] of due) {
          el.animate([
            { transform: 'scaleY(1)', easing: EASE, offset: 0 },
            { transform: 'scaleY(.08)', easing: EASE, offset: 0.07 / 0.18 },
            { transform: 'scaleY(1)', offset: 1 },
          ], { duration: 180, delay: delay * 1000 });
        }
      }
      wait();
    };
    const wait = () => {
      const now = Date.now() / 1000 - Y2001, beat = Math.floor((now - INTO) / BEAT) + 1;
      timer = setTimeout(tick, Math.max(0, (beat * BEAT + INTO - now) * 1000), beat);
    };
    wait();
    return () => clearTimeout(timer);
  };

  window.HoyFace = Object.freeze({
    letter,
    palette,
    blink,
    face: options => {
      const face = resolve(options), hue = palette[face.hue];
      return {
        seed: String(face.seed), hue: face.hue, color: hue, mouth: face.mouth, cheeks: face.cheeks,
        initials: face.initials, points: head(face.seed)
      };
    },
    moves,
    ink: INK,
    smallBelow: SMALL_BELOW,
  });
})();
