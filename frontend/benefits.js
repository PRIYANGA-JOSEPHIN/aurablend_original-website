(() => {
  const sec = document.querySelector('#benefits'), base = sec && sec.querySelector('.dc-bl1'), top = sec && sec.querySelector('.dc-tr1');
  if (!base || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  
  const rnd = (a, b) => a + Math.random() * (b - a);
  // Copies burst out of the decoration; the original nut images are never moved
  const burst = tr => {
    const nuts = [...sec.querySelectorAll(tr ? '.dc-tr1,.dc-tr2' : '.dc-bl1,.dc-bl2,.dc-bl3')].filter(n => n.offsetWidth);
    const box = sec.getBoundingClientRect(), small = innerWidth < 701, bits = [];
    for (let i = 0; i < (small ? 34 : 50); i++) {
      const src = nuts[i % nuts.length], r = src.getBoundingClientRect(), dust = i >= (small ? 18 : 24);
      const el = dust ? document.createElement('i') : new Image();
      if (!dust) el.src = 'images/nuts/' + (i % 2 ? 'n1' : 'n4') + '.png';
      el.className = 'nb-bit';
      const size = dust ? 5 : (small ? rnd(24, 44) : rnd(40, 76));
      if (!dust) el.style.width = size + 'px';
      sec.appendChild(el);
      const ang = tr ? rnd(1.6, 3.15) : rnd(-1.65, .1), v = (small ? rnd(240, 470) : rnd(420, 950));
      bits.push({ el, x: r.left - box.left + r.width / 2 - size / 2, y: r.top - box.top + r.height / 2 - size / 2,
        vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, a: rnd(0, 360), spin: rnd(-320, 320) });
    }
    let last = performance.now(), t = 0;
    const step = now => {
      const dt = Math.min(.033, (now - last) / 1000); last = now; t += dt;
      for (const b of bits) {
        const drag = Math.pow(.35, dt);
        b.vx *= drag; b.vy = b.vy * drag + 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
        b.el.style.transform = `translate3d(${b.x}px,${b.y}px,0) rotate(${b.a}deg)`;
        b.el.style.opacity = Math.max(0, Math.min(1, (2.4 - t) / .7));
      }
      if (t < 2.4) requestAnimationFrame(step); else bits.forEach(b => b.el.remove());
    };
    requestAnimationFrame(step);
  };
  // Once per visit each; bottom-left first, top-right slightly after. Each waits until its own decoration is on screen
  // Phones replay the burst each time the decoration scrolls back into view; wider screens play it once
  const watch = (el, tr, delay) => {
    let armed = true;
    new IntersectionObserver(([e], o) => {
      if (e.intersectionRatio >= .25 && armed) { armed = false; if (innerWidth >= 701) o.disconnect(); setTimeout(() => burst(tr), delay); }
      else if (!e.isIntersecting) armed = true;
    }, { threshold: [0, .25] }).observe(el);
  };
  watch(base, false, 0); watch(top, true, 350);
})();
