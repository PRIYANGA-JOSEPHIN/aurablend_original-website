/* ============ CONFIG – change these ============ */
const CONFIG = {
  price: 349,                 // price per 200 g jar (₹)
  whatsapp: SITE.whatsapp,    // set in common.js
  autoThrowAfterIntro: true,  // knife is thrown to the kid automatically if the visitor does not scroll
  autoThrowDelay: 4500        // ms to wait after the bread is spread
};
/* ================================================= */

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const inr = n => '₹' + n.toLocaleString('en-IN');
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- responsive video source selection (2026-12-22) ----------
   Runs synchronously, first thing, before the browser gets a chance to fetch
   anything for #pfc1/#pfc2 (they deliberately have no "src" in the HTML — see
   the comment there). Picks ONE source per device and sets it once, so a
   phone never downloads the desktop clip (or vice versa). If the
   device-appropriate 9:16 "_mobile.mp4" file hasn't been produced yet, the
   video's native 'error' event fires on load and we fall back to the
   desktop clip automatically — site keeps working either way, it just won't
   look like the new portrait composition until that file is supplied. */
(function chooseVideoSource() {
  const isMobileViewport = () => innerWidth <= 900; // same breakpoint extra.css uses
  document.querySelectorAll('#procStage video.pf-fg[data-desktop-src]').forEach(v => {
    const desktopSrc = v.dataset.desktopSrc;
    const mobileSrc = v.dataset.mobileSrc;
    const wantMobile = isMobileViewport() && mobileSrc;
    const useFallback = () => {
      if (v.src.endsWith(desktopSrc)) return; // already on the fallback, nothing to do
      v.removeAttribute('data-native-portrait');
      v.src = desktopSrc;
      v.load();
    };
    if (wantMobile) {
      v.addEventListener('error', useFallback, { once: true });
      // once the real portrait file loads, mark it so extra.css's mobile
      // crop-bias (object-position) doesn't fight a composition that's
      // already framed correctly for a 9:16 screen.
      v.addEventListener('loadedmetadata', () => { v.setAttribute('data-native-portrait', ''); }, { once: true });
      v.src = mobileSrc;
    } else {
      v.src = desktopSrc;
    }
  });
})();

/* ---------- ingredient sprites (real nut cut-outs + drawn chips) ---------- */
const IMG = {
  almond: [['images/nuts/n1.png', 300, 141], ['images/nuts/n2.png', 300, 193], ['images/nuts/n3.png', 260, 196]],
  cashew: [['images/nuts/n4.png', 300, 200], ['images/nuts/n5.png', 260, 214]],
  leaf:   [['images/nuts/n6.png', 300, 161]]
};
const SHARD = { almond: '#8a4a28', cashew: '#ecd096', moringa: '#e6e0b0', palm: '#c8801f', cocoa: '#4a2616', butter: '#f0d676', leaf: '#5f9a3e' };
const PALETTE = ['#4a2616', '#6b3720', '#8a4a28', '#e0ad4a', '#f4d58b', '#5f9a3e', '#ecd096', '#3b1d10'];
const SPRITES = ['images/nuts/n1.png', 'images/nuts/n4.png', 'images/nuts/n2.png', 'images/nuts/n6.png', 'images/nuts/n5.png', 'images/nuts/n3.png', 'images/nuts/n4.png', 'images/nuts/n1.png'];
let spriteCount = 0;
function makeSprite(kind, size) {
  const el = document.createElement('div'); el.className = 'sp'; el.dataset.kind = kind;
  let w, h;
  if (IMG[kind]) {
    const [src, nw, nh] = IMG[kind][spriteCount++ % IMG[kind].length];
    const img = document.createElement('img'); img.src = src; img.alt = '';
    const sc = size / Math.max(nw, nh); w = nw * sc; h = nh * sc;
    img.style.width = w + 'px'; img.style.height = h + 'px'; el.appendChild(img);
  } else {
    w = h = size * .62;
    const c = document.createElement('i'); c.className = 'chip ' + kind; c.style.width = w + 'px'; c.style.height = h + 'px';
    el.appendChild(c);
  }
  el.style.width = w + 'px'; el.style.height = h + 'px'; el._w = w; el._h = h;
  return el;
}

/* make sure the full-screen box-reveal / grinder overlay is a direct child of <body>:
   it uses position:fixed to truly center on the viewport, which only works if none of
   its ancestors have an overflow or a transform (the hero section has both) */
(function hoistProcStage() {
  const ps = document.getElementById('procStage');
  if (ps && ps.parentElement !== document.body) document.body.appendChild(ps);
})();

/* some browsers/embedded contexts block autoplay even for muted video until the
   visitor has interacted with the page at least once — retry play() on first
   interaction so the intro clips never get stuck on a frozen frame */
(function autoplayUnlock() {
  const retry = () => document.querySelectorAll('#procStage video').forEach(v => { if (v.paused) v.play().catch(() => {}); });
  ['pointerdown', 'touchstart', 'keydown'].forEach(evt => document.addEventListener(evt, retry, { passive: true }));
})();

/* diagnose + recover from real stalls (slow network, a hiccup in the decoder)
   instead of just hoping they don't happen. 'waiting' fires when playback
   pauses to buffer; 'stalled' fires when the browser expected more data and
   didn't get any. Neither one means the clip is broken — most resolve on
   their own in well under a second once more data arrives — so this only
   nudges playback if the clip is genuinely still stuck a beat later, and
   never fights the deliberate pauses the intro itself makes between scenes. */
(function videoStallRecovery() {
  document.querySelectorAll('#procStage video.pf-fg').forEach(v => {
    let nudgeTimer = null;
    const scheduleNudge = () => {
      clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(() => {
        if (v.paused || v.ended || v.seeking) return;
        if (v.readyState < 3) v.play().catch(() => {}); // HAVE_FUTURE_DATA
      }, 1200);
    };
    v.addEventListener('waiting', scheduleNudge);
    v.addEventListener('stalled', scheduleNudge);
    v.addEventListener('playing', () => clearTimeout(nudgeTimer));
    v.addEventListener('error', () => console.warn('[AuraBlend] video failed to load/decode:', v.id, v.error));
  });
})();

/* ---------- elements ---------- */
const hero = $('#home'), stage = $('#stage'), jarBox = $('#jarBox'), reveal = $('#reveal');
const nutsEl = $('#nuts'), burstEl = $('#burst'), flood = $('#flood'), copy = $('#heroCopy');
const hint = $('#scrollHint'), replayBtn = $('#replay'), skipBtn = $('#skip'), nav = $('#nav');
const pname = $('#pname'), breadWrap = $('#breadWrap'), bread3d = $('#bread3d'), breadSvg = $('#breadSvg');
const hKnife = $('#hKnife'), strokePath = $('#strokePath'), flyKnife = $('#flyKnife');
const kidPage = $('#spread'), kScene = $('#kScene'), kTilt = $('#kTilt'), kKnife = $('#kKnife'), kTable = $('#kTable');
const jar2 = $('#jar2'), jFull = $('#jFull'), jLid = $('#jLid'), jGlow = $('#jGlow'), orbit = $('#orbit'), catchFx = $('#catchFx');
let token = 0, userScrolled = false, introDone = false, thrown = false, throwing = false, mergeDone = false, mergeRunning = false;

/* gooey right edge of the chocolate flood */
(function buildEdge() {
  let d = 'M0 0 H110';
  for (let i = 0; i < 16; i++) d += i === 0 ? ' Q 175 25 110 50' : ' T 110 ' + (50 * (i + 1));
  $('#edge').innerHTML = `<path d="${d} H0 Z"/>`;
})();

/* split brand name / product name into letters */
document.querySelectorAll('.split').forEach(h => {
  let i = 0;
  h.querySelectorAll('em,strong').forEach(part => {
    part.innerHTML = [...part.textContent].map(c => `<span style="--i:${i++}">${c}</span>`).join('');
  });
});
(function splitName() {
  let i = 0;
  ['#pn1', '#pn2'].forEach(sel => {
    const e = $(sel);
    e.innerHTML = [...e.textContent].map(c => `<i style="--i:${i++}">${c === ' ' ? '&nbsp;' : c}</i>`).join('');
  });
})();

const isWide = () => innerWidth > 900;
function centerStage() {          // desktop: jar sits in the middle while the intro plays
  stage.style.transition = 'none';
  if (!isWide()) { stage.style.transform = ''; return; }
  stage.style.transform = 'translateX(0)';
  const h = hero.getBoundingClientRect(), s = stage.getBoundingClientRect();
  stage.style.transform = `translateX(${h.left + h.width / 2 - (s.left + s.width / 2)}px)`;
}

