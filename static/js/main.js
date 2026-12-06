/* Project page behaviour (no dependencies).
   - clip players: object chips + one <video>; clips load only when the player is near the screen and play only while visible
   - 3D viewer: <model-viewer> (static/js/model-viewer.min.js) is fetched when its section comes near the screen
   - lightbox for the paper figures, BibTeX copy, section highlight in the top bar
   To change what is shown, edit the three lists below. */
(function () {
  'use strict';

  var V = 'static/videos/', I = 'static/images/';
  var CLIPV = '?v=20261206';       /* bump when clips are rebuilt under the same names, so browsers fetch them again */
  function clip(kind, name, k) {
    var n = String(k).padStart(2, '0');
    return { name: name, src: V + kind + '_' + n + '.mp4' + CLIPV, poster: I + 'poster_' + kind + '_' + n + '.jpg' + CLIPV };
  }
  var GALLERY = [   // [name, clip number]; clips 13-20 added 12/5, the Lightwheel objects (Stove, Toaster) go last
    ['Jewelry box', 1], ['Storage bench', 2], ['Coffee table', 3], ['Eyeglasses', 4], ['Bottle', 5], ['Blender', 6],
    ['Soap dispenser', 7], ['Makeup mirror', 8], ['Ceiling fan', 9], ['Desk fan', 10], ['Wheelie bin', 11],
    ['Faucet', 13], ['Kitchen pot', 14], ['Switch', 15], ['USB drive', 16], ['Toilet', 17], ['Folding chair', 18],
    ['Remote', 19], ['Stove', 20], ['Toaster', 12]
  ].map(function (x) { return clip('gallery', x[0], x[1]); });
  var COMPARE = [   // [name, clip number]; 06-18 are the paper's Figure S3 objects (12/6: no pen / toaster oven)
    ['Bottle', 1], ['Blender', 2], ['Jewelry box', 3], ['Soap dispenser', 4], ['Wheelie bin', 5],
    ['Spray can', 6], ['Stapler', 7], ['Ceiling fan', 8], ['Kitchen pot', 9], ['Faucet', 10], ['Bucket', 11],
    ['Dumpster', 12], ['Shopping cart', 13], ['Range hood', 15], ['Stovetop', 16], ['Toaster', 18]
  ].map(function (x) { return clip('compare', x[0], x[1]); });
  var ROBOT = [
    { id: 'drawer_1', name: 'Nightstand', say: 'close the drawer', speed: 2 },
    { id: 'drawer_2', name: 'Storage cabinet', say: 'close the drawer', speed: 2 },
    { id: 'drawer_3', name: 'Sideboard', say: 'close the drawer', speed: 2 },
    { id: 'door_1', name: 'Sink cabinet', say: 'close the door', speed: 4 },
    { id: 'door_2', name: 'Cabinet', say: 'close the door', speed: 2 },
    { id: 'door_3', name: 'Cube shelf', say: 'close the door', speed: 4 },
    { id: 'lid_1', name: 'Laptop', say: 'close the laptop', speed: 4 },
    { id: 'lid_2', name: 'Dumpster', say: 'close the lid', speed: 6 }
  ];

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function playQuiet(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  /* play a video only while it is on screen (and never autoplay under reduced motion) */
  var onScreen = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var v = en.target;
      v._visible = en.isIntersecting;
      if (reduceMotion) return;
      if (en.isIntersecting) { if (v.getAttribute('src') || v.currentSrc) playQuiet(v); } else v.pause();
    });
  }, { threshold: 0.25 });
  function watch(v) {
    if (reduceMotion) v.controls = true;
    onScreen.observe(v);
  }

  /* chips with arrow-key movement; returns a select(i) function */
  function chips(box, items, onPick) {
    var buttons = items.map(function (it, i) {
      var b = el('button', { type: 'button', class: 'chip', role: 'tab', 'aria-selected': 'false', tabindex: '-1' }, it.name);
      b.addEventListener('click', function () { onPick(i, true); });
      b.addEventListener('keydown', function (ev) {
        var d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        ev.preventDefault();
        var j = (i + d + items.length) % items.length;
        buttons[j].focus(); onPick(j, true);
      });
      box.appendChild(b);
      return b;
    });
    return function mark(i) {
      buttons.forEach(function (b, j) {
        b.setAttribute('aria-selected', j === i ? 'true' : 'false');
        b.tabIndex = j === i ? 0 : -1;
        b.style.removeProperty('--p');
      });
      return buttons[i];
    };
  }

  /* ---------- clip player (Results, Comparison) ---------- */
  function clipPlayer(root, items, opts) {
    var video = $('video', root), cur = -1, pinned = !opts.advance, active = null, started = false;
    var mark = chips($('.chips', root), items, function (i, byUser) {
      if (byUser) { pinned = true; video.loop = true; }
      show(i, true);
    });
    video.loop = pinned;
    video.poster = items[0].poster;
    active = mark(0); cur = 0;

    function show(i, play) {
      cur = i; active = mark(i);
      video.poster = items[i].poster;
      video.src = items[i].src;
      video.load();
      if (play && !reduceMotion && video._visible !== false) playQuiet(video);
    }
    video.addEventListener('ended', function () { if (!pinned) show((cur + 1) % items.length, true); });
    video.addEventListener('timeupdate', function () {
      if (active && video.duration) active.style.setProperty('--p', (video.currentTime / video.duration).toFixed(3));
    });
    /* warm the next clip so the automatic change has no gap */
    video.addEventListener('playing', function () {
      if (pinned) return;
      var nx = items[(cur + 1) % items.length];
      if (!nx._warm) { nx._warm = el('video', { preload: 'auto' }); nx._warm.muted = true; nx._warm.src = nx.src; }
    });
    /* first clip is fetched only when the player gets close to the screen */
    var near = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting || started) return;
      started = true; near.disconnect();
      video.src = items[0].src; video.load();
      watch(video);
    }, { rootMargin: '500px 0px' });
    near.observe(root);
  }

  /* ---------- robot grid ---------- */
  function robotGrid(root) {
    ROBOT.forEach(function (r) {
      var fig = el('figure', { class: 'robot-card' });
      var shot = el('div', { class: 'robot-shot' });
      var v = el('video', { muted: '', loop: '', playsinline: '', preload: 'none', width: '800', height: '600',
        poster: I + 'poster_robot_' + r.id + '.jpg', src: V + 'robot_' + r.id + '.mp4',
        'aria-label': 'Robot follows the instruction “' + r.say + '” on the generated ' + r.name.toLowerCase() });
      v.muted = true;
      shot.appendChild(v);
      var cap = el('figcaption');
      cap.appendChild(el('img', { class: 'robot-in', src: I + 'robot_input_' + r.id + '.png', width: '240', height: '240', loading: 'lazy', alt: 'Input image: ' + r.name.toLowerCase() }));
      var txt = el('div');
      txt.appendChild(el('b', null, r.name));
      txt.appendChild(el('q', null, r.say));
      txt.appendChild(document.createTextNode(' · ' + r.speed + '×'));
      cap.appendChild(txt);
      fig.appendChild(shot); fig.appendChild(cap); root.appendChild(fig);
      watch(v);
    });
  }

  /* ---------- 3D viewer ---------- */
  function viewer(root) {
    /* Parts + joint arrows only. Nothing moves until asked: clicking (tapping) a coloured part plays that joint alone
       (the model's animation 'j<k>', found through the material under the pointer, models-data.js 'pick'), and
       'Play all' plays every joint in turn (animation 'all'). Dragging still rotates the view. */
    var MODELS = window.MODELS || [];
    var stage = $('.stage', root), status = $('.stage-status', root), bar = $('.stage-bar i', root), info = $('#viewer-info');
    var hint = $('#viewer-hint'), allBtn = $('[data-act="all"]', root);
    var mv = null, cur = 0, zoom = 1, booted = false, playing = null, hot = null;
    var touch = !!(window.matchMedia && matchMedia('(hover: none)').matches);
    if (hint && touch) hint.textContent = 'Tap a colored part to move it';
    var mark = chips($('.chips', root), MODELS, function (i) { pick(i); });
    mark(0);

    function count(m) {
      var n = { prismatic: 0, revolute: 0, continuous: 0 }, parts = [];
      m.clips.forEach(function (c) { n[c.type]++; });
      ['prismatic', 'revolute', 'continuous'].forEach(function (k) { if (n[k]) parts.push(n[k] + ' ' + k); });
      return parts.join(', ');
    }
    function describe(m, clip) {
      info.innerHTML = '';
      info.appendChild(el('b', null, m.name));
      info.appendChild(document.createTextNode(clip ? ' · moving one ' + clip.type + ' joint'
                                                    : ' · predicted joints: ' + count(m)));
    }
    function orbit(m) { return m.theta + 'deg ' + m.phi + 'deg ' + (m.radius * zoom).toFixed(1) + '%'; }
    function setAll(on) { allBtn.textContent = on ? 'Stop' : 'Play all'; }
    function play(name) {
      playing = name;
      mv.animationName = name;
      mv.updateComplete.then(function () { mv.currentTime = 0; mv.play({ repetitions: 1 }); });
    }
    function stop() {
      if (!mv || !mv.loaded) return;
      mv.pause(); playing = null; setAll(false);
      mv.animationName = 'all';
      mv.updateComplete.then(function () { mv.currentTime = 0; });      /* frame 0 of every clip is the rest pose */
    }
    function pick(i) {
      cur = i; mark(i); zoom = 1; playing = null; hot = null; setAll(false);
      var m = MODELS[i];
      describe(m);
      if (!mv) return;
      stage.classList.remove('is-ready'); stage.classList.add('is-loading');
      bar.style.setProperty('--p', 0.03);
      status.textContent = 'Loading ' + m.name.toLowerCase() + ' (' + m.mb.toFixed(1) + ' MB)';
      mv.setAttribute('camera-target', m.target.map(function (x) { return x + 'm'; }).join(' '));
      mv.setAttribute('camera-orbit', orbit(m));
      mv.setAttribute('animation-name', 'all');
      mv.setAttribute('alt', 'Generated ' + m.name.toLowerCase() + ' with its predicted parts and joint axes');
      mv.setAttribute('src', m.file);
    }
    /* the joint clip under the point (client px): { k: clip index or -1, mat: material } */
    function clipAt(x, y) {
      var mat = mv && mv.loaded && mv.materialFromPoint ? mv.materialFromPoint(x, y) : null;
      var k = mat ? MODELS[cur].pick[mat.name] : undefined;
      return { k: k === undefined ? -1 : k, mat: mat };
    }
    function highlight(mat) {                                         /* the hovered movable part glows a little */
      if (hot === mat) return;
      if (hot) hot.setEmissiveFactor([0, 0, 0]);
      hot = mat;
      if (hot) hot.setEmissiveFactor([0.14, 0.14, 0.14]);
    }
    function boot() {
      if (booted) return; booted = true;
      if (location.protocol === 'file:') {
        status.textContent = 'The 3D viewer needs the page to be served over http(s). Run "python3 -m http.server" in this folder and open http://localhost:8000.';
        return;
      }
      status.textContent = 'Loading 3D viewer';
      var s = el('script', { type: 'module', src: 'static/js/model-viewer.min.js' });
      s.onerror = function () { status.textContent = 'The 3D viewer could not be loaded.'; };
      document.head.appendChild(s);
      mv = el('model-viewer', {
        'camera-controls': '', 'disable-zoom': '', 'disable-tap': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none',
        'animation-crossfade-duration': '200', 'environment-image': 'neutral', 'tone-mapping': 'neutral',
        exposure: '0.95', 'shadow-intensity': '0.55', 'shadow-softness': '1', 'field-of-view': '30deg',
        'min-field-of-view': '30deg', 'max-field-of-view': '30deg', 'interpolation-decay': '120', loading: 'eager'
      });
      mv.addEventListener('progress', function (ev) { bar.style.setProperty('--p', Math.max(0.03, ev.detail.totalProgress)); });
      mv.addEventListener('load', function () {
        stage.classList.remove('is-loading'); stage.classList.add('is-ready');
        hot = null; mv.pause(); mv.currentTime = 0;
      });
      mv.addEventListener('finished', function () {                  /* a clip ran once and is back at rest */
        if (playing === 'all') setAll(false);
        playing = null; describe(MODELS[cur]);
      });
      mv.addEventListener('error', function () {
        stage.classList.remove('is-loading');
        status.textContent = 'This model could not be loaded.';
      });
      /* a click is a press and release that hardly moved (otherwise it was a drag to rotate) */
      var down = null;
      mv.addEventListener('pointerdown', function (ev) { down = { x: ev.clientX, y: ev.clientY, t: Date.now() }; });
      mv.addEventListener('pointerup', function (ev) {
        if (!down) return;
        var moved = Math.abs(ev.clientX - down.x) + Math.abs(ev.clientY - down.y), quick = Date.now() - down.t < 600;
        down = null;
        if (moved > 6 || !quick) return;
        var hit = clipAt(ev.clientX, ev.clientY);
        if (hit.k < 0) return;
        var m = MODELS[cur], c = m.clips[hit.k];
        setAll(false); describe(m, c); play(c.anim);
      });
      var queued = null;
      mv.addEventListener('pointermove', function (ev) {
        if (touch || ev.buttons) return;
        if (queued) { queued = ev; return; }
        queued = ev;
        requestAnimationFrame(function () {
          var e = queued; queued = null;
          var hit = clipAt(e.clientX, e.clientY);
          mv.style.cursor = hit.k >= 0 ? 'pointer' : '';
          highlight(hit.k >= 0 ? hit.mat : null);
        });
      });
      mv.addEventListener('pointerleave', function () { mv.style.cursor = ''; highlight(null); });
      stage.insertBefore(mv, stage.firstChild);
      pick(cur);
    }
    $$('[data-act]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!mv || !mv.loaded) return;
        var act = b.dataset.act, m = MODELS[cur];
        if (act === 'all') {
          if (playing === 'all') { stop(); describe(m); }
          else { setAll(true); describe(m); play('all'); }
        } else if (act === 'reset') {
          zoom = 1; mv.cameraOrbit = orbit(m);
        } else {
          zoom = Math.min(1.8, Math.max(0.55, zoom * (act === 'zoom-in' ? 0.85 : 1 / 0.85)));
          var o = mv.getCameraOrbit();
          mv.cameraOrbit = o.theta + 'rad ' + o.phi + 'rad ' + (m.radius * zoom).toFixed(1) + '%';
        }
      });
    });
    describe(MODELS[0]);
    var near = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { near.disconnect(); boot(); }
    }, { rootMargin: '700px 0px' });
    near.observe(root);
    /* stop a running clip while the viewer is off screen */
    new IntersectionObserver(function (entries) {
      if (mv && mv.loaded && !entries[0].isIntersecting && playing) stop();
    }, { threshold: 0.05 }).observe(stage);
  }

  /* ---------- lightbox ---------- */
  function lightbox() {
    var box = $('#lightbox'), img = $('img', box), last = null;
    function close() { box.hidden = true; img.removeAttribute('src'); document.body.style.overflow = ''; if (last) last.focus(); }
    $$('a.zoomable').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;        /* let people open the image in a new tab */
        ev.preventDefault();
        last = a;
        img.src = a.getAttribute('href');
        img.alt = ($('img', a) || {}).alt || '';
        box.hidden = false; document.body.style.overflow = 'hidden';
        $('.lightbox-close', box).focus();
      });
    });
    box.addEventListener('click', function (ev) { if (ev.target !== img) close(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !box.hidden) close(); });
  }

  /* ---------- top bar ---------- */
  function topbar() {
    var nav = $('.topnav'), links = $$('.topnav-links a');
    var hero = $('.hero');
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('is-stuck', !entries[0].isIntersecting);
    }, { rootMargin: '-60px 0px 0px 0px' }).observe(hero);
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-current'); });
        var a = byId[en.target.id];
        if (a) a.classList.add('is-current');
      });
    }, { rootMargin: '-30% 0px -65% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  function copyBib() {
    var b = $('#copy-bib');
    b.addEventListener('click', function () {
      var text = $('#bib-text').textContent;
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
      else {
        var r = document.createRange(); r.selectNodeContents($('#bib-text'));
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        try { document.execCommand('copy'); done(); } catch (e) { /* selection stays so the user can copy by hand */ }
      }
    });
  }

  /* Method: pointing at a step (mouse, tap or keyboard focus) marks it on #method; the CSS then whitens the rest of
     the overview figure and dims the other steps */
  function methodFocus() {
    var sec = $('#method');
    if (!sec) return;
    function set(k) { if (k) sec.setAttribute('data-focus', k); else sec.removeAttribute('data-focus'); }
    $$('.steps article[data-focus]', sec).forEach(function (a) {
      var k = a.getAttribute('data-focus');
      a.addEventListener('mouseenter', function () { set(k); });
      a.addEventListener('mouseleave', function () { if (document.activeElement !== a) set(null); });
      a.addEventListener('focus', function () { set(k); });
      a.addEventListener('blur', function () { set(null); });
    });
  }

  /* placeholders: buttons marked "soon" do nothing */
  $$('.btn.is-soon').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); }); });

  watch($('#hero-video'));
  clipPlayer($('#gallery'), GALLERY, { advance: true });
  clipPlayer($('#compare'), COMPARE, { advance: false });
  robotGrid($('#robot-grid'));
  viewer($('#viewer'));
  methodFocus();
  lightbox();
  topbar();
  copyBib();
})();
