/* v13 – bowl slides left and the product details appear on the right */
(() => {
  const row = document.getElementById('bowlRow'); if (!row) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => row.classList.add('split'), 1800); io.disconnect(); } }), { threshold: .55 });
  io.observe(row);
})();
