/* Opens the three parts of the brain guide after the email form was sent once in this browser. */
(function () {
  var KEY = '7hGFQyZ0JX5jKmkdKHpvdTAhZICgPCN/LLfnCyC/+qQ=', STORE = 'studio24-brain-guide';
  var $ = function (id) { return document.getElementById(id); };
  var memory = false;
  function isOpen() { try { return localStorage.getItem(STORE) === 'open'; } catch (e) { return memory; } }
  function remember() { memory = true; try { localStorage.setItem(STORE, 'open'); } catch (e) {} }
  function bytes(b64) { var s = atob(b64.trim()), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }

  function read(src) {
    return fetch(src).then(function (r) { if (!r.ok) throw new Error('missing'); return r.text(); }).then(function (t) {
      var data = bytes(t);
      return crypto.subtle.importKey('raw', bytes(KEY), 'AES-GCM', false, ['decrypt'])
        .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, k, data.slice(12)); });
    }).then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }
  function mount(el, css, inner, cls) {
    var root = el.shadowRoot || el.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + css + '</style><div class="g' + (cls || '') + '">' + inner + '</div>';
    el.hidden = false; return root;
  }
  function copyButtons(root) {
    root.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pre = root.getElementById(btn.dataset.copy);
        function say(t) { btn.textContent = t; setTimeout(function () { btn.textContent = 'Copy prompt'; }, 2400); }
        function select() {
          var r = document.createRange(); r.selectNodeContents(pre);
          var s = getSelection(); s.removeAllRanges(); s.addRange(r);
          var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
          say(ok ? 'Copied' : 'Selected, now copy it');
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.textContent).then(function () { say('Copied'); }, select);
        else select();
      });
    });
  }
  function openPart() {
    var body = $('partBody');
    return read(body.dataset.src).then(function (d) {
      $('partLocked').hidden = true;
      $('partIntro').textContent = new DOMParser().parseFromString(d.intro, 'text/html').body.textContent;
      var root = mount(body, d.css, d.body); copyButtons(root);
      if (d.media) { mount($('partMedia'), d.css, d.media, ' media'); document.querySelector('.part-cols').classList.remove('solo'); }
      $('partCta').hidden = false;
      $('partCta').querySelector('a').addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: root.querySelector('.prompt').getBoundingClientRect().top + window.scrollY - 16, behavior: 'instant' });
      });
    });
  }
  function openOverview() {
    document.querySelectorAll('[data-locked]').forEach(function (e) { e.hidden = true; });
    document.querySelectorAll('[data-unlocked]').forEach(function (e) { e.hidden = false; });
    document.querySelectorAll('[data-open]').forEach(function (a) { a.setAttribute('href', a.dataset.open); });
    if ($('request')) $('request').hidden = true;
  }
  /* the nine benefits become a list to expand on phones */
  (function () {
    var grid = document.querySelector('.ben-grid'), mq = window.matchMedia('(max-width: 760px)'); if (!grid) return;
    var items = [].map.call(grid.querySelectorAll('.ben'), function (b, i) {
      var h = b.querySelector('h3'), more = b.querySelector('.ben-more'); more.id = 'benefit-' + (i + 1);
      return { h: h, more: more, title: h.textContent };
    });
    function set() {
      grid.classList.toggle('ben-list', mq.matches);
      items.forEach(function (it) {
        it.h.textContent = it.title; it.more.hidden = mq.matches; if (!mq.matches) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ben-btn'; b.textContent = it.title;
        b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', it.more.id); b.appendChild(document.createElement('i'));
        b.addEventListener('click', function () { var open = it.more.hidden; it.more.hidden = !open; b.setAttribute('aria-expanded', String(open)); });
        it.h.textContent = ''; it.h.appendChild(b);
      });
    }
    set(); mq.addEventListener('change', set);
  })();

  var isPart = !!$('partBody');
  function open() { return isPart ? openPart() : Promise.resolve(openOverview()); }

  if (isPart) document.querySelector('.part-cols').classList.add('solo');
  if (isOpen()) open().catch(function () { $('partLocked').hidden = false; say('The guide could not be loaded. Please reload the page.', true); });
  else if (isPart) $('partLocked').hidden = false;

  var form = $('reqForm'), email = $('reqEmail'), btn = $('reqBtn'), msg = $('reqMsg');
  function say(text, isErr) { msg.textContent = text; msg.className = 'form-msg' + (isErr ? ' err' : ''); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!email.value || !email.checkValidity()) { say('Enter a valid email address.', true); email.focus(); return; }
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    if (data.botcheck) return;
    delete data.botcheck;
    btn.disabled = true; say('Opening the guide...');
    fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data)
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error('form'); }); })
      .then(function () {
        remember();
        if (!isPart) { location.href = '/brain/part-1/'; return; }
        return open().then(function () { window.scrollTo({ top: 0, behavior: 'instant' }); });
      })
      .catch(function () { btn.disabled = false; say('That did not go through. Please check your connection and try again.', true); });
  });
})();
