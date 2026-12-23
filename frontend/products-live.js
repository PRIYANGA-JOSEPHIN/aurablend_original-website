/* Products page only: 3D tilt on the product picture, and refresh when Admin data changed. */
(() => {
  const grid = document.querySelector('#offerGrid');
  if (grid && matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
    grid.addEventListener('pointermove', e => {
      const box = e.target.closest('.of-img'); if (!box) return;
      const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      box.style.transform = `perspective(700px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
    });
    grid.addEventListener('pointerout', e => { const box = e.target.closest('.of-img'); if (box && !box.contains(e.relatedTarget)) box.style.transform = ''; });
  }
  const read = () => Promise.all(['/api/offers', '/api/products'].map(u => fetch(u, { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.text(); }))).then(t => t.join(''));
  let last = read().catch(() => null);
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    try { const before = await last, now = await read(); if (before !== null && now !== before) location.reload(); } catch (e) { /* offline: keep what is shown */ }
  });
})();
