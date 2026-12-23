/* AuraBlend v10 extras */
(() => {
const $ = s => document.querySelector(s);
const home = document.body.dataset.page === 'home';

/* ---------- 1. Nuts fly from the girl's table into the ingredients bowl (scroll-linked) ---------- */
function nutFlight() {
  const kid = $('#spread'), img = $('#kImg'), bowl = $('#bowlStage');
  if (!kid || !img || !bowl || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const layer = document.createElement('div'); layer.className = 'nutfly'; document.body.appendChild(layer);
  const N = innerWidth < 700 ? 9 : 14, nuts = [];
  for (let i = 0; i < N; i++) {
    const el = document.createElement('img'); el.src = `images/nuts/n${i % 6 + 1}.png`; el.alt = ''; layer.appendChild(el);
    nuts.push({ el, sx: .42 + Math.random() * .4, dx: (Math.random() - .5) * .5, dy: .1 + Math.random() * .25, spin: (Math.random() < .5 ? -1 : 1) * (360 + Math.random() * 540), d: i / N * .38 });
  }
  let landed = 0, tick = false;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
  function frame() {
    tick = false;
    const k = kid.getBoundingClientRect(), im = img.getBoundingClientRect(), b = bowl.getBoundingClientRect(), vh = innerHeight, vw = innerWidth;
    const s = -k.top, s0 = k.height * .12, D = b.top - k.top + b.height / 2, s1 = D - vh * .58;
    const t = clamp((s - s0) / Math.max(1, s1 - s0));
    const ex = b.left + b.width / 2, ey = b.top + b.height * .36;
    nuts.forEach((n, i) => {
      const ti = clamp((t - n.d) / .62);
      if (ti <= 0 || ti >= 1) { n.el.style.opacity = 0; if (ti >= 1 && !n.hit) { n.hit = 1; if (++landed === 1) catchFx(); } if (ti <= 0) n.hit = 0; return; }
      const e = ease(ti), sx = im.left + im.width * n.sx, sy = im.top + im.height * .84;
      const x = sx + (ex - sx) * e + Math.sin(ti * Math.PI) * n.dx * vw * .5 + (1 - e) * 0;
      const y = sy + (ey - sy) * e - Math.sin(ti * Math.PI) * vh * n.dy * 1.4;
      const sc = ti < .12 ? ti / .12 : (ti > .88 ? 1 - (ti - .88) / .12 * .5 : 1);
      n.el.style.opacity = ti > .94 ? (1 - ti) / .06 : 1;
      n.el.style.transform = `translate(${x - 27}px,${y - 20}px) rotate(${n.spin * ti}deg) scale(${sc})`;
    });
    if (t < .5) { landed = 0; nuts.forEach(n => n.hit = 0); }
  }
  function catchFx() { bowl.classList.remove('ab-catch'); void bowl.offsetWidth; bowl.classList.add('ab-catch'); }
  const req = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', req, { passive: true, capture: true }); addEventListener('resize', req); req();
}

/* ---------- 2. Highlight sections (home + product page) ---------- */
const HTML = `
<section class="no1" id="no1"><div class="in-w rv2">
  <span class="crown">👑</span>
  <div class="stars"><i>★</i><i>★</i><i>★</i><i>★</i><i>★</i></div>
  <h2><span>World’s No.1 Moringa Seed Choco Spread</span></h2>
  <p>The first choco spread built around the power of moringa seed kernel — blended with cashew, almond, jaggery and cocoa. Lab tested. FSSAI compliant. Made in India.</p>
</div></section>

<section class="jx" id="inside"><div class="jx-in">
  <div class="jx-art"><img class="jx-jar" src="images/kid/jar.webp" alt="AuraBlend Moringa Seed Choco Spread jar" loading="lazy"><img class="jx-b b1" src="images/nuts/n1.png" alt="" loading="lazy"><img class="jx-b b2" src="images/nuts/n4.png" alt="" loading="lazy"><img class="jx-b b3" src="images/ing/moringa.png" alt="" loading="lazy"><img class="jx-b b4" src="images/ing/cocoa.png" alt="" loading="lazy"></div>
  <div class="jx-txt"><h2>World No.1 Healthy Product</h2><p>Goodness of Nature. Deliciousness in Every Jar.</p>
  <ul><li>🌿 Natural ingredients</li><li>🍃 Moringa seed goodness</li><li>🌰 Nuts and rich chocolate taste</li><li>😋 A delicious everyday treat</li></ul></div>
</div></section>

<section class="xs dk" id="certified"><div class="in-w"><div class="lab">
  <a class="cert rv2" href="docs/lab-test-report.pdf" target="_blank" rel="noopener" aria-label="Open lab test report"><img src="images/lab-report.webp" alt="MATS laboratory test report for AuraBlend Moringa Seed Choco Spread" loading="lazy"></a>
  <div class="rv2"><span class="seal">✅ Lab Tested · Food Certificate</span>
    <h2>Proof you can <em>read</em>, not just taste</h2>
    <p class="ld" style="margin-bottom:6px">Independently analysed at MATS Laboratory Services (Report No. 2026072237, 08 Aug 2026). Values per 100 g.</p>
    <div class="cnt"><div><b data-n="18.88" data-d="2">0</b><small>g Protein</small></div><div><b data-n="11.05" data-d="2">0</b><small>g Dietary fibre</small></div><div><b data-n="592.84" data-d="0">0</b><small>kcal Energy</small></div></div>
    <table class="nt"><tr><td>Fat / oil content</td><td>42.44 g</td></tr><tr><td>Saturated fat</td><td>4.69 g</td></tr><tr><td>Trans fat</td><td>Below quantification (&lt;0.05 g)</td></tr><tr><td>Carbohydrate</td><td>33.84 g</td></tr><tr><td>Total sugar / added sugar</td><td>17.79 g / 16.90 g</td></tr></table>
    <a class="btn2" href="docs/lab-test-report.pdf" target="_blank" rel="noopener">View full test report (PDF)</a>
    <small class="fn">Report applies to the sample tested only.</small></div>
</div></div></section>`;

function sections() {
  if ($('#no1')) return;
  const box = document.createElement('div'); box.innerHTML = HTML;
  const anchor = home ? $('#export') : $('.order-band');
  if (!anchor) return;
  anchor.before(...box.children);
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const el = e.target; el.classList.add('in'); io.unobserve(el);
    el.querySelectorAll?.('.cring circle[data-l]').forEach(c => { c.style.strokeDasharray = `${c.dataset.l} 440`; c.style.strokeDashoffset = c.dataset.o; });
    el.querySelectorAll?.('[data-n]').forEach(c => { const n = +c.dataset.n, d = +c.dataset.d, t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 1600); c.textContent = (n * (1 - Math.pow(1 - p, 3))).toFixed(d); if (p < 1) requestAnimationFrame(f); })(t0); });
  }), { threshold: .25 });
  const jx = $('#inside'); if (jx) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { jx.classList.add('on'); o.disconnect(); } }, { threshold: .25 }).observe(jx);
  document.querySelectorAll('.xs .rv2,.no1 .rv2').forEach(el => io.observe(el));
}


