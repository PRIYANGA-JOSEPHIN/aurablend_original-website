(() => {
  const two = document.querySelector('#spread'), three = document.querySelector('.kids3'),
    stage = document.querySelector('.k3-stage'), from = document.querySelector('#jFull');
  if (!two || !three || !stage || !from) return;
  const frames = [...stage.querySelectorAll('img')], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = 0, started = false;
  const show = i => frames.forEach((f, k) => f.classList.toggle('cur', k === i));
  // Plays the GIF's own 9 frames at its own speed, then holds the last one
  const play = async () => {
    started = true; clearTimeout(timer);
    await Promise.all(frames.map(f => f.decode().catch(() => {})));
    stage.classList.add('play');
    if (still) return show(frames.length - 1);
    let i = 0;
    const next = () => { show(i); if (++i < frames.length) timer = setTimeout(next, 1100); };
    next();
  };
  stage.addEventListener('click', play);

  // A copy of the Section 2 jar flies to the boy's hand; Section 2 is not touched
  const jar = new Image(); jar.src = from.getAttribute('src'); jar.alt = ''; jar.className = 'k3-flyer';
  document.body.appendChild(jar);
  const lerp = (a, b, t) => a + (b - a) * t, d = stage.dataset;
  const frame = () => {
    requestAnimationFrame(frame);
    const a = two.getBoundingClientRect(), b = three.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -a.top / Math.max(1, b.top - a.top)));
    if (p >= .97 && b.bottom > innerHeight * .4 && !started) play();
    if (p < .02 || started) { jar.style.opacity = 0; if (p < .02 && started) { started = false; clearTimeout(timer); stage.classList.remove('play'); show(-1); } return; }
    const s = from.getBoundingClientRect(), h = stage.getBoundingClientRect(), e = p * p * (3 - 2 * p), arc = Math.sin(e * Math.PI);
    const w = lerp(s.width, h.width * d.jw, e), x = lerp(s.left + s.width / 2, h.left + h.width * d.jx, e),
      y = lerp(s.top + s.height / 2, h.top + h.height * d.jy, e) - arc * innerHeight * .16;
    jar.style.opacity = 1; jar.style.width = w + 'px';
    jar.style.transform = `translate3d(${x - w / 2}px,${y - jar.offsetHeight * .52}px,0) perspective(700px) rotateY(${Math.sin(e * Math.PI * 2) * 40}deg) rotate(${e * 360}deg) scale(${1 + arc * .25})`;
  };
  requestAnimationFrame(frame);
})();
