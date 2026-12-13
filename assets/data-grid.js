/*
  REK Analytics data grid: scattered data points settle into a readable bar landscape,
  with one standout bar labeled "The pattern worth acting on".

  To use it on a page:
    1. In <head>:
       <link rel="stylesheet" href="/assets/data-grid.css">
       <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js" defer></script>
       <script src="/assets/data-grid.js" defer></script>
       <noscript><style>.stage canvas{display:none}.stage .fallback{display:block}</style></noscript>
    2. Paste the markup in /assets/data-grid-snippet.html where the grid should appear.
  It pauses when off screen and respects reduced-motion settings.
*/
(function () {
  // Hero scene: scattered data settles into a readable landscape
  window.addEventListener('load', function () {
    var stage = document.getElementById('stage');
    if (!stage) return;
    var canvas = document.getElementById('scene');
    var noteEl = document.getElementById('note');
    var stateEls = document.querySelectorAll('#states span');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function fallback() { stage.classList.add('no-webgl'); noteEl.style.display = 'none'; }
    if (!window.THREE) { fallback(); return; }

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (err) { fallback(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    var PAPER = 0xF5F6F3;
    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(PAPER, 30, 60);
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9ccc7, 0.78));
    var key = new THREE.DirectionalLight(0xffffff, 0.55); key.position.set(6, 14, 9); scene.add(key);
    var rim = new THREE.DirectionalLight(0xbfe6dd, 0.25); rim.position.set(-9, 5, -7); scene.add(rim);

    // Deterministic randomness so the scene is the same on every visit
    var seed = 11;
    function rand() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

    var COLS = 15, ROWS = 10, GAP = 1.12, BW = 0.82, N = COLS * ROWS;
    function g(x, z, cx, cz, a, s) { var dx = x - cx, dz = z - cz; return a * Math.exp(-(dx * dx + dz * dz) / (2 * s * s)); }
    function heightAt(x, z) {
      var base = 0.4 + 0.5 * (Math.sin(x * 0.52 + 0.8) * 0.5 + 0.5) * (Math.cos(z * 0.7 - 0.3) * 0.5 + 0.5);
      return base + g(x, z, -2.6, 0.5, 2.2, 1.8) + g(x, z, 4.2, -1.3, 1.6, 1.5) + g(x, z, 0.9, 2.4, 1.0, 1.4) + g(x, z, -5.4, -2.0, 0.9, 1.3);
    }

    var geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    var mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    var mesh = new THREE.InstancedMesh(geo, mat, N);
    mesh.setColorAt(0, new THREE.Color(0xffffff));
    var group = new THREE.Group();
    group.add(mesh);
    scene.add(group);

    var tx = [], tz = [], th = [], delay = [], cxp = [], cyp = [], czp = [], rx = [], ry = [], rz = [], phase = [], target = [], hiIndex = 0, hiBest = -1;
    var cLow = new THREE.Color(0x9CC9BE), cMid = new THREE.Color(0x0B6E64), cHigh = new THREE.Color(0x0F1E2E), cHi = new THREE.Color(0xE3A71B), cStart = new THREE.Color(0xAEB8BE);
    var maxH = 0, i = 0, c, r;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++, i++) {
        var x = (c - (COLS - 1) / 2) * GAP, z = (r - (ROWS - 1) / 2) * GAP;
        var h = heightAt(x, z) + rand() * 0.12;
        tx[i] = x; tz[i] = z; th[i] = h; if (h > maxH) maxH = h;
        if (h > hiBest) { hiBest = h; hiIndex = i; }
        var d = Math.sqrt(x * x + z * z) / 9.5;
        delay[i] = Math.min(0.42, d * 0.3) + rand() * 0.12;
        cxp[i] = (rand() - 0.5) * 22; cyp[i] = 0.5 + rand() * 9; czp[i] = (rand() - 0.5) * 16;
        rx[i] = rand() * 6.28; ry[i] = rand() * 6.28; rz[i] = rand() * 6.28;
        phase[i] = rand() * 6.28;
      }
    }
    th[hiIndex] += 0.9; maxH = th[hiIndex];
    for (i = 0; i < N; i++) {
      var k = th[i] / maxH, col = new THREE.Color();
      if (k < 0.45) col.copy(cLow).lerp(cMid, k / 0.45); else col.copy(cMid).lerp(cHigh, (k - 0.45) / 0.55 * 0.8);
      if (i === hiIndex) col.copy(cHi);
      target[i] = col;
    }

    var dummy = new THREE.Object3D();
    var tmpColor = new THREE.Color();
    var DUR = 4.4, START = 0.35, t0 = performance.now();
    var current = -1;
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    function update(now) {
      var el = (now - t0) / 1000 - START;
      var p = reduce ? 1 : clamp(el / DUR, 0, 1);
      var settled = p >= 1;
      for (var j = 0; j < N; j++) {
        var local = clamp((p - delay[j]) / 0.55, 0, 1), e = easeOut(local), inv = 1 - e;
        var wob = inv * Math.sin(now * 0.0012 + phase[j]) * 0.35;
        dummy.position.set(cxp[j] * inv + tx[j] * e, cyp[j] * inv + wob, czp[j] * inv + tz[j] * e);
        dummy.rotation.set(rx[j] * inv, ry[j] * inv, rz[j] * inv);
        var breathe = (settled && !reduce && j !== hiIndex) ? 1 + 0.03 * Math.sin(now * 0.0009 + phase[j]) : 1;
        var s = 0.3 + (BW - 0.3) * e, sy = 0.3 + (th[j] * breathe - 0.3) * e;
        dummy.scale.set(s, sy, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(j, dummy.matrix);
        tmpColor.copy(cStart).lerp(target[j], e);
        mesh.setColorAt(j, tmpColor);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

      var st = p < 0.34 ? 0 : (p < 0.8 ? 1 : 2);
      if (st !== current) {
        current = st;
        for (var q = 0; q < stateEls.length; q++) stateEls[q].classList.toggle('on', q === st);
      }
      return p;
    }

    // Pointer parallax
    var mx = 0, my = 0, cmx = 0, cmy = 0;
    window.addEventListener('pointermove', function (ev) {
      mx = (ev.clientX / window.innerWidth - 0.5) * 2;
      my = (ev.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    var v = new THREE.Vector3(), W = 1, H = 1, noteW = 0;
    function place(p) {
      if (p < 0.92) { noteEl.classList.remove('show'); return; }
      v.set(tx[hiIndex], th[hiIndex] + 0.35, tz[hiIndex]);
      group.updateMatrixWorld();
      v.applyMatrix4(group.matrixWorld).project(camera);
      var px = (v.x * 0.5 + 0.5) * W, py = (-v.y * 0.5 + 0.5) * H;
      if (!noteW) noteW = noteEl.offsetWidth;
      var half = noteW / 2 + 6;
      px = clamp(px, half, W - half);
      noteEl.style.transform = 'translate(' + (px - noteW / 2) + 'px,' + (py - noteEl.offsetHeight - 8) + 'px)';
      noteEl.classList.add('show');
    }

    function frame(now) {
      cmx += (mx - cmx) * 0.05; cmy += (my - cmy) * 0.05;
      var p = update(now);
      group.rotation.y = -0.72 + Math.sin(now * 0.00018) * 0.06 + cmx * 0.16;
      group.rotation.x = cmy * 0.04;
      renderer.render(scene, camera);
      place(p);
    }

    function fit() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) return;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      var d = Math.max(37, 40 / Math.min(camera.aspect, 1.3));
      camera.position.set(0.55, 0.78, 1.0).normalize().multiplyScalar(d);
      camera.lookAt(0, 1.0, 0);
      camera.updateProjectionMatrix();
      noteW = 0;
      if (reduce) { group.rotation.y = -0.72; var p = update(performance.now()); renderer.render(scene, camera); place(p); }
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage); else window.addEventListener('resize', fit);
    fit();

    if (reduce) return;

    var visible = true, running = false;
    function loop(now) {
      if (!visible || document.hidden) { running = false; return; }
      frame(now);
      requestAnimationFrame(loop);
    }
    function start() { if (!running && visible && !document.hidden) { running = true; requestAnimationFrame(loop); } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; start(); }).observe(stage);
    }
    document.addEventListener('visibilitychange', start);
    start();
  });
})();
