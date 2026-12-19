/* Bridgepoint Solutions: V1 "signal constellation" 3D background.
   Ported from the Concept 3 cinematic V1 preview (local-site-samples/bridgepoint-concept-3-cinematic-v1).
   Additive only: draws behind the existing page. Does not touch content, links, forms or tracking.
   - Lazy: starts after window load, in idle time.
   - Mobile-lite: fewer nodes/packets, lower pixel ratio on small screens or low-memory devices.
   - prefers-reduced-motion: static SVG fallback, Three.js is never loaded.
   - Pauses when the tab is hidden.
   - Scroll choreography follows the live homepage sections: hero (chooser) -> bundles -> FAQ -> contact -> footer. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var stage = doc.getElementById('bpv1-stage');
  if (!stage) return;
  var canvas = doc.getElementById('bpv1-canvas');
  var SELF_SRC = (doc.currentScript && doc.currentScript.src) || new URL('assets/v1-visual.js', location.href).href;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function useStatic() { root.classList.add('bpv1-static'); }
  root.classList.add('bpv1-on');
  if (reduced.matches) { useStatic(); return; }

  function start() {
    var idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 200); };
    idle(function () { boot().catch(function () { useStatic(); }); }, { timeout: 2500 });
  }
  if (doc.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });

  async function boot() {
    var THREE = await import(new URL('./three.module.js', SELF_SRC).href);
    if (reduced.matches) { useStatic(); return; }

    var lite = window.innerWidth < 820 || (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
               (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && window.innerWidth < 1100);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !lite, alpha: true, powerPreference: lite ? 'low-power' : 'high-performance' });
    } catch (e) { useStatic(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060a09, 0.042);
    var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0.3, 1.9, 11.4);

    scene.add(new THREE.AmbientLight(0x16302d, 0.95));
    var rimTeal = new THREE.SpotLight(0x00a3c4, 42, 34, Math.PI * 0.36, 0.7, 1.4);
    rimTeal.position.set(-6, 7.5, -4); scene.add(rimTeal);
    var rimMint = new THREE.SpotLight(0x3ddbb4, 38, 32, Math.PI * 0.38, 0.75, 1.4);
    rimMint.position.set(6.5, 4.5, 5.5); scene.add(rimMint);

    var world = new THREE.Group(); scene.add(world);

    var floor = new THREE.Mesh(new THREE.PlaneGeometry(48, 48),
      new THREE.MeshStandardMaterial({ color: 0x050908, metalness: 0.88, roughness: 0.22 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.75; world.add(floor);
    var grid = new THREE.GridHelper(32, 32, 0x0d3834, 0x091a18);
    grid.position.y = -1.74; grid.material.opacity = 0.36; grid.material.transparent = true; world.add(grid);

    function makeGlowTex(inner, mid) {
      var c = doc.createElement('canvas'); c.width = 256; c.height = 256;
      var ctx = c.getContext('2d');
      var g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, inner); g.addColorStop(0.38, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    }
    var underGlow = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), new THREE.MeshBasicMaterial({
      map: makeGlowTex('rgba(61,219,180,0.42)', 'rgba(0,163,196,0.14)'),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    underGlow.rotation.x = -Math.PI / 2; underGlow.position.set(1.6, -1.72, 0); world.add(underGlow);

    var netGroup = new THREE.Group(); world.add(netGroup);
    var nodeCount = lite ? 26 : 42;
    var nodes = [];
    var haloTex = makeGlowTex('rgba(255,255,255,0.95)', 'rgba(61,219,180,0.36)');
    var haloTexTeal = makeGlowTex('rgba(255,255,255,0.92)', 'rgba(0,163,196,0.38)');
    var sphereGeo = new THREE.SphereGeometry(0.09, lite ? 10 : 14, lite ? 10 : 14);
    var seed = 42;
    function rand() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }

    for (var i = 0; i < nodeCount; i++) {
      var isMint = i % 2 === 0;
      var angle = (i / nodeCount) * Math.PI * 2 + rand() * 0.4;
      var rad = 1.6 + rand() * 3.1;
      var scatter = new THREE.Vector3(Math.cos(angle) * rad * 1.15, (rand() - 0.35) * 3.1, Math.sin(angle) * rad * 0.72);
      var u = i / (nodeCount - 1);
      var xBridge = (u - 0.5) * 9.2;
      var archY = i % 2 === 0 ? Math.sin(u * Math.PI) * 2.55 - 0.35 : Math.sin(u * Math.PI) * 0.55 - 0.85;
      var archZ = ((i % 3) - 1) * 0.58;
      var bridgePos = new THREE.Vector3(xBridge, archY, archZ);
      var isHub = i === nodeCount - 1 || i === Math.floor(nodeCount * 0.5) || i === Math.floor(nodeCount * 0.25);
      var mesh = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: isHub ? 0xffffff : (isMint ? 0x3ddbb4 : 0x00c8eb) }));
      mesh.scale.setScalar(isHub ? 1.55 : 0.8 + rand() * 0.55);
      mesh.position.copy(scatter);
      netGroup.add(mesh);
      var sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: isMint ? haloTex : haloTexTeal, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        opacity: isHub ? 0.92 : 0.62 }));
      sprite.scale.setScalar(isHub ? 1.6 : 0.72);
      mesh.add(sprite);
      nodes.push({ mesh: mesh, scatter: scatter, bridgePos: bridgePos, phase: rand() * Math.PI * 2 });
    }

    var pairs = [];
    for (var j = 0; j < nodeCount; j++) {
      if (j + 1 < nodeCount) pairs.push([j, j + 1]);
      if (j + 2 < nodeCount) pairs.push([j, j + 2]);
      if (j + 3 < nodeCount && j % 2 === 0) pairs.push([j, j + 3]);
      if (j + 5 < nodeCount && j % 4 === 0) pairs.push([j, j + 5]);
    }
    var linePositions = new Float32Array(pairs.length * 6);
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    var lineMat = new THREE.LineBasicMaterial({ color: 0x3ddbb4, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending });
    netGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    var packetCount = lite ? 10 : 18;
    var packets = [];
    var pktGeo = new THREE.SphereGeometry(0.052, 10, 10);
    for (var k = 0; k < packetCount; k++) {
      var pair = pairs[(k * 7) % pairs.length];
      var pm = new THREE.Mesh(pktGeo, new THREE.MeshBasicMaterial({ color: k % 2 ? 0xa6ffea : 0x8ef1ff }));
      netGroup.add(pm);
      packets.push({ mesh: pm, a: pair[0], b: pair[1], speed: 0.35 + (k % 4) * 0.12, off: k / packetCount });
    }
    var hubRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.01, 10, 96),
      new THREE.MeshBasicMaterial({ color: 0x00a3c4, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending }));
    hubRing.rotation.x = Math.PI * 0.42; netGroup.add(hubRing);

    function isSmall() { return window.innerWidth < 820; }
    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      if (isSmall()) { netGroup.position.set(0, 0.85, 0); netGroup.scale.setScalar(0.58); }
      else { netGroup.position.set(2.3, 0.05, 0); netGroup.scale.setScalar(0.92); }
      measure();
    }

    var pointerX = 0, pointerY = 0, targetPX = 0, targetPY = 0;
    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', function (e) {
        targetPX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetPY = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    // One camera keyframe per live homepage section, in page order.
    var keyframes = [
      { pos: [0.3, 1.85, 11.4], look: [1.5, 0.2, 0],  rotY: -0.15 }, // hero / chooser: loose constellation
      { pos: [-1.8, 1.3, 9.8],  look: [1.4, 0.1, 0],  rotY: 0.22 },  // bundles: nodes start linking
      { pos: [2.2, 2.5, 9.6],   look: [1.1, 0.0, 0],  rotY: -0.28 }, // FAQ
      { pos: [3.8, 1.2, 8.2],   look: [2.2, 0.15, 0], rotY: 0.12 },  // contact
      { pos: [0.8, 1.9, 10.6],  look: [1.6, 0.1, 0],  rotY: -0.18 }  // footer: full signal bridge
    ];
    var sectionEls = [
      doc.querySelector('.chooser'),
      doc.getElementById('bundles'),
      doc.getElementById('faq'),
      doc.querySelector('.home-contact-section'),
      doc.querySelector('.site-footer')
    ];
    var anchors = [];
    function measure() {
      var max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
      anchors = sectionEls.map(function (el, idx) {
        if (!el) return idx / (sectionEls.length - 1);
        var top = el.getBoundingClientRect().top + window.scrollY;
        // section is "reached" when its top passes ~45% of the viewport
        return Math.min(1, Math.max(0, (top - window.innerHeight * 0.45) / max));
      });
      anchors[0] = 0;
      for (var n = 1; n < anchors.length; n++) anchors[n] = Math.max(anchors[n], anchors[n - 1] + 0.001);
      anchors[anchors.length - 1] = Math.min(1, Math.max(anchors[anchors.length - 1], anchors[anchors.length - 2] + 0.001));
      if (anchors[anchors.length - 1] < 1) anchors[anchors.length - 1] = 1;
    }
    window.addEventListener('resize', resize);
    window.addEventListener('load', measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(doc.body);
    resize();

    function lerp(a, b, t) { return a + (b - a) * t; }
    var scrollNorm = 0;
    function readScroll() {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      scrollNorm = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    }
    window.addEventListener('scroll', readScroll, { passive: true });
    readScroll();
    var smoothScroll = scrollNorm;

    // Map page scroll to a chapter position 0..4 using the live section anchors.
    function chapterPos(s) {
      for (var n = 0; n < anchors.length - 1; n++) {
        if (s <= anchors[n + 1]) return n + (s - anchors[n]) / (anchors[n + 1] - anchors[n]);
      }
      return anchors.length - 1;
    }

    var raf = 0, running = false, firstFrame = true;
    var clock = new THREE.Clock();
    var lastT = 0, liteAccum = 0;

    function animate() {
      if (!running) return;
      raf = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();
      if (lite) { // ~30 fps on mobile-lite
        liteAccum += t - lastT; lastT = t;
        if (liteAccum < 1 / 32) return;
        liteAccum = 0;
      }

      smoothScroll += (scrollNorm - smoothScroll) * 0.065;
      pointerX += (targetPX - pointerX) * 0.06;
      pointerY += (targetPY - pointerY) * 0.06;

      var scaled = Math.min(keyframes.length - 1, Math.max(0, chapterPos(smoothScroll)));
      var idx = Math.min(keyframes.length - 2, Math.floor(scaled));
      var frac = scaled - idx;
      frac = frac * frac * (3 - 2 * frac);
      var k0 = keyframes[idx], k1 = keyframes[idx + 1];

      camera.position.set(
        lerp(k0.pos[0], k1.pos[0], frac) + pointerX * 0.45,
        lerp(k0.pos[1], k1.pos[1], frac) - pointerY * 0.28,
        lerp(k0.pos[2], k1.pos[2], frac));
      camera.lookAt(isSmall() ? 0 : lerp(k0.look[0], k1.look[0], frac), lerp(k0.look[1], k1.look[1], frac), lerp(k0.look[2], k1.look[2], frac));

      // Constellation -> signal bridge across the page's sections
      var bridgeBlend = scaled / (keyframes.length - 1);
      var easedBlend = bridgeBlend * bridgeBlend * (3 - 2 * bridgeBlend);

      for (var n = 0; n < nodeCount; n++) {
        var nd = nodes[n];
        var driftX = Math.sin(t * 0.6 + nd.phase) * 0.12 * (1 - easedBlend * 0.55);
        var driftY = Math.cos(t * 0.75 + nd.phase) * 0.12 * (1 - easedBlend * 0.55);
        nd.mesh.position.lerpVectors(nd.scatter, nd.bridgePos, easedBlend);
        nd.mesh.position.x += driftX; nd.mesh.position.y += driftY;
      }
      var posArr = lineGeo.attributes.position.array;
      for (var p = 0; p < pairs.length; p++) {
        var a = nodes[pairs[p][0]].mesh.position, b = nodes[pairs[p][1]].mesh.position;
        posArr[p * 6] = a.x; posArr[p * 6 + 1] = a.y; posArr[p * 6 + 2] = a.z;
        posArr[p * 6 + 3] = b.x; posArr[p * 6 + 4] = b.y; posArr[p * 6 + 5] = b.z;
      }
      lineGeo.attributes.position.needsUpdate = true;
      lineMat.opacity = 0.2 + easedBlend * 0.48;
      for (var q = 0; q < packets.length; q++) {
        var pk = packets[q];
        pk.mesh.position.lerpVectors(nodes[pk.a].mesh.position, nodes[pk.b].mesh.position, (t * pk.speed + pk.off) % 1);
      }
      netGroup.rotation.y = lerp(k0.rotY, k1.rotY, frac) + Math.sin(t * 0.25) * 0.05;
      hubRing.rotation.z = t * 0.18;
      hubRing.scale.setScalar(0.85 + easedBlend * 0.45);
      renderer.render(scene, camera);
      if (firstFrame) { firstFrame = false; stage.classList.add('is-live'); }
    }

    function syncRun() {
      var should = !doc.hidden;
      if (should && !running) { running = true; if (firstFrame) clock.start(); animate(); }
      else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    }
    doc.addEventListener('visibilitychange', syncRun);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; cancelAnimationFrame(raf); stage.classList.remove('is-live'); useStatic(); });
    syncRun();

    if (reduced.addEventListener) reduced.addEventListener('change', function () {
      if (reduced.matches) { running = false; cancelAnimationFrame(raf); stage.classList.remove('is-live'); useStatic(); }
    });
  }
})();
