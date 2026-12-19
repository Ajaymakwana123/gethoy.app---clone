
(() => {
  const d = document, root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const film = $('.film'), pin = $('.film-pin'), hoy = $('#hoy');
  const SUPER = /^Apple/.test(navigator.vendor || '');
  const QMIN = 2.3, QS = [1.5, 2.25, 3.2, 4.5, 6.4, 9];
  let Q = 1, QSC = 1;
  const stepQ = (k, cur, least) => (k > cur * 1.06 || k < cur / 1.5 ? (k <= least ? 1 : QS.find(q => q >= k * .97) || QS[QS.length - 1]) : cur);
  if (!film || !pin || !hoy || !root.classList.contains('js')) return;      // no film with reduced motion: the words stay
  root.classList.add('has-film');      // (the stage is unseen until here, hoy.css: this script places everything on it before the next frame)
  const at = new URLSearchParams(location.search).get('at');
  const frozen = at == null ? null : Math.max(0, +at || 0);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = x => x * x * (3 - 2 * x);
  const inout = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const make = (tag, cls, text) => { const e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // a sentence as its words, each with its place in the sweep (--i), so they can turn one after the other; a <br> stays where it is
  const splitWords = p => {
    let i = 0;
    [...p.childNodes].forEach(n => {
      if (n.nodeType !== 3) return;
      const frag = d.createDocumentFragment();
      n.data.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.appendChild(d.createTextNode(' ')); return; }
        const w = make('span', 'w', t);
        w.style.setProperty('--i', i++);
        frag.appendChild(w);
      });
      p.replaceChild(frag, n);
    });
  };

  const T = {
    say: .05,                          // the hello's second line ("No sign-up. No middleman. Just your iCloud.") is said as soon as the page moves
    off: .5,                           // the words go, the crowd lifts away
    form: .68, land: .42, gap: .12,    // the menu bar forms around his face: three of the crowd fly to the spots beside it
    fan: [.68, .94],                   // those spots come out from behind his face, and it is pushed left: the row stays in the middle
    bar: [.96, 1.36],                  // the Mac's own items come in either side
    pull: [1.46, 1.92],                // the camera pulls back: a menu bar, at its own size
    mid: [1.62, 2.3],                  // and under it, where the hello's words stood: what Hoy is, in two sentences. It comes in faint with the camera
    // and is said in turns while the film stands still for HOLD screens of scroll (below), as the Pro statement is
    ping: 2.02,                        // one of them has dropped something: that face wiggles and wears the dot
    talk: 2.36, over: 2.44, press: 2.5, take: 2.58, said: [2.66, 3.38], bye: 3.48,             // "Hold to talk." (`over`: the pointer is on the face)
    // "Drop a file on a face.": up to the catcher under the last face, a hop along the card for each face in turn as
    // far as his own (Drop to Me), one hop back, and it is let go there. `hop`: when the file is over each of them
    file: 3.58, fly: [3.64, 4.66], catch: 3.92, hop: [3.93, 4.075, 4.22, 4.365, 4.51], drop: 4.66,
    type: [4.92, 5.26], send: 5.36, react: 5.48,    // let go, it lands in that person's channel; a note is typed under it, and dropped with Return
    // "FaceTime anyone, or everyone.": the pointer comes to the video button and clicks it, it stays lit and its menu opens
    // over the thread; the pointer goes up to the first row, everyone, and picks it; the menu goes and the glass with it
    ft: 5.62, fpt: [5.64, 5.92], fpress: 5.98, fmove: [6.3, 6.5], fpick: 6.58, fshut: 6.8,
    free: [6.90, 7.23],                 // closer: the glass goes, the drops stay
    rec: [7.46, 7.80],                  // the thread glides up with the scroll, and his screen comes up from below
    screen: 7.74, near: [7.94, 8.10], play: [8.06, 8.70], back: [8.68, 8.82],                    // "Show your screen.": it plays
    list: [9.10, 9.40],                  // the same for the to-do
    todo: 9.34, remind: 9.48, ticks: [9.58, 9.72, 9.86, 10.00],                                               // "Hand over a to-do."
    out: [10.17, 10.47],                 // everything goes
    // "Work with channel files in Finder." (Pro): the channels come up with the scroll as folders, one by one, his
    // own first; the pointer comes to the folder of the channel the picture went to and opens it with a double
    // click: its files take the folders' places; then it all goes
    // (the opened folder stays for a good half screen of scroll: at a third it goes too fast)
    win: [10.50, 10.74], dirs: [10.60, 11.00], point: [10.96, 11.20], open: 11.22, shut: [11.90, 12.18],
    // the ending: how your people get in, in a line and a quiet one under it; then Download, and with it the faces come pouring up
    fin: [12.22, 12.40],
    end: 12.56,                         // the section is this + 1 screens tall (hoy.css)
  };
  const LAND = ['s0', 's1', 's2'];                      // in the order they arrive: the nearest to him first
  const HELD = 's1';                                    // the face that pings, and is then held to talk
  const GOAL = 's0';                                    // the face the file is let go on, next to his own
  const OVER = ['s2', 's1', 's0', 'new', 's0'];         // whose column the file is over, hop by hop: his own too, and back
  const stateAt = U => {
    const card = U >= T.take && U < T.bye ? 'take' : U >= T.catch && U < T.drop ? 'catch' : U >= T.drop ? 'chan' : 'none';
    const aim = OVER[T.hop.filter((t, i) => i && U >= (T.hop[i - 1] + t) / 2).length];      // (the name flicks half way along a hop)
    const ring = U < T.form ? '' : U < T.take ? 'new' : card === 'take' ? HELD : card === 'catch' ? aim : card === 'chan' ? GOAL : '';
    return {
      say: U >= T.say, still: U > T.off, gone: U >= T.form, strip: U >= T.form && U < T.out[1],
      hold: U >= T.press && U < T.bye,
      carry: U >= T.fly[0] && U < T.drop,              // the pointer has the file
      unread: U >= T.ping && U < T.take,               // the dot on that face, until it is held and its card opens
      peek: U >= T.ping && U < T.over,                 // what they dropped hangs under that face, until the pointer comes
      reacted: U >= T.react,                           // the note has its reaction (a fire)
      menu: U >= T.fpress && U < T.fshut,              // the video button is lit and its menu is open
      pick: U >= T.fpick && U < T.fshut,               // FaceTime with that one person is picked
      reminded: U >= T.remind,                         // the to-do has its reminder
      active: U < T.form + T.gap * LAND.indexOf(HELD) + T.land ? '' : U < T.bye ? HELD : GOAL,
      card, aim,
      ring,
      over: U >= T.over && U < T.bye,                  // the pointer is on the face it then holds
      // what the stack parts around, as in the app: the face under the pointer, else the open one
      focus: U >= T.over && U < T.take ? HELD : ring,
      drops: U < T.drop ? 0 : U < T.send ? 1 : U < T.rec[0] ? 2 : U < T.list[0] ? 3 : 4,       // the picture, the note, his screen, the to-do
      free: U >= (T.free[0] + T.free[1]) / 2,
      ticks: T.ticks.filter(t => U >= t).length,
      cap: U >= T.talk && U < T.bye + .04 ? 0 : U >= T.file && U < T.send + .1 ? 1 : U >= T.ft && U < T.fshut + .08 ? 2 : U >= T.screen && U < T.back[1] + .1 ? 3 : U >= T.todo && U < T.out[0] ? 4 : U >= T.win[0] + .06 && U < T.shut[0] ? 5 : -1,
      opened: U >= T.open,                             // the folder in the Finder window has been opened
      fin: T.fin.filter(t => U >= t).length,
    };
  };

  const canLinear = window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');
  const sampled = (fn, len) => { const n = Math.ceil(len * 60), pts = []; for (let i = 0; i <= n; i++) pts.push(+fn(i / n * len).toFixed(4)); return 'linear(' + pts.join(',') + ')'; };
  const spring = (response, damping) => {
    const w = 2 * Math.PI / response, z = damping;
    const pos = t => {
      if (z < 1) { const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); }
      return 1 - Math.exp(-w * t) * (1 + w * t);
    };
    let len = response;
    while (len < 3 && (z < 1 ? Math.exp(-z * w * len) : Math.exp(-w * len) * (1 + w * len)) > .002) len += .01;
    if (!canLinear) return { ms: Math.round(len * 800), ease: z < 1 ? 'cubic-bezier(.2, 1.3, .3, 1)' : 'cubic-bezier(.2, .8, .2, 1)' };
    return { ms: Math.round(len * 1000), ease: sampled(pos, len) };
  };
  const SPR = {
    launch: spring(.4, 1),      // cardLaunch: the glass growing from a dot, and taller into a channel
    part: spring(.46, .66),     // the faces moving aside, face to face
    swap: spring(.2, .85),      // a name flicking in the catcher
    rise: spring(.8, .72),      // the hello's face coming up the middle
    ring: spring(.42, .66),     // the ring growing out from under a face
    digit: spring(.3, .85),     // digitRoll (snappy): a digit rolling to the next
    rx: spring(.3, .7),         // a reaction's chip coming in under a drop
    lift: spring(.35, .75),     // hoverLift (duration .35, bounce .25): the peek's pill rising a touch under the pointer
  };
  const CURVE = { ms: 500, ease: canLinear ? sampled(t => { const k = t / .5; return k < .8 ? (1 - Math.pow(1 - k / .8, 3)) * 1.08 : 1.08 - .08 * (k - .8) / .2; }, .5) : 'cubic-bezier(.2, 1.3, .3, 1)' };
  for (const k in SPR) { root.style.setProperty('--e-' + k, SPR[k].ease); root.style.setProperty('--t-' + k, SPR[k].ms + 'ms'); }
  const OUT = 'cubic-bezier(0, 0, .58, 1)';    // SwiftUI's easeOut

  /* the pieces ------------------------------------------------------- */
  const hello = $('#hello'), hface = $('.hello-face', hello), hwords = $('.narr', hello), hcta = $('.ctas', hello);
  const crowd = $('#crowd'), cap = $('#cap'), fin = $('#fin'), fly = $('#fly'), cue = $('.cue', pin), burstEl = $('#burst');
  const mb = $('#mb'), clock = $('.mb-clock', mb), strip = $('#strip'), faces = $$('.hf', strip), card = $('#card'), glass = $('.hc-glass', card), thread = $('#thread'), kEl = $('#catch');
  const tk = $('#take'), tkBars = $('.tk-bars', tk), tkTime = $('.tk-time', tk), tkWords = $('.tk-words', tk);
  const comp = $('#composer'), noteEl = $('.hm-text', comp), dropBtn = $('.hm-drop', comp), list = $('.ht-list', card);
  const fBtn = $('.hm-chip--video', comp), fMenu = $('#ftmenu', card), fAll = $('.hm-all', fMenu), fOne = $('li:not(.hm-all):not(.hm-rule)', fMenu);
  const idx = id => faces.findIndex(f => f.dataset.id === id);
  const CODE = 'HOY30OFF', peekEl = $('.hf-peek', strip);
  let peekWant = false, peekHold = 0, peekT = 0;                       // hold: 1 the pointer is on it, 2 it says it copied
  const peekSync = () => faces[idx(HELD)].classList.toggle('is-peek', peekWant || (peekHold > 0 && U < T.take));
  // (where the page may not write to the clipboard, an http address or an old browser, a field is selected and
  // copied the old way; the checkmark comes only if one of the two went through)
  const copyOld = text => {
    const t = d.createElement('textarea');
    t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;font-size:16px;opacity:0';
    d.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = d.execCommand('copy'); } catch (e) { }
    t.remove();
    return ok;
  };
  const copy = text => navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(text).then(() => true, () => copyOld(text)) : Promise.resolve(copyOld(text));
  peekEl.addEventListener('click', () => {
    copy(CODE).then(ok => {
      if (!ok) return;
      peekEl.classList.add('is-copied'); peekHold |= 2; peekSync();
      clearTimeout(peekT);
      peekT = setTimeout(() => { peekEl.classList.remove('is-copied'); peekHold &= ~2; peekSync(); }, 1600);
    });
  });
  peekEl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { peekHold |= 1; peekSync(); } });
  peekEl.addEventListener('pointerleave', () => { peekHold &= ~1; peekSync(); });
  // who the three beside him are this time: three of these, in any order. `cell` is where the same person sits on
  // the crowd's sheet, so nobody floats past twice
  const POOL = [['Mark'], ['Christopher'], ['Josh'], ['Rodrigo', 14], ['Ashley', 3], ['Sofia', 0], ['Nia', 5], ['Kofi', 11], ['Finn', 21], ['Hana', 27]];
  const cast = POOL.map(p => [Math.random(), p]).sort((a, b) => a[0] - b[0]).slice(0, LAND.length).map(p => p[1]);
  const taken = cast.map(p => p[1]).filter(c => c != null);
  const CH = {};
  faces.forEach(f => {
    const img = $('img', f), who = cast[LAND.indexOf(f.dataset.id)];
    if (who) { f.dataset.name = who[0]; img.src = 'assets/img/people/' + who[0].toLowerCase() + '.jpg'; }
    CH[f.dataset.id] = { name: f.dataset.name, face: img.getAttribute('src'), img };
  });
  // the channel the file ends in is that person's
  $('.hh-name', card).textContent = CH[GOAL].name;
  $('.hh-face img', card).src = CH[GOAL].face;
  // and the screen that is shown in it is theirs: their face beside the drop and in the recording's corner
  $$('[data-id="screen"] .hd-face img, .sc-me img', card).forEach(i => { i.src = CH[GOAL].face; });
  $('.hm-ph', card).textContent = 'Note to ' + CH[GOAL].name + '…';
  // the menu's people: this visit's three (the first is the channel's own), and everyone, wearing the first's face
  $('img', fAll).src = CH[GOAL].face;
  $('img', fOne).src = CH[GOAL].face; $('b', fOne).textContent = CH[GOAL].name;
  // and their channels, as Finder shows them with Pro: his own folder first, then theirs, each wearing its face
  // (the pictures load with the other later ones, see `later`). The one the picture went to is the one that gets
  // opened
  const finder = $('#finder'), dirs = $$('.fw-dirs li', finder), goalDir = dirs[1 + LAND.indexOf(GOAL)], fptr = $('.fw-ptr', finder);
  dirs.slice(1).forEach((li, i) => {
    const who = CH[LAND[i]], file = 'assets/img/finder/' + who.name.toLowerCase();
    $('source', li).dataset.srcset = file + '.avif';
    $('img', li).dataset.src = file + '.png';
    $('span', li).textContent = who.name;
  });
  $$('.fw-files li', finder).forEach((li, i) => li.style.setProperty('--n', i));
  // the glass takes the light of a face, as the app's Ambient theme does (AmbientGlow.swift): the mean colour of
  // each quarter of the picture, squeezed into a light band (a dark one in dark mode) and pushed 2.2 times away
  // from its own grey. The four light the card's corners as the app's mesh does: three points by three, the middle
  // one leaning to the top right (.6, .4), the colours mixed in a perceptual space (Oklab), the whole at three
  // quarters strength (.8 in dark). CSS has no such gradient (four radial ones look nothing like it), so it is
  // drawn: a picture of GLOW pixels a side, stretched to the card as the app stretches its 128.
  // A new face turns the light on the app's spring (.6s, each corner in linear light). Coming and going, the light
  // keeps its colours and only its strength moves. Light or dark changing is at once
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let lit = '';
  const quarters = img => {
    try {
      const c = d.createElement('canvas'); c.width = c.height = 16;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 16, 16);
      const px = x.getImageData(0, 0, 16, 16).data;
      return [[0, 0], [8, 0], [0, 8], [8, 8]].map(([ox, oy]) => {
        const sum = [0, 0, 0];
        for (let y = oy; y < oy + 8; y++) for (let k = ox; k < ox + 8; k++) for (let n = 0; n < 3; n++) sum[n] += px[(y * 16 + k) * 4 + n];
        return sum.map(v => v / 64 / 255);
      });
    } catch (e) { return null; }
  };
  const glow = $('.hc-glow', card), gctx = glow.getContext('2d'), GLOW = glow.width, gpx = gctx.createImageData(GLOW, GLOW);
  const toLinear = c => (c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)), toScreen8 = c => Math.round(255 * clamp(c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055, 0, 1));
  const toLab = (r, g, b) => {
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  };
  const meshAt = new Float32Array(GLOW * GLOW * 2);
  for (let j = 0, o = 0; j < GLOW; j++) for (let i = 0; i < GLOW; i++) {
    const x = (i + .5) / GLOW, y = (j + .5) / GLOW;
    let s = x, t = y;
    for (let n = 0; n < 6; n++) { const b = 1.6 * s * (1 - s) * t * (1 - t); s = x - b; t = y + b; }
    meshAt[o++] = s; meshAt[o++] = t;
  }
  const glowNow = new Float64Array(13), glowTo = new Float64Array(13), glowV = new Float64Array(13);
  const paintGlow = () => {
    const lab = [0, 1, 2, 3].map(n => toLab(glowNow[n * 3], glowNow[n * 3 + 1], glowNow[n * 3 + 2])), px = gpx.data;
    for (let p = 0, o = 0; p < GLOW * GLOW; p++, o += 4) {
      const s = meshAt[p * 2], t = meshAt[p * 2 + 1], a = (1 - s) * (1 - t), b = s * (1 - t), c = (1 - s) * t, e = s * t;
      const L = lab[0][0] * a + lab[1][0] * b + lab[2][0] * c + lab[3][0] * e, A = lab[0][1] * a + lab[1][1] * b + lab[2][1] * c + lab[3][1] * e, B = lab[0][2] * a + lab[1][2] * b + lab[2][2] * c + lab[3][2] * e;
      const l = Math.pow(L + .3963377774 * A + .2158037573 * B, 3), m = Math.pow(L - .1055613458 * A - .0638541728 * B, 3), n = Math.pow(L - .0894841775 * A - 1.291485548 * B, 3);
      px[o] = toScreen8(4.0767416621 * l - 3.3077115913 * m + .2309699292 * n);
      px[o + 1] = toScreen8(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * n);
      px[o + 2] = toScreen8(-.0041960863 * l - .7034186147 * m + 1.707614701 * n);
      px[o + 3] = 255;
    }
    gctx.putImageData(gpx, 0, 0);
    glow.style.opacity = glowNow[12].toFixed(3);
  };
  let glowRaf = 0, glowAt = 0;
  const turnGlow = now => {
    const dt = Math.min(.034, glowAt ? (now - glowAt) / 1000 : .016);
    glowAt = now;
    let moving = false;
    for (let n = 0; n < 13; n++) {
      glowV[n] += (-109.7 * (glowNow[n] - glowTo[n]) - 20.94 * glowV[n]) * dt;
      glowNow[n] += glowV[n] * dt;
      if (Math.abs(glowNow[n] - glowTo[n]) > .0015 || Math.abs(glowV[n]) > .01) moving = true;
    }
    if (!moving) { glowNow.set(glowTo); glowV.fill(0); }
    paintGlow();
    glowRaf = moving ? requestAnimationFrame(turnGlow) : 0;
    if (!moving) glowAt = 0;
  };
  const light = (id, atOnce) => {
    lit = id;
    const ch = CH[id];
    if (ch && !ch.q && ch.img.complete && ch.img.naturalWidth) ch.q = quarters(ch.img);
    const lo = dark.matches ? .04 : .74, hi = dark.matches ? .42 : .98;
    if (ch && ch.q) {
      ch.q.forEach((q, n) => {
        const p = q.map(c => lo + (hi - lo) * c), l = .2126 * p[0] + .7152 * p[1] + .0722 * p[2];
        p.forEach((c, k) => { glowTo[n * 3 + k] = toLinear(clamp(l + 2.2 * (c - l), 0, 1)); });
      });
      glowTo[12] = dark.matches ? .8 : .75;
      // (coming in, it has its colours from the start and only brightens)
      if (glowNow[12] < .004) for (let n = 0; n < 12; n++) { glowNow[n] = glowTo[n]; glowV[n] = 0; }
    } else glowTo[12] = 0;      // (going, it keeps its colours and only dims)
    if (atOnce) { glowNow.set(glowTo); glowV.fill(0); }
    if (!glowRaf) glowRaf = requestAnimationFrame(turnGlow);
  };
  for (const id in CH) CH[id].img.addEventListener('load', () => { if (lit === id) light(id); });
  dark.addEventListener('change', () => light(lit, true));

  $$('.np', pin).forEach(el => {
    const nodes = [...el.childNodes];
    let i = 0, lead = null;
    el.textContent = '';
    nodes.forEach(node => {
      if (node.nodeName === 'BR') { el.appendChild(d.createElement('br')); if (node.hasAttribute('data-pause')) i += 8; return; }
      if (node.nodeType === 1 && node.classList.contains('pro')) {
        const last = $$('.w', el).pop(), keep = make('span', 'sn');
        node.classList.add('w');
        node.style.setProperty('--i', i++);
        if (last && last.parentNode === el) { el.replaceChild(keep, last); keep.appendChild(last); keep.appendChild(node); }
        else (last ? last.parentNode : el).appendChild(node);
        return;
      }
      // a symbol before the words (the ending's link): it leads the sweep, and stays with the word after it
      if (node.nodeType === 1 && node.classList.contains('lk')) { node.classList.add('w'); node.style.setProperty('--i', i++); lead = node; return; }
      (node.textContent.match(/[^.!?]+[.!?]*/g) || []).forEach(sentence => {
        const text = sentence.trim(), ws = text.split(/\s+/).filter(Boolean), ends = /[.!?]$/.test(text);
        if (!ws.length) return;
        const box = ends && text.length <= 16 ? el.appendChild(make('span', 'sn')) : el;
        ws.forEach((w, k) => {
          const s = make('span', 'w', w);
          s.style.setProperty('--i', i++);
          if (lead) { const keep = box.appendChild(make('span', 'sn')); keep.appendChild(lead); keep.appendChild(s); lead = null; } else box.appendChild(s);
          if (k < ws.length - 1) box.appendChild(d.createTextNode(' '));
        });
        el.appendChild(d.createTextNode(' '));
        if (ends && !el.closest('.rot')) i += 8;       // (the hello's turning lines come in at one pace, with no stop inside)
      });
    });
  });
  const heads = $$('.rot .np', hello), faint = $('.rot ~ .np', hello), caps = $$('.np', cap), fins = $$('.np', fin);
  // the ending's lines are said together, the quiet one after the first in the one sweep: its words take their
  // places after the first line's (each line counts its own from nought). Its stops are half the hello's, before
  // it and between its sentences: the page is moving on, and it should be said before the faces are at their height
  fins.slice(1).forEach(f => {
    let at = $$('.w', fins[0]).length + 3, last = -1;
    $$('.w', f).forEach(w => { const i = +w.style.getPropertyValue('--i'); at += last >= 0 && i - last > 1 ? 4 : 1; last = i; w.style.setProperty('--i', at); });
  });
  const mid = $('#mid', pin), midParts = $$('.st', mid);
  midParts.forEach(splitWords);
  // the take's own words: each sharpens in as it is said
  tkWords.innerHTML = tkWords.textContent.trim().split(/\s+/).map(w => '<span>' + w + ' </span>').join('');
  const twords = $$('span', tkWords);
  let tbars = [];

  /* where it all sits ------------------------------------------------- */
  const geo = { w: 0, h: 0, z: 1, za: 1, zc: 1.6, kz: 1, cx: 0, top: 0, cap: 300, fs: 32, phone: false };
  let field = null, restC = null;
  const fit = () => {
    const w = pin.clientWidth, h = pin.offsetHeight, phone = w <= 720;
    const fs = clamp(Math.min(w * (phone ? .072 : .034), h * .058), 24, 52);            // the hello's type
    const top = phone ? 62 : clamp(h * .1, 68, 104);
    const z = clamp(phone ? Math.min((w - 28) / 344, (h * .58 - 100) / 116) : Math.min((w - 28) / 344, (h - 250) / 500), .82, 1.4);
    const za = phone ? Math.min(z, Math.max(.82, (h - top - 100) / 510)) : z;
    const zc = phone ? Math.min((w - 32) / 320, Math.max(za, (h * .72 - 56) / 250)) : z * 1.6;
    Object.assign(geo, { w, h, z, za, zc, kz: z * (phone ? 1 : 1.3), cx: w / 2, top, fs, phone });
    geo.cap = clamp((h - top - 40 * za - (phone ? 100 : 150)) / za - 176, 110, 380);
    mid.style.top = phone ? (h * .42 - 27 * z + 24).toFixed(1) + 'px' : '';
    root.style.setProperty('--fs', fs.toFixed(2) + 'px');
    pin.style.setProperty('--z', z.toFixed(4));
    pin.style.setProperty('--kz', geo.kz.toFixed(4));
    restC = null;
    if (field) field.resize(geo.kz);
    size();
  };

  /* the crowd --------------------------------------------------------- */
  const LETTERS = 'ABCDEFGHIJKLMNOPRSTVWYZ';
  const crowdBase = () => clamp(Math.min(geo.w, geo.h) * .072, 46, 84);
  const capacity = () => { const b = crowdBase(); return clamp(geo.w * geo.h * .18 / (b * b * Math.PI / 4), 36, 180); };
  const softness = depth => (depth < .25 ? 3 + (.25 - depth) / .25 * 3 : depth > .8 ? 4 + (depth - .8) / .2 * 4 : 0);   // out of focus at the back and the front
  // one of the crowd: a photo off the sheet, or for a third of them a drawn face, as people without a photo have in Hoy
  const portrait = (el, i, dia) => {
    if (i % 3 === 2 && window.HoyFace) {
      el.innerHTML = HoyFace.letter({ seed: 'crowd ' + i + ' ' + Math.random(), initials: LETTERS[Math.floor(rnd(0, 23))] + LETTERS[Math.floor(rnd(0, 23))], size: Math.round(dia) });
      el.style.background = 'none';
    } else {
      let n = Math.floor(rnd(0, 40));
      while (taken.indexOf(n) >= 0) n = (n + 1) % 40;      // whoever has a part of their own is not in the crowd as well
      el.style.backgroundPosition = (n % 8) / 7 * 100 + '% ' + Math.floor(n / 8) / 4 * 100 + '%';
    }
  };
  let landers = [];
  const landEl = make('div', 'crowd crowd--top');
  pin.insertBefore(landEl, cap);
  const buildCrowd = () => {
    crowd.textContent = '';
    const w = geo.w, h = geo.h, base = crowdBase(), n = Math.round(clamp(capacity() * .42, 12, 60));
    const hr = hello.getBoundingClientRect(), pr = pin.getBoundingClientRect(), pad = base * .4;
    const zone = { l: hr.left - pr.left - pad, r: hr.right - pr.left + pad, t: hr.top - pr.top - pad, b: hr.bottom - pr.top + pad };
    const spots = [];
    // (`must`: one of the three who land. On a laptop's window their side has room only in a thin band under the
    // hello, which a few tries mostly miss: such a one goes on trying until it has a place clear of the others)
    const spot = (r, x0, x1, must) => {
      let best = null, far = -1;
      for (let k = 0; k < (must ? 120 : 14); k++) {
        if (k >= 14 && far > r * 2.4) break;
        const x = rnd(Math.max(r + 8, x0), Math.max(r + 8, Math.min(w - r - 8, x1))), y = rnd(h * .08 + r, Math.max(h * .08 + r, h * .96 - r));
        if (x > zone.l - r && x < zone.r + r && y > zone.t - r && y < zone.b + r) continue;
        const dist = spots.length ? Math.min.apply(null, spots.map(s => Math.hypot(s.x - x, s.y - y))) : 1e9;
        if (dist > far) { far = dist; best = { x, y }; }
      }
      if (best) spots.push(best);
      return best;
    };
    // `big`: one of the three who land. It is drawn at the size it lands at and scaled down while it floats, so it
    // is sharp all the way in; and it lives in a layer above Hoy, so it flies over the spots, not under them
    const plant = (at, depth, dia, big) => {
      const persp = .6 + .65 * depth, k = big ? dia / big : 1;
      const el = make('span', 'cf' + (big ? ' cf--land' : '')), b = make('span', 'cf-b'), s = make('span', 'cf-s'), p = make('i', 'cf-p');
      const vars = {
        x: at.x.toFixed(1) + 'px', y: at.y.toFixed(1) + 'px', d: (big || dia).toFixed(1) + 'px',
        from: Math.round((h - at.y + dia / 2 + rnd(0, h * .1)) / k) + 'px', tilt: rnd(-.35, .35).toFixed(2) + 'rad',
        delay: (.9 * Math.pow(Math.random(), 1.6)).toFixed(2) + 's', dur: ((1.8 - .5 * depth) * 1.2).toFixed(2) + 's',
        bob: (rnd(2.5, 6) * persp / k).toFixed(1) + 'px', bobT: (rnd(3.4, 5.2) / 2).toFixed(2) + 's', ph1: (-rnd(0, 5)).toFixed(2) + 's',
        sway: (rnd(2, 5) * persp / k).toFixed(1) + 'px', swayT: (rnd(4.5, 7) / 2).toFixed(2) + 's', ph2: (-rnd(0, 7)).toFixed(2) + 's',
        turn: rnd(.04, .1).toFixed(3) + 'rad', lag: rnd(0, .35).toFixed(2), lift: Math.round(h * (1.1 + persp * .9)),
        blur: (big ? 0 : dia * softness(depth) / 146).toFixed(2) + 'px',
      };
      for (const v in vars) el.style.setProperty('--' + v, vars[v]);
      el.style.zIndex = Math.round(depth * 100);
      if (big) el.style.scale = k.toFixed(4);
      s.appendChild(p); b.appendChild(s); el.appendChild(b); (big ? landEl : crowd).appendChild(el);
      return { el, p, k };
    };
    // their spots are all to his right, so each floats on that side: none of them crosses his face on the way in
    const SIDE = { s0: [.57, .72], s1: [.66, .84], s2: [.78, .94] }, big = geo.fs * 2.96;
    landEl.textContent = '';
    landers = LAND.map(id => {
      // (with no room at all it floats beside his face, never higher than the crowd goes: the bar is up there)
      const dia = base * 1.02, at = spot(dia / 2, w * SIDE[id][0], w * SIDE[id][1], true) || { x: w * (SIDE[id][0] + SIDE[id][1]) / 2, y: Math.max(zone.t - dia, h * .08 + dia / 2) };
      const m = plant(at, .55, dia, big);
      m.p.style.backgroundImage = 'url(' + CH[id].face + ')';
      return { id, el: m.el, x: at.x, y: at.y, big, k: m.k, face: faces[idx(id)], pic: $('.hf-pic', faces[idx(id)]) };
    });
    for (let i = 0; i < n - LAND.length; i++) {
      const depth = Math.random(), dia = base * (.6 + .65 * depth) * 1.1, at = spot(dia / 2, 0, w);
      if (at) portrait(plant(at, depth, dia).p, i, dia);
    }
  };

  /* the strip --------------------------------------------------------- */
  let parted = -1, centre = 0;
  const part = i => {
    const e = parted < 0 || i < 0 ? CURVE : SPR.part;
    strip.style.setProperty('--e-part', e.ease); strip.style.setProperty('--t-part', e.ms + 'ms');
    parted = i;
    const dx = n => (i < 0 ? 0 : n < i ? -14 : n > i ? 14 : 0);
    faces.forEach((f, k) => f.style.setProperty('--dx', dx(k) + 'px'));
    // parted round a face at an end, the row would be lopsided: the whole of it moves so it stays in the middle
    centre = -(dx(0) + dx(faces.length - 1)) / 2;
    strip.style.setProperty('--cx', centre + 'px');
  };
  // `snap`: the strip is only now coming in, so it is simply there already parted; nothing slides
  const setStrip = (id, focus, snap) => {
    if (snap) strip.classList.add('is-snap');
    part(focus ? idx(focus) : -1);
    faces.forEach(f => f.classList.toggle('is-open', f.dataset.id === id));
    if (snap) { void strip.offsetWidth; strip.classList.remove('is-snap'); }
  };
  // a face's middle, in points from the menu bar's middle: at rest; as the strip stands now; and when it is the open one
  const homeX = id => (idx(id) - (faces.length - 1) / 2) * 17;
  const faceX = id => homeX(id) + (parseFloat(faces[idx(id)].style.getPropertyValue('--dx')) || 0) + centre;
  const openX = id => homeX(id) + (idx(id) === 0 ? -7 : idx(id) === faces.length - 1 ? 7 : 0);
  // something has arrived from that face: its picture wiggles, 5 times a second, 14 degrees either way, for 0.7s
  const wiggle = id => {
    const kf = [];
    for (let n = 0; n <= 42; n++) { const p = n / 42; kf.push({ rotate: (-14 * Math.sin(10 * Math.PI * p * .7) * Math.min(1, p / .15, (1 - p) / .15)).toFixed(2) + 'deg' }); }
    $('.hf-pic', faces[idx(id)]).animate(kf, { duration: 700 });
  };

  /* the card ---------------------------------------------------------- */
  let mode = 'none', launchT = 0, closing = null;
  // (the glass on its way back into its dot, scrolling back: called off the moment a card is wanted again)
  const endClose = () => {
    if (!closing) return;
    clearTimeout(closing.fade); clearTimeout(closing.end); closing.shrink.cancel(); closing = null;
    card.classList.remove('is-closing');
  };
  const cardMode = m => {
    endClose();
    mode = m;
    card.classList.toggle('is-on', m !== 'none');
    if (m === 'none') return;                      // what it showed stays while it fades
    card.classList.add('has-glass');
    card.classList.toggle('has-in', m === 'in');
    card.classList.toggle('is-catch', m === 'catch');
    card.classList.toggle('is-take', m === 'take');
  };
  const room = () => Math.max(60, geo.cap - Math.max(0, comp.offsetHeight - 96));
  const size = how => {
    const r = room(), lh = list.offsetHeight;
    thread.style.maxHeight = (r + 16) + 'px';
    clearTimeout(launchT);
    card.classList.toggle('is-launch', how === 'launch');
    card.classList.toggle('is-grow', how === 'grow');
    if (how) launchT = setTimeout(() => card.classList.remove('is-launch', 'is-grow', 'is-landing'), SPR.launch.ms + 520);
    else card.classList.remove('is-landing');
    card.style.setProperty('--h', (mode === 'catch' ? 168 : mode === 'take' ? tk.offsetHeight : 12 + 40 + 8 + Math.min(lh, r) + 8 + comp.offsetHeight + 12) + 'px');
    thread.classList.toggle('is-over', mode === 'in' && !card.classList.contains('is-free') && lh > r + 1);
  };
  // the glass grows from a 26pt dot under a face to the whole card: cardLaunch
  const dotUnder = id => {
    const H = parseFloat(card.style.getPropertyValue('--h')) || 168, x = 172 + faceX(id) - 13;
    glass.animate([{ inset: '0 ' + (344 - x - 26) + 'px ' + (H - 26) + 'px ' + x + 'px', borderRadius: '13px' }, { inset: '0 0 0 0', borderRadius: '42px' }], { duration: SPR.launch.ms, easing: SPR.launch.ease });
    (mode === 'take' ? tk : kEl).animate([{ opacity: 0 }, { opacity: 0, offset: .29 }, { opacity: 1, offset: .56 }, { opacity: 1 }], { duration: SPR.launch.ms });
    card.classList.add('is-opening');
    setTimeout(() => card.classList.remove('is-opening'), 620);
  };
  const closeTo = id => {
    endClose();
    const H = card.offsetHeight, x = 172 + openX(id) - 13;
    mode = 'none';
    card.classList.add('is-closing');
    closing = {
      shrink: glass.animate([{ inset: '0 0 0 0', borderRadius: '42px' }, { inset: '0 ' + (344 - x - 26) + 'px ' + (H - 26) + 'px ' + x + 'px', borderRadius: '13px' }], { duration: SPR.launch.ms, easing: SPR.launch.ease, fill: 'forwards' }),
      fade: setTimeout(() => card.classList.remove('is-on'), SPR.launch.ms * .34),
      end: setTimeout(endClose, SPR.launch.ms * .34 + 240),
    };
  };
  // and over the moment a card went, it comes back the way it went: out of its fade, a touch smaller
  const reopen = () => card.animate([{ opacity: 0, scale: .97 }, { opacity: 1, scale: 1 }], { duration: 200, easing: OUT });

  /* the catcher ------------------------------------------------------- */
  const canvas = $('.hk-field', kEl);
  if (window.HoyField && canvas) { try { field = HoyField.mount(canvas, { z: 1, reduce: false }); } catch (e) { field = null; } }
  // the name flicks: the new one nudges in 14pt from the side the file is going to
  const aim = (id, flick) => {
    light(id);                                   // the glass takes the light of whoever the file is aimed at
    const olds = $$('.hk-name', kEl), old = olds[olds.length - 1], text = 'Drop to ' + CH[id].name;
    olds.slice(0, -1).forEach(o => o.remove());
    let name = old;
    if (old.textContent !== text) {
      name = old.cloneNode(); name.textContent = text;
      const dir = idx(id) < idx(old.dataset.id || GOAL) ? -1 : 1;
      old.parentNode.appendChild(name);
      if (!flick) old.remove();
      else {
        old.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: -14 * dir + 'px 0' }], { duration: SPR.swap.ms, easing: SPR.swap.ease, fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
        name.animate([{ opacity: 0, translate: 14 * dir + 'px 0' }, { opacity: 1, translate: '0 0' }], { duration: SPR.swap.ms, easing: SPR.swap.ease });
      }
    }
    name.dataset.id = id;
    if (field) field.label(name.offsetWidth * geo.kz, 15 * geo.kz);
  };
  const quiet = () => { kEl.classList.remove('is-armed'); if (field) field.file(0, 0, false); };

  /* the composer and the drops ----------------------------------------- */
  const DROPS = $$('.hd', list), todo = $$('.hb--todo p', list), shot = $('#screen', list), shotQ = $('.sc-q', shot), shotTime = $('.hv-time b', shot);
  const ROWS = $$('li', list);                                  // all of the thread, in its order
  const stamps = { day: $('[data-id="t1"]', list), shot: $('[data-id="t2"]', list) };      // the time lines
  const photo = $('.hb--photo', list), flyImg = $('.fly-pic img', fly);
  const NOTE = $('[data-id="note"] p', list).textContent.trim();      // the note under the picture: typed into the field first
  // in the card a new drop arrives as in the app: 0.18s of easeOut, 6pt up
  const arrive = li => li.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 180, easing: OUT });
  const RISE = [[DROPS[2], T.rec, stamps.shot], [DROPS[3], T.list]];      // (the screen, theirs, comes under a time line of its own)
  const riseTrack = () => {
    let down = 0;
    RISE.forEach(([li, range, line]) => {
      if (li.hidden) return;
      const e = inout(seg(U, range[0], range[1]));
      li.style.opacity = e < 1 ? smooth(seg(e, .12, 1)).toFixed(3) : '';
      if (line) line.style.opacity = li.style.opacity;
      if (e < 1) down += (1 - e) * (li.offsetHeight + 24 + (line ? line.offsetHeight + 34 : 0));
    });
    list.style.translate = down ? '0 ' + down.toFixed(2) + 'px' : '';
  };
  const land = () => {
    if (!fly.classList.contains('is-on') || fly.classList.contains('is-hold')) return;      // nothing was being carried
    const a = flyImg.getBoundingClientRect(), b = photo.getBoundingClientRect(), k = geo.z * cam.s;
    if (!a.width || !b.width) return;
    const sc = flyImg.offsetWidth / b.width, px = 1 / (sc * k);          // px: one pixel of the screen, in the picture's own points
    const dx = (a.left + a.width / 2 - b.left - b.width / 2) / k, dy = (a.top + a.height / 2 - b.top - b.height / 2) / k;
    card.classList.add('is-landing');
    const from = {
      transform: 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) rotate(-4deg) scale(' + sc.toFixed(4) + ')', borderRadius: (3.5 * px).toFixed(2) + 'px',
      boxShadow: '0 0 0 ' + (3 * px).toFixed(2) + 'px #fff, 0 ' + (16 * px).toFixed(1) + 'px ' + (32 * px).toFixed(1) + 'px ' + (-8 * px).toFixed(1) + 'px rgb(0 0 0 / .35)'
    };
    Object.assign(photo.style, from);
    const flight = photo.animate([from,
      { transform: 'translate(0px,0px) rotate(0deg) scale(1)', borderRadius: '22px', boxShadow: '0 0 0 0px #fff, 0 4px 14px -3px rgb(0 0 0 / .11)' },
    ], { duration: SPR.launch.ms, easing: SPR.launch.ease });
    const bare = () => { if (!fold) photo.style.transform = photo.style.borderRadius = photo.style.boxShadow = ''; };
    const after = (n, fn) => (n ? requestAnimationFrame(() => after(n - 1, fn)) : fn());      // (four frames into the flight: well past any first paint)
    (flight.ready || Promise.resolve()).then(() => after(4, bare), bare);
  };
  // scrolling back, the note goes the way it came. It steps out of the thread's flow at once but stays where it
  // stood, while the card, shrinking on its spring, draws the composer back over it. (His screen and the to-do
  // come and go with the scroll itself: riseTrack)
  const leaving = new Map();                                    // a row on its way out, and how to call that off
  const keep = li => { const l = leaving.get(li); if (l) l.cancel(); };
  const hush = () => [...leaving].forEach(([li, l]) => { l.cancel(); li.hidden = true; });      // no time for it: they are simply gone
  const leave = li => {
    li.style.cssText = 'position:absolute;margin:0;right:0;top:' + li.offsetTop + 'px';      // (it keeps its own width)
    let timer = 0;
    const off = () => { clearTimeout(timer); li.style.cssText = ''; leaving.delete(li); };
    timer = setTimeout(() => { li.hidden = true; off(); }, SPR.launch.ms);
    leaving.set(li, { cancel: off });
  };
  let fold = null;
  const endFold = gone => {
    if (!fold) return;
    fold = null;
    card.classList.remove('is-folding'); fly.classList.remove('is-back');
    photo.style.cssText = '';
    [stamps.day, DROPS[0]].forEach(li => { leaving.delete(li); if (gone) li.hidden = true; });
    if (gone && mode !== 'in') card.classList.remove('has-in');
  };
  const foldBack = () => {
    const t0 = performance.now(), w = 2 * Math.PI / .4;
    hush();
    card.classList.add('is-folding', 'has-in'); fly.classList.add('is-back');
    [stamps.day, DROPS[0]].forEach(li => leaving.set(li, { cancel: () => endFold(false) }));
    fold = now => {
      const t = Math.max(0, now - t0) / 1000, e = 1 - Math.exp(-w * t) * (1 + w * t);
      photo.style.transform = 'none';
      const a = flyImg.getBoundingClientRect(), b = photo.getBoundingClientRect(), k = geo.z * cam.s;
      if (e > .988 || !a.width || !b.width) { endFold(true); return; }
      const sc = flyImg.offsetWidth / b.width, px = 1 / (sc * k);
      const dx = (a.left + a.width / 2 - b.left - b.width / 2) / k, dy = (a.top + a.height / 2 - b.top - b.height / 2) / k;
      photo.style.transform = 'translate(' + (dx * e).toFixed(2) + 'px,' + (dy * e).toFixed(2) + 'px) rotate(' + (-4 * e).toFixed(2) + 'deg) scale(' + lerp(1, sc, e).toFixed(4) + ')';
      photo.style.borderRadius = lerp(22, 3.5 * px, e).toFixed(2) + 'px';
      photo.style.boxShadow = '0 0 0 ' + (3 * px * e).toFixed(2) + 'px #fff, 0 ' + lerp(4, 16 * px, e).toFixed(1) + 'px ' + lerp(14, 32 * px, e).toFixed(1) + 'px ' + lerp(-3, -8 * px, e).toFixed(1) + 'px rgb(0 0 0 / ' + lerp(.11, .35, e).toFixed(3) + ')';
    };
  };
  // a number changing, as in the app (numericText): only the glyphs that changed roll, on the snappy spring. The old
  // one leaves upward and the new one comes from below when it counts up; the other way when it counts down
  const roll = (el, text) => {
    const was = el.dataset.t;
    if (was === text) return;
    el.dataset.t = text;
    if (was == null || was.length !== text.length || frozen != null) { el.textContent = '';[...text].forEach(c => el.appendChild(make('span', 'rd')).appendChild(make('i', '', c))); return; }
    const dir = text < was ? -1 : 1, off = n => 'translateY(' + (n * dir * .5).toFixed(2) + 'em) scale(.82)', o = { duration: SPR.digit.ms, easing: SPR.digit.ease };
    [...text].forEach((c, i) => {
      if (c === was[i]) return;
      const box = el.children[i], old = box.lastElementChild, now = box.appendChild(make('i', '', c)), gone = () => old.remove();
      old.classList.add('is-out');
      old.animate([{ opacity: 1, transform: 'translateY(0em) scale(1)', filter: 'blur(0em)' }, { opacity: 0, transform: off(-1), filter: 'blur(.18em)' }], Object.assign({ fill: 'forwards' }, o)).finished.then(gone, gone);
      now.animate([{ opacity: 0, transform: off(1), filter: 'blur(.18em)' }, { opacity: 1, transform: 'translateY(0em) scale(1)', filter: 'blur(0em)' }], o);
    });
  };
  // the time is the visitor's own: the menu bar's clock runs, its digits rolling as the minute turns, and
  // a time line says when its drop really landed on this page. Always written 01:32: two digits for the
  // hour, twenty-four of them, no AM or PM, for everyone
  const hm = date => ('0' + date.getHours()).slice(-2) + ':' + ('0' + date.getMinutes()).slice(-2);
  const tick = () => { roll(clock, hm(new Date())); setTimeout(tick, 60040 - Date.now() % 60000); };

  /* making the page so -------------------------------------------------- */
  let prev = null, intro = 0, clicks = [];
  let head = 0, was = -1;                // which of the hello's first lines is up, and the one that has just gone
  const apply = (s, fwd) => {
    const p = prev || {}, acting = !!prev && frozen == null, live = acting && fwd, back = acting && !fwd;      // a step is performed forward, and backward
    prev = s;
    const ch = k => s[k] !== p[k];
    if (ch('still')) {
      // his face stops bobbing: it is about to be one of the faces. It eases to rest from wherever the bob has it
      const bob = $('.hello-bob', hface), at = getComputedStyle(bob).translate;
      hface.classList.toggle('is-still', s.still);
      if (s.still && acting && at && at !== 'none') bob.animate([{ translate: at }, { translate: '0px 0px' }], { duration: 300, easing: OUT });
    }
    if (ch('gone')) hello.classList.toggle('is-landed', s.gone);       // the menu bar's own takes its place, same size, same spot
    if (ch('strip')) strip.classList.toggle('is-in', s.strip);
    // one of them has dropped something: that face wiggles and wears the dot, until it is held and its card opens
    if (ch('unread')) { faces[idx(HELD)].classList.toggle('is-unread', s.unread); if (live && s.unread) wiggle(HELD); }
    // three small things of the app's, each where it belongs: the menu bar's peek at what just arrived; a reaction
    // under the note; a reminder under the to-do
    if (ch('peek')) { peekWant = s.peek; peekSync(); }
    else if (peekHold) peekSync();                                     // (held up by the visitor: the take's card still ends it)
    if (ch('reacted')) $('.rx-chip', list).classList.toggle('is-on', s.reacted);
    // FaceTime: the button is clicked and stays lit, its menu opens; everyone is clicked. The pointer dips as it clicks
    if (ch('menu')) {
      fMenu.classList.toggle('is-open', s.menu); fBtn.classList.toggle('is-lit', s.menu);
      if (live && s.menu) { tap(); fBtn.animate([{ scale: 1 }, { scale: .86, offset: .4 }, { scale: 1 }], { duration: 260, easing: OUT }); }      // the button is pressed
    }
    if (ch('pick')) { fOne.classList.toggle('is-lit', s.pick); if (live && s.pick) tap(); }
    if (ch('reminded')) $('.rl', list).classList.toggle('is-on', s.reminded);
    if (ch('ring') || ch('focus')) setStrip(s.ring || null, s.focus || null, ch('strip') && s.strip);
    if (ch('over')) faces[idx(HELD)].classList.toggle('is-over', s.over);      // (tinted under the pointer, before it is pressed)
    // the pointer presses what it holds, the way it clicks in Finder: down as the face is held and while the file is
    // carried, up as it lets go (and the other way round scrolling back). It comes in from below already carrying,
    // and leaves that way scrolling back: nothing to show there
    if (ch('hold') || ch('carry')) pressing(s.hold || s.carry, !acting || (ch('carry') && s.carry === fwd));
    // whoever is active pulses (the stylesheet's ring, the app's own), but not while that face is held or open
    if (ch('active') || ch('ring') || ch('hold')) faces.forEach(f => f.classList.toggle('is-live', f.dataset.id === s.active && s.ring !== s.active && !(s.hold && s.active === HELD)));
    // what the thread holds: the day's time line and the picture, the note, his screen and (once it is dropped)
    // its time line, the to-do. Scrolling on, each comes; scrolling back, it goes the way it came. One step at a
    // time: several at once (the page jumped) are simply set
    const want = { t1: s.drops > 0, photo: s.drops > 0, note: s.drops > 1, t2: s.drops > 2, screen: s.drops > 2, todo: s.drops > 3 }, came = [], went = [];
    ROWS.forEach(li => { const on = want[li.dataset.id], here = !li.hidden && !leaving.has(li); if (on !== here) (on ? came : went).push(li); });
    const folding = back && p.card === 'chan' && s.card === 'catch' && went.length === 2 && went[0] === stamps.day;      // back over the drop itself
    const going = back && went.length === 1 && !came.length && went[0] === DROPS[1] ? went[0] : null;      // (his screen and the to-do go with the scroll: riseTrack)
    came.forEach(li => {
      keep(li);
      if (li.hidden && li.classList.contains('htm')) li.textContent = (li === stamps.day ? 'Today ' : '') + hm(new Date());      // a time line says when its drop really came
      li.hidden = false;
    });
    if (going) leave(going);
    else if (went.length && !folding) { hush(); went.forEach(li => { li.hidden = true; }); }
    let landedNow = false;
    if (ch('card') || ch('aim')) {
      if (fold && s.card !== 'catch') endFold(true);                   // (the fold was still on its way)
      if (s.card === 'none') {
        quiet();
        if (back && p.card === 'take') closeTo(HELD); else if (back && p.card === 'catch') closeTo(p.aim); else cardMode('none');
      } else if (s.card === 'take') {
        cardMode('take'); light(HELD);
        if (!tbars.length) { const n = Math.max(12, Math.floor((tkBars.clientWidth + 2) / 4)); for (let i = 0; i < n; i++) tkBars.appendChild(make('i')); tbars = $$('i', tkBars); }
        size();
        if (live && p.card === 'none') dotUnder(HELD);
        if (back && p.card === 'none') reopen();
      } else if (s.card === 'catch') {
        cardMode('catch'); aim(s.aim, acting && p.card === 'catch'); size(folding ? 'grow' : '');
        kEl.classList.add('is-armed');
        // (folding back, the dots fill in from where the picture is picked up again: the last hop's place on the card)
        if (p.card !== 'catch') { if (live) dotUnder(s.aim); if (field) { field.resize(geo.kz); if (folding) field.appear((HOPS[4][0] + 172) * geo.kz, (HOPS[4][1] - 40) * geo.kz); else field.appear(); field.ping(false); } }
        if (folding) foldBack();
      } else {
        // let go on a face: the card grows taller into that person's channel, and the picture lands in it
        const launch = live && p.card === 'catch';
        light(GOAL); cardMode('in'); quiet();
        size(launch ? 'launch' : '');
        if (launch && came.indexOf(DROPS[0]) >= 0) { land(); landedNow = true; }
      }
    } else if (came.length || went.length) size(acting && !s.free ? 'grow' : '');      // for a drop of your own the card grows, and shrinks again
    if (live) came.forEach(li => { if (li === DROPS[1] || (li === DROPS[0] && !landedNow)) setTimeout(() => arrive(li), 0); });
    if (live && came.indexOf(DROPS[1]) >= 0) { dropBtn.classList.add('is-down'); setTimeout(() => dropBtn.classList.remove('is-down'), 150); }      // Return
    if (ch('free')) { card.classList.toggle('is-free', s.free); size(); }
    if (ch('ticks')) todo.forEach((t, i) => {
      const on = i < s.ticks, was = t.classList.contains('is-done');
      t.classList.toggle('is-done', on);
      if (on !== was && acting) $('.ho', t).animate([{ scale: 1 }, { scale: 1.18, offset: .3 }, { scale: 1 }], { duration: 350, easing: OUT });      // unticking, it pops again, as in the app
    });
    if (ch('cap')) caps.forEach((c, i) => (c.dataset.s = i === s.cap ? 'said' : i === p.cap ? 'gone' : 'wait'));
    if (ch('fin')) {
      fin.classList.toggle('is-on', s.fin > 0);
      fins.forEach(f => { f.dataset.s = s.fin >= 1 ? 'said' : 'wait'; });
      fin.classList.toggle('is-cta', s.fin >= 2);
    }
    // the folder in the Finder window is opened with a double click: the first selects it, as Finder does, the
    // second opens it. Scrolling back, the window is on the folders again, the one it came out of still selected
    // for a moment, as Finder leaves it
    if (ch('opened')) {
      clicks.forEach(clearTimeout);
      clicks = [];
      if (live && s.opened) {
        const press = () => fptr.animate([{ scale: 1 }, { scale: .82, offset: .45 }, { scale: 1 }], { duration: 150, easing: OUT });
        goalDir.classList.add('is-sel');
        press();
        clicks = [setTimeout(press, 210), setTimeout(() => finder.classList.add('is-open'), 310)];
      } else {
        finder.classList.toggle('is-open', s.opened);
        if (s.opened) goalDir.classList.add('is-sel');
        else if (back) clicks = [setTimeout(() => goalDir.classList.remove('is-sel'), 500)];
        else goalDir.classList.remove('is-sel');
      }
    }
    // the line being said is what sets the faces off (a link, and your people come): a moment after it starts, so
    // its words land first
    if (live && s.fin >= 1 && p.fin < 1) setTimeout(burst, 350);
    // the hello's two lines: the first by the clock; the second waits faintly and is said by the scroll, and the
    // first settles back as it is
    heads.forEach((h, i) => { h.dataset.s = i === head ? (s.say ? 'quiet' : intro >= 1 ? 'said' : 'wait') : i === was ? 'gone' : 'wait'; });
    faint.dataset.s = s.say ? 'said' : intro >= 2 ? 'ghost' : 'wait';
    hello.classList.toggle('has-cta', intro >= 2 || s.say);            // Download rises in under them with the faded line
    d.body.classList.toggle('is-past-cta', s.still);                   // and once it has gone, the bar's own comes in
    cue.classList.toggle('is-on', intro >= 2 && !s.say);
  };

  /* what moves with the scroll itself ----------------------------------- */
  let U = 0, cam = { s: 1, fx: 0, fy: 0, ax: 0, ay: 0 };
  // one move of the camera is not placed by the scroll but performed in time: let go of the file, and the card grows
  // into a channel on its spring whatever the page does, so the camera steps back from the catcher to the whole card
  // with it, on the same spring (response .4, critically damped; stepped exactly, so any frame time is safe).
  // Scrolling back over that moment it goes in again the same way
  const pull = { x: 0, v: 0, goal: 0 };
  const pullStep = dt => {
    const w = 2 * Math.PI / .4, y = pull.x - pull.goal, e = Math.exp(-w * dt), c = pull.v + w * y;
    pull.x = pull.goal + (y + c * dt) * e;
    pull.v = (pull.v - c * w * dt) * e;
    if (Math.abs(pull.x - pull.goal) < .0005 && Math.abs(pull.v) < .005) { pull.x = pull.goal; pull.v = 0; }
  };
  // the hello's second line is said by a clock from the moment the page moves, with a stop between its sentences:
  // "Just your iCloud." lands alone, a good second and a half in. A scroll that does not wait is past the words
  // before that. So the scroll can call a sentence in ahead of its time: the second once the page is HURRY[0] of a
  // screen down, the third at HURRY[1], and a sentence called in so comes in at a brisker pace (the words leave half
  // a screen down, so there is little time). Left alone, the clock says them. (The sentences are the runs of words
  // whose places in the sweep follow on; a word still waiting has its wait cut short)
  const HURRY = [.1, .17];
  const told = [];
  $$('.w', faint).forEach(w => { const i = +w.style.getPropertyValue('--i'), last = told.length ? told[told.length - 1] : null; if (last && i - last.end <= 1) { last.ws.push(w); last.end = i; } else told.push({ ws: [w], end: i }); });
  let hurried = 0;
  const hurry = () => {
    if (U < T.say) { hurried = 0; return; }
    const want = U >= HURRY[1] ? 2 : U >= HURRY[0] ? 1 : 0;
    if (want <= hurried) return;
    hurried = want;
    // (the first sentence, already on its way, takes the brisker pace too, or the second would be in before it)
    for (let g = 0; g <= want && g < told.length; g++) told[g].ws.forEach((w, k) => w.getAnimations && w.getAnimations().forEach(a => {
      const t = a.effect && a.effect.getComputedTiming(), from = t ? t.delay - k * 55 : 0;
      if (!t || a.currentTime == null) return;
      if (g && a.currentTime < from) a.currentTime = from;
      a.playbackRate = 1.6;
    }));
  };
  // the hello leaving: the words go up and out, and the crowd lifts away, all but the three who stay
  const helloTrack = () => {
    hurry();
    const away = seg(U, T.off, T.off + .6), out = seg(U, T.off, T.form - .02);
    crowd.style.setProperty('--away', away.toFixed(4));
    crowd.classList.toggle('is-away', away >= 1);
    [hwords, hcta].forEach(el => {
      el.style.opacity = out ? (1 - out).toFixed(3) : '';
      el.style.filter = out > 0 && out < 1 ? 'blur(' + (out * geo.fs * .24).toFixed(2) + 'px)' : '';
      el.style.translate = out ? '0 ' + (-out * geo.fs * .4).toFixed(1) + 'px' : '';
    });
    hcta.style.pointerEvents = out >= 1 ? 'none' : '';      // gone: nothing left to press there
  };
  // the line under the menu bar: it comes in faint as the camera is back, a sentence is in ink while the scroll is in
  // its part of the stretch where the film stands still (the first, then the longer second), and it goes as the next
  // moment comes. Scrolled back it all goes the way it came
  let midLit = -1;
  const midTrack = () => {
    const inn = seg(U, T.mid[0], T.mid[0] + .24), out = seg(U, T.mid[1] - .12, T.mid[1]), o = inn * (1 - out);
    mid.style.opacity = o.toFixed(3);
    mid.classList.toggle('is-on', o > 0);      // (the small line under it is a link: there to press only while it shows)
    mid.style.filter = o > 0 && o < 1 ? 'blur(' + ((1 - inn + out) * geo.fs * .2).toFixed(2) + 'px)' : '';
    mid.style.translate = '-50% calc(' + (geo.phone ? '0%' : '-50%') + ' + ' + ((1 - inn) * geo.fs * .1 - out * geo.fs * .12).toFixed(1) + 'px)';      // (its own place is the middle: -50% -50%; on a phone it hangs from its top, see fit)
    const k = M < .03 ? -1 : M < .3 ? 0 : M < .82 ? 1 : 2;      // (the long middle one gets the most of the stretch, the three words at the end the least)
    if (k !== midLit) { midLit = k; midParts.forEach((p, j) => p.classList.toggle('is-lit', j === k)); }
  };
  // where his face rests on the stage: the menu bar forms exactly there
  const restAt = () => {
    if (!restC) {
      hface.classList.add('is-up');
      const r = hface.getBoundingClientRect(), pr = pin.getBoundingClientRect();
      restC = { x: r.left + r.width / 2 - pr.left, y: r.top + r.height / 2 - pr.top, d: r.width };
    }
    return restC;
  };
  // the camera: where on the stage a point of Hoy sits, and how big. Up close, a face of the strip is as big as his
  // face in the hello and sits right on it; then the menu bar at its own size with a card under it; the same with
  // the whole channel; and closest, on the drops. It glides from one to the next with the scroll
  let requantT = 0;
  const requant = k => {
    const want = stepQ(k, Q, QMIN);
    clearTimeout(requantT);
    if (want === Q) return;
    // not while something of Hoy's is on its way: a transition's lengths are of the old size. (The never-ending
    // ones, a ring pulsing or the caret, have no lengths in them and do not hold it up.) It is tried again shortly,
    // for the scroll may have stopped by then. Back to its own size it does not wait at all (k is 0: the camera has
    // pulled back): from there on the card shows, which is never laid out bigger, and while the menu bar still were,
    // the card, the catcher and the drops would be drawn that many times too small
    if (k && hoy.getAnimations && hoy.getAnimations({ subtree: true }).some(a => a.playState === 'running' && !(window.CSSAnimation && a instanceof CSSAnimation))) { requantT = setTimeout(camera, 120); return; }
    hoy.classList.add('is-requant');      // (no transition takes the change of size for a move)
    hoy.style.setProperty('--q', want);
    Q = want;
    void hoy.offsetWidth;
    hoy.classList.remove('is-requant');
  };
  const camera = () => {
    const mix = (a, b, u) => ({ s: a.s * Math.pow(b.s / a.s, u), fx: lerp(a.fx, b.fx, u), fy: lerp(a.fy, b.fy, u), ax: lerp(a.ax, b.ax, u), ay: lerp(a.ay, b.ay, u) });
    const A = { s: geo.za / geo.z, fx: 0, fy: 0, ax: geo.cx, ay: geo.top };      // (the whole channel: on a phone a step back, see fit)
    const B = { s: geo.phone ? 1 : 1.3, fx: 0, fy: 92, ax: geo.cx, ay: geo.h * .42 };
    if (U < T.pull[1]) {
      // up close first; as the faces land and the Mac's items come in it eases back just far enough to hold them all
      // (his face stays where the hello had it only until the spots come out: then the camera lets it slide left,
      // as far as it takes for the whole row to sit in the middle)
      const r = U > T.off ? restAt() : null, M = r ? { s: r.d / (25 * geo.z), fx: lerp(openX('new'), 0, inout(seg(U, T.fan[0], T.fan[1]))), fy: 16, ax: r.x, ay: r.y } : B;
      const M2 = r ? { s: Math.min(M.s, Math.max(geo.w * .84 / (272 * geo.z), M.s * .55)), fx: 0, fy: 16, ax: r.x, ay: r.y } : B;
      cam = U < T.form + .08 ? M : U < T.bar[1] ? mix(M, M2, inout(seg(U, T.form + .08, T.bar[1]))) : U < T.pull[0] ? M2 : mix(M2, B, inout(seg(U, T.pull[0], T.pull[1])));
    } else if (U < T.free[0]) cam = pull.x <= 0 ? B : pull.x >= 1 ? A : mix(B, A, pull.x);
    else {
      // (the drops themselves sit in the middle of the page, under the time line and over the caption; his own face
      // beside them hangs out to the right. Drops and face centred together would be 20, which leaves the drops
      // visibly left of everything else)
      const C = { s: geo.zc / geo.z, fx: geo.phone ? 0 : 3, fy: 40 + thread.offsetTop + thread.offsetHeight - 8, ax: geo.cx, ay: geo.h * (geo.phone ? .72 : .7) };
      const hb = shot.offsetParent;
      cam = mix(A, C, inout(seg(U, T.free[0], T.free[1] + .12)));
      if (hb && U >= T.near[0] && U < T.back[1]) {
        // closest of all: the screen he shows fills the stage while it plays, then the camera goes back to the drops
        const wide = Math.min(geo.w * (geo.phone ? .92 : .6), geo.h * .56 * 1.6);
        const S = { s: wide / (242 * geo.z), fx: -172 + thread.offsetLeft + list.offsetLeft + hb.offsetLeft + shot.offsetLeft + shot.offsetWidth / 2, fy: 40 + thread.offsetTop + list.offsetTop + hb.offsetTop + shot.offsetTop + shot.offsetHeight / 2, ax: geo.cx, ay: geo.h * .46 };
        cam = U < T.near[1] ? mix(C, S, inout(seg(U, T.near[0], T.near[1]))) : U < T.back[0] ? S : mix(S, C, inout(seg(U, T.back[0], T.back[1])));
      }
    }
    // (Q: what the menu bar and the faces are laid out bigger by, in Safari up close. The camera scales by the
    // rest, and a point of theirs is Q of Hoy's pixels)
    // (only until the camera has pulled back: from then on the card is what shows, and it is not laid out bigger)
    if (SUPER) requant(U < T.pull[1] ? geo.z * cam.s : 0);
    hoy.style.transform = 'translate(' + cam.ax.toFixed(1) + 'px,' + cam.ay.toFixed(1) + 'px) scale(' + (geo.z * cam.s / Q).toFixed(4) + ') translate(' + (-cam.fx * Q).toFixed(1) + 'px,' + (-cam.fy * Q).toFixed(1) + 'px)';
  };
  const toScreen = (x, y) => ({ x: cam.ax + (x - cam.fx) * geo.z * cam.s, y: cam.ay + (y - cam.fy) * geo.z * cam.s });
  // the three who stay: each flies from where it floats to its spot beside him, on the curve of his own flight home
  // in the app (first up or down, then over), growing to a face of the strip as the camera has it
  // The three who take the spots fly to them as the strip's own faces. While one floats, before it sets off, it is
  // a face of the crowd; the moment it sets off, the crowd's is put away and the picture of its spot in the row is
  // out there in its place, same spot, same size, same turn, and the scroll brings that home. So all the way in it
  // is layered as the row is, under the face on its left and over the ones on its right, and nothing changes hands
  // when it lands. (If the crowd's face flew, above everything, and the strip's took over at the end, the layers
  // would jump there, and so would the last pixels, the crowd's face still bobbing.)
  // `calm`: its bob and sway stop as it sets off; where it then is, and how it is turned, is where the flight begins.
  // Scrolled back to there, the crowd's face is shown again and bobs on from where it stopped
  const turnOf = v => (!v || v === 'none' ? 0 : parseFloat(v) * (/deg/.test(v) ? Math.PI / 180 : /turn/.test(v) ? 2 * Math.PI : /grad/.test(v) ? Math.PI / 200 : 1));
  const calm = (m, on) => {
    if (!!m.from === on) return;
    const b = m.el.firstChild, s = b.firstChild;
    b.style.animationPlayState = s.style.animationPlayState = on ? 'paused' : '';
    m.el.style.visibility = on ? 'hidden' : '';
    if (!on) { m.from = null; return; }
    const r = s.firstChild.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    let x = r.left + r.width / 2 - pr.left, y = r.top + r.height / 2 - pr.top;
    if (Math.hypot(x - m.x, y - m.y) > 60) { x = m.x; y = m.y; }      // (the page was loaded here and it is still on its way up: its place will do)
    m.from = { x, y, r: turnOf(getComputedStyle(s).rotate) };
  };
  const landTrack = () => landers.forEach((m, i) => {
    const e0 = seg(U, T.form + T.gap * i, T.form + T.gap * i + T.land), pic = m.pic;
    m.face.classList.toggle('is-wait', e0 <= 0);
    m.face.classList.toggle('is-flying', e0 > 0 && e0 < 1);
    calm(m, e0 > 0);
    if (e0 <= 0 || e0 >= 1) {                          // not out yet, or home: the picture is simply its spot's
      if (pic.style.scale) { pic.style.translate = pic.style.scale = pic.style.rotate = ''; pic.style.removeProperty('--lift'); }
      return;
    }
    // where its spot is on the stage now (the spots may still be coming out, the camera is moving), and the way
    // there: first up or down, then over, as his own flight home is in the app
    const e = inout(e0), v = 1 - e, kc = geo.z * cam.s, a = m.from, t = toScreen(faceX(m.id) + fanOf(i), 16);
    const qx = a.x + (t.x - a.x) * .25, qy = a.y + (t.y - a.y) * .85;
    const x = v * v * a.x + 2 * v * e * qx + e * e * t.x, y = v * v * a.y + 2 * v * e * qy + e * e * t.y;
    pic.style.translate = ((x - t.x) / kc).toFixed(2) + 'px ' + ((y - t.y) / kc).toFixed(2) + 'px';
    pic.style.scale = (lerp(m.big * m.k, 25 * kc, 1 - Math.pow(1 - e, 1.7)) / (25 * kc)).toFixed(4);
    pic.style.rotate = ((1 - e) * a.r).toFixed(4) + 'rad';
    pic.style.setProperty('--lift', (1 - e).toFixed(3));
  });
  // the pointer: it comes to a face and holds it; later it carries the file up from below to the catcher and across
  // every face's column, and lets go on the last
  // where the file is over each face in turn (OVER), on the card: the faces' columns are 86 wide
  const HOPS = OVER.map((id, i) => [(idx(id) - 1.5) * 86, [178, 180, 179, 175, 179][i]]);
  // the three spots come out from behind his face as the page scrolls on: tucked behind it at first, they fan out to
  // their places together, each under the one on its left all the way, and fade in as they come. With the camera
  // letting his face slide left meanwhile, the row grows from its middle
  const SPOTS = LAND.map(id => faces[idx(id)]);
  let fanned = -1;
  const fanOf = i => -(1 - inout(seg(U, T.fan[0], T.fan[1]))) * (31 + 17 * i);      // how far spot i still is from its place: 17 a face, and the 14 they stand off the open one
  const fanTrack = () => {
    const e = inout(seg(U, T.fan[0], T.fan[1]));
    if (e === fanned) return;
    fanned = e;
    SPOTS.forEach((f, i) => {
      f.style.setProperty('--fx', fanOf(i).toFixed(2) + 'px');
      f.style.setProperty('--fo', Math.min(1, e * 1.8).toFixed(3));
    });
  };
  const flyPtr = $('.fly-ptr', fly);
  const tap = () => flyPtr.animate([{ scale: 1 }, { scale: .8, offset: .45 }, { scale: 1 }], { duration: 220, easing: OUT });
  const pressing = (on, quiet) => {
    fly.classList.toggle('is-press', on);
    if (!quiet) flyPtr.animate(on ? [{ scale: 1 }, { scale: .8, offset: .5 }, { scale: .88 }] : [{ scale: .88 }, { scale: 1.07, offset: .55 }, { scale: 1 }], { duration: on ? 150 : 220, easing: OUT });
  };
  const flyTrack = () => {
    const holding = U >= T.talk + .03 && U < T.bye - .02, filing = U >= T.fly[0] && U < T.drop, facing = U >= T.fpt[0] && U < T.fshut + .12;
    fly.classList.toggle('is-on', holding || filing || facing);
    fly.classList.toggle('is-hold', !filing);            // the picture shows only while it is being carried
    let p = null;
    if (holding) {
      const f = toScreen(faceX(HELD), 17), k = easeOut(seg(U, T.talk + .03, T.press));
      p = { x: lerp(f.x + geo.w * .05, f.x, k), y: lerp(f.y + geo.h * .14, f.y, k) };
    } else if (filing) {
      // under the label, on the card: one column for each face. From the right end to his own at the left, and one back
      const stop = HOPS.map(q => toScreen(q[0], q[1]));
      if (U < T.hop[0]) { const k = easeOut(seg(U, T.fly[0], T.hop[0])); p = { x: lerp(geo.cx + geo.w * .16, stop[0].x, k), y: lerp(geo.h + 80, stop[0].y, k) }; }
      else {
        let n = 0;
        while (n < T.hop.length - 2 && U >= T.hop[n + 1]) n++;
        const k = inout(seg(U, T.hop[n], T.hop[n + 1])), a = stop[n], b = stop[n + 1];
        p = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 6 };
      }
      // the dots lean toward it, wherever the camera is
      if (field && mode === 'catch') field.file(((p.x - cam.ax) / (geo.z * cam.s) + cam.fx + 172) * geo.kz, ((p.y - cam.ay) / (geo.z * cam.s) + cam.fy - 40) * geo.kz, true);
    }
    if (facing) {
      // the video button, wherever the camera has it, and the menu's first row, FaceTime with the one person, above it (that row is 85
      // above the button's middle and 46 to the right, in the card's own points)
      const r = fBtn.getBoundingClientRect(), o = pin.getBoundingClientRect(), sc = r.height / 28;
      const bx = r.left - o.left + r.width / 2, by = r.top - o.top + r.height / 2;
      if (U < T.fmove[0]) { const k = easeOut(seg(U, T.fpt[0], T.fpt[1])); p = { x: lerp(bx + geo.w * .14, bx, k), y: lerp(by + geo.h * .22, by, k) }; }
      else { const k = inout(seg(U, T.fmove[0], T.fmove[1])); p = { x: lerp(bx, bx + 46 * sc, k), y: lerp(by, by - 85 * sc, k) }; }
      // what is under the pointer takes a faint fill, as in the app: the button on the way in, and each row of the open
      // menu the pointer is over on the way up (it crosses "everyone" before it comes to the person)
      const under = el => { const q = el.getBoundingClientRect(); return p.x >= q.left - o.left && p.x <= q.right - o.left && p.y >= q.top - o.top && p.y <= q.bottom - o.top; };
      const open = fMenu.classList.contains('is-open');
      fBtn.classList.toggle('is-hover', !open && under(fBtn));
      fOne.classList.toggle('is-hover', open && under(fOne));
      fAll.classList.toggle('is-hover', open && under(fAll));
    } else { fBtn.classList.remove('is-hover'); fOne.classList.remove('is-hover'); fAll.classList.remove('is-hover'); }
    if (p) fly.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
  };
  // the take while it is said: bars come in at the right and move left, the clock runs, each word sharpens in
  const voice = j => clamp(.3 + .5 * Math.abs(Math.sin(j * .9)) + .3 * Math.sin(j * 2.3), .12, 1);
  const takeTrack = () => {
    if (!tbars.length) return;
    const u = seg(U, T.said[0], T.said[1]), n = tbars.length, shift = Math.round(u * n * 1.5);
    tbars.forEach((b, i) => { const j = i + shift - n; b.style.height = (j < 0 ? 2 : Math.max(2, 20 * voice(j))).toFixed(1) + 'px'; });
    twords.forEach((w, i) => w.classList.toggle('is-said', u > (i + .4) / (twords.length + .8)));
    roll(tkTime, '0:0' + Math.min(5, Math.floor(u * 5.4)));
  };
  // the note under the picture: typed into the field as the page scrolls, the caret after its last letter and Drop
  // lit from the first; Return drops it (apply), and the field is empty again
  let typed = -1;
  const noteTrack = () => {
    const on = U >= T.drop && U < T.out[1], n = on && U < T.send ? Math.round(seg(U, T.type[0], T.type[1]) * NOTE.length) : 0;
    comp.classList.toggle('is-focus', on);               // the card takes the keyboard: the caret is in the field
    if (n === typed) return;
    typed = n;
    noteEl.textContent = NOTE.slice(0, n);
    comp.classList.toggle('is-typed', n > 0);
    comp.classList.toggle('is-ready', n > 0);
    comp.classList.toggle('is-typing', n > 0 && n < NOTE.length);
  };
  // the screen he shows, played by the scroll (it came already dropped): the pointer comes in over the Mail (clear
  // of the take's time chip), goes to the note's title, along its marked words, and over to Messages; his face
  // floats along a little behind it; the picture is pushed in about the pointer and eased back at the end. Its chip
  // reads play and the take's length while it rests, pause and the time running while it plays. Places are
  // fractions of the take's picture
  const WAY = [[0, .2, .7], [.3, .5, .315], [.58, .55, .665], [.7, .6, .668], [1, .9, .3]];
  const along = u => {
    let i = 0;
    while (i < WAY.length - 2 && u > WAY[i + 1][0]) i++;
    const a = WAY[i], b = WAY[i + 1], k = inout(seg(u, a[0], b[0]));
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  };
  const screenTrack = () => {
    if (!shot.offsetParent) return;                    // not dropped yet
    const u = seg(U, T.play[0], T.play[1]), p = along(u), m = along(Math.max(0, u - .05));
    shot.style.setProperty('--ox', (p[0] * 100).toFixed(2) + '%');
    shot.style.setProperty('--oy', (p[1] * 100).toFixed(2) + '%');
    // his face keeps below and to the right of the pointer, clear of what it points at
    shot.style.setProperty('--mx', (clamp(m[0] + .13, .1, .9) * 100).toFixed(2) + '%');
    shot.style.setProperty('--my', (clamp(m[1] + .21, .14, .86) * 100).toFixed(2) + '%');
    shot.style.setProperty('--sk', (1 + .3 * smooth(seg(u, .04, .34)) - .08 * smooth(seg(u, .78, 1))).toFixed(4));
    if (SUPER) {      // (Safari: what is in the screen is laid out as big as the camera shows it)
      const want = stepQ(geo.z * cam.s, QSC, 1.12);
      if (want !== QSC) { QSC = want; shot.style.setProperty('--qs', want); shotQ.classList.toggle('is-q', want !== 1); }
    }
    const playing = U >= T.play[0] && U < T.play[1];
    shot.classList.toggle('is-run', playing);
    roll(shotTime, playing ? '0:0' + Math.min(8, Math.floor(u * 8.4)) : '0:08');
  };
  const barPics = $$('.hf-pic, .hh-face', hoy);      // (the frames, not the pictures: a waiting spot's picture is hidden by its own opacity)
  let wasShown = false;
  const fades = () => {
    const end = smooth(seg(U, T.out[0], T.out[1]));
    pin.style.setProperty('--gone', end.toFixed(3));
    // (the fade under the bar makes way while the screen fills the stage)
    pin.style.setProperty('--near', (smooth(seg(U, T.near[0], T.near[1])) * (1 - smooth(seg(U, T.back[0], T.back[1])))).toFixed(3));
    mb.style.setProperty('--mb', seg(U, T.bar[0], T.bar[1]).toFixed(3));
    const free = smooth(seg(U, T.free[0], T.free[1])), shown = U >= T.form && end < 1 && free < 1;
    pin.style.setProperty('--free', free.toFixed(3));
    // the faces of the menu bar and the card's own, back in view after being hidden: Safari may have let go of their
    // pictures meanwhile and, under Hoy's camera, not draw them again (they stay blank scrolling back fast). They
    // are decoded before drawing (index.html), and nudged to paint as they come back
    if (shown && !wasShown) barPics.forEach(i => { i.style.opacity = '.999'; requestAnimationFrame(() => { i.style.opacity = ''; }); });
    wasShown = shown;
    hoy.style.opacity = end ? (1 - end).toFixed(3) : '';
    hoy.style.visibility = end >= 1 ? 'hidden' : '';
  };
  // Finder: back and forward come up with the scroll, out of nothing, and the folders under them one by one, his
  // own first and the next before the last has settled; the pointer comes over to the folder that gets opened; and
  // all of it goes together, a little upward
  const DIR = .22;                                   // how much scroll one folder takes to come up
  // his screen as a file: named as the app names a recording in Finder, by kind and time, in macOS's screenshot
  // style. Its time is the one its drop came at in the film (or now, when the page was opened here). Stamped once.
  // (The date and the time each stay in one piece when the name wraps)
  const stampFiles = () => {
    const two = v => ('0' + v).slice(-2), at = /^(\d\d):(\d\d)$/.exec(stamps.shot.textContent.trim()), t = new Date();
    if (at) t.setHours(+at[1], +at[2]);
    $$('.fw-rec', finder).forEach((el, k) => {
      const n = new Date(t - k * 73000);
      el.innerHTML = el.dataset.kind + ' <i>' + n.getFullYear() + '-' + two(n.getMonth() + 1) + '-' + two(n.getDate()) + '</i> at <i>' + two(n.getHours()) + '.' + two(n.getMinutes()) + '.' + two(n.getSeconds()) + '.' + el.dataset.ext + '</i>';
    });
  };
  let stamped = false;
  const finderTrack = () => {
    const up = smooth(seg(U, T.win[0], T.win[1])), out = smooth(seg(U, T.shut[0], T.shut[1])), on = up > 0 && out < 1;
    finder.classList.toggle('is-on', on);
    if (on && !stamped) { stamped = true; stampFiles(); }
    if (!on) return;
    finder.style.setProperty('--fwo', (up * (1 - out)).toFixed(3));
    finder.style.setProperty('--fwy', ((1 - up) * 56 - out * 30).toFixed(1) + 'px');
    const step = (T.dirs[1] - T.dirs[0] - DIR) / (dirs.length - 1);
    dirs.forEach((li, i) => {
      const p = smooth(seg(U, T.dirs[0] + i * step, T.dirs[0] + i * step + DIR));
      li.style.setProperty('--p', p.toFixed(3));
      li.style.setProperty('--y', ((1 - p) * 26).toFixed(1) + 'px');
    });
    // the pointer: from under the row's right end over to the folder, a little below its middle (measured on
    // screen: none of this is scaled, so its points are the screen's)
    const e = inout(seg(U, T.point[0], T.point[1])), wr = finder.getBoundingClientRect(), ir = $('.fw-ico', goalDir).getBoundingClientRect();
    const tx = ir.left - wr.left + ir.width * .62, ty = ir.top - wr.top + ir.height * .6;
    fptr.style.setProperty('--px', lerp(finder.offsetWidth * .88, tx, e).toFixed(1) + 'px');
    fptr.style.setProperty('--py', lerp(finder.offsetHeight + 90, ty, e).toFixed(1) + 'px');
    fptr.style.setProperty('--po', seg(U, T.point[0], T.point[0] + .05).toFixed(3));
  };
  let lastU = 0;
  const paint = () => {
    apply(stateAt(U), U >= lastU);
    lastU = U;
    helloTrack(); midTrack(); fanTrack(); riseTrack(); camera(); landTrack(); flyTrack(); takeTrack(); noteTrack(); screenTrack(); fades(); finderTrack();
  };

  /* the ending's faces: the app's Pro burst ----------------------------- */
  // they shoot up from behind the bottom edge like a fountain and fall back out of it; nearer is bigger, faster and
  // higher. With them, hello on glass in a few languages, and last, bigger, up the middle: Hoy!
  const HELLOS = ['Ahoj', 'Hola', 'Hej', 'Ciao', 'Salut', 'Hallo', 'Olá', 'Aloha', 'Hei', 'Cześć', 'Hello', 'こんにちは'];
  let bursting = false;
  const burst = () => {
    if (bursting || frozen != null) return;
    bursting = true;
    const w = geo.w, h = geo.h, base = crowdBase(), G = 1490, bodies = [];
    const toss = (el, depth, o) => {
      const persp = .6 + .65 * depth, rise = Math.sqrt(2 * G * h * o.height) * persp, bw = el.offsetWidth, bh = el.offsetHeight;
      el.style.zIndex = Math.round(depth * 100) + (o.note ? 100 : 0);
      el.style.opacity = 0;
      bodies.push({ el, persp, w: bw, h: bh, reach: bw / 2, x: w / 2 + o.offset * w * .12 * persp, y: h + o.below * bh, vx: rise * (o.offset * .7 + (o.fan || 0)), vy: -rise, a: o.angle, spin: o.spin, delay: o.delay });
    };
    const n = Math.round(clamp(capacity() * .55, 18, 64));
    for (let i = 0; i < n; i++) {
      const depth = Math.random(), dia = base * (.6 + .65 * depth) * 1.1, el = make('i', 'bf'), soft = softness(depth);
      el.style.width = el.style.height = dia.toFixed(1) + 'px';
      if (soft) el.style.filter = 'blur(' + (dia * soft / 146).toFixed(2) + 'px)';
      portrait(el, i, dia);
      burstEl.appendChild(el);
      toss(el, depth, { below: 1, offset: rnd(-1, 1), fan: rnd(-.08, .08), height: rnd(.5, .75), angle: rnd(-.5, .5), spin: rnd(-1.2, 1.2), delay: .9 * Math.pow(Math.random(), 1.6) });
    }
    const said = HELLOS.slice().sort(() => Math.random() - .5).slice(0, clamp(Math.round(n / 7), 5, 9)).concat('Hoy!');
    const spread = Math.min(.6, .45 * w / h);
    said.forEach((text, i) => {
      const you = i === said.length - 1, depth = you ? .8 : rnd(.5, .78), calm = you ? .4 : 1, el = make('span', 'bn', text);
      el.style.fontSize = (base * .36 * (.6 + .65 * depth) * (you ? 1.3 : 1)).toFixed(1) + 'px';
      burstEl.appendChild(el);
      toss(el, depth, { note: true, below: 1.5, offset: you ? 0 : ((i + rnd(.25, .75)) / said.length * 2 - 1) * spread, height: you ? .62 : .48 + Math.random() * .34, angle: rnd(-.12, .12) * calm, spin: rnd(-.35, .35) * calm, delay: you ? 1.15 : .1 + (i + rnd(0, .6)) / said.length * .95 });
    });
    let t0 = 0, last = 0;
    const step = now => {
      if (!t0) t0 = last = now;
      const dt = Math.min((now - last) / 1000, 1 / 30), t = (now - t0) / 1000, keep = 1 / (1 + .1 * dt);
      last = now;
      let alive = 0;
      for (const b of bodies) {
        if (b.done) continue;
        alive++;
        if (t < b.delay) continue;
        if (!b.up) { b.up = true; b.el.style.opacity = 1; }
        b.vy = (b.vy + G * b.persp * dt) * keep; b.vx *= keep;
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.spin *= keep; b.a += b.spin * dt;
        const x = clamp(b.x, b.reach, w - b.reach);
        if (x !== b.x) { b.x = x; b.vx *= -.35; b.spin *= -.6; }                           // off the screen's sides
        if (b.vy > 0 && b.y > h + Math.max(b.w, b.h)) { b.done = true; b.el.remove(); continue; }
        b.el.style.transform = 'translate(' + (b.x - b.w / 2).toFixed(1) + 'px,' + (b.y - b.h / 2).toFixed(1) + 'px) rotate(' + b.a.toFixed(3) + 'rad)';
      }
      if (alive) requestAnimationFrame(step); else { bursting = false; burstEl.textContent = ''; }
    };
    requestAnimationFrame(step);
  };
  $$('.btn', fin).forEach(b => b.addEventListener('click', burst));

  /* the scroll: the page's position, followed with a little give so a wheel's steps glide --------------------- */
  let raf = 0, lastT = 0;
  // At H0 the film stands still for HOLD screens of scroll while the line under the menu bar is said, a sentence a turn
  // of the scroll, as the Pro statement is: the scroll is UR (what the page has gone), and U, the film's moment, is
  // UR with that stretch taken out; M (0 to 1) is how far through the stretch. So the words never wait on a clock
  // and a fast scroll cannot get past them unsaid
  const H0 = 1.96, HOLD = 1;
  const unhold = r => r <= H0 ? r : r < H0 + HOLD ? H0 : r - HOLD;
  let UR = 0, M = 0;
  const setRaw = r => { UR = r; U = unhold(r); M = clamp((r - H0) / HOLD, 0, 1); };
  const readRaw = () => clamp(-film.getBoundingClientRect().top / (geo.h || 1), 0, T.end + HOLD);
  const frame = now => {
    raf = 0;
    const goal = frozen != null ? (frozen <= H0 ? frozen : frozen + HOLD) : readRaw(), dt = Math.min(64, now - (lastT || now));
    lastT = now;
    setRaw(frozen != null || Math.abs(goal - UR) < .0008 ? goal : UR + (goal - UR) * (1 - Math.exp(-dt / 105)));
    pull.goal = U >= T.drop ? 1 : 0;
    if (frozen != null) pull.x = pull.goal; else pullStep(dt / 1000);
    paint();
    if (fold) fold(now);
    if (UR !== goal || pull.x !== pull.goal || fold) raf = requestAnimationFrame(frame); else lastT = 0;
  };
  const kick = () => { raf = raf || requestAnimationFrame(frame); };

  /* the phone under the Pro line ------------------------------------------ */
  // (iPhone and iPad are next.) It shows the app's home, the list, and opens nothing. Its rows are this visit's
  // people (the film's three and three more of the pool; his own channel is not in it) and its clock is the real time. Two faces pulse,
  // as active people's do. Its section is tall and its stage sticks, like the film's: with the scroll the phone
  // comes closer at its top, and then a drop arrives from each of those two: an unread tile comes in at the front
  // of that row's strip and pushes the rest along (the strip's own spring, DropStrip.arrival), the row goes to the
  // top, as in the app, and the phone buzzes. Scrolled back, all of it is taken back
  const phone = $('#phone');
  if (phone) {
    const rowsEl = $('.ph-rows', phone), rowOf = k => $('.ph-row[data-who="' + k + '"]', phone);
    const rest = POOL.filter(p => cast.indexOf(p) < 0), pic = p => 'assets/img/people/' + p[0].toLowerCase() + '.jpg';
    const who = { goal: CH[GOAL], held: CH[HELD], third: CH[LAND.find(id => id !== GOAL && id !== HELD)] };
    rest.slice(0, 2).forEach((p, i) => { who['x' + (i + 1)] = { name: p[0], face: pic(p) }; });
    // and one of the rows is a group: three more of the pool in its face, the newest sender the biggest, and that
    // name before the newest drop's words
    const crew = rest.slice(2, 5), groupRow = rowOf('group');
    $$('.ph-pic img', groupRow).forEach((im, i) => { im.src = pic(crew[i]); });
    $('.ph-tile b', groupRow).textContent = crew[0][0] + ':';
    for (const k in who) { const r = rowOf(k); $('img', r).src = who[k].face; $('.ph-name b', r).textContent = who[k].name; }
    // (its pictures are small and are fetched now, not as it scrolls in: left lazy, a fast scroll shows grey faces)
    $$('img', phone).forEach(i => { i.loading = 'eager'; });
    const pclock = $('.ph-clock', phone), ptick = () => { const n = new Date(); pclock.textContent = n.getHours() + ':' + ('0' + n.getMinutes()).slice(-2); setTimeout(ptick, 60040 - Date.now() % 60000); };
    ptick();
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => phone.classList.toggle('is-seen', e.isIntersecting))).observe(phone);
    // the drops that arrive: a picture from the one he talked to, then a few words from another
    const POP = spring(.45, .8);
    const DUE = [
      { at: .58, row: rowOf('held'), tile: '<i class="ph-thumb is-lit"><img src="assets/img/phone/w1.jpg" width="150" height="100" alt=""></i>' },
      { at: .74, row: rowOf('x1'), tile: '<span class="ph-tile is-lit">Can\u2019t wait!</span>' },
    ];
    // rows change places the way a list does: each from where it stood
    const reorder = order => {
      const was = new Map([...rowsEl.children].map(r => [r, r.offsetTop]));
      order.forEach(r => rowsEl.appendChild(r));
      [...rowsEl.children].forEach(r => { const dy = was.get(r) - r.offsetTop; if (dy) r.animate([{ translate: '0 ' + dy + 'px' }, { translate: '0 0' }], { duration: POP.ms, easing: POP.ease }); });
    };
    let came = 0;
    // the phone buzzes as a drop arrives, the way one does on a table: not half a second of quick shakes, 15 a
    // second, a few points either way with a touch of turn, dying away. (At 1.3 points and 30 a second it cannot
    // be seen at all)
    const buzz = () => {
      const kf = [], n = 28;
      for (let i = 0; i <= n; i++) { const a = i === n ? 0 : 3.6 * Math.sin(i * Math.PI / 2) * Math.pow(1 - i / n, 1.3); kf.push({ translate: a.toFixed(2) + 'px 0', rotate: (a * .13).toFixed(3) + 'deg' }); }
      phone.animate(kf, { duration: n * 1000 / 60, easing: 'linear' });
    };
    const arrive = d => {
      const strip = $('.ph-strip', d.row), when = $('.ph-name span', d.row);
      d.order = [...rowsEl.children];
      d.when = when.textContent;
      strip.insertAdjacentHTML('afterbegin', d.tile);
      d.el = strip.firstElementChild;
      const w = d.el.offsetWidth + 5;
      d.el.animate([{ marginRight: -w + 'px', opacity: 0, scale: .6 }, { marginRight: '0px', opacity: 1, scale: 1 }], { duration: POP.ms, easing: POP.ease });
      when.textContent = 'now';
      buzz();
      reorder([d.row].concat(d.order.filter(r => r !== d.row)));      // (to the top, as in the app. His own channel is not in this list)
    };
    const leave = d => {
      const el = d.el, w = el.offsetWidth + 5;
      el.animate([{ marginRight: '0px', opacity: 1, scale: 1 }, { marginRight: -w + 'px', opacity: 0, scale: .6 }], { duration: 260, easing: OUT, fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
      $('.ph-name span', d.row).textContent = d.when;
      reorder(d.order);
    };
    // how far the page has scrolled through the section while its stage sticks, 0 to 1. The phone comes closer over
    // the first half (following the scroll with the film's little give), then the drops arrive
    const sect = $('#ios'), NEAR = [.1, .48];
    const through = () => { const r = sect.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1); };
    let praf = 0, pz = 0, pT = 0;
    const pframe = now => {
      praf = 0;
      const t = through(), goal = smooth(seg(t, NEAR[0], NEAR[1])), dt = Math.min(64, now - (pT || now));
      pT = now;
      pz = Math.abs(goal - pz) < .001 ? goal : pz + (goal - pz) * (1 - Math.exp(-dt / 105));
      phone.style.setProperty('--pz', (1 + pz * ((innerWidth <= 860 ? 1.18 : 1.42) - 1)).toFixed(4));
      const want = DUE.filter(d => t >= d.at).length;
      while (came < want) arrive(DUE[came++]);
      while (came > want) leave(DUE[--came]);
      if (pz !== goal) praf = requestAnimationFrame(pframe); else pT = 0;
    };
    const pkick = () => { praf = praf || requestAnimationFrame(pframe); };
    addEventListener('scroll', pkick, { passive: true });
    addEventListener('resize', pkick);
    pkick();
  }

  /* start ------------------------------------------------------------- */
  fit();
  buildCrowd();
  tick();
  setRaw(frozen != null ? (frozen <= H0 ? frozen : frozen + HOLD) : readRaw());
  pull.x = pull.goal = U >= T.drop ? 1 : 0;
  if (frozen != null || U > .02) intro = 2;          // already on its way: nothing waits for the clock
  // three beats, evenly apart: his face comes up (.5s), the first line is said (1.35s), the second waits faintly
  // with the button under it (2.2s)
  else {
    [[1350, 1], [2200, 2]].forEach(([ms, n]) => setTimeout(() => { if (intro < n) { intro = n; paint(); } }, ms));
    // the first line turns through its lines while the page stands still, each for 3.4s (some .75s of that is its words
    // coming in), the first counted from when it is said so it stays no longer than the rest; a page that moves keeps
    // the one it has, and goes on from it when it is back at the top. The line that has gone waits below again once
    // its words have left: with two lines it is the next to come, and would come back down from where it went
    setTimeout(() => setInterval(() => {
      if (U > .02 || d.hidden) return;
      was = head; head = (head + 1) % heads.length; paint();
      setTimeout(() => { was = -1; paint(); }, 600);
    }, 3400), 1350);
  }
  paint();
  // pictures of the later scenes load once the hello is up, not before it
  // They are decoded right away, and nudged to repaint once they are: Safari decodes a picture it has not shown yet
  // in the background and then repaints where the picture sits on the page, but Hoy is drawn far from where the
  // camera shows it, so a picture first shown there (the screen he shows) would stay a blank tile
  const later = () => {
    $$('source[data-srcset]', pin).forEach(s => { s.srcset = s.dataset.srcset; s.removeAttribute('data-srcset'); });
    $$('img[data-src]', pin).forEach(i => {
      i.src = i.dataset.src; i.removeAttribute('data-src');
      const shown = () => { i.style.opacity = '.999'; requestAnimationFrame(() => { i.style.opacity = ''; }); };
      if (i.decode) i.decode().then(shown, shown); else i.addEventListener('load', shown);
    });
  };
  if ('requestIdleCallback' in window) requestIdleCallback(later, { timeout: 2500 }); else setTimeout(later, 1200);
  addEventListener('scroll', kick, { passive: true });
  // A jump from the bar to a section below (Hoy Pro): the page does not scroll there through the whole film. It
  // fades out, is put there, the film is set to where that is in one step (nothing on the way is performed), and it
  // fades in. Without scripts the link is a plain one and the browser jumps
  // (the statement that says itself in turns opens with none of them said, only its two names in ink, for LEAD of
  // a turn's length)
  const LEAD = .4;
  const putAt = el => {
    // (a section that says itself in turns is entered at the sentence marked for it: Buy Pro lands on Pro's first
    // sentence, not on the free one said before it. The section sticks, so that is only a way into it)
    const box = el.getBoundingClientRect(), enter = $('.st[data-enter]', el), turns = enter ? $$('.st', el) : [];
    const into = enter ? Math.ceil((turns.indexOf(enter) + LEAD) / (turns.length + LEAD) * Math.max(0, box.height - innerHeight)) + 2 : 0;
    scrollTo(0, Math.round(box.top + scrollY) + into);
    setRaw(readRaw()); lastU = U;
    pull.goal = U >= T.drop ? 1 : 0; pull.x = pull.goal; pull.v = 0;
    prev = null;
    paint();
    const h = $('h2', el);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }      // (the keyboard and a screen reader go with it)
  };
  const jumpTo = el => {
    root.classList.add('is-jumping', 'is-arriving');
    // (the bar's buttons come in where the link that was pressed stood: for a moment the bar takes no click, or
    // the second press of a double click would land on Download)
    setTimeout(() => root.classList.remove('is-arriving'), 800);
    setTimeout(() => { putAt(el); setTimeout(() => root.classList.remove('is-jumping'), 60); }, 170);
  };
  $$('.controls a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    jumpTo(el);
  }));
  // The other pages' bars have the same link, as /#pricing: arriving by it lands where the jump does, with nothing
  // to fade (the browser puts the page at the section's top by itself, now or once everything has loaded: so both.
  // The second waits a turn after load: Safari's own jump to the section comes right behind that event and would
  // undo a placing made inside it)
  const came = location.hash.length > 1 && d.getElementById(location.hash.slice(1));
  if (came && $('.st[data-enter]', came)) { putAt(came); addEventListener('load', () => setTimeout(() => putAt(came)), { once: true }); }
  let builtFor = geo.w * geo.h, resizeT = 0;
  addEventListener('resize', () => {
    fit(); prev = null; paint();
    // a crowd laid out for a very different screen is laid out again, while it is still up
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { const now = geo.w * geo.h; if (U < T.off && Math.abs(now - builtFor) / builtFor > .15) { builtFor = now; buildCrowd(); paint(); } }, 250);
  }, { passive: true });
  /* the Pro statement: one sentence said at a time, while its section sticks -------------------------------- */
  // The sentence being said is in ink and the rest wait quietly. Which one: how far the page has scrolled
  // through the section, which is 2.8 screens tall and sticks (hoy.css), cut into as many parts as there are
  // sentences after a short opening with none (LEAD): the first is said soon after the section sticks, the last as
  // it lets go. (Unpinned, with the scroll picking the sentence over half a screen, they flash past; said by a
  // clock, two seconds each, they stall on the second in Safari. So the section sticks in view until all are said.)
  // Each sentence is split into words here so they can turn one after the other; a <br> stays where it is
  {
    const say = $('.steps'), parts = say ? $$('.st', say) : [];
    if (parts.length) {
      parts.forEach(splitWords);
      const sect = say.closest('section'), stage = say.parentNode;
      let lit = -1, sraf = 0;
      const sframe = () => {
        sraf = 0;
        const r = sect.getBoundingClientRect(), through = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
        const at = through * (parts.length + LEAD) - LEAD, i = at < 0 ? -1 : Math.min(parts.length - 1, Math.floor(at));
        if (i !== lit) { lit = i; parts.forEach((p, k) => p.classList.toggle('is-lit', k === i)); }
        // (and while it sticks the stage drifts up, an eighth of the screen from the first turn to the last, so
        // the page is seen to go on)
        stage.style.setProperty('--drift', ((.5 - through) * innerHeight * .125).toFixed(1) + 'px');
      };
      const skick = () => { sraf = sraf || requestAnimationFrame(sframe); };
      addEventListener('scroll', skick, { passive: true });
      addEventListener('resize', skick);
      sframe();
    }
  }
  d.body.classList.add('hoy-ready');
})();
