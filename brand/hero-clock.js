/* Studio24 hero clock: a 24-hour clock around Gabi's portrait.
   The hour ticks round and the passed part of the photo turns into pixels with ASCII characters;
   the next lap turns it back to the original. Settings chosen by Gabi in the clock playground (2026-12-10). */
(function () {
  var CFG = { pixel: 8, ascii: 8, strength: 0.6, ring: 0.53, cx: 49, cy: 46, steps: 12, secondsPerDay: 3, nowColor: '#eaf527' };
  var photo = document.getElementById('heroPhoto');
  if (!photo) return;
  var media = photo.parentNode, pass = document.getElementById('heroPass'), passImg = pass.querySelector('img'), svg = document.getElementById('heroClock');
  var base = photo.querySelector('img');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg', marks = [], pos = 0, clearing = false, pause = 0, timer = null;

  function pixelCanvas(W, H) {
    var cols = Math.max(2, Math.round(base.naturalWidth / CFG.pixel)), rows = Math.max(2, Math.round(base.naturalHeight / CFG.pixel));
    var sm = document.createElement('canvas'); sm.width = cols; sm.height = rows; sm.getContext('2d').drawImage(base, 0, 0, cols, rows);
    return sm;
  }
  // pixel squares from the photo, with an ASCII character drawn on each cell; the light backdrop stays empty
  function makeEffect() {
    var scale = 2, W = base.naturalWidth * scale, H = base.naturalHeight * scale, cw = CFG.ascii * scale, ch = Math.round(CFG.ascii * 1.5) * scale;
    var big = document.createElement('canvas'); big.width = W; big.height = H;
    var bc = big.getContext('2d');
    bc.fillStyle = '#e6e7e6'; bc.fillRect(0, 0, W, H);
    bc.imageSmoothingEnabled = false; bc.drawImage(pixelCanvas(), 0, 0, W, H); bc.imageSmoothingEnabled = true;
    var cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
    var sm = document.createElement('canvas'); sm.width = cols; sm.height = rows;
    var sc = sm.getContext('2d'); sc.drawImage(base, 0, 0, cols, rows);
    var px = sc.getImageData(0, 0, cols, rows).data, CHARS = ' .,:;-=+*#%@';
    bc.fillStyle = 'rgba(28,29,34,0.9)'; bc.font = '600 ' + ch + 'px "Departure Mono", Menlo, monospace'; bc.textBaseline = 'top';
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var i = (y * cols + x) * 4, lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
      var t = Math.max(0, Math.min(1, (0.84 - lum) / 0.62)), c = CHARS[Math.round(t * (CHARS.length - 1))];
      if (c !== ' ') bc.fillText(c, x * cw, y * ch);
    }
    passImg.src = big.toDataURL('image/png');
    passImg.style.opacity = 0.35 + 0.65 * CFG.strength;
  }

  function build() {
    var w = photo.offsetWidth, h = photo.offsetHeight, ox = photo.offsetLeft, oy = photo.offsetTop;
    var cx = ox + w * CFG.cx / 100, cy = oy + h * CFG.cy / 100, R = w * CFG.ring, n = CFG.steps;
    pass.style.setProperty('--mx', CFG.cx + '%'); pass.style.setProperty('--my', CFG.cy + '%');
    svg.setAttribute('viewBox', '0 0 ' + media.offsetWidth + ' ' + media.offsetHeight);
    svg.innerHTML = ''; marks = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 - Math.PI / 2, major = i % (n / 4) === 0, len = major ? 18 : 10;
      var l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', cx + Math.cos(a) * R); l.setAttribute('y1', cy + Math.sin(a) * R);
      l.setAttribute('x2', cx + Math.cos(a) * (R - len)); l.setAttribute('y2', cy + Math.sin(a) * (R - len));
      l.setAttribute('stroke-linecap', 'round'); svg.appendChild(l); marks.push(l);
    }
    show();
  }
  function show() {
    var n = CFG.steps, deg = Math.min(1, pos / n) * 360, cur = Math.floor(pos + 1e-6);
    pass.style.setProperty('--a', (clearing ? deg : 0) + 'deg');
    pass.style.setProperty('--b', (clearing ? 360 : deg) + 'deg');
    marks.forEach(function (m, i) {
      var passed = clearing ? i >= cur : i < cur, isNow = pos > 0 && i === cur % n;
      m.setAttribute('stroke', isNow ? CFG.nowColor : passed ? 'rgba(28,29,34,0.9)' : 'rgba(28,29,34,0.28)');
      m.setAttribute('stroke-width', isNow ? 5 : (i % (n / 4) === 0 ? 3 : 2));
    });
  }
  function tick() {
    var n = CFG.steps;
    if (pause > 0) { pause--; if (!pause) { clearing = !clearing; pos = 0; show(); } return; }
    pos += 1;
    if (pos >= n) { pos = n; pause = 2; }   // hold the full day for a moment, then the next lap turns it back
    show();
  }
  function start() {
    makeEffect(); build();
    if (reduce) { pos = CFG.steps; show(); return; }
    clearInterval(timer); timer = setInterval(tick, (CFG.secondsPerDay * 1000) / CFG.steps);
  }
  window.addEventListener('resize', build);
  if (base.complete && base.naturalWidth) start(); else base.addEventListener('load', start);
})();
