/* A 3D brain drawn with text characters. It turns slowly around its vertical axis and can be dragged. */
(function (root) {
  var RAMP = '.:-=+*#%@';
  // side view outline, forehead on the left, as in the flat drawing
  var SIDE = [[70,330],[82,235],[140,150],[235,88],[350,52],[475,45],[600,68],[710,120],[790,200],[832,295],[828,385],[780,440],[690,470],[600,490],[520,510],[420,540],[320,548],[245,520],[190,470],[130,430],[92,390]];
  var CX = 450, CY = 310, U = 381;
  function random(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  function build() {
    var rnd = random(4711), i, j;
    // radius of the outline for each direction
    var N = 720, rad = new Float32Array(N);
    for (i = 0; i < N; i++) {
      var a = i / N * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), best = 0;
      for (j = 0; j < SIDE.length; j++) {
        var p = SIDE[j], q = SIDE[(j + 1) % SIDE.length];
        var x1 = (p[0] - CX) / U, y1 = (CY - p[1]) / U, ex = (q[0] - p[0]) / U, ey = -(q[1] - p[1]) / U;
        var det = ex * dy - ey * dx; if (Math.abs(det) < 1e-9) continue;
        var r = (ex * y1 - ey * x1) / det, s = (dx * y1 - dy * x1) / det;
        if (r > 0 && s >= 0 && s <= 1) best = Math.max(best, r);
      }
      rad[i] = best;
    }
    var sm = new Float32Array(N);
    for (i = 0; i < N; i++) { var sum = 0; for (j = -14; j <= 14; j++) sum += rad[(i + j + N) % N]; sm[i] = sum / 29; }
    // waves in random directions with one wavelength: their zero lines look like brain folds
    var W = [], n = 26;
    for (i = 0; i < n; i++) { var z = rnd() * 2 - 1, f = rnd() * 6.283, s2 = Math.sqrt(1 - z * z), k = 14.5 + rnd() * 3; W.push([k * s2 * Math.cos(f), k * s2 * Math.sin(f), k * z, rnd() * 6.283]); }
    function folds(x, y, z) { var v = 0; for (var m = 0; m < n; m++) { var w = W[m]; v += Math.cos(w[0] * x + w[1] * y + w[2] * z + w[3]); } return v / Math.sqrt(n / 2); }

    function cerebrum(a, t) {
      var u = (a / (2 * Math.PI) * N + N) % N, i0 = Math.floor(u), r = sm[i0 % N] + (sm[(i0 + 1) % N] - sm[i0 % N]) * (u - i0);
      var c = Math.pow(Math.max(0, Math.cos(t)), 0.86), s = Math.sin(t), sg = s < 0 ? -1 : 1; s = sg * Math.pow(Math.abs(s), 0.92);
      var x = r * c * Math.cos(a), y = r * c * Math.sin(a), z = s * 0.76 * (1 + 0.13 * x);
      var mid = Math.exp(-Math.pow(z / 0.055, 2));
      if (y < 0) y *= 1 - 0.42 * Math.exp(-Math.pow(z / 0.24, 2));      // the underside is hollow between the lobes
      var g = 1 - 0.13 * mid; return [x * g, y * g, z];
    }
    function cerebellum(a, t) { var c = Math.cos(t); return [0.60 + 0.31 * c * Math.cos(a), -0.60 + 0.205 * c * Math.sin(a), 0.50 * Math.sin(t) * (1 - 0.08 * Math.cos(a))]; }
    function stem(a, t) { var h = (t / Math.PI + 0.5), w = 0.125 - 0.035 * h; return [0.20 + 0.27 * h * h + 0.03 * h + w * Math.cos(a), -0.42 - 0.56 * h, w * Math.sin(a)]; }

    var P = [];
    function sample(fn, na, nt, kind) {
      for (var i = 0; i < na; i++) for (var j = 0; j < nt; j++) {
        var a = (i + rnd()) / na * 2 * Math.PI, t = ((j + rnd()) / nt - 0.5) * Math.PI * 0.998, e = 0.004;
        var p = fn(a, t), pa = fn(a + e, t), pt = fn(a, t + e);
        var ux = pa[0] - p[0], uy = pa[1] - p[1], uz = pa[2] - p[2], vx = pt[0] - p[0], vy = pt[1] - p[1], vz = pt[2] - p[2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        var cx = kind === 1 ? 0.60 : kind === 2 ? 0.20 + 0.27 * Math.pow(t / Math.PI + 0.5, 2) + 0.03 * (t / Math.PI + 0.5) : 0, cy = kind === 1 ? -0.60 : kind === 2 ? p[1] : 0;
        if (nx * (p[0] - cx) + ny * (p[1] - cy) + nz * p[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
        var dark = 0, x = p[0], y = p[1], z = p[2];
        if (kind === 0) {
          var g = folds(x, y, z), h = 0.012;
          var gx = (folds(x + h, y, z) - g) / h, gy = (folds(x, y + h, z) - g) / h, gz = (folds(x, y, z + h) - g) / h, nn = gx * nx + gy * ny + gz * nz;
          var grad = Math.hypot(gx - nn * nx, gy - nn * ny, gz - nn * nz) + 1.5;
          dark = Math.exp(-Math.pow(g / (grad * 0.019), 2));
          var fis = Math.exp(-Math.pow(z / 0.03, 2)); if (y > -0.25) dark = Math.max(dark, fis * 1.25);
          // the long groove above the temple, on both sides
          var sy = -0.30 + 0.52 * (x + 0.45), on = x > -0.55 && x < 0.40 && Math.abs(z) > 0.3 ? 1 : 0;
          dark = Math.max(dark, on * 1.15 * Math.exp(-Math.pow((y - sy) / 0.030, 2)));
        } else if (kind === 1) dark = 0.18 + 0.72 * Math.pow(0.5 + 0.5 * Math.cos((y + 0.10 * x) * 58), 1.4);
        else dark = 0.12;
        P.push(x, y, z, nx, ny, nz, dark);
      }
    }
    sample(cerebrum, 330, 150, 0); sample(cerebellum, 120, 60, 1); sample(stem, 40, 60, 2);
    return new Float32Array(P);
  }

  function renderer(cols, rows) {
    var P = build(), size = cols * rows, zb = new Float32Array(size), sum = new Float32Array(size), cnt = new Uint16Array(size), lum = new Float32Array(size);
    var count = P.length / 7, cell = new Int32Array(count), dep = new Float32Array(count);
    var aspect = 1.72, sx = (cols - 1) / 2.03, sy = sx / aspect, my = 0.70 * sy + 0.5, mx = (cols - 1) / 2;
    return function (yaw, tilt) {
      var c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), i, k, o;
      zb.fill(-9); sum.fill(0); cnt.fill(0); lum.fill(0);
      for (i = 0, o = 0; i < count; i++, o += 7) {
        var x = P[o] * c + P[o + 2] * s, z = -P[o] * s + P[o + 2] * c, y = P[o + 1] * ct - z * st; z = P[o + 1] * st + z * ct;
        var X = Math.round(mx + x * sx), Y = Math.round(my - y * sy);
        if (X < 0 || Y < 0 || X >= cols || Y >= rows) { cell[i] = -1; continue; }
        k = Y * cols + X; cell[i] = k; dep[i] = z; if (z > zb[k]) zb[k] = z;
      }
      for (i = 0, o = 0; i < count; i++, o += 7) {
        k = cell[i]; if (k < 0 || dep[i] < zb[k] - 0.09) continue;
        var nz1 = -P[o + 3] * s + P[o + 5] * c, nx1 = P[o + 3] * c + P[o + 5] * s;
        var light = Math.max(0, 0.45 * nz1 + 0.62 * P[o + 4] - 0.42 * nx1);
        sum[k] += P[o + 6]; lum[k] += light; cnt[k]++;
      }
      var out = '';
      for (var r = 0; r < rows; r++) {
        var line = '';
        for (var q = 0; q < cols; q++) {
          k = r * cols + q;
          if (!cnt[k]) { line += ' '; continue; }
          var d = sum[k] / cnt[k], v = 0.02 + 0.24 * Math.pow(1 - Math.min(1, lum[k] / cnt[k] * 1.25), 1.5) + 1.12 * d;
          var edge = q === 0 || q === cols - 1 || r === 0 || r === rows - 1 || !cnt[k - 1] || !cnt[k + 1] || !cnt[k - cols] || !cnt[k + cols];
          var id = Math.max(0, Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))); if (edge && id < 5) id = 5;
          line += RAMP[id];
        }
        out += line + (r < rows - 1 ? '\n' : '');
      }
      return out;
    };
  }
  if (typeof module !== 'undefined') { module.exports = renderer; return; }

  /* start it on the page */
  function start(box) {
    var pre = box.querySelector('.ascii-brain'), COLS = 62, ROWS = 31, TILT = 0.12, draw = renderer(COLS, ROWS);
    var yaw = 0, speed = 2 * Math.PI / 24, spin = 0, paused = false, held = false, seen = true, last = 0, lastX = 0, lastMove = 0, moved = 0, dirty = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
    function label() { box.setAttribute('aria-label', 'A brain drawn with text characters. Drag it or use the left and right arrow keys to turn it. Press to ' + (paused ? 'start' : 'stop') + ' the rotation.'); }
    box.setAttribute('role', 'button'); box.tabIndex = 0; box.classList.add('turns'); label();
    function toggle() { paused = !paused; spin = 0; label(); }
    box.addEventListener('pointerdown', function (e) { if (e.button) return; held = true; moved = 0; spin = 0; lastX = e.clientX; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', function (e) {
      if (!held) return;
      var d = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(d);
      var turn = d / box.clientWidth * Math.PI; yaw += turn; spin = Math.max(-3, Math.min(3, turn * 30)); lastMove = performance.now(); dirty = true;
    });
    function release(e) { if (!held) return; held = false; if (performance.now() - lastMove > 90) spin = 0; if (moved < 5 && e.type === 'pointerup') toggle(); }
    box.addEventListener('pointerup', release); box.addEventListener('pointercancel', release);
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { yaw += e.key === 'ArrowRight' ? 0.2 : -0.2; dirty = true; e.preventDefault(); }
      if (e.key === ' ' || e.key === 'Enter') { toggle(); e.preventDefault(); }
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; }).observe(box);
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = now - last; if (dt < 50) return;                  // about 20 pictures a second
      last = now; dt = Math.min(dt, 120) / 1000;
      if (!seen) return;
      if (!held) {
        if (Math.abs(spin) > 0.05) { yaw += spin * dt; spin *= 0.86; dirty = true; }   // keeps some swing after a drag
        if (!paused) { yaw += speed * dt; dirty = true; }
      }
      if (dirty) { pre.textContent = draw(yaw, TILT); dirty = false; }
    }
    requestAnimationFrame(frame);
  }
  var box = document.querySelector('.ascii-box'); if (box) start(box);
})(this);
