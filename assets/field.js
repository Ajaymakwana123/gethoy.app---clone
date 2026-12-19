
(() => {
  'use strict';

  const VERT = 'attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }';

  const FRAG = `
precision highp float;
uniform vec2 px, size;
uniform vec3 file;
uniform vec4 label, clock, ink;

// Signed distance from p to a box of half size extent and corner r, centred on the origin.
float roundedBox(vec2 p, vec2 extent, float r) {
  vec2 q = abs(p) - extent + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// A soft ring width wide at front, for a dot d from its centre.
float ring(float d, float front, float width) {
  float x = (d - front) / width;
  return exp(-x * x);
}

void main() {
  // A fine grille: tiny dots at rest, which swell a little and darken where something is happening.
  const float pitch = 11.0;
  const float restRadius = 0.6;
  const float swell = 1.4;
  const float restInk = 0.26;
  const float fullInk = 0.68;

  // This pixel in points, from the top left.
  vec2 position = vec2(gl_FragCoord.x, px.y - gl_FragCoord.y) * size / px;

  // The dot this pixel belongs to, on a grid centred in the field.
  vec2 cells = floor(size / pitch);
  vec2 inset = (size - cells * pitch) * 0.5;
  vec2 index = floor((position - inset) / pitch);
  if (any(lessThan(index, vec2(0.0))) || any(greaterThanEqual(index, cells))) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec2 spot = inset + (index + 0.5) * pitch;

  // Filling in, a wave out from where it appeared.
  float reach = clock.x * 900.0;
  float fromStart = distance(spot, clock.zw);
  float shown = clamp((reach - fromStart) / 90.0, 0.0, 1.0);
  if (shown <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float arrival = 0.6 * ring(fromStart, reach - 40.0, 30.0) * clamp(1.0 - clock.x * 1.6, 0.0, 1.0);

  // The file: nearby dots swell, darken and lean in.
  float toFile = distance(spot, file.xy);
  float lens = file.z * exp(-toFile * toFile / 3200.0);
  spot += (file.xy - spot) * 0.07 * lens;

  // Waiting: a soft ping from the top every two seconds.
  float t = mod(clock.x, 2.0);
  float ping = clock.y * 0.45 * ring(distance(spot, vec2(size.x * 0.5, -16.0)), t * 190.0, 20.0) * (1.0 - t * 0.5);

  float lift = clamp(lens + ping + arrival, 0.0, 1.0);
  float radius = (restRadius + swell * lift) * shown;
  float alpha = mix(restInk, fullInk, lift);

  // Clear of the label, and fading out toward the edges.
  alpha *= smoothstep(0.0, 9.0, roundedBox(spot - label.xy, label.zw + 8.0, 8.0));
  alpha *= smoothstep(0.0, 22.0, -roundedBox(spot - size * 0.5, size * 0.5, 40.0));

  float coverage = clamp((radius - distance(position, spot)) * 2.0 + 0.5, 0.0, 1.0);
  gl_FragColor = ink * (alpha * coverage);
}`;

  const saturate = x => Math.min(Math.max(x, 0), 1);
  const smoothstep = (a, b, x) => { const t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ring = (d, front, width) => Math.exp(-(((d - front) / width) ** 2));
  const roundedBox = (px, py, ex, ey, r) => {
    const qx = Math.abs(px) - ex + r, qy = Math.abs(py) - ey + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };

  function dots({ size, file, label, clock }, each) {
    const pitch = 11, restRadius = 0.6, swell = 1.4, restInk = 0.26, fullInk = 0.68;
    const cols = Math.floor(size[0] / pitch), rows = Math.floor(size[1] / pitch);
    const insetX = (size[0] - cols * pitch) * 0.5, insetY = (size[1] - rows * pitch) * 0.5;
    const reach = clock[0] * 900, t = clock[0] % 2;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        let x = insetX + (i + 0.5) * pitch, y = insetY + (j + 0.5) * pitch;

        const fromStart = Math.hypot(x - clock[2], y - clock[3]);
        const shown = saturate((reach - fromStart) / 90);
        if (shown <= 0) continue;
        const arrival = 0.6 * ring(fromStart, reach - 40, 30) * saturate(1 - clock[0] * 1.6);

        const toFile = Math.hypot(x - file[0], y - file[1]);
        const lens = file[2] * Math.exp(-toFile * toFile / 3200);
        x += (file[0] - x) * 0.07 * lens;
        y += (file[1] - y) * 0.07 * lens;

        const ping = clock[1] * 0.45 * ring(Math.hypot(x - size[0] * 0.5, y + 16), t * 190, 20) * (1 - t * 0.5);

        const lift = saturate(lens + ping + arrival);
        const radius = (restRadius + swell * lift) * shown;
        let alpha = restInk + (fullInk - restInk) * lift;
        alpha *= smoothstep(0, 9, roundedBox(x - label[0], y - label[1], label[2] + 8, label[3] + 8, 8));
        alpha *= smoothstep(0, 22, -roundedBox(x - size[0] * 0.5, y - size[1] * 0.5, size[0] * 0.5, size[1] * 0.5, 40));
        if (alpha > 0) each(x, y, radius, alpha);
      }
    }
  }

  /* On the GPU. Null when the canvas gets no WebGL; then it can still take a 2D context. */
  const NAMES = ['px', 'size', 'file', 'label', 'clock', 'ink'];

  function link(gl) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      // Neither is there while the context is lost.
      if (!program || !shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
  }

  const context = canvas => {
    try {
      return canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    } catch (e) {
      return null;
    }
  };

  let able;
  function capable() {
    if (able === undefined) {
      try {
        const gl = context(document.createElement('canvas'));
        able = !!gl && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0 && !!link(gl);
        const lose = gl && gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (e) {
        able = false;
      }
    }
    return able;
  }

  function onGPU(canvas) {
    const gl = context(canvas);
    if (!gl) return null;
    let program = null, corners = null, at = null;

    // Everything the context holds; again after a lost context comes back.
    const ready = () => {
      at = null;
      program = link(gl);
      if (!program) return;
      gl.useProgram(program);
      // One triangle over the whole canvas.
      corners = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const corner = gl.getAttribLocation(program, 'corner');
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      // Premultiplied colour over a clear canvas.
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      at = {};
      for (const name of NAMES) at[name] = gl.getUniformLocation(program, name);
    };
    ready();

    return {
      ready,
      lost: () => gl.isContextLost(),
      paint(u, ink) {
        if (!at || gl.isContextLost()) return;
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(at.px, w, h);
        gl.uniform2fv(at.size, u.size);
        gl.uniform3fv(at.file, u.file);
        gl.uniform4fv(at.label, u.label);
        gl.uniform4fv(at.clock, u.clock);
        // Premultiplied, as the app's is.
        gl.uniform4f(at.ink, ink[0] * ink[3], ink[1] * ink[3], ink[2] * ink[3], ink[3]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      free() {
        if (gl.isContextLost()) return;
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.deleteBuffer(corners);
        gl.deleteProgram(program);
        at = null;
      },
    };
  }

  /* Without it: the same dots a pixel at a time on a 2D canvas, each with the shader's own soft edge. */
  function onCPU(canvas) {
    const c = canvas.getContext('2d');
    let image = null;
    return c && {
      ready() { },
      lost: () => false,
      paint(u, ink) {
        const w = canvas.width, h = canvas.height, sx = w / u.size[0], sy = h / u.size[1];
        if (!image || image.width !== w || image.height !== h) image = c.createImageData(w, h);
        else image.data.fill(0);
        const data = image.data, [r, g, b, a] = ink.map(v => v * 255);
        dots(u, (x, y, radius, alpha) => {
          // The pixels it can touch: its radius and the quarter point its edge runs past it. A dot never leaves its cell.
          const far = radius + 0.25;
          const x0 = Math.max(Math.floor((x - far) * sx), 0), x1 = Math.min(Math.ceil((x + far) * sx), w);
          const y0 = Math.max(Math.floor((y - far) * sy), 0), y1 = Math.min(Math.ceil((y + far) * sy), h);
          for (let py = y0; py < y1; py++) {
            for (let px = x0; px < x1; px++) {
              const coverage = saturate((radius - Math.hypot((px + 0.5) / sx - x, (py + 0.5) / sy - y)) * 2 + 0.5);
              if (coverage <= 0) continue;
              const i = (py * w + px) * 4;
              data[i] = r;
              data[i + 1] = g;
              data[i + 2] = b;
              data[i + 3] = a * alpha * coverage;
            }
          }
        });
        c.putImageData(image, 0, 0);
      },
      free() { c.clearRect(0, 0, canvas.width, canvas.height); },
    };
  }

  function inkOf(canvas) {
    const css = getComputedStyle(canvas).color;
    const kind = /^(rgba?\(|color\(srgb )/.exec(css);
    const n = (css.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
    if (kind && n.length >= 3) {
      const full = kind[1][0] === 'r' ? 255 : 1;
      return [n[0] / full, n[1] / full, n[2] / full, n.length > 3 ? n[3] : 1];
    }
    // Any other notation: let a 2D canvas work it out.
    try {
      const c = document.createElement('canvas').getContext('2d');
      c.canvas.width = c.canvas.height = 1;
      c.fillStyle = css;
      c.fillRect(0, 0, 1, 1);
      return [...c.getImageData(0, 0, 1, 1).data].map(v => v / 255);
    } catch (e) {
      return [0, 0, 0, 1];
    }
  }

  function smooth() {
    const w = 2 * Math.PI / 0.3;
    let to = 0, off = 0, speed = 0, since = 0;
    const now = at => {
      const s = Math.max(at - since, 0), e = Math.exp(-w * s), k = speed + w * off;
      return [(off + k * s) * e, (speed - w * k * s) * e];
    };
    const moving = at => { const [o, v] = now(at); return Math.abs(o) + Math.abs(v) / w > 0.001; };
    return {
      moving,
      target: () => to,
      value: at => (moving(at) ? to + now(at)[0] : to),
      ease(target, at) {
        if (target === to) return;
        const [o, v] = now(at);
        [off, speed, to, since] = [to + o - target, v, target, at];
      },
      jump(target) { [off, speed, to] = [0, 0, target]; },
    };
  }

  const seconds = () => performance.now() / 1000;
  const live = new WeakMap();

  function mount(canvas, options) {
    const { reduce = false, gl = true } = options || {};
    let z = options && options.z > 0 ? options.z : 1;
    if (live.has(canvas)) live.get(canvas).destroy();

    const renderer = (gl && capable() && onGPU(canvas)) || onCPU(canvas);

    // In points, as the shader has them.
    let width = 0, height = 0, ink = null;
    /// When it appeared, and where from; null is the top centre.
    let born = seconds(), from = null;
    /// How long the fill-in takes to cross the field.
    let filled = 0;
    /// Where the file was last, so its swell fades out in place.
    let spot = [0, 0], held = false;
    let waiting = !!(options && options.ping);
    let labelHalf = [0, 0];
    let frame = 0, onScreen = true, gone = false;
    const presence = smooth(), ping = smooth();

    // Waiting, it pings; with the file over it, it swells toward it. Reduce Motion: no ping.
    const pingTarget = () => (waiting && !held && !reduce ? 1 : 0);

    function draw(at) {
      if (gone || !renderer || !width || !height) return;
      const start = from || [width / 2, 0];
      renderer.paint({
        size: [width, height],
        file: [spot[0], spot[1], presence.value(at)],
        label: [width / 2, height / 2, labelHalf[0], labelHalf[1]],
        // Reduce Motion: all there at once.
        clock: [reduce ? 60 : at - born, ping.value(at), start[0], start[1]],
      }, ink);
    }

    const lively = at => presence.moving(at) || ping.moving(at) || ping.target() > 0 || (!reduce && at - born < filled);
    const awake = () => onScreen && canvas.isConnected && !document.hidden && !(renderer && renderer.lost());

    function tick() {
      frame = 0;
      if (gone || !awake()) return;
      const at = seconds();
      draw(at);
      if (lively(at)) frame = requestAnimationFrame(tick);
    }
    const wake = () => { if (!frame && !gone) frame = requestAnimationFrame(tick); };

    function resize(zoom) {
      if (typeof zoom === 'number' && zoom > 0) z = zoom;
      const w = canvas.clientWidth, h = canvas.clientHeight, scale = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(h * scale));
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      width = w / z;
      height = h / z;
      ink = inkOf(canvas);
      filled = Math.max((Math.hypot(width, height) + 90) / 900, 1 / 1.6);
      draw(seconds());
      wake();
    }

    const lost = event => event.preventDefault();
    const restored = () => { renderer.ready(); resize(); };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    document.addEventListener('visibilitychange', wake);
    // Off screen or out of the page it rests; either way this hears of it coming back.
    const watch = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) wake();
    });
    if (watch) watch.observe(canvas);

    const field = {
      appear(x, y) {
        from = typeof x === 'number' && typeof y === 'number' ? [x / z, y / z] : null;
        born = seconds();
        presence.jump(held ? 1 : 0);
        ping.jump(pingTarget());
        wake();
      },
      file(x, y, present) {
        const at = seconds(), was = held;
        held = !!present;
        if (held) spot = [x / z, y / z];
        presence.ease(held ? 1 : 0, at);
        ping.ease(pingTarget(), at);
        if (held || was) wake();
      },
      label(w, h) {
        labelHalf = [(w || 0) / 2 / z, (h || 0) / 2 / z];
        wake();
      },
      ping(on) {
        waiting = !!on;
        ping.ease(pingTarget(), seconds());
        wake();
      },
      resize,
      destroy() {
        if (gone) return;
        gone = true;
        cancelAnimationFrame(frame);
        canvas.removeEventListener('webglcontextlost', lost);
        canvas.removeEventListener('webglcontextrestored', restored);
        document.removeEventListener('visibilitychange', wake);
        if (watch) watch.disconnect();
        if (renderer) renderer.free();
        live.delete(canvas);
      },
    };

    live.set(canvas, field);
    ping.jump(pingTarget());
    resize();
    return field;
  }

  window.HoyField = { mount };
})();