/* keep the real nav bar's measured height in sync, so the full-bleed intro clip
   (#procStage) always starts exactly below the title bar instead of under it —
   on load and whenever the viewport is resized or rotated */
function syncNavHeight() {
  const h = nav.getBoundingClientRect().height;
  if (h) document.documentElement.style.setProperty('--navH', h + 'px');
}
addEventListener('resize', syncNavHeight);
addEventListener('orientationchange', syncNavHeight);

/* ---------- bread + spread (hero, right side) ---------- */
const PATH_LEN = strokePath.getTotalLength();
const KNIFE = { s: .64, angle: 12, lift: 0 };
function knifeAt(t, lift = 0, wob = 0) {
  const p = strokePath.getPointAtLength(PATH_LEN * Math.min(1, Math.max(0, t)));
  hKnife.setAttribute('transform', `translate(${p.x} ${p.y - lift}) rotate(${KNIFE.angle + wob - lift * .25}) scale(${KNIFE.s}) translate(-316 -36)`);
  strokePath.setAttribute('stroke-dashoffset', String(1000 * (1 - Math.max(0, Math.min(1, t - .012)))));
}
function setSpread(t) { knifeAt(t, 0, 0); }
function resetBread() {
  breadWrap.getAnimations().forEach(a => a.cancel());
  breadWrap.classList.remove('in'); hKnife.style.display = '';
  window.heroGirlHide && window.heroGirlHide();
  knifeAt(0, 40, -10); pcShow(0);
}
const pcF = [...document.querySelectorAll('#pcake .pf')];
function pcShow(i) { pcF.forEach((f, k) => f.style.opacity = k === i ? 1 : 0); }
/* pancake: pour -> spread -> strawberries fall -> knife cuts a slice */
async function spreadBread(dur, my) {
  const T = [900, 1000, 1200, 1300, 1000, 1000, 1000];
  for (let i = 1; i < 5; i++) { await sleep(T[i - 1]); if (my !== token) return; pcShow(i); }
}
async function breadArrives(my) {
  breadWrap.classList.add('in');
  const a = breadWrap.animate([
    { transform: 'translateX(70vw) rotate(24deg)', opacity: 0 },
    { transform: 'translateX(-22px) rotate(-6deg)', opacity: 1, offset: .72 },
    { transform: 'translateX(0) rotate(0deg)', opacity: 1 }
  ], { duration: 1300, easing: 'cubic-bezier(.2,.8,.2,1)' });
  await a.finished.catch(() => {}); if (my !== token) return;
  await spreadBread(3000, my);
}

/* ---------- intro ---------- */
function resetIntro() {
  nutsEl.innerHTML = ''; burstEl.innerHTML = ''; $('#promoPulse').classList.remove('show'); ['pfc1','pfc2','pfc1bg','pfc2bg'].forEach(id => { const v = document.getElementById(id); if (v) { v.pause(); v.currentTime = 0; } });
  $('#scene1Logo').getAnimations().forEach(a => a.cancel()); $('#scene1Logo').style.opacity = 0; $('#scene1Logo').classList.remove('shine');
  $('#scene1Particles').innerHTML = ''; $('#scene3Particles').innerHTML = ''; $('#pf2Shine').classList.remove('go'); $('#scene1Sweep').classList.remove('go');
  if (window.Scene1WebGL) window.Scene1WebGL.stop(); $('#scene1').classList.remove('gl');
  [reveal, flood, stage, $('#procStage'), ...$('#procStage').children].forEach(e => e.getAnimations().forEach(a => a.cancel()));
  $('#procStage').style.opacity = 0; [...$('#procStage').children].forEach((f, i) => f.style.opacity = i ? 0 : 1); jarBox.style.opacity = '';
  reveal.style.height = '0px'; reveal.classList.remove('done');
  flood.style.transform = '';
  jarBox.classList.remove('float');
  jarBox.getAnimations().forEach(a => a.cancel());
  document.querySelector('.shine').classList.remove('go');
  copy.classList.remove('show'); hint.classList.remove('show'); replayBtn.classList.remove('show');
  pname.classList.remove('show', 'gone');
  hero.classList.remove('flooded'); nav.classList.add('onlight');
  skipBtn.style.display = '';
  resetBread(); resetKid();
  centerStage();
}

function finish(auto, instant) {
  $('#procStage').getAnimations().forEach(a => a.cancel()); $('#procStage').style.opacity = 0;
  jarBox.getAnimations().forEach(a => a.cancel()); jarBox.style.opacity = ''; jarBox.style.transform = '';

  [reveal, flood].forEach(e => e.getAnimations().forEach(a => a.cancel()));
  nutsEl.innerHTML = ''; burstEl.innerHTML = ''; $('#promoPulse').classList.remove('show'); ['pfc1','pfc2','pfc1bg','pfc2bg'].forEach(id => { const v = document.getElementById(id); if (v) { v.pause(); v.currentTime = 0; } });
  $('#scene1Logo').getAnimations().forEach(a => a.cancel()); $('#scene1Logo').style.opacity = 0; $('#scene1Logo').classList.remove('shine');
  $('#scene1Particles').innerHTML = ''; $('#scene3Particles').innerHTML = ''; $('#pf2Shine').classList.remove('go'); $('#scene1Sweep').classList.remove('go');
  if (window.Scene1WebGL) window.Scene1WebGL.stop(); $('#scene1').classList.remove('gl');
  reveal.style.height = '100%'; reveal.classList.add('done');
  flood.style.transform = 'translateX(0)';
  hero.classList.add('flooded'); nav.classList.remove('onlight');
  pname.classList.add('gone');
  jarBox.classList.add('float');
  stage.style.transition = instant ? 'none' : 'transform 1.3s cubic-bezier(.7,0,.2,1)';
  stage.style.transform = isWide() ? 'translateX(0)' : '';
  const sh = document.querySelector('.shine'); sh.classList.remove('go'); void sh.offsetWidth; sh.classList.add('go');
  copy.classList.add('show'); hint.classList.add('show'); replayBtn.classList.add('show');
  skipBtn.style.display = 'none';
  document.body.classList.remove('locked');
  breadWrap.getAnimations().forEach(a => a.cancel()); breadWrap.classList.add('in'); setSpread(1); pcShow(4);
  introDone = true;
  scheduleAutoThrow();
}
let autoTimer;
function scheduleAutoThrow() {
  clearTimeout(autoTimer);
  if (!CONFIG.autoThrowAfterIntro) return;
  const my = token;
  autoTimer = setTimeout(() => { if (my === token && !userScrolled && scrollY < 40 && !thrown) throwKnife(); }, CONFIG.autoThrowDelay);
}

