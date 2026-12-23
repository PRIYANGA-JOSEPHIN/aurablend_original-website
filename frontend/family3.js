/* AuraBlend v12 – section 3: jar flies from section 2 to the boy, he catches it, SUPER!, girl comes from the right to the centre */
(() => {
const $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const kid = $('#spread'), jar2 = $('#jar2'), boy = $('#f3Boy'), bf = [...boy.querySelectorAll('.bf3')], sup = $('#f3Super'), card = $('#f3Card'), kf = [...card.querySelectorAll('.kf3')], jar = $('#jarFly');
if (!kid || !boy) return;
let caught = false, tick = false, pend = 0;
const show = (arr, i) => arr.forEach((f, k) => f.style.opacity = k === i ? 1 : 0);
async function sequence() {
  show(bf, 1); await sleep(320); show(bf, 2); await sleep(380); show(bf, 3); await sleep(420); show(bf, 4);
  await sleep(500); sup.classList.add('on');
  await sleep(1700); boy.classList.add('out'); sup.classList.remove('on');
  await sleep(350); card.classList.add('on'); show(kf, 0);               // the girl comes from the right to the centre
  for (let i = 1; i < kf.length; i++) { await sleep(i === 1 ? 1900 : 1700); show(kf, i); }
}
function frame() {
  tick = false; if (caught) return;
  const vh = innerHeight, kr = kid.getBoundingClientRect(), br = boy.getBoundingClientRect(), jr = jar2.getBoundingClientRect();
  const D = br.top - kr.top, s = -kr.top, s0 = kr.height * .35, s1 = D + br.height * .5 - vh * .55;
  const t = clamp((s - s0) / Math.max(1, s1 - s0));
  if (t <= 0) { jar.style.opacity = 0; return; }
  const land = () => { if (caught) return; caught = true; jar.style.opacity = 0; sequence(); };
  if (t >= .97 && br.top < vh * .85) { land(); return; }
  if (t >= .8 && br.top < vh * .85) { if (!pend) pend = setTimeout(() => { pend = 0; land(); }, 1000); } else if (pend) { clearTimeout(pend); pend = 0; }
  jar.style.opacity = 1;
  const e = ease(t), w0 = jr.width || 120, w1 = br.width * .2, w = lerp(w0, w1, e);
  const x0 = jr.left + jr.width / 2, y0 = jr.top + jr.height / 2, x1 = br.left + br.width * .85, y1 = br.top + br.height * .17;
  jar.style.width = w + 'px';
  jar.style.transform = `translate(${lerp(x0, x1, e) - w / 2}px,${lerp(y0, y1, e) - w * .74 - Math.sin(t * Math.PI) * vh * .22}px) rotate(${Math.sin(t * Math.PI) * 28 + t * 340}deg)`;
}
const req = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); req();
})();
