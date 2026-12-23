(() => {
  const sec = document.querySelector('#export'), bowl = sec && sec.querySelector('.ex-c.br');
  if (!bowl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // nuts and leaves fly on curved paths from three corners and drop into the bottom-right bowl
  const go = () => {
    sec.querySelectorAll('.ex-fly').forEach(e => e.remove());
    const box = sec.getBoundingClientRect(), small = innerWidth < 701, n = small ? 24 : 40;
    const at = (el, fx, fy) => { const r = el.getBoundingClientRect(); return [r.left - box.left + r.width * fx, r.top - box.top + r.height * fy]; };
    const from = [['.tl', .35, .35], ['.tr', .6, .35], ['.bl', .35, .55]].map(([s, x, y]) => at(sec.querySelector('.ex-c' + s), x, y));
    const bits = Array.from({ length: n }, (_, i) => {
      const leaf = i % 4 === 3, el = document.createElement(leaf ? 'i' : 'img'), size = small ? rnd(22, 34) : rnd(36, 60);
      if (!leaf) { el.src = `images/nuts/${i % 2 ? 'n1' : 'n4'}.png`; el.alt = ''; el.style.width = size + 'px'; }
      el.className = 'ex-fly'; el.style.opacity = 0; sec.appendChild(el);
      const a = from[i % 3], end = at(bowl, rnd(.35, .78), rnd(.52, .68));
      return { el, a, end, c: [(a[0] + end[0]) / 2 + rnd(-60, 60), Math.max(small ? box.height * .24 : 10, Math.min(a[1], end[1]) - rnd(40, small ? 120 : 220))], d: i * .06, dur: rnd(1.3, 1.9), size, spin: rnd(-600, 600), leaf };
    });
    const t0 = performance.now();
    const step = now => {
      let live = false;
      for (const b of bits) {
        const t = (now - t0) / 1000 - b.d, p = Math.min(1, t / b.dur), after = t - b.dur;
        if (t < 0) { live = true; continue; }
        const q = p * p * (1.6 - .6 * p), m = 1 - q;
        const x = m * m * b.a[0] + 2 * m * q * b.c[0] + q * q * b.end[0];
        let y = m * m * b.a[1] + 2 * m * q * b.c[1] + q * q * b.end[1];
        if (after > 0 && after < .6) y -= Math.abs(Math.sin(after / .6 * Math.PI * 2)) * 16 * (1 - after / .6);
        const o = after > 1.4 ? 1 - (after - 1.4) / .6 : Math.min(1, t * 6);
        b.el.style.opacity = Math.max(0, o);
        b.el.style.transform = `translate3d(${x - b.size / 2}px,${y - b.size / 2}px,0) rotate(${b.spin * p}deg) scale(${small && !b.leaf ? 1 - .3 * q * q : 1})`;
        if (after < 2) live = true; else b.el.remove();
      }
      if (live) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  let armed = true;
  const start = () => new IntersectionObserver(([e], o) => {
    if (e.intersectionRatio >= .4 && armed) { armed = false; if (innerWidth >= 701) o.disconnect(); go(); }
    else if (!e.isIntersecting) armed = true;
  }, { threshold: [0, .4] }).observe(bowl);
  // wait for the bowl image so the landing point is measured from its real size
  bowl.loading = 'eager';
  bowl.complete ? start() : bowl.addEventListener('load', start, { once: true });
})();