async function intro() {
  const my = ++token; userScrolled = false; introDone = false; thrown = false; throwing = false; mergeDone = false;
  clearTimeout(autoTimer);
  resetIntro();
  jarBox.style.opacity = 0; // hide the plain empty jar immediately — no flash before the box-reveal takes over
  document.body.classList.add('locked');
  scrollTo(0, 0);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { jarBox.style.opacity = ''; return finish(false, true); }
  await sleep(600); if (my !== token) return;

  const sr = stage.getBoundingClientRect(), jr = jarBox.getBoundingClientRect();
  const jx = jr.left - sr.left, jy = jr.top - sr.top, jw = jr.width, jh = jr.height;
  const cx = jx + jw / 2, cy = jy + jh / 2, ground = jy + jh;
  const size = Math.max(60, Math.min(104, jw * .32));
  const mouth = jy + jh * .14;

  /* 1. PROCESS SHOTS: real almonds/cashews/pistachio/moringa/cocoa -> fall into the grinder ->
        grind to fine powder -> pour out as silky paste. Four real photo frames, each one
        flying/zooming into place rather than a flat crossfade. */
  const proc = $('#procStage');
  const scene1 = $('#scene1');
  const clip1 = { wrap: $('#pfw1'), fg: $('#pfc1'), bg: $('#pfc1bg') };
  const clip2 = { wrap: $('#pfw2'), fg: $('#pfc2'), bg: $('#pfc2bg') };
  jarBox.style.opacity = 0;
  proc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });

  /* scatter a handful of soft gold "dust" particles into a container and let
     them float upward on a loop — used by the luxury intro and (sparingly)
     over the product reveal for a little ambient depth */
  function spawnParticles(container, count) {
    container.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'lux-particle';
      const size = 2 + Math.random() * 3;
      p.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * 100}%;` +
        `top:${35 + Math.random() * 55}%;animation-duration:${3.2 + Math.random() * 2.4}s;` +
        `animation-delay:${Math.random() * 1.4}s`;
      frag.appendChild(p);
    }
    container.appendChild(frag);
  }

  /* Scene 1 only: gold dust at three depths (near/mid/far) instead of one flat
     layer — nearer specks are a little bigger, brighter and faster; far ones
     are smaller, dimmer and softly blurred, for real atmospheric depth.
     Kept separate from the shared spawnParticles() above so Scene 3's dust
     (which also calls spawnParticles) is never touched. */
  function spawnLuxParticles(container, count) {
    container.innerHTML = '';
    const frag = document.createDocumentFragment();
    const DEPTHS = [
      { cls: 'near', size: [3.2, 5], dur: [2.6, 4] },
      { cls: '',     size: [2, 3.2], dur: [3.2, 5] },
      { cls: 'far',  size: [1.2, 2.2], dur: [4, 6.4] }
    ];
    for (let i = 0; i < count; i++) {
      const d = DEPTHS[i % DEPTHS.length];
      const p = document.createElement('span');
      p.className = 'lux-particle' + (d.cls ? ' ' + d.cls : '');
      const size = rand(d.size[0], d.size[1]);
      p.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * 100}%;` +
        `top:${32 + Math.random() * 56}%;animation-duration:${rand(d.dur[0], d.dur[1])}s;` +
        `animation-delay:${Math.random() * 1.6}s`;
      frag.appendChild(p);
    }
    container.appendChild(frag);
  }

  /* Scene 1: a brief, premium 3D-studio moment — layered arches, a reflective
     glossy floor, volumetric light shafts, a gold light sweep, drifting dust
     at several depths and a shimmering wordmark — before the real footage
     takes over. Pure CSS/WAAPI, so it's instant and cheap on any device. */
  async function playLuxuryIntro() {
    scene1.style.opacity = 1;
    // real WebGL studio (three.js) when it's available on this device/browser;
    // scene1-webgl.js reports supported:false if it isn't, and we fall back to
    // the exact CSS-only version below — nothing about Scene 2/3 changes either way
    const useGL = window.Scene1WebGL && window.Scene1WebGL.supported && window.Scene1WebGL.start();
    scene1.classList.toggle('gl', !!useGL);
    if (!useGL) {
      spawnLuxParticles($('#scene1Particles'), 18);
      const logo = $('#scene1Logo');
      logo.classList.remove('shine'); void logo.offsetWidth; logo.classList.add('shine');
      logo.animate([
        { opacity: 0, transform: 'translateY(18px) scale(.92)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0)' }
      ], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      const sweep = $('#scene1Sweep'); sweep.classList.remove('go'); void sweep.offsetWidth; sweep.classList.add('go');
    }
    await sleep(2100); if (my !== token) return;
    // cinematic push-in, crossfading straight into Scene 2 (no black gap —
    // the next clip's fade-in starts immediately after this call resolves)
    scene1.animate([
      { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' },
      { opacity: 0, transform: 'scale(1.07)', filter: 'blur(8px)' }
    ], { duration: 600, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    await sleep(280);
    /* PERF FIX (2026-12-22): Scene1WebGL.stop() used to only be called from
       resetIntro()/finish() — i.e. never between here and the very end of the
       whole intro (jar fill, bread, kid...). That left the three.js render
       loop (shadows + PMREM env + 220 particles, every single frame) running
       the entire time clip1/clip2 are decoding and playing, competing with
       the browser's video decoder for GPU/CPU. This is the main cause of the
       "stuck/laggy" playback reported on clip1 and clip2. Scene 1 is fully
       faded out and invisible by the time we reach here, so stopping its
       render loop now is free visually and frees the GPU for the videos. */
    if (window.Scene1WebGL) window.Scene1WebGL.stop();
    $('#scene1').classList.remove('gl');
  }

  /* small helper: play one clip (its blurred full-bleed backdrop + its sharp,
     uncropped foreground together), full-bleed across the whole screen, and
     resolve once it finishes (or after a safety cap, so a slow/broken clip
     never blocks the intro).

     FIX (2026-12-22) — the old safety cap was a flat 7000ms regardless of the
     clip's real length. clip1.mp4 is actually ~22s and clip2.mp4 ~10s (see
     ffprobe report), so every single play-through of clip1 was being cut off
     after only 7 of its 22 seconds and jumping to the next scene — this is
     what read as the clip "getting stuck"/cutting out, not a buffering
     problem. The cap now tracks the clip's own reported duration (re-armed
     once metadata arrives, if it isn't known yet) plus a small margin, so a
     clip always gets to play in full, and only a genuinely broken/stalled
     clip ever falls back to a fixed cap. 'error' also resolves immediately
     instead of waiting out the cap, so a failed clip never blocks the intro. */
  async function playClip(clip, { slideIn, zoom, prefetchNext } = {}) {
    clip.wrap.style.opacity = 1;
    const frames = zoom ? [
      { transform: 'scale(1.09)', opacity: 0, filter: 'blur(5px)' },
      { transform: 'scale(1)', opacity: 1, filter: 'blur(0)' }
    ] : slideIn ? [
      { transform: 'translateX(4%)', opacity: 0 },
      { transform: 'translateX(0)', opacity: 1 }
    ] : [
      { opacity: 0 },
      { opacity: 1 }
    ];
    clip.wrap.animate(frames, { duration: zoom ? 1000 : slideIn ? 700 : 420, delay: slideIn || zoom ? 0 : 150, easing: 'cubic-bezier(.16,.8,.2,1)', fill: 'forwards' });
    try {
      // .pf-bg no longer has a source or is rendered (true full-bleed .pf-fg
      // cover replaced the blurred-duplicate system — see extra.css), so only
      // the visible clip is played; nothing decodes it twice any more.
      clip.fg.currentTime = 0;
      await clip.fg.play();
    } catch (e) {
      // autoplay was blocked (e.g. not-yet-interacted embedded context) —
      // autoplayUnlock() above retries play() on the visitor's first tap/key,
      // so just let the safety cap below move the intro on if that never comes.
    }
    // once this clip is safely playing, start fetching the *next* clip's full
    // video in the background (it only had its metadata so far — see its
    // preload="metadata" in index.html) so it's ready before this one ends,
    // without having competed with this clip for bandwidth at page load.
    if (prefetchNext && prefetchNext.preload !== 'auto') {
      prefetchNext.preload = 'auto';
      prefetchNext.load();
    }
    await new Promise(res => {
      let settled = false, capTimer;
      const finish = () => {
        if (settled) return; settled = true;
        clip.fg.removeEventListener('ended', finish);
        clip.fg.removeEventListener('error', finish);
        clip.fg.removeEventListener('loadedmetadata', rearm);
        clearTimeout(capTimer);
        res();
      };
      const armCap = () => {
        const d = clip.fg.duration;
        const ms = (isFinite(d) && d > 0) ? Math.ceil(d * 1000) + 1200 : 9000;
        capTimer = setTimeout(finish, ms);
      };
      const rearm = () => { if (!settled) { clearTimeout(capTimer); armCap(); } };
      clip.fg.addEventListener('ended', finish);
      clip.fg.addEventListener('error', finish); // a genuinely broken clip never blocks the intro
      clip.fg.addEventListener('loadedmetadata', rearm, { once: true });
      armCap();
    });
  }

  /* Scene 1: luxury 3D-studio moment */
  await playLuxuryIntro();
  if (my !== token) return;

  /* Scene 2: the grinder footage takes over the full screen with an elegant
     camera-push-in (zoom) entrance — the real ingredient/grind process */
  await playClip(clip1, { zoom: true, prefetchNext: clip2.fg });
  if (my !== token) return;

  /* Scene 3: crossfade into the product reveal — a light sweep and a few
     drifting particles add a touch of depth around the real product video */
  clip1.wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
  clip1.fg.pause(); clip1.bg.pause();
  const clip2Playing = playClip(clip2);
  spawnParticles($('#scene3Particles'), 10);
  $('#pf2Shine').classList.remove('go'); void $('#pf2Shine').offsetWidth; $('#pf2Shine').classList.add('go');
  await clip2Playing;
  if (my !== token) return;

  /* hand off: clip 2 fades away and the glass jar fades in, ready to fill */
  const procOut = proc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
  clip2.fg.pause(); clip2.bg.pause();
  jarBox.style.opacity = ''; jarBox.animate([{ opacity: 0, transform: 'translateY(30px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
  await procOut.finished.catch(() => {}); if (my !== token) return;
  await sleep(900); if (my !== token) return;

  /* 3. the bottle FILLS up with chocolate spread */
  const fill = reveal.animate([{ height: '0px' }, { height: jh + 'px' }], { duration: 2500, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
  const dripT = setInterval(() => {                     // chocolate drips falling from the mouth while it fills
    if (my !== token) return clearInterval(dripT);
    const d = document.createElement('i'); d.className = 'shard';
    const s = rand(7, 13);
    d.style.cssText = `width:${s}px;height:${s * 1.5}px;background:#4a2616;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;left:${cx + rand(-jw * .15, jw * .15)}px;top:${mouth - 10}px`;
    burstEl.appendChild(d);
    d.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${jh * .7}px)`, opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'forwards' }).finished.then(() => d.remove()).catch(() => {});
  }, 70);
  await fill.finished.catch(() => {}); clearInterval(dripT); if (my !== token) return;
  reveal.style.height = '100%'; reveal.classList.add('done');
  nutsEl.innerHTML = '';
  await sleep(250); if (my !== token) return;

  /* 4. BLAST – the full bottle bursts and the product name appears below */
  const by = cy;

  /* promo badge: a gold "100% Natural / Zero Preservatives" pulse flashes beside the jar */
  const promoPulse = $('#promoPulse'); promoPulse.style.left = cx + 'px'; promoPulse.style.top = by + 'px';
  promoPulse.classList.add('show');
  promoPulse.animate([
    { opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' },
    { opacity: 1, transform: 'translate(-50%,-50%) scale(1.08)', offset: .35 },
    { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 },
    { opacity: 0, transform: 'translate(-50%,-50%) scale(.94)' }
  ], { duration: 2200, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  setTimeout(() => { promoPulse.classList.remove('show'); }, 2300);

  /* glitter sparkle layer: bright gold/white glints flung out with the chocolate burst */
  for (let i = 0; i < 46; i++) {
    const g = document.createElement('i'); g.className = 'glint';
    const s = rand(5, 13);
    g.style.cssText = `width:${s}px;height:${s}px;left:${cx - s / 2}px;top:${by - s / 2}px`;
    burstEl.appendChild(g);
    const ang = rand(0, Math.PI * 2), dist = rand(90, 360), delay = rand(0, 220);
    g.animate([
      { transform: 'translate(0,0) scale(.2)', opacity: 0 },
      { transform: `translate(${Math.cos(ang) * dist * .3}px,${Math.sin(ang) * dist * .3}px) scale(1.4)`, opacity: 1, offset: .25 },
      { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist * .85 + 60}px) scale(.3)`, opacity: 0 }
    ], { duration: rand(900, 1500), delay, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }).finished.then(() => g.remove()).catch(() => {});
  }

  /* full-screen shockwave: a gold wave punches out from the jar and covers the whole screen,
     advertisement-style, with a quick screen "vibration" for impact */
  const waveSize = Math.hypot(innerWidth, innerHeight) * 2.3;
  const shock = document.createElement('div'); shock.className = 'shockwave';
  shock.style.cssText = `left:${cx}px;top:${by}px;width:${waveSize}px;height:${waveSize}px`;
  burstEl.appendChild(shock);
  shock.animate([
    { transform: 'translate(-50%,-50%) scale(0)', opacity: .5 },
    { transform: 'translate(-50%,-50%) scale(.55)', opacity: .32, offset: .45 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }
  ], { duration: 1000, easing: 'cubic-bezier(.1,.7,.25,1)', fill: 'forwards' }).finished.then(() => shock.remove()).catch(() => {});

  const vibTarget = document.body;
  vibTarget.animate([
    { transform: 'translate(0,0)' }, { transform: 'translate(-7px,3px)' }, { transform: 'translate(8px,-5px)' },
    { transform: 'translate(-6px,5px)' }, { transform: 'translate(5px,-3px)' }, { transform: 'translate(-3px,2px)' },
    { transform: 'translate(0,0)' }
  ], { duration: 360, easing: 'ease-out' });
  for (let i = 0; i < 120; i++) {
    const p = document.createElement('i'); p.className = 'p';
    const s = rand(5, 20);
    p.style.cssText = `width:${s}px;height:${s}px;background:${PALETTE[i % PALETTE.length]};left:${cx - s / 2}px;top:${by - s / 2}px`;
    burstEl.appendChild(p);
    const ang = rand(0, Math.PI * 2), dist = rand(140, 420);
    p.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist * .8 + 80}px) scale(${rand(.3, 1.6)})`, opacity: 0 }
    ], { duration: rand(800, 1400), easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' });
  }
  /* real nut/leaf cut-outs tumble out through the splash, like the reference shot */
  const burstKinds = ['almond', 'cashew', 'leaf'];
  for (let i = 0; i < 14; i++) {
    const nutEl = makeSprite(burstKinds[i % burstKinds.length], rand(34, 56));
    nutEl.style.left = cx - nutEl._w / 2 + 'px'; nutEl.style.top = by - nutEl._h / 2 + 'px';
    burstEl.appendChild(nutEl);
    const ang = rand(0, Math.PI * 2), dist = rand(120, 320), rot = rand(260, 620) * (i % 2 ? 1 : -1);
    nutEl.animate([
      { transform: 'translate(0,0) rotate(0deg) scale(.6)', opacity: 0 },
      { transform: `translate(${Math.cos(ang) * dist * .5}px,${Math.sin(ang) * dist * .5 - 40}px) rotate(${rot * .5}deg) scale(1.05)`, opacity: 1, offset: .35 },
      { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist * .75 + 100}px) rotate(${rot}deg) scale(.85)`, opacity: 0 }
    ], { duration: rand(1000, 1600), delay: rand(0, 160), easing: 'cubic-bezier(.15,.75,.3,1)', fill: 'forwards' }).finished.then(() => nutEl.remove()).catch(() => {});
  }
  jarBox.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14) rotate(-1.5deg)' }, { transform: 'scale(.97) rotate(1deg)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
  const sh = document.querySelector('.shine'); sh.classList.add('go');
  jarBox.classList.add('float');
  await sleep(350); if (my !== token) return;
  pname.classList.add('show');
  await sleep(2300); if (my !== token) return;

  /* 5. the bottle does a playful merry-go-round spin, then settles back down —
        it stays fully visible the whole time and comes to rest right in its place
        (the stage itself then glides it over to the left as the page settles, below) */
  const spin = jarBox.animate([
    { transform: 'rotate(0deg) scale(1)' },
    { transform: 'rotate(360deg) scale(1.06)', offset: .5 },
    { transform: 'rotate(720deg) scale(1)' }
  ], { duration: 1300, easing: 'cubic-bezier(.3,.65,.25,1)' });
  await spin.finished.catch(() => {}); if (my !== token) return;

  /* 6. chocolate cream floods in from the LEFT and fills the whole page */
  pname.classList.add('gone');
  const fl = flood.animate([
    { transform: 'translateX(calc(-100% - 180px))' }, { transform: 'translateX(0)' }
  ], { duration: 2300, easing: 'cubic-bezier(.55,.05,.25,1)', fill: 'forwards' });
  setTimeout(() => { if (my === token) { hero.classList.add('flooded'); nav.classList.remove('onlight'); } }, 1500);
  await fl.finished.catch(() => {}); if (my !== token) return;

  /* 7. brand reveal: jar slides to its place, name appears, bread arrives from the RIGHT and gets spread */
  flood.style.transform = 'translateX(0)';
  stage.style.transition = 'transform 1.3s cubic-bezier(.7,0,.2,1)';
  stage.style.transform = isWide() ? 'translateX(0)' : '';
  copy.classList.add('show'); replayBtn.classList.add('show');
  skipBtn.style.display = 'none';
  document.body.classList.remove('locked');
  await sleep(900); if (my !== token) return;
  await breadArrives(my); if (my !== token) return;
  hint.classList.add('show');
  introDone = true;
  scheduleAutoThrow();
}

