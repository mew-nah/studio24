/* Studio24 hero clock: a 24-hour clock around Gabi's portrait.
   The hour ticks round and the passed part of the photo shows the pixel and ASCII version;
   the next lap turns it back to the original. Settings chosen by Gabi in the clock playground (2026-12-10). */
(function () {
  var CFG = { pixel: 8, ascii: 8, strength: 0.6, ring: 0.53, cx: 49, cy: 46, steps: 12, secondsPerDay: 3, nowColor: '#eaf527' };
  var photo = document.getElementById('heroPhoto');
  if (!photo) return;
  var media = photo.parentNode, pass = document.getElementById('heroPass'), passImg = pass.querySelector('img'), svg = document.getElementById('heroClock');
  var base = photo.querySelector('img');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg', marks = [], pos = 0, clearing = false, pause = 0, timer = null;

  // The pixel and ASCII version of the photo is a ready-made image (brand/gabi-portrait-ascii.png, 8 px pixels,
  // 8 px characters), rendered once from the photo. It used to be drawn in a canvas on each visit, but iPhone
  // Safari returned the photo as blank there, which filled the whole area with "@" characters.
  function makeEffect() {
    passImg.src = '/brand/gabi-portrait-ascii.png';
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