/* ---------- v12: video-style scroll highlights for section 4 onwards ---------- */
function highlights() {
  const secs = ['#ingredients', '#benefits', '#enjoy', '#export', '#no1', '#certified'].map(s => $(s)).filter(Boolean);
  const heads = [], cards = [];
  secs.forEach(sec => {
    sec.classList.add('hlsec');
    const h = sec.querySelector('h2'); if (h && !h.dataset.sp) {
      h.dataset.sp = 1; h.classList.remove('rv'); h.style.opacity = 1; h.style.transform = 'none';
      const walk = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) f.append(t); else { const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = t; f.append(sp); } }); c.replaceWith(f); }
        else if (c.nodeType === 1) walk(c);
      }); walk(h); heads.push([h, [...h.querySelectorAll('.w')]]);
    }
    const groups = sec.querySelectorAll('.grid,.ej-grid,.checks');
    groups.forEach(g => { const items = [...g.children].filter(c => c.nodeType === 1); items.forEach(i => i.classList.add('fxc')); cards.push(items); });
  });
  const vh = () => innerHeight; let tk = false;
  function run() {
    tk = false; const H = vh();
    heads.forEach(([h, ws]) => {
      const r = h.getBoundingClientRect(), p = Math.min(1, Math.max(0, (H * .92 - r.top) / (H * .42))), n = ws.length;
      ws.forEach((w, i) => { const on = p * (n + 1) > i + .3; if (on !== w.classList.contains('on')) { w.classList.toggle('on', on); if (on) { w.classList.add('flash'); setTimeout(() => w.classList.remove('flash'), 700); } } });
    });
    cards.forEach(items => {
      let best = null, bd = 9;
      items.forEach(el => {
        const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > H + 100) return;
        const d = ((r.top + r.height / 2) - H / 2) / H, ad = Math.abs(d);
        el.style.scale = String(1 - Math.min(.04, ad * .08));
        if (ad < bd) { bd = ad; best = el; }
      });
      items.forEach(el => el.classList.toggle('hl', el === best && bd < .38));
    });
  }
  const rq = () => { if (!tk) { tk = true; requestAnimationFrame(run); } };
  addEventListener('scroll', rq, { passive: true }); addEventListener('resize', rq); rq();
}
function marquee() {
  if (!home || $('.mq') || !$('#ingredients')) return;
  const m = document.createElement('div'); m.className = 'mq';
  const t = '<span>Moringa Seed</span><b>●</b><span>Nuts 80%</span><b>●</b><span>Jaggery 15%</span><b>●</b><span>Cocoa Powder &amp; Cocoa Butter 5%</span><b>●</b><span>No Palm Oil</span><b>●</b>';
  m.innerHTML = '<div>' + t + t + '</div>'; $('#ingredients').before(m);
}

function init() { sections(); marquee(); highlights(); }
if (home) { init(); } else { document.readyState === 'loading' ? addEventListener('DOMContentLoaded', init) : init(); }
})();