skipBtn.addEventListener('click', () => { token++; finish(false, true); });
replayBtn.addEventListener('click', () => { scrollTo({ top: 0, behavior: 'auto' }); intro(); });

/* ====================================================================
   PAGE 2 – the knife is THROWN from the hero; the girl CATCHES it
   ==================================================================== */
const SCENE = { W: 1122, H: 1402, knifeCx: 553, knifeCy: 790, knifeLen: 397, angle: 14 };
function layoutKid() {
  kTable.style.setProperty('--sh', kScene.offsetHeight + 'px');
}
function resetKid() {
  kidPage.classList.remove('seen');
  kKnife.getAnimations().forEach(a => a.cancel()); kKnife.style.opacity = 0;
  [jFull, jLid, jGlow].forEach(e => e.getAnimations().forEach(a => a.cancel()));
  jFull.style.transition = 'none'; jFull.style.clipPath = ''; jLid.style.transform = ''; jGlow.style.opacity = 0;
  orbit.innerHTML = ''; catchFx.innerHTML = '';
  document.querySelectorAll('#legend li').forEach(li => li.classList.remove('on'));
  flyKnife.getAnimations().forEach(a => a.cancel()); flyKnife.style.opacity = 0;
  const seal = $('.seal'); if (seal) seal.remove();
}

