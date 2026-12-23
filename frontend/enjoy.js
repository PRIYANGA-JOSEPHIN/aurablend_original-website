(() => {
  const cards = [...document.querySelectorAll('#enjoy .dw-card canvas')];
  if (!cards.length) return;
  const img = {}, names = ['toast', 'plain', 'knife', 'cakes', 'bowl', 'berry', 'berryred', 'glass', 'straw', 'ice'];
  const load = () => Promise.all(names.map(n => new Promise(r => { const i = img[n] = new Image(); i.onload = i.onerror = r; i.src = `images/enjoy/${n}.webp`; })));
  const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), ease = v => (v = clamp(v)) * v * (3 - 2 * v), mix = (a, b, t) => a + (b - a) * t;
  const put = (c, n, x, y, w) => { const i = img[n]; c.drawImage(i, x, y, w, w * i.height / i.width); };
  const shadow = (c, x, y, r) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#3b1d1055'); g.addColorStop(1, '#3b1d1000'); c.save(); c.translate(x, y); c.scale(1, .18); c.translate(-x, -y); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const drop = (c, x, y, r) => { c.fillStyle = '#4a1f0c'; c.beginPath(); c.moveTo(x, y - r * 2.2); c.quadraticCurveTo(x + r * 1.3, y - r * .2, x + r * .8, y + r * .5); c.arc(x, y + r * .2, r * .85, .35, Math.PI - .35); c.quadraticCurveTo(x - r * 1.3, y - r * .2, x, y - r * 2.2); c.fill(); c.fillStyle = '#ffffff70'; c.beginPath(); c.arc(x - r * .3, y, r * .2, 0, TAU); c.fill(); };
  // glossy chocolate stream from y0 to y1 with highlights that travel downwards
  const stream = (c, x, y0, y1, w, t) => {
    const line = (off, width, color, dash) => { c.beginPath(); for (let y = y0; y <= y1; y += 6) { const xx = x + Math.sin(y * .045 - t * 7) * 3 + off; y === y0 ? c.moveTo(xx, y) : c.lineTo(xx, y); } c.lineWidth = width; c.strokeStyle = color; c.lineCap = 'round'; c.setLineDash(dash || []); c.lineDashOffset = -t * 130; c.stroke(); c.setLineDash([]); };
    line(0, w, '#3c1708'); line(-w * .08, w * .65, '#6b2f12'); line(-w * .22, w * .14, '#e7a777aa', [26, 20]);
  };
  const pool = (c, x, y, rx, t) => { for (let k = 0; k < 3; k++) { const p = (t * .9 + k / 3) % 1; c.strokeStyle = `rgba(190,110,65,${.8 * (1 - p)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 8 + p * rx, (8 + p * rx) * .28, 0, 0, TAU); c.stroke(); } };
  const drips = (c, t, list) => list.forEach(([x, y0, y1, offset]) => { const p = (t / 3 + offset) % 1, y = mix(y0, y1, ease(p)); c.globalAlpha = clamp((1 - p) * 4); c.strokeStyle = '#4a1f0c'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y); c.stroke(); drop(c, x, y, 7); c.globalAlpha = 1; });

  const mask = document.createElement('canvas'); mask.width = 400; mask.height = 420; const m = mask.getContext('2d');
  const scenes = [
    (c, t) => { // knife spreads, chocolate builds up stroke by stroke
      const p = (t % 6) / 6, q = clamp(p / .7), rows = 4, row = Math.min(rows - 1, Math.floor(q * rows)), u = q * rows - row;
      const at = (r, v) => [r % 2 ? mix(305, 95, v) : mix(95, 305, v), 165 + r * 42 + Math.sin(v * Math.PI) * 12];
      shadow(c, 200, 372, 180); put(c, 'plain', 20, 120, 360);
      m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, 400, 420); m.lineWidth = 74; m.lineCap = 'round'; m.strokeStyle = '#000';
      for (let r = 0; r <= row; r++) { m.beginPath(); for (let v = 0; v <= (r < row ? 1 : u); v += .05) m.lineTo(...at(r, v)); m.stroke(); }
      m.globalCompositeOperation = 'source-in'; m.drawImage(img.toast, 20, 120, 360, 360 * img.toast.height / img.toast.width);
      c.globalAlpha = 1 - ease((p - .92) / .08); c.drawImage(mask, 0, 0); c.globalAlpha = 1;
      const [x, y] = at(row, u), lift = ease((p - .7) / .1);
      c.save(); c.translate(x + lift * 60, y - lift * 90 - 6); c.rotate(Math.PI * .98 + Math.sin(u * Math.PI) * .12); c.globalAlpha = 1 - ease((p - .84) / .08) + ease((p - .97) / .03); c.drawImage(img.knife, -205, 8, 230, 230 * img.knife.height / img.knife.width); c.restore();
    },
    (c, t) => { // pouring on pancakes
      shadow(c, 200, 392, 180); put(c, 'cakes', 30, 62, 340);
      stream(c, 160, -20, 130, 19, t); pool(c, 160, 132, 62, t);
      drips(c, t, [[92, 138, 232, 0], [142, 162, 290, .45], [306, 134, 252, .72]]);
    },
    (c, t) => { // strawberry dips, comes out coated
      const p = (t % 4.5) / 4.5, down = ease(p / .34), up = ease((p - .52) / .3), y = mix(mix(8, 205, down), 34, up), coated = p > .43;
      shadow(c, 200, 392, 170); put(c, 'bowl', 25, 155, 350);
      c.save(); c.beginPath(); c.rect(0, 0, 400, 222); c.ellipse(200, 218, 145, 34, 0, 0, Math.PI); c.clip();
      c.globalAlpha = Math.min(ease(p / .06), 1 - ease((p - .95) / .05)); put(c, 'berryred', 135, y, 135);
      if (coated) c.drawImage(img.berry, 0, 175, img.berry.width, img.berry.height - 175, 135, y + 175 * 135 / img.berry.width, 135, (img.berry.height - 175) * 135 / img.berry.width);
      c.restore();
      if (p > .3 && p < .68) pool(c, 195, 224, 80, t);
      if (coated && p < .9) { const tip = y + 172; if (tip < 212) { c.strokeStyle = '#4a1f0c'; c.lineWidth = mix(14, 2, up); c.beginPath(); c.moveTo(190, tip - 14); c.quadraticCurveTo(193, (tip + 222) / 2, 195, 222); c.stroke(); } if (up > .7) drop(c, 190, mix(tip, 215, ((p - .74) * 7) % 1), 6); }
    },
    (c, t) => { // straws stir the smoothie
      shadow(c, 200, 398, 110); const gw = 230, gx = 85, gy = 30; c.save(); c.translate(200, 37); c.scale(.63, .63); c.translate(-200, -30);
      [[0, -30], [1.7, 36]].forEach(([ph, dx]) => { const a = Math.sin(t * 2.6 + ph) * .28; c.save(); c.translate(200 + dx * .4 + Math.cos(t * 2.6 + ph) * 16, 120); c.rotate(dx / 200 + a); c.drawImage(img.straw, -20, -118, 42, 128); c.restore(); });
      put(c, 'glass', gx, gy, gw);
      c.save(); c.beginPath(); c.moveTo(122, 125); c.lineTo(278, 125); c.lineTo(255, 345); c.lineTo(145, 345); c.clip(); c.lineCap = 'round';
      for (let k = 0; k < 4; k++) { const a = t * 3.2 + k * 1.6, yy = 160 + k * 46; c.strokeStyle = k % 2 ? '#ffd3dca0' : '#c9365e70'; c.lineWidth = 7; c.beginPath(); c.ellipse(200, yy, 62 - k * 6, 15, Math.sin(t + k) * .12, a, a + 2.4); c.stroke(); } c.restore(); c.restore();
    },
    (c, t) => { // chocolate poured over ice cream
      shadow(c, 200, 388, 180); put(c, 'ice', 25, 75, 350);
      stream(c, 198, -20, 98, 18, t); pool(c, 200, 102, 55, t);
      drips(c, t, [[132, 155, 228, .15], [248, 150, 232, .6], [190, 140, 205, .85]]);
    }
  ];
  // extra realism layered over each scene
  const coil = (c, x, y, t) => { for (let k = 0; k < 3; k++) { const p = (t * .8 + k / 3) % 1; c.strokeStyle = `rgba(78,32,12,${1 - p})`; c.lineWidth = 9 * (1 - p) + 2; c.beginPath(); c.ellipse(x + Math.sin(t * 6 + k) * 6, y - 8 * (1 - p), 10 + p * 34, 4 + p * 10, 0, 0, TAU); c.stroke(); } };
  const splash = (c, x, y, t, n) => { for (let k = 0; k < n; k++) { const p = (t * 1.7 + k / n) % 1, d = k % 2 ? 1 : -1; c.globalAlpha = 1 - p; drop(c, x + d * p * (22 + k * 7), y - Math.sin(p * Math.PI) * (20 + k * 4), 3.2); c.globalAlpha = 1; } };
  const glint = (c, x, y, r, t) => { const a = Math.max(0, Math.sin(t * 2 + x)); c.strokeStyle = `rgba(255,236,214,${a * .8})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r * a, y); c.lineTo(x + r * a, y); c.moveTo(x, y - r * a); c.lineTo(x, y + r * a); c.stroke(); };
  const fx = [
    (c, t) => { const p = (t % 6) / 6; if (p > .7 && p < .92) [[140, 190], [230, 215], [270, 175]].forEach(([x, y], i) => glint(c, x, y, 11, t + i)); },
    (c, t) => { coil(c, 160, 130, t); splash(c, 160, 130, t, 4); glint(c, 225, 135, 12, t); },
    (c, t) => { const p = (t % 4.5) / 4.5; if (p > .3 && p < .44) splash(c, 195, 220, t * 2, 6); glint(c, 120, 205, 11, t); },
    (c, t) => { for (let k = 0; k < 14; k++) { const p = (t * .35 + k * .137) % 1; c.fillStyle = `rgba(255,235,240,${.75 * (1 - p)})`; c.beginPath(); c.arc(170 + (k * 37) % 62 + Math.sin(t * 3 + k) * 5, 265 - p * 130, 1.5 + k % 3, 0, TAU); c.fill(); } glint(c, 165, 130, 10, t); },
    (c, t) => { coil(c, 199, 98, t); splash(c, 199, 98, t, 3); for (let k = 0; k < 26; k++) { const p = (t * .45 + k * .0917) % 1, x = 140 + (k * 53) % 125 + Math.sin(t * 2 + k) * 6, y = -10 + p * p * 190; c.save(); c.translate(x, y); c.rotate(k + t * 4); c.globalAlpha = Math.min(1, (1 - p) * 4); c.fillStyle = ['#e8453c', '#f5c518', '#3fa9f5', '#7bc043', '#ff8fb8'][k % 5]; c.fillRect(-6, -2, 12, 4); c.restore(); } }
  ];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = new Set();
  let ready = false, raf = 0;
  const draw = (cv, t) => { const c = cv.getContext('2d'); c.clearRect(0, 0, 400, 420); const i = cards.indexOf(cv); scenes[i](c, t); fx[i](c, t); };
  const loop = now => { raf = 0; seen.forEach(cv => draw(cv, now / 1000)); if (seen.size) raf = requestAnimationFrame(loop); };
  const run = () => { if (ready && !raf && !still && seen.size) raf = requestAnimationFrame(loop); };
  // only visible cards animate; images load when the section is near
  (() => {
    const vis = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); run(); });
    const near = new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); load().then(() => { ready = true; cards.forEach(cv => draw(cv, 3.6)); run(); }); }, { rootMargin: '600px' });
    near.observe(document.querySelector('#enjoy')); cards.forEach(cv => vis.observe(cv));
  })();
})();
