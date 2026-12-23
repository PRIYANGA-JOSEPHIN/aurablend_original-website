/* ============================================================================
   Scene 1 ONLY — real WebGL 3D luxury chocolate studio + brand reveal, built
   with three.js (loaded from CDN in index.html, r128, non-module build).

   This file never touches Scene 2 (#pfw1 / clip1), Scene 3 (#pfw2 / clip2),
   the jar-fill, hero, products, cart, checkout, backend or admin — it only
   draws into its own canvas (#scene1GL) inside #scene1.

   If WebGL isn't available (old device/browser, or three.js failed to load),
   window.Scene1WebGL.supported is false and script.js automatically keeps
   using the existing CSS-only ".scene1-camera" version untouched — nothing
   breaks, it just renders the simpler fallback instead.
   ========================================================================== */
(function () {
  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  var SUPPORTED = (typeof THREE !== 'undefined') && hasWebGL();

  var canvas, renderer, scene, camera, clock;
  var archGroup, mirrorGroup, floorMesh, particles, logoMesh, nameMesh, subMesh, sweepMesh;
  var raf = null, running = false, tStart = 0;
  var LOGO_SRC = 'images/logo.png';

  function buildTextTexture(opts) {
    var scale = Math.min(2, window.devicePixelRatio || 1);
    var w = opts.w * scale, h = opts.h * scale;
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = (opts.weight || 600) + ' ' + (opts.size * scale) + 'px ' + (opts.font || "'Cormorant Garamond', Georgia, serif");
    if (opts.gold) {
      var grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#b78a4c'); grad.addColorStop(.42, '#fdf0cf'); grad.addColorStop(.5, '#f8e2a8');
      grad.addColorStop(.58, '#caa058'); grad.addColorStop(1, '#b78a4c');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = opts.color || '#e9d6ad';
    }
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18 * scale; ctx.shadowOffsetY = 6 * scale;
    try { ctx.letterSpacing = (opts.tracking || 0) + 'px'; } catch (e) {}
    ctx.fillText(opts.text, w / 2, h / 2);
    var tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  /* a flat "arch" frame (doorway molding), extruded for real depth/thickness
     and real lighting — not a flat decal */
  function buildArchGeometry(width, wallH, thickness, depth) {
    var halfW = width / 2;
    var outer = new THREE.Shape();
    outer.moveTo(-halfW, 0);
    outer.lineTo(-halfW, wallH);
    outer.absarc(0, wallH, halfW, Math.PI, 0, true);
    outer.lineTo(halfW, 0);
    outer.lineTo(-halfW, 0);
    var innerHalfW = Math.max(0.05, halfW - thickness);
    var hole = new THREE.Path();
    hole.moveTo(-innerHalfW, 0);
    hole.lineTo(-innerHalfW, wallH);
    hole.absarc(0, wallH, innerHalfW, Math.PI, 0, true);
    hole.lineTo(innerHalfW, 0);
    hole.lineTo(-innerHalfW, 0);
    outer.holes.push(hole);
    return new THREE.ExtrudeGeometry(outer, { depth: depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 24 });
  }

  var FLOOR = -1.15, brand, keyLight, glint, dustTex;
  /* colours are authored in sRGB, lighting runs in linear space */
  function col(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }

  function radialTexture(inner, outer) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256;
    var ctx = cv.getContext('2d'), g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    return t;
  }

  /* procedural photo studio: softboxes that the gold and glossy floor reflect */
  function buildEnvironment() {
    var env = new THREE.Scene(); env.background = col(0x120905);
    [[0xfff0d0, 5, 0, 9, 2, 10, 3], [0xffc47a, 3, -9, 2, 3, 2, 8], [0xffe2b0, 2.2, 9, 3, -2, 1.2, 8], [0xff9d52, 1.2, 0, 1, -10, 12, 1.5]]
      .forEach(function (p) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(p[5], p[6]), new THREE.MeshBasicMaterial({ color: col(p[0]).multiplyScalar(p[1]), side: THREE.DoubleSide }));
        m.position.set(p[2], p[3], p[4]); m.lookAt(0, 0, 0); env.add(m);
      });
    var pm = new THREE.PMREMGenerator(renderer);
    var tex = pm.fromScene(env, 0.04).texture; pm.dispose();
    return tex;
  }

  function brandPlane(tex, w, h, y) {
    tex.encoding = THREE.sRGBEncoding;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
    m.position.y = y; m.renderOrder = 10; brand.add(m);
    return m;
  }

  function buildScene() {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.physicallyCorrectLights = false;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; /* geometry is static: render shadows once */

    scene = new THREE.Scene();
    scene.background = col(0x0d0704);
    scene.fog = new THREE.FogExp2(col(0x1c0d07), 0.045);
    scene.environment = buildEnvironment();
    camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);

    scene.add(new THREE.HemisphereLight(col(0x8a5a36), col(0x120805), 0.55));
    keyLight = new THREE.SpotLight(col(0xffd29a), 2.2, 40, 0.75, 0.8, 1);
    keyLight.position.set(4.5, 7, 6); keyLight.target.position.set(0, FLOOR, -3);
    keyLight.castShadow = true; keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004; keyLight.shadow.radius = 4;
    scene.add(keyLight, keyLight.target);
    var back = new THREE.PointLight(col(0xffb862), 3, 16, 2); back.position.set(0, 1.2, -11); scene.add(back);
    glint = new THREE.PointLight(col(0xfff0cc), 0, 12, 2); scene.add(glint);

    /* semi-transparent gloss floor, so the mirrored arches below read as reflections */
    floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: col(0x241008), metalness: 0.6, roughness: 0.3, envMapIntensity: 0.2, transparent: true, opacity: 0.8 }));
    floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.y = FLOOR; floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    archGroup = new THREE.Group(); mirrorGroup = new THREE.Group();
    mirrorGroup.scale.y = -1; mirrorGroup.position.y = FLOOR * 2;
    scene.add(mirrorGroup, archGroup);
    /* [width, wall height, z, colour, glow] ; the first is a foreground portal the camera flies through */
    [[8.6, 2.9, 3.8, 0x5a3b22, 0], [7.4, 2.3, -9.5, 0x9a7038, 0.1], [6.1, 2.05, -7.3, 0xb08240, 0.08],
     [4.8, 1.8, -5.1, 0xc99a50, 0.07], [3.5, 1.55, -2.9, 0xe0b568, 0.07], [2.2, 1.3, -0.9, 0xf2d290, 0.1]]
      .forEach(function (a) {
        var mat = new THREE.MeshPhysicalMaterial({ color: col(a[3]), metalness: 1, roughness: 0.27, clearcoat: 0.6, clearcoatRoughness: 0.18, emissive: col(a[3]), emissiveIntensity: a[4], envMapIntensity: 1.25 });
        var mesh = new THREE.Mesh(buildArchGeometry(a[0], a[1], 0.18, 0.3), mat);
        mesh.position.set(0, FLOOR, a[2]); mesh.castShadow = mesh.receiveShadow = true;
        archGroup.add(mesh);
        /* thin lit inlay just inside each arch: draws the eye down the corridor */
        var line = new THREE.Mesh(buildArchGeometry(a[0] - 0.36, a[1], 0.022, 0.04), new THREE.MeshBasicMaterial({ color: col(0xffd796) }));
        line.position.set(0, FLOOR, a[2] + 0.2); archGroup.add(line);
      });
    archGroup.children.forEach(function (m) {
      var r = m.clone(); r.material = m.material.clone();
      r.material.transparent = true; r.material.opacity = 0.55; r.material.side = THREE.DoubleSide;
      mirrorGroup.add(r);
    });

    /* warm backlit haze at the vanishing point */
    var halo = new THREE.Mesh(new THREE.PlaneGeometry(20, 13), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(190,112,48,.85)', 'rgba(60,25,8,0)'), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    halo.position.set(0, 0.6, -13); scene.add(halo);

    var COUNT = 220, posArr = new Float32Array(COUNT * 3);
    for (var i = 0; i < COUNT; i++) {
      posArr[i * 3] = (Math.random() - 0.5) * 10;
      posArr[i * 3 + 1] = Math.random() * 4 - 0.8;
      posArr[i * 3 + 2] = Math.random() * 18 - 10;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    dustTex = radialTexture('rgba(255,235,190,1)', 'rgba(255,215,140,0)');
    particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: dustTex, size: 0.06, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(particles);

    sweepMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,240,205,.5)', 'rgba(255,240,205,0)'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    sweepMesh.position.set(-7, 1.4, 1.2); scene.add(sweepMesh);

    /* brand reveal: original logo + wordmark + sub-line, scaled as one to fit any screen */
    brand = new THREE.Group(); brand.position.z = 0.4; scene.add(brand);
    /* soft shade behind the lettering so gold type stays readable over gold arches */
    var scrim = brandPlane(radialTexture('rgba(10,4,2,.82)', 'rgba(10,4,2,0)'), 4.6, 1.7, 0.85);
    scrim.renderOrder = 9; scrim.name = 'scrim';
    logoMesh = brandPlane(new THREE.TextureLoader().load(LOGO_SRC), 1.5, 1.5, 2.05);
    var nameOpts = { text: 'AuraBlend', w: 900, h: 220, size: 150, weight: 700, gold: true, tracking: 2 };
    var subOpts = { text: 'MORINGA SEED CHOCO SPREAD', w: 1000, h: 110, size: 44, weight: 600, font: "Poppins, Arial, sans-serif", color: '#f0ddb4', tracking: 5 };
    nameMesh = brandPlane(buildTextTexture(nameOpts), 3.6, 0.88, 1.05);
    subMesh = brandPlane(buildTextTexture(subOpts), 3.4, 0.374, 0.52);
    /* redraw once the web fonts arrive, so the wordmark never stays in a fallback face */
    if (document.fonts) Promise.all([document.fonts.load("700 100px 'Cormorant Garamond'"), document.fonts.load('600 30px Poppins')]).then(function () {
      [[nameMesh, nameOpts], [subMesh, subOpts]].forEach(function (p) {
        var t = buildTextTexture(p[1]); t.encoding = THREE.sRGBEncoding;
        p[0].material.map.dispose(); p[0].material.map = t;
      });
    }).catch(function () {});

    renderer.shadowMap.needsUpdate = true;
  }

  function resize() {
    if (!renderer || !canvas) return;
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  function tick() {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    var elapsed = performance.now() - tStart, t = elapsed / 1000;

    /* one continuous dolly: low and off-axis, through the portal, settling on the brand.
       quintic ease has zero velocity and acceleration at rest; a slow creep carries into the fade */
    var u = Math.min(1, t / 2.5), e = u * u * u * (u * (u * 6 - 15) + 10);
    e = e * 0.7 + (1 - Math.pow(1 - u, 3)) * 0.3;
    var v = 1 - e, tall = camera.aspect < 1;
    var endZ = tall ? 9.2 : 7.6;
    camera.position.set(
      v * v * -1.5 + 2 * v * e * 0.7,
      v * v * -0.35 + 2 * v * e * 0.55 + e * e * 0.85,
      endZ + v * 5.4 - Math.max(0, t - 1.8) * 0.22);
    camera.fov = 52 - 10 * e; camera.updateProjectionMatrix();
    camera.lookAt(v * 0.5, 0.75 + e * 0.35, -4 + e * 2);
    camera.rotation.z += v * v * 0.025;

    /* keep logo and wordmark inside the frame on narrow phones */
    var visibleW = 2 * (endZ - 0.4) * Math.tan(21 * Math.PI / 180) * camera.aspect;
    brand.scale.setScalar(Math.min(1, visibleW * 0.9 / 3.6));
    brand.position.y = (1 - brand.scale.x) * 1.15;

    var dt = Math.min(0.05, clock.getDelta());
    var pos = particles.geometry.attributes.position.array;
    for (var i = 0; i < pos.length; i += 3) {
      pos[i + 1] += dt * 0.19;
      if (pos[i + 1] > 3.2) pos[i + 1] = -0.8;
    }
    particles.geometry.attributes.position.needsUpdate = true;

    /* travelling highlight that glides across the gold and floor */
    var g = Math.min(1, Math.max(0, (elapsed - 500) / 1700));
    glint.position.set(-5 + g * 10, 1.8, 1.5);
    glint.intensity = Math.sin(g * Math.PI) * 2.4;

    /* brand reveal timeline (ms, matches the CSS version's pacing) */
    var logoIn = Math.min(1, Math.max(0, (elapsed - 150) / 700));
    logoMesh.material.opacity = easeOut(logoIn);
    logoMesh.position.y = 2.05 + (1 - easeOut(logoIn)) * 0.25;

    var nameIn = Math.min(1, Math.max(0, (elapsed - 450) / 700));
    nameMesh.material.opacity = easeOut(nameIn);
    nameMesh.position.y = 1.05 + (1 - easeOut(nameIn)) * 0.18;

    brand.getObjectByName('scrim').material.opacity = easeOut(nameIn);

    var subIn = Math.min(1, Math.max(0, (elapsed - 700) / 600));
    subMesh.material.opacity = easeOut(subIn) * 0.95;

    /* one sweep across the whole studio around the time the wordmark settles */
    var sweepT = (elapsed - 550) / 1500;
    if (sweepT >= 0 && sweepT <= 1) {
      sweepMesh.position.x = -7 + sweepT * 14;
      sweepMesh.material.opacity = Math.sin(sweepT * Math.PI) * 0.35;
    } else {
      sweepMesh.material.opacity = 0;
    }

    renderer.render(scene, camera);
  }

  function start() {
    if (!SUPPORTED) return false;
    canvas = document.getElementById('scene1GL');
    if (!canvas) return false;
    if (!scene || !brand) {
      try { buildScene(); } catch (e) { console.warn('Scene 1 WebGL unavailable, using CSS version', e); return false; }
      clock = new THREE.Clock();
    }
    resize();
    tStart = performance.now();
    running = true;
    cancelAnimationFrame(raf);
    tick();
    window.addEventListener('resize', resize);
    return true;
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    if (brand) brand.children.forEach(function (m) { m.material.opacity = 0; });
    if (logoMesh) logoMesh.material.opacity = 0;
    if (nameMesh) nameMesh.material.opacity = 0;
    if (subMesh) subMesh.material.opacity = 0;
    if (sweepMesh) sweepMesh.material.opacity = 0;
  }

  window.Scene1WebGL = { supported: SUPPORTED, start: start, stop: stop };
})();