function scrollToY(y, dur) {
  return new Promise(res => {
    const y0 = scrollY, t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur);
      scrollTo(0, y0 + (y - y0) * easeIO(k));
      k < 1 ? requestAnimationFrame(step) : res();
    })(t0);
  });
}

async function throwKnife(afterId) {
  if (thrown || throwing || !introDone) return;
  throwing = true; clearTimeout(autoTimer);
  const html = document.documentElement;
  html.style.scrollSnapType = 'none'; html.style.scrollBehavior = 'auto';
  document.body.classList.add('locked');

  /* where the knife starts (on the bread) */
  const pr = $('#pcake').getBoundingClientRect(), BASE = 260;
  const s0 = pr.width * .4 / BASE, a0 = -18;
  const c0 = { x: pr.left + pr.width * .9, y: pr.top + pr.height * .5 };

  /* where it must land: the girl's hand, once page 2 is scrolled into place */
  const finalScroll = kidPage.offsetTop;
  const W = kScene.offsetWidth, H = kScene.offsetHeight, k = W / SCENE.W;
  const c1 = { x: kScene.offsetLeft + SCENE.knifeCx * k, y: kScene.offsetTop + SCENE.knifeCy / SCENE.H * H };
  const s1 = SCENE.knifeLen * k / BASE, a1 = SCENE.angle;

  const T = (c, a, s) => `translate(${c.x - BASE / 2}px,${c.y - 26}px) rotate(${a}deg) scale(${s})`;
  const apex = { x: lerp(c0.x, c1.x, .45) - 120, y: Math.min(c0.y, c1.y) - innerHeight * .42 };
  const near = { x: c1.x - 30, y: c1.y - 50 };
  hKnife.style.display = 'none';
  carryBread();
  flyKnife.style.opacity = 1;
  const fly = flyKnife.animate([
    { transform: T(c0, a0, s0), offset: 0, easing: 'cubic-bezier(.3,.1,.5,1)' },
    { transform: T({ x: c0.x - 40, y: c0.y - 70 }, a0 - 40, s0 * 1.05), offset: .12, easing: 'cubic-bezier(.3,.1,.5,1)' },
    { transform: T(apex, a0 + 540, lerp(s0, s1, .35) * 1.25), offset: .45, easing: 'cubic-bezier(.4,0,.6,1)' },
    { transform: T(near, a0 + 900, s1 * 1.1), offset: .85, easing: 'cubic-bezier(.2,.8,.3,1)' },
    { transform: T(c1, a1 + 1080, s1), offset: 1 }
  ], { duration: 1750, fill: 'forwards' });
  /* whoosh trail */
  const trail = setInterval(() => {
    const r = flyKnife.getBoundingClientRect();
    const t = document.createElement('i'); t.className = 'trail';
    t.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
    document.body.appendChild(t);
    t.animate([{ opacity: .7, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }], { duration: 500, fill: 'forwards' }).finished.then(() => t.remove());
  }, 45);

  setTimeout(() => kidPage.classList.add('seen'), 500);
  await scrollToY(finalScroll, 1500);
  html.style.scrollBehavior = ''; html.style.scrollSnapType = '';
  await fly.finished.catch(() => {}); clearInterval(trail);

  /* CATCH */
  catchKnife(); thrown = true; throwing = false;
  fly.cancel(); flyKnife.style.opacity = 0;
  document.body.classList.remove('locked');
  await sleep(700);
  runMerge();
  if (afterId) setTimeout(() => $(afterId) && $(afterId).scrollIntoView({ behavior: 'smooth' }), 4200);
}

function catchKnife() {
  kKnife.style.opacity = 1;
  const W = kScene.offsetWidth, a = .006 * W, r = SCENE.angle * Math.PI / 180;
  kKnife.animate([{ transform: 'translate(0,0) rotate(0deg)' }, { transform: `translate(${a * Math.cos(r)}px,${a * Math.sin(r)}px) rotate(.8deg)` }],
    { duration: 850, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
  kTilt.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.035) translateY(6px)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  for (let i = 0; i < 3; i++) {
    const ring = document.createElement('i'); catchFx.appendChild(ring);
    ring.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(11)', opacity: 0 }], { duration: 800, delay: i * 120, easing: 'ease-out', fill: 'forwards' });
  }
  for (let i = 0; i < 18; i++) {                         // little sparkles
    const s = document.createElement('i'); catchFx.appendChild(s);
    s.style.cssText = 'width:8px;height:8px;border:0;background:#ffe29a;margin:-4px;opacity:1';
    const ang = rand(0, 6.28), d = rand(40, 130);
    s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d}px) scale(0)`, opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
  }
}

/* ingredients leave the bowls, merge in the air and pour into the bottle */
async function runMerge() {
  if (mergeDone || mergeRunning) return; mergeRunning = true;
  const W = kScene.offsetWidth, H = kScene.offsetHeight;
  const px = v => v / SCENE.W * W, py = v => v / SCENE.H * H;
  const mouth = { x: px(36 + 158), y: py(880 + 52) };
  const G = { x: px(380), y: py(640) };                      // gathering point
  orbit.style.transform = `translate(${G.x}px,${G.y}px)`;
  const spin = document.createElement('div'); spin.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0';
  orbit.innerHTML = ''; orbit.appendChild(spin);

  const bowls = [
    { k: 'cocoa', x: 475, y: 1215 }, { k: 'palm', x: 715, y: 1185 }, { k: 'cashew', x: 850, y: 1262 },
    { k: 'almond', x: 440, y: 1325 }, { k: 'butter', x: 660, y: 1325 }, { k: 'moringa', x: 965, y: 1215 }
  ];
  const list = [];
  bowls.forEach(b => { for (let j = 0; j < 2; j++) list.push(b); });
  const size = px(70);
  const items = list.map((b, i) => {
    const el = makeSprite(b.k, size * rand(.9, 1.15)); spin.appendChild(el);
    const ang = i / list.length * Math.PI * 2, r = px(78) + (i % 2) * px(30);
    return { el, b, home: { x: Math.cos(ang) * r - el._w / 2, y: Math.sin(ang) * r * .75 - el._h / 2 }, start: { x: px(b.x) - G.x - el._w / 2 + rand(-12, 12), y: py(b.y) - G.y - el._h / 2 } };
  });
  items.forEach(it => { it.el.style.transform = `translate(${it.start.x}px,${it.start.y}px) scale(.2)`; it.el.style.opacity = 0; });

  /* A – leave the bowls, float up to the gathering point */
  const A = items.map((it, i) => it.el.animate([
    { transform: `translate(${it.start.x}px,${it.start.y}px) scale(.2) rotate(0deg)`, opacity: 0 },
    { transform: `translate(${lerp(it.start.x, it.home.x, .3)}px,${Math.min(it.start.y, it.home.y) - py(70)}px) scale(1) rotate(160deg)`, opacity: 1, offset: .45 },
    { transform: `translate(${it.home.x}px,${it.home.y}px) scale(1) rotate(360deg)`, opacity: 1 }
  ], { duration: 1300, delay: i * 90, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }).finished.catch(() => {}));
  await Promise.all(A);

  /* B – they merge: swirl round, glow, then open the lid */
  const swirl = spin.animate([{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(360deg) scale(.82)' }, { transform: 'rotate(720deg) scale(.7)' }], { duration: 1500, easing: 'ease-in-out', fill: 'forwards' });
  jLid.animate([{ transform: 'none' }, { transform: 'translate(-17%,-26%) rotate(-26deg)' }], { duration: 650, delay: 500, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' });
  jGlow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 600, fill: 'forwards' });
  await swirl.finished.catch(() => {});
  swirl.cancel(); spin.style.transform = 'scale(.7)';

  /* C – pour in one by one; the bottle fills */
  jFull.style.transition = 'clip-path .8s cubic-bezier(.3,.6,.2,1)';
  const legend = {}; document.querySelectorAll('#legend li').forEach(li => legend[li.dataset.k] = li);
  let landed = 0;
  const C = items.map((it, i) => {
    const hx = it.home.x, hy = it.home.y;                   // positions are in the (scaled .7) swirl space
    const tx = (mouth.x - G.x) / .7 - it.el._w / 2 * .3 + rand(-px(16), px(16)) / .7, ty = (mouth.y - G.y) / .7 - it.el._h / 2 * .3;
    const an = it.el.animate([
      { transform: `translate(${hx}px,${hy}px) scale(1)`, opacity: 1 },
      { transform: `translate(${lerp(hx, tx, .6)}px,${Math.min(hy, ty) - py(40)}px) scale(.8) rotate(200deg)`, opacity: 1, offset: .55 },
      { transform: `translate(${tx}px,${ty}px) scale(.35) rotate(380deg)`, opacity: .9, offset: .92 },
      { transform: `translate(${tx}px,${ty + py(30)}px) scale(.1)`, opacity: 0 }
    ], { duration: 900, delay: i * 190, easing: 'cubic-bezier(.4,.1,.6,1)', fill: 'forwards' });
    an.finished.then(() => {
      landed++;
      jFull.style.clipPath = `inset(${100 - 84.5 * landed / items.length}% 0 0 0)`;
      const li = legend[it.b.k]; if (li) li.classList.add('on');
      jar2.animate([{ transform: 'translateZ(40px) scale(1)' }, { transform: 'translateZ(40px) scale(1.025,.975)' }, { transform: 'translateZ(40px) scale(1)' }], { duration: 260 });
    }).catch(() => {});
    return an.finished.catch(() => {});
  });
  await Promise.all(C); await sleep(250);

  /* D – lid drops back, sparkle, badge */
  jLid.animate([{ transform: 'translate(-17%,-26%) rotate(-26deg)' }, { transform: 'translate(0,2%) rotate(0deg)', offset: .7 }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  jGlow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
  jar2.animate([{ transform: 'translateZ(40px) scale(1)' }, { transform: 'translateZ(40px) scale(1.07)' }, { transform: 'translateZ(40px) scale(1)' }], { duration: 600, delay: 500, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i'); s.className = 'shard'; orbit.appendChild(s);
    const sz = rand(5, 11);
    s.style.cssText = `width:${sz}px;height:${sz}px;background:${PALETTE[i % PALETTE.length]};border-radius:50%;left:${mouth.x - G.x}px;top:${mouth.y - G.y + py(60)}px`;
    const ang = rand(0, 6.28), d = rand(40, 150);
    s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d * .8}px) scale(0)`, opacity: 0 }], { duration: 1000, delay: 550, easing: 'ease-out', fill: 'forwards' });
  }
  const seal = document.createElement('div'); seal.className = 'seal'; seal.textContent = 'Sealed with goodness ✨';
  kTilt.appendChild(seal);
  mergeDone = true; mergeRunning = false;
}

