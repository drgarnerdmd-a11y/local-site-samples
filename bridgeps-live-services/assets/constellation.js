/* Bridgepoint Solutions homepage: Concept 3 premium glowing constellation.
   Ported from local-site-samples/bridgepoint-concept-3-premium/assets/v1-visual-premium.js
   (same nodes, filaments, packets, hub ring and scroll keyframes). Changes for the live site:
   lazy start after window load, Three.js resolved relative to this file, desktop/mobile placement.
   Does not touch content, links, forms or tracking. */
(function () {
  var doc = document;
  var stage = doc.getElementById('bpcs-stage');
  var canvas = doc.getElementById('bpcs-canvas');
  if (!stage || !canvas) return;
  doc.documentElement.classList.add('bpcs-on');

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function useStatic() { stage.classList.remove('is-live'); doc.documentElement.classList.add('bpcs-static'); }
  if (reduced.matches) { useStatic(); return; }

  var SELF = (doc.currentScript && doc.currentScript.src) || location.href;
  function start() {
    var idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 200); };
    idle(function () {
      import(new URL('./three.module.js', SELF).href).then(function (THREE) {
        init(THREE);
      }).catch(function () {
        useStatic();
      });
    }, { timeout: 2500 });
  }
  if (doc.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });

  function init(THREE) {
    if (reduced.matches) { useStatic(); return; }

    var isMobile = window.innerWidth < 820;
    var lite = isMobile || (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
               (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && window.innerWidth < 1100);

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !lite,
        alpha: true,
        powerPreference: lite ? 'low-power' : 'high-performance'
      });
    } catch (e) {
      useStatic();
      return;
    }

    // Upgrade 5: Mobile DPR strictly clamped to 1.5 (desktop <= 2)
    function applyPixelRatio() {
      var cap = 1.5; // DPR capped at 1.5 on all screens
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    }
    applyPixelRatio();
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060a09, 0.044);
    var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0.3, 1.9, 11.4);

    scene.add(new THREE.AmbientLight(0x16302d, 0.95));
    var rimTeal = new THREE.SpotLight(0x00a3c4, 40, 34, Math.PI * 0.36, 0.7, 1.4);
    rimTeal.position.set(-6, 7.5, -4);
    scene.add(rimTeal);
    var rimMint = new THREE.SpotLight(0x3ddbb4, 36, 32, Math.PI * 0.38, 0.75, 1.4);
    rimMint.position.set(6.5, 4.5, 5.5);
    scene.add(rimMint);

    var world = new THREE.Group();
    scene.add(world);

    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 48),
      new THREE.MeshStandardMaterial({ color: 0x050908, metalness: 0.88, roughness: 0.24 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.75;
    world.add(floor);

    var grid = new THREE.GridHelper(32, 32, 0x0d3834, 0x091a18);
    grid.position.y = -1.74;
    grid.material.opacity = 0.34;
    grid.material.transparent = true;
    world.add(grid);

    function makeGlowTex(inner, mid) {
      var c = doc.createElement('canvas');
      c.width = 128; c.height = 128;
      var ctx = c.getContext('2d');
      var g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, inner);
      g.addColorStop(0.32, mid);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }
    var texMint = makeGlowTex('rgba(255,255,255,1)', 'rgba(61,219,180,0.45)');
    var texTeal = makeGlowTex('rgba(235,255,255,0.95)', 'rgba(0,163,196,0.45)');

    var netGroup = new THREE.Group();
    world.add(netGroup);

    var N = lite ? 16 : 26;
    var nodes = [];
    var nodeGeo = new THREE.SphereGeometry(0.11, 14, 14);
    var matTeal = new THREE.MeshStandardMaterial({ color: 0x00a3c4, emissive: 0x00a3c4, emissiveIntensity: 1.5, roughness: 0.25 });
    var matMint = new THREE.MeshStandardMaterial({ color: 0x3ddbb4, emissive: 0x3ddbb4, emissiveIntensity: 1.8, roughness: 0.2 });
    var matHub = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3ddbb4, emissiveIntensity: 2.2, roughness: 0.15 });

    for (var i = 0; i < N; i++) {
      var frac = i / (N - 1);
      var archX = -4.2 + frac * 8.4;
      var archY = -0.3 + Math.sin(frac * Math.PI) * 2.55 + ((i % 2 === 0) ? 0.3 : -0.35);
      var archZ = Math.sin(frac * Math.PI * 2) * 0.7;
      var ang = i * 2.39996;
      var rad = 2.6 + (i % 5) * 0.75;
      var scat = new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang * 1.3) * 1.7 + 0.85, Math.sin(ang) * rad * 0.75);
      var isHub = (i === N - 1);
      var mat = isHub ? matHub : (i % 3 === 0 ? matMint : matTeal);
      var mesh = new THREE.Mesh(nodeGeo, mat);
      if (isHub) mesh.scale.setScalar(1.9);
      else if (i % 4 === 0) mesh.scale.setScalar(1.25);
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: (isHub || i % 3 === 0) ? texMint : texTeal,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: isHub ? 0.92 : 0.65
      }));
      spr.scale.setScalar(isHub ? 2.4 : 1.15);
      mesh.add(spr);
      mesh.position.copy(scat);
      netGroup.add(mesh);
      nodes.push({ mesh: mesh, scatter: scat, bridgePos: new THREE.Vector3(archX, archY, archZ), phase: i * 0.7 });
    }

    var pairs = [];
    for (var j = 0; j < N - 1; j++) {
      pairs.push([j, j + 1]);
      if (j + 2 < N && j % 2 === 0) pairs.push([j, j + 2]);
      if (j + 4 < N && j % 3 === 0) pairs.push([j, j + 4]);
    }
    var linePos = new Float32Array(pairs.length * 6);
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    var lineMat = new THREE.LineBasicMaterial({ color: 0x3ddbb4, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending });
    netGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    var packets = [];
    var pkGeo = new THREE.SphereGeometry(0.055, 8, 8);
    var pkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var pkCount = lite ? 7 : 15;
    for (var k = 0; k < pkCount; k++) {
      var pr = pairs[(k * 3) % pairs.length];
      var pm = new THREE.Mesh(pkGeo, pkMat);
      netGroup.add(pm);
      packets.push({ mesh: pm, a: pr[0], b: pr[1], speed: 0.24 + (k % 5) * 0.08, off: k * 0.19 });
    }

    var hubRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.02, 12, 48),
      new THREE.MeshBasicMaterial({ color: 0x3ddbb4, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
    );
    hubRing.position.copy(nodes[N - 1].bridgePos);
    netGroup.add(hubRing);

    // Camera keyframes synced to normalized 0..1 scroll progress
    var keys = [
      { cx: 1.4, cy: 1.65, cz: 11.4, tx: 1.1, ty: 0.55, tz: 0.0, rotY: -0.18, blend: 0.18 },
      { cx: 0.5, cy: 2.35, cz: 9.8,  tx: 0.4, ty: 0.7,  tz: 0.0, rotY: 0.14,  blend: 0.58 },
      { cx: -0.6, cy: 1.85, cz: 8.6, tx: 0.2, ty: 0.85, tz: 0.0, rotY: 0.34,  blend: 0.92 },
      { cx: 0.3, cy: 2.05, cz: 9.4,  tx: 0.6, ty: 0.8,  tz: 0.0, rotY: 0.12,  blend: 1.00 }
    ];

    function lerp(a, b, t) { return a + (b - a) * t; }
    var targetScroll = 0, smoothScroll = 0;
    var pointerX = 0, pointerY = 0;

    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', function (e) {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
        pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    function onResize() {
      applyPixelRatio();
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    window.addEventListener('resize', onResize, { passive: true });
    onResize();
    function place() {
      if (window.innerWidth < 820) { netGroup.position.set(0.4, 0.2, 0); netGroup.scale.setScalar(0.8); }
      else { netGroup.position.set(2.6, -0.1, 0); netGroup.scale.setScalar(1); }
    }
    window.addEventListener('resize', place, { passive: true });
    place();

    var clock = new THREE.Clock();
    var raf = 0;
    var running = false;
    var firstFrame = true;
    var stageInView = true;

    // Upgrade 5: Pause rendering when offscreen or tab is hidden
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        stageInView = entries[0] ? entries[0].isIntersecting : true;
        syncRun();
      }, { threshold: 0.01 });
      io.observe(stage);
    }

    function animate() {
      if (!running) return;
      raf = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();

      // Upgrade 1: Read Lenis/GSAP normalized scroll progress if available
      if (typeof window.__bpScrollProgress === 'number') {
        targetScroll = window.__bpScrollProgress;
      } else {
        var max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
        targetScroll = Math.min(1, Math.max(0, window.scrollY / max));
      }

      smoothScroll += (targetScroll - smoothScroll) * 0.08;
      var seg = smoothScroll * (keys.length - 1);
      var idx = Math.min(keys.length - 2, Math.floor(seg));
      var frac = seg - idx;
      var k0 = keys[idx], k1 = keys[idx + 1];

      camera.position.set(
        lerp(k0.cx, k1.cx, frac) + pointerX * 0.32,
        lerp(k0.cy, k1.cy, frac) - pointerY * 0.18,
        lerp(k0.cz, k1.cz, frac)
      );
      camera.lookAt(lerp(k0.tx, k1.tx, frac), lerp(k0.ty, k1.ty, frac), lerp(k0.tz, k1.tz, frac));

      var blend = lerp(k0.blend, k1.blend, frac);
      var easedBlend = blend * blend * (3 - 2 * blend);

      for (var n = 0; n < N; n++) {
        var nd = nodes[n];
        var driftX = Math.sin(t * 0.65 + nd.phase) * 0.14 * (1 - easedBlend * 0.55);
        var driftY = Math.cos(t * 0.75 + nd.phase) * 0.12 * (1 - easedBlend * 0.55);
        nd.mesh.position.lerpVectors(nd.scatter, nd.bridgePos, easedBlend);
        nd.mesh.position.x += driftX;
        nd.mesh.position.y += driftY;
      }

      var posArr = lineGeo.attributes.position.array;
      for (var p = 0; p < pairs.length; p++) {
        var a = nodes[pairs[p][0]].mesh.position;
        var b = nodes[pairs[p][1]].mesh.position;
        posArr[p * 6] = a.x; posArr[p * 6 + 1] = a.y; posArr[p * 6 + 2] = a.z;
        posArr[p * 6 + 3] = b.x; posArr[p * 6 + 4] = b.y; posArr[p * 6 + 5] = b.z;
      }
      lineGeo.attributes.position.needsUpdate = true;
      lineMat.opacity = 0.2 + easedBlend * 0.48;

      for (var q = 0; q < packets.length; q++) {
        var pk = packets[q];
        pk.mesh.position.lerpVectors(
          nodes[pk.a].mesh.position,
          nodes[pk.b].mesh.position,
          (t * pk.speed + pk.off) % 1
        );
      }

      netGroup.rotation.y = lerp(k0.rotY, k1.rotY, frac) + Math.sin(t * 0.24) * 0.04;
      hubRing.position.copy(nodes[N - 1].mesh.position);
      hubRing.rotation.z = t * 0.18;
      hubRing.scale.setScalar(0.85 + easedBlend * 0.42);

      renderer.render(scene, camera);
      if (firstFrame) {
        firstFrame = false;
        stage.classList.add('is-live');
      }
    }

    function syncRun() {
      var should = !doc.hidden && stageInView && !reduced.matches;
      if (should && !running) {
        running = true;
        if (firstFrame) clock.start();
        animate();
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    }

    doc.addEventListener('visibilitychange', syncRun);
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      running = false;
      cancelAnimationFrame(raf);
      useStatic();
    });
    if (reduced.addEventListener) {
      reduced.addEventListener('change', function () {
        if (reduced.matches) {
          running = false;
          cancelAnimationFrame(raf);
          useStatic();
        }
      });
    }
    syncRun();
  }
})();