/* arriving at page 2 without the throw (nav jump, scrollbar drag, touch fling): settle straight into the final scene */
function settleKid() {
  if (thrown || throwing) return;
  thrown = true; hKnife.style.display = 'none';
  kidPage.classList.add('seen'); catchKnife();
  setTimeout(runMerge, 900);
}
new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting && introDone && !thrown && !throwing) settleKid();
  else if (e.isIntersecting && thrown && !mergeDone && !mergeRunning) setTimeout(runMerge, 400);
}), { threshold: .5 }).observe(kidPage);

/* triggers: scroll / swipe / key / click on the hero start the throw */
const heroIdle = () => introDone && !thrown && !throwing && scrollY < 12;
addEventListener('wheel', e => {
  userScrolled = true;
  if (heroIdle() && e.deltaY > 6) { e.preventDefault(); throwKnife(); }
}, { passive: false });
let ty0 = 0;
addEventListener('touchstart', e => { ty0 = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', e => {
  userScrolled = true;
  if (heroIdle() && ty0 - e.touches[0].clientY > 18) { e.preventDefault(); throwKnife(); }
}, { passive: false });
addEventListener('keydown', e => {
  if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && heroIdle()) { e.preventDefault(); throwKnife(); }
});
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href');
  if (id === '#' || id === '#home') return;
  if (!introDone) { e.preventDefault(); return; }
  if (!thrown && scrollY < 12) { e.preventDefault(); throwKnife(id === '#spread' ? null : id); }
});

/* gentle 3D tilt that follows the mouse */
addEventListener('mousemove', e => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  if (scrollY < innerHeight * .6) bread3d.style.transform = `rotateX(${14 - y * 10}deg) rotateY(${-14 + x * 14}deg) rotate(-3deg)`;
  else kTilt.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 5}deg)`;
}, { passive: true });
addEventListener('resize', () => { layoutKid(); centerStage(); syncNavHeight(); });
addEventListener('orientationchange', () => { layoutKid(); centerStage(); syncNavHeight(); });
addEventListener('pageshow', () => { layoutKid(); centerStage(); syncNavHeight(); }); // back/forward-cache restores
if (window.ResizeObserver && hero) {
  // belt-and-suspenders: re-centre the jar whenever the hero's own box actually
  // changes size, even if no 'resize' event fired (some embedded/devtools views)
  new ResizeObserver(() => centerStage()).observe(hero);
}

/* ---------- nav, progress, torn edges, floating nuts, reveal ---------- */
const bar = $('#progress');
addEventListener('scroll', () => {
  nav.classList.toggle('solid', scrollY > 60);
  const h = document.documentElement; bar.style.width = (scrollY / (h.scrollHeight - h.clientHeight) * 100) + '%';
}, { passive: true });

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) {
    const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains('rv'));
    e.target.style.transitionDelay = e.target.classList.contains('rv') ? (sibs.indexOf(e.target) % 6 * 90) + 'ms' : '0ms';
    e.target.classList.add('in'); io.unobserve(e.target);
  }
}), { threshold: .15 });
document.querySelectorAll('.rv').forEach(el => io.observe(el));

document.querySelectorAll('.tear').forEach(t => {
  let d = 'M0 0 H1200 V' + rand(10, 30).toFixed(0);
  for (let x = 1200; x >= 0; x -= 20) d += ` L${x} ${rand(8, 40).toFixed(0)}`;
  t.innerHTML = `<svg viewBox="0 0 1200 46" preserveAspectRatio="none"><path d="${d} Z" fill="${t.dataset.from}"/></svg>`;
  io.observe(t);
});

document.querySelectorAll('[data-float]').forEach(sec => {
  [[4, 14], [90, 30], [6, 62], [88, 74], [47, 92]].forEach(([l, t], i) => {
    const im = document.createElement('img'); im.className = 'fl'; im.src = SPRITES[(i * 2 + 1) % SPRITES.length];
    im.alt = ''; im.style.cssText = `left:${l}%;top:${t}%;width:${rand(46, 78)}px;--r:${rand(-60, 60)}deg;animation-delay:${-rand(0, 6)}s;animation-duration:${rand(5, 9)}s`;
    sec.appendChild(im);
  });
});

addEventListener('load', () => { syncNavHeight(); centerStage(); layoutKid(); intro(); });


/* ===== v3: mobile menu, scroll-spy, contact form ===== */
(() => {
  const nv = $('#nav'), bg = $('#burger');
  if (bg) bg.addEventListener('click', () => nv.classList.toggle('open'));
  document.querySelectorAll('#links a').forEach(a => a.addEventListener('click', () => nv.classList.remove('open')));
  const links = [...document.querySelectorAll('#links a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  addEventListener('scroll', () => {
    let cur = 0;
    secs.forEach((el, i) => { if (el && el.getBoundingClientRect().top < innerHeight * .45) cur = i; });
    links.forEach((a, i) => a.classList.toggle('act', i === cur));
  }, { passive: true });
  const wa = t => open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`, '_blank');
  const e2 = $('#enquire2'); if (e2) e2.addEventListener('click', e => { e.preventDefault(); wa('Hi AuraBlend! I would like to know more about the Moringa Seed Choco Spread.'); });
  const f = $('#cform'); if (f) f.addEventListener('submit', e => { e.preventDefault(); wa(`Hi AuraBlend, I'm ${$('#fName').value} (${$('#fPhone').value}). ${$('#fMsg').value}`); });
  document.querySelectorAll('#gallery .rv, #contact .rv').forEach(el => { if (!el.classList.contains('in')) { const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: .15 }); io.observe(el); } });
})();

/* =================== v5: enjoy card animations + bowl pour =================== */
(() => {
  /* ---- enjoy card trigger on scroll ---- */
  const joyIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const card = en.target;
      const joy = card.dataset.joy;
      setTimeout(() => { card.classList.add('anim'); }, 200);
      setTimeout(() => { card.classList.add('done-anim'); }, 1400);
      joyIO.unobserve(card);
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('.enjoy-card').forEach(c => joyIO.observe(c));

  /* hover re-trigger */
  document.querySelectorAll('.enjoy-card').forEach(card => {
    card.addEventListener('mouseenter', () => {
      card.classList.remove('anim','done-anim');
      void card.offsetWidth;
      setTimeout(() => card.classList.add('anim'), 50);
      setTimeout(() => card.classList.add('done-anim'), 1200);
    });
  });

  /* ---- bowl-pour: ingredient cards ---- */
  const ingIO = new IntersectionObserver(entries => {
    entries.forEach((en, i) => {
      if (!en.isIntersecting) return;
      const card = en.target;
      card.querySelectorAll('.pour-anim').length === 0 && (() => {
        const p = document.createElement('div'); p.className = 'pour-anim'; card.prepend(p);
      })();
      setTimeout(() => { card.classList.add('pour'); }, i * 150);
      setTimeout(() => { card.classList.add('ing-active'); }, i * 150 + 300);
      ingIO.unobserve(card);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.grid.ing .card').forEach(c => ingIO.observe(c));

  /* ---- mobile-friendly touch replay on enjoy cards ---- */
  document.querySelectorAll('.enjoy-card').forEach(card => {
    card.addEventListener('click', () => {
      card.classList.remove('anim','done-anim');
      void card.offsetWidth;
      setTimeout(() => card.classList.add('anim'), 30);
      setTimeout(() => card.classList.add('done-anim'), 1200);
    });
  });

  /* ---- contact form ---- */
  const wa = t => open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`, '_blank');
  const e2 = document.getElementById('enquire2');
  if (e2) e2.addEventListener('click', e => { e.preventDefault(); wa('Hi AuraBlend! I would like to know more about the Moringa Seed Choco Spread.'); });
  const form = document.getElementById('cform');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const n = document.getElementById('fName').value.trim();
    const ph = document.getElementById('fPhone').value.trim();
    const msg = document.getElementById('fMsg').value.trim();
    if (!n || !ph) { alert('Please enter your name and phone.'); return; }
    wa(`Hi AuraBlend, I'm ${n} (${ph}). ${msg}`);
  });
})();

/* ===================== v6 ===================== */
/* the spread bread is carried away after the knife is thrown */
function carryBread() {
  setTimeout(() => window.heroGirlShow && window.heroGirlShow(), 650);
  breadWrap.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(40px,-60px) rotate(-10deg)', opacity: 1, offset: .35 }, { transform: 'translate(70vw,-40vh) rotate(40deg) scale(.5)', opacity: 0 }],
    { duration: 1400, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
}
(() => {
  const $$ = s => document.querySelectorAll(s);
  /* ---------- family: boy performs his 6 poses (3D), shouts SUPER!, then the girl goes "Mmm" ---------- */
  const boy = $('#famBoy'), girl = $('#famGirl'), bFrames = [...$$('#boyFrames .bf')], bSuper = $('#boySuper'), bFx = $('#boyFx');
  const crumbs = (host, x, y, n = 8) => { for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'crumb'; c.style.cssText = `left:${x}%;top:${y}%`; host.appendChild(c);
    c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${rand(-40, 40)}px,${rand(30, 90)}px) rotate(200deg)`, opacity: 0 }], { duration: rand(600, 1100), easing: 'cubic-bezier(.3,0,.8,.5)' }).finished.then(() => c.remove());
  } };
  /* sparkle burst (stars + chocolate drops) around a point of the boy, x/y in % */
  const sparkle = (x, y, n = 10, choc = false) => { for (let i = 0; i < n; i++) {
    const f = document.createElement('i'), sz = rand(7, 15), star = !choc && i % 2 === 0;
    f.className = 'fx ' + (star ? 'star' : 'dot'); f.style.cssText = `left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;` + (star ? '' : `background:${choc ? '#5a2e1a' : '#e0ad4a'}`);
    bFx.appendChild(f); const ang = rand(0, 6.28), d = rand(30, 90);
    f.animate([{ transform: 'translate(0,0) scale(.3) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d}px,${Math.sin(ang) * d - 20}px) scale(1) rotate(${rand(-180, 180)}deg)`, opacity: 0 }], { duration: rand(700, 1200), easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.then(() => f.remove());
  } };
  /* 3D swap between two poses: old one flips away, new one swings in (feet stay on the floor) */
  const swapPose = (from, to, dir = 1) => {
    const o = bFrames[from], n = bFrames[to];
    o.getAnimations().forEach(x => x.cancel()); n.getAnimations().forEach(x => x.cancel());
    o.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${8 * dir}%) rotateY(${58 * dir}deg) scale(.9)` }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
    return n.animate([
      { opacity: 0, transform: `translateX(${-8 * dir}%) rotateY(${-58 * dir}deg) scale(.9)` },
      { opacity: 1, transform: 'translateY(-3%) scale(1.03)', offset: .65 },
      { opacity: 1, transform: 'none' }
    ], { duration: 780, delay: 160, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' }).finished;
  };
  let famRan = true;   /* v12: family scene is driven by family3.js */
  async function family() {
    if (famRan) return; famRan = true;
    boy.classList.add('on'); await sleep(300);
    const N = bFrames.length, STEP = 290;                              // 6 poses play like a short 3D video (~1.8 s)
    for (let k = 1; k < N; k++) {
      const o = bFrames[k - 1], nw = bFrames[k], d = k % 2 ? 1 : -1;
      o.getAnimations().forEach(x => x.cancel()); nw.getAnimations().forEach(x => x.cancel());
      o.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `rotateY(${14 * d}deg) scale(.97)` }], { duration: 340, easing: 'ease-in-out', fill: 'forwards' });
      nw.animate([{ opacity: 0, transform: `rotateY(${-14 * d}deg) scale(.97)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'ease-in-out', fill: 'forwards' });
      if (k === 2) sparkle(52, 30, 6, true); if (k === 3) { sparkle(60, 24, 8, true); crumbs(boy, 58, 22, 6); } if (k === 4) sparkle(34, 18, 8);
      await sleep(STEP);
    }
    sparkle(50, 24, 12);
    bSuper.animate([
      { opacity: 0, transform: 'perspective(600px) translateY(30px) rotateX(60deg) scale(.3)' },
      { opacity: 1, transform: 'perspective(600px) rotateZ(4deg) scale(1.15)', offset: .6 },
      { opacity: 1, transform: 'perspective(600px) rotateZ(-3deg) scale(1)' }
    ], { duration: 450, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'forwards' });
    await sleep(250);
    girl.classList.add('on'); await sleep(800);                        // girl arrives right after the boy (~2 s)
    girl.classList.add('chewing'); $('#yum2').classList.add('show');
    for (let i = 0; i < 4; i++) { crumbs(girl, 24, 18, 6); await sleep(900); }
    girl.classList.remove('chewing');
  }
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) family(); }), { threshold: .3 }).observe($('#famStage'));

  /* ---------- ingredients fall from their cards into the bowl ---------- */
  const sec = $('#ingredients'), layer = $('#pourLayer'), bowl = $('#bowl'), inn = $('#bowlIn'), fill = $('#bowlFill');
  let poured = false;
  const rel = (el, base) => { const r = el.getBoundingClientRect(), b = base.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; };
  function pour() {
    if (poured) return; poured = true;
    const kinds = ['moringa', 'cashew', 'almond', 'palm', 'cocoa', 'butter'];
    const cards = [...$$('.grid.ing .card img')], br = rel(bowl, sec), ir = rel(inn, sec);
    const secR = sec.getBoundingClientRect(), vt = -secR.top + 70;
    const G = 2600, rimY = ir.y + 6, size = Math.max(40, br.w * .17);
    const items = [];
    kinds.forEach((kind, ci) => { for (let j = 0; j < 3; j++) {
      const el = makeSprite(kind, size * rand(.85, 1.15)); layer.appendChild(el);
      const c = cards[ci] ? rel(cards[ci], sec) : { x: br.x, y: vt, w: 60 };
      const x0 = c.x + c.w / 2 + rand(-12, 12) - el._w / 2, y0 = Math.max(c.y + 20, vt) - el._h / 2;
      const tx = br.x + br.w / 2 + rand(-br.w * .26, br.w * .26) - el._w / 2;
      const vy0 = -rand(120, 380), A = .5 * G, B = vy0, C = y0 - rimY;
      const t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
      items.push({ el, x: x0, y: y0, vx: (tx - x0) / t, vy: vy0, rot: rand(0, 360), vr: rand(-420, 420), t0: (ci * 3 + j) * 140, inside: false, rest: false });
    } });
    const vis = br.w * (46 / 300) * 1.9, restBase = vis * .62;
    let last = performance.now(), start = last, landed = 0;
    items.forEach(it => { it.el.style.opacity = 0; });
    (function tick(now) {
      const dt = Math.min(.03, (now - last) / 1000); last = now;
      items.forEach((it, i) => {
        if (it.rest || now - start < it.t0) return;
        it.el.style.opacity = 1;
        it.vy += G * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt;
        if (!it.inside && it.y >= rimY && it.vy > 0) {            // crosses the rim: move into the bowl
          it.inside = true; inn.insertBefore(it.el, fill.nextSibling || null);
          it.x -= ir.x; it.y -= ir.y; it.vx *= .45;
          it.floor = restBase - (landed % 6) * vis * .07 - rand(0, 5); landed++;
        }
        if (it.inside && it.y >= it.floor) {
          it.y = it.floor; it.vy = -it.vy * .38; it.vx *= .5; it.vr *= .5;
          if (Math.abs(it.vy) < 90) { it.rest = true; it.vy = 0; it.vr = 0; }
        }
        it.el.style.transform = `translate(${it.x}px,${it.y}px) rotate(${it.rot}deg)`;
      });
      if (items.every(it => it.rest)) return blend(items);
      requestAnimationFrame(tick);
    })(last);
  }
  async function blend(items) {
    await sleep(500);
    const H = inn.offsetHeight;
    fill.animate([{ height: '0px' }, { height: H * .93 + 'px' }], { duration: 2200, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' });
    items.forEach((it, i) => it.el.animate([{ opacity: 1 }, { opacity: 0, transform: it.el.style.transform + ' scale(.4)' }], { duration: 700, delay: 500 + i * 70, fill: 'forwards' }));
    await sleep(2300);
    bowl.classList.add('wob'); $('#bowlCap').classList.add('show');
    for (let i = 0; i < 14; i++) { const p = document.createElement('i'); p.className = 'shard'; const s = rand(5, 10);
      p.style.cssText = `width:${s}px;height:${s}px;border-radius:50%;background:${PALETTE[i % PALETTE.length]};left:${br(bowl)}px;top:${bowl.offsetTop + 30}px`; layer.appendChild(p);
      p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${rand(-110, 110)}px,${-rand(40, 110)}px) scale(0)`, opacity: 0 }], { duration: 1000, easing: 'ease-out' }).finished.then(() => p.remove()); }
  }
  const br = b => b.offsetLeft + b.offsetWidth / 2 + (b.offsetParent && b.offsetParent !== sec ? b.offsetParent.offsetLeft : 0);

  /* ---------- enjoy cards: realistic looping animations ---------- */
  const KN = c => `<svg class="n ${c}" viewBox="0 0 320 64"><use href="#knifeArt" width="320" height="64"/></svg>`;
  const SC = {
    bread: `<i class="n" style="left:15%;top:29%;width:68%;height:34%;background:radial-gradient(#ecc98a,#e0ad66);border-radius:14%;transform:rotate(-6deg)"></i><i class="n n-choc n-sp" style="left:17%;top:31%;width:64%;height:29%;transform:rotate(-6deg)"></i>${KN('n-kn')}`,
    pancake: `<i class="n" style="left:24%;top:23%;width:52%;height:22%;border-radius:50%;background:radial-gradient(#f0cf8e,#dba75f)"></i><i class="n n-st"></i><i class="n n-choc n-pc"></i>${KN('n-sp2')}`,
    dip: `<i class="n n-rip"></i><b class="n n-berry">🍓</b>`,
    juice: `<i class="n n-swirl"></i><i class="n n-spoon"></i><i class="n n-bub"></i><i class="n n-bub" style="left:54%;animation-delay:.8s"></i>`,
    dessert: `<i class="n n-ball"></i><i class="n n-dz"></i>`
  };
  $$('.enjoy-card').forEach(card => { const st = card.querySelector('.joy-stage'); st.insertAdjacentHTML('beforeend', SC[card.dataset.joy] || ''); });
  const ev = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('anim', e.isIntersecting)), { threshold: .5 });
  $$('.enjoy-card').forEach(c => ev.observe(c));
})();


/* ====================================================================
   HERO – girl on the right (HD frames, keeps moving) once the bread has been carried away
   ==================================================================== */
(() => {
  const g = $('#heroGirl'); if (!g) return;
  const fr = [...g.querySelectorAll('.hg-f')], HOLD = [1150, 1150, 1250, 1250, 1250, 2000];
  let cur = 0, timer = null, inView = true, shown = false;
  const swap = (from, to) => {
    const o = fr[from], n = fr[to];
    o.getAnimations().forEach(a => a.cancel()); n.getAnimations().forEach(a => a.cancel());
    o.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-3%) rotateY(-16deg) scale(.965)' }], { duration: 560, easing: 'ease-in-out', fill: 'forwards' });
    n.animate([{ opacity: 0, transform: 'translateX(3%) rotateY(16deg) scale(.965)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' });
  };
  const tick = () => { const nx = (cur + 1) % fr.length; swap(cur, nx); cur = nx; timer = setTimeout(tick, HOLD[cur]); };
  const run = () => { if (!timer && shown && inView && !document.hidden) timer = setTimeout(tick, HOLD[cur]); };
  const halt = () => { clearTimeout(timer); timer = null; };
  window.heroGirlShow = () => {
    shown = true; g.classList.remove('pop'); g.classList.add('on'); void g.offsetWidth; g.classList.add('pop'); run();
  };
  window.heroGirlHide = () => { shown = false; halt(); g.classList.remove('on', 'pop'); };
  /* pop in again every time the visitor scrolls back to the hero */
  new IntersectionObserver(es => es.forEach(e => {
    inView = e.isIntersecting;
    if (!inView) return halt();
    if (shown) { g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); }
    run();
  }), { threshold: .35 }).observe(hero);
  document.addEventListener('visibilitychange', () => document.hidden ? halt() : run());
})();


/* =========== v8: bowl "video" – nuts fall, cream pours, spoon scoops (continuous blend of the 6 frames) =========== */
(() => {
  const cv = document.getElementById('bowlCv'); if (!cv) return;
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cap = document.getElementById('bowlCap');
  const fr = [0, 1, 2, 3, 4, 5].map(i => { const im = new Image(); im.src = `images/bowl/f${i}.webp`; return im; });
  const SEG = [900, 1500, 1500, 1500, 1200, 2200];          // how long each frame "plays"
  const FADE = 560, TOT = SEG.reduce((a, b) => a + b, 0) + 900;
  const ease = t => t * t * (3 - 2 * t);
  let t0 = 0, run = false, shown = false;
  function draw(t) {
    t %= TOT; let k = 0, acc = 0;
    while (k < 5 && t >= acc + SEG[k]) { acc += SEG[k]; k++; }
    const local = t - acc, last = k === 5;
    const toNext = !last && local > SEG[k] - FADE ? ease((local - (SEG[k] - FADE)) / FADE) : 0;
    const restart = last && local > SEG[5] ? ease((local - SEG[5]) / 900) : 0;       // fade back to the empty bowl
    ctx.clearRect(0, 0, W, H);
    const zoom = 1 + .05 * (t / TOT), dy = Math.sin(t / 900) * 5;
    ctx.save(); ctx.translate(W / 2, H / 2 + dy); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
    ctx.globalAlpha = 1 - Math.max(toNext, restart); ctx.drawImage(fr[k], 0, 0, W, H);
    if (toNext) { ctx.globalAlpha = toNext; ctx.drawImage(fr[k + 1], 0, 0, W, H); }
    if (restart) { ctx.globalAlpha = restart; ctx.drawImage(fr[0], 0, 0, W, H); }
    ctx.restore();
    if (k >= 3 && cap) cap.classList.add('show');
  }
  function loop(now) { if (!run) return; draw(now - t0); requestAnimationFrame(loop); }
  ctx.imageSmoothingQuality = 'high';
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { if (!run) { run = true; if (!shown) { t0 = performance.now(); shown = true; } else t0 = performance.now() - (t0 ? 0 : 0); requestAnimationFrame(loop); } }
    else run = false;
  }), { threshold: .35 }).observe(cv);
  fr[0].onload = () => draw(0);
})();
