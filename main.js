/* =========================================================
   Afterlife Innovations — page choreography (GSAP)
   ========================================================= */
gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
document.body.classList.add('loading');
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- number helpers ---------- */
function fmt(v, dec, sep) {
  let s = (+v).toFixed(dec || 0);
  if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return s;
}
function countUp(el, dur = 1.4) {
  const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), sep = el.dataset.sep;
  const o = { v: 0 };
  gsap.to(o, { v: to, duration: dur, ease: 'power3.out', onUpdate: () => el.textContent = fmt(o.v, dec, sep) });
}
function scramble(el, finalText, dur = 0.8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration: dur, ease: 'none', onUpdate: () => {
      const n = Math.floor(o.p * finalText.length);
      el.textContent = finalText.slice(0, n) + [...finalText.slice(n)].map(c => /[\s\-·.,%]/.test(c) ? c : chars[Math.random() * chars.length | 0]).join('');
    }, onComplete: () => el.textContent = finalText
  });
}

/* ---------- UI hooks used by twin.js ---------- */
window.AfterlifeUI = {
  playPanel(el) {
    $$('.cnum', el).forEach(n => countUp(n, 1.2));
    if (el.id === 'panelCell') {
      const o = { v: 0 }; const ring = $('#socRing');
      gsap.to(o, { v: 71, duration: 1.4, ease: 'power3.out', onUpdate: () => { $('#socVal').textContent = Math.round(o.v); ring.style.strokeDashoffset = 314.16 * (1 - o.v / 100); } });
      gsap.fromTo($$('.pbar i', el), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 1.1, stagger: .08, ease: 'power3.out' });
      gsap.fromTo($$('.thermo i', el), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 1, stagger: .1 });
      const est = $('.kalman .est', el), len = est.getTotalLength();
      gsap.fromTo(est, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.out' });
      gsap.fromTo($$('.kalman .meas circle', el), { opacity: 0, scale: 0, transformOrigin: 'center' }, { opacity: 1, scale: 1, stagger: .03, duration: .3 });
    }
    if (el.id === 'panelData') gsap.fromTo($$('.chain li, .power-note', el), { x: 24, opacity: 0 }, { x: 0, opacity: 1, stagger: .1, duration: .5, ease: 'power3.out' });
    if (el.id === 'panelMaterial') gsap.fromTo($$('.layer', el), { y: -40, opacity: 0, rotateX: 60 }, { y: 0, opacity: 1, rotateX: 18, stagger: .14, duration: .7, ease: 'back.out(1.6)' });
    if (el.id === 'panelPack') gsap.fromTo($$('.pd, .pd-health .h', el), { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: .06, duration: .5, ease: 'power3.out' });
  }
};

/* Kalman demo dots */
(function () {
  const g = $('.kalman .meas'); if (!g) return;
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i <= 30; i++) {
    const x = i * 10, base = 40 - Math.sin(i / 5) * 3 - i * 0.12;
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', base + (Math.random() - .5) * 18); c.setAttribute('r', 1.8);
    g.appendChild(c);
  }
})();

/* ---------- nav ---------- */
$('#navBurger').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
$$('#navLinks a').forEach(a => a.addEventListener('click', () => $('#navLinks').classList.remove('open')));
ScrollTrigger.create({ start: 80, onUpdate: s => $('#nav').classList.toggle('scrolled', s.scroll() > 80) });
(function navTheme() {
  const nav = $('#nav'); let last = 0;
  gsap.ticker.add(() => {
    const now = performance.now(); if (now - last < 120) return; last = now;
    const el = document.elementsFromPoint(innerWidth / 2, nav.offsetHeight + 4).find(e => !nav.contains(e));
    const sec = el && el.closest('section');
    nav.classList.toggle('on-light', !!(sec && sec.classList.contains('light')));
  });
})();
$('#yr').textContent = new Date().getFullYear();

/* =========================================================
   HERO — phoenix flight into the cell
   ========================================================= */
const embers = (function () {
  const c = $('#embers'), g = c.getContext('2d');
  let W, H, parts = [], src = null;
  const resize = () => { const dpr = Math.min(devicePixelRatio, 2); W = c.offsetWidth; H = c.offsetHeight; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  resize(); addEventListener('resize', resize);
  const spawn = (x, y, burst) => parts.push({
    x, y, vx: (Math.random() - .5) * (burst ? 6 : 1.2), vy: burst ? (Math.random() - .5) * 6 : -Math.random() * 1.2 - .2,
    life: 1, decay: .006 + Math.random() * (burst ? .02 : .012), r: Math.random() * 2.4 + .6, hue: 0
  });
  function frame() {
    g.clearRect(0, 0, W, H);
    if (Math.random() < .35) spawn(Math.random() * W, H + 10);
    if (src) { const p = src(); if (p) for (let k = 0; k < 4; k++) spawn(p.x + (Math.random() - .5) * 14, p.y + (Math.random() - .5) * 14); }
    g.globalCompositeOperation = 'lighter';
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vx *= .985; p.vy = p.vy * .985 - .01; p.life -= p.decay;
      g.beginPath(); g.fillStyle = `hsla(0,0%,${70 + p.life * 30}%,${p.life * .75})`;
      g.arc(p.x, p.y, p.r * (0.6 + p.life), 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  }
  gsap.ticker.add(frame);
  return {
    trail(fn) { src = fn; },
    burst(x, y, n = 120) { for (let i = 0; i < n; i++) spawn(x, y, true); }
  };
})();

function phoenixScreenPos() {
  const r = $('#phxBody').getBoundingClientRect(), h = $('#hero').getBoundingClientRect();
  if (!r.width) return null;
  return { x: r.left + r.width / 2 - h.left, y: r.top + r.height * 0.3 - h.top };
}

function heroIntro() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  // wing flaps around the shoulders
  gsap.set('#wingL', { transformOrigin: '46.6% 42.2%' });
  gsap.set('#wingR', { transformOrigin: '54.8% 42.2%' });
  const flapL = gsap.fromTo('#wingL', { rotation: 6 }, { rotation: -38, scaleY: .82, duration: .3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  const flapR = gsap.fromTo('#wingR', { rotation: -6 }, { rotation: 38, scaleY: .82, duration: .3, yoyo: true, repeat: -1, ease: 'sine.inOut' });

  const W = $('#emblem').offsetWidth;
  gsap.set('#phx', { opacity: 1, scale: .42, x: -W * 2.6, y: -W * .55 });
  gsap.set('#emTail', { scaleY: 0, opacity: 0, transformOrigin: '50% 81%' });
  gsap.set('#emBattery', { opacity: 0, y: 30 });

  tl.from('.hero-title .w', { yPercent: 115, rotate: 4, duration: 1.1, stagger: .07, ease: 'power4.out' }, 0.2)
    .from('.eyebrow', { opacity: 0, y: 14, duration: .6 }, 0.1)
    .to('#emBattery', { opacity: .35, y: 0, duration: 1, ease: 'power2.out' }, 0.2)
    .add(() => embers.trail(phoenixScreenPos), 0.3)
    .to('#phx', {
      duration: 3.3, ease: 'power1.inOut',
      motionPath: { path: [{ x: -W * 2.6, y: -W * .55 }, { x: -W * 1.7, y: W * .25 }, { x: -W * .9, y: -W * .45 }, { x: -W * .2, y: -W * .15 }, { x: W * .25, y: -W * .35 }, { x: 0, y: -W * .12 }, { x: 0, y: 0 }], curviness: 1.3 }
    }, 0.3)
    .to('#phx', { keyframes: [{ rotation: 14, duration: .8 }, { rotation: -12, duration: .9 }, { rotation: 10, duration: .8 }, { rotation: -4, duration: .5 }, { rotation: 0, duration: .3 }], ease: 'sine.inOut' }, 0.3)
    .to('#phx', { scale: 1, duration: 3.1, ease: 'power2.in' }, 0.5)
    .add(() => { embers.trail(null); flapL.kill(); flapR.kill(); gsap.to(['#wingL', '#wingR'], { rotation: 0, scaleY: 1, duration: .45, ease: 'back.out(2)' }); }, 3.45)
    // lock-in: the logo forms
    .add(() => { const r = $('#emblem').getBoundingClientRect(), h = $('#hero').getBoundingClientRect(); embers.burst(r.left + r.width / 2 - h.left, r.top + r.height * .55 - h.top, 180); }, 3.6)
    .to('#emBattery', { opacity: 1, duration: .4, ease: 'power1.out' }, 3.6)
    .fromTo('#emRing', { scale: .2, opacity: 1 }, { scale: 2.2, opacity: 0, duration: 1.3, ease: 'power2.out' }, 3.6)
    .fromTo('#emGlow', { opacity: 0 }, { opacity: 1, duration: 1 }, 3.6)
    .to('#emTail', { scaleY: 1, opacity: 1, duration: .9, ease: 'back.out(1.6)' }, 3.7)
    .fromTo('#emTag span, #emTag small', { opacity: 0, y: 12, letterSpacing: '.6em' }, { opacity: 1, y: 0, letterSpacing: '.22em', duration: 1, stagger: .15 }, 4.0)
    .fromTo('.hero-sub, .hero-ctas, .hero-meta', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, stagger: .12 }, 1.4)
    .fromTo('#heroBadge', { opacity: 0, y: 16, scale: .9 }, { opacity: 1, y: 0, scale: 1, duration: .6, ease: 'back.out(2)' }, 4.5)
    .add(() => {
      gsap.to('#emblem', { y: -10, duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('#wingL', { rotation: -3, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('#wingR', { rotation: 3, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to('#emGlow', { opacity: .55, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }, 4.6);
  return tl;
}

// hero parallax on scroll-out
gsap.to('.hero-stage', { yPercent: 18, scale: .9, opacity: .4, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero-copy', { yPercent: -12, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: '30% top', end: 'bottom top', scrub: true } });

/* =========================================================
   ABOUT — hand-drawn annotations
   ========================================================= */
function drawPath(p) { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); return l; }
$$('.anno path, .note path, #aboutCell .draw').forEach(drawPath);
const aboutTl = gsap.timeline({ scrollTrigger: { trigger: '.about-statement', start: 'top 75%' } });
aboutTl.from('.about-statement', { y: 50, opacity: 0, duration: 1, ease: 'power3.out' })
  .to('.anno[data-anno=circle] path', { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, .5)
  .fromTo('.note-a', { opacity: 0, y: 10, rotate: -6 }, { opacity: 1, y: 0, rotate: -3, duration: .6 }, .9)
  .to('.note-a path', { strokeDashoffset: 0, duration: .6, stagger: .2 }, 1)
  .to('.anno[data-anno=underline] path', { strokeDashoffset: 0, duration: .7, stagger: .25, ease: 'power2.out' }, 1.3)
  .fromTo('.note-b', { opacity: 0, y: 10, rotate: 4 }, { opacity: 1, y: 0, rotate: 2, duration: .6 }, 1.7)
  .to('.note-b path', { strokeDashoffset: 0, duration: .6, stagger: .2 }, 1.8);

const cellTl = gsap.timeline({ scrollTrigger: { trigger: '.about-diagram', start: 'top 70%' } });
cellTl.from('#aboutCell > rect', { y: 30, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out' })
  .from('.a-level', { scaleY: 0, transformOrigin: '50% 100%', duration: 1.2, ease: 'power2.inOut' }, .3)
  .from('#aboutCell .dots circle', { scale: 0, transformOrigin: 'center', stagger: .15, duration: .4, ease: 'back.out(3)' }, .6)
  .to('#aboutCell .draw', { strokeDashoffset: 0, duration: .7, stagger: .15 }, .7)
  .from('.callout', { opacity: 0, y: 12, stagger: .15, duration: .5 }, 1.1);
gsap.from('.pillar', { scrollTrigger: { trigger: '.pillars', start: 'top 75%' }, y: 40, opacity: 0, stagger: .14, duration: .8, ease: 'power3.out' });

/* =========================================================
   TRACTION
   ========================================================= */
ScrollTrigger.create({
  trigger: '.stats', start: 'top 75%', once: true, onEnter: () => {
    $$('.stats .count').forEach(el => countUp(el, 2));
    gsap.from('.stat', { y: 40, opacity: 0, stagger: .12, duration: .8, ease: 'power3.out' });
    gsap.from('.scribble', { scale: 0, opacity: 0, stagger: .2, delay: 1.2, duration: .6, ease: 'back.out(3)' });
  }
});
gsap.from('.app', { scrollTrigger: { trigger: '.apps', start: 'top 85%' }, y: 50, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out' });
gsap.from('.partner', { scrollTrigger: { trigger: '.logos', start: 'top 85%' }, y: 20, opacity: 0, stagger: .1, duration: .6 });
gsap.fromTo('.team-photo img', { scale: 1.15, filter: 'grayscale(1)' }, { scale: 1, filter: 'grayscale(0)', ease: 'none', scrollTrigger: { trigger: '.team-photo', start: 'top 85%', end: 'center 45%', scrub: true } });
gsap.from('.team-list li', { scrollTrigger: { trigger: '.team-list', start: 'top 80%' }, x: 30, opacity: 0, stagger: .08, duration: .6, ease: 'power3.out' });

/* ---------- section titles ---------- */
$$('.sec-title, .big-split').forEach(t => gsap.from(t, { scrollTrigger: { trigger: t, start: 'top 82%' }, y: 60, opacity: 0, duration: 1, ease: 'power4.out' }));
gsap.from('.prod-tab', { scrollTrigger: { trigger: '.prod-tabs', start: 'top 85%' }, y: 30, opacity: 0, stagger: .15, duration: .8 });

/* =========================================================
   AWARDS — 3D carousel that spins with scroll
   ========================================================= */
(function awards() {
  const ring = $('#awRing'); if (!ring) return;
  const originals = $$('.aw-card', ring), N = originals.length;
  // 8 slots around the ring: each award appears twice (opposite sides) so neighbours are always visible
  originals.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.tabIndex = -1; ring.appendChild(k); });
  const cards = $$('.aw-card', ring), SLOTS = cards.length, STEP = 360 / SLOTS;
  const dots = $$('.aw-dots i'), num = $('#awNum');
  const state = { rot: 0 };
  let R = 0;
  function layout() {
    const w = ring.offsetWidth; R = (w / 2) / Math.tan(Math.PI / SLOTS) * 1.08;
    cards.forEach((c, i) => c.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`);
    paint();
  }
  function paint() {
    ring.style.transform = `translateZ(${-R}px) rotateX(-4deg) rotateY(${state.rot}deg)`;
    cards.forEach((c, i) => {
      const f = Math.cos((i * STEP + state.rot) * Math.PI / 180);
      c.style.filter = `brightness(${(0.25 + 0.75 * Math.max(0, f) ** 2).toFixed(3)}) saturate(${(0.4 + 0.6 * Math.max(0, f)).toFixed(3)})`;
      c.style.pointerEvents = f > 0.95 ? 'auto' : 'none';
    });
    const active = ((Math.round(-state.rot / STEP) % N) + N) % N;
    dots.forEach((d, i) => d.classList.toggle('on', i === active));
    num.textContent = String(active + 1).padStart(2, '0');
  }
  layout(); addEventListener('resize', layout);

  /* Strict, one-card-per-gesture stepping.
     Scrolling DOWN into the section locks the page on card 1; each separate gesture moves exactly
     one card forward (1 → 2 → 3 → 4), backward gestures are ignored, and the next gesture after
     card 4 releases the page straight into the following section.
     Scrolling UP into it mirrors this: card 4 → 3 → 2 → 1, then release upward. */
  const section = $('#awards');
  let mode = 'idle';            // idle | down | up | exiting
  let index = 0, holdY = 0, animating = false;
  let lastWheel = 0, wheelUsed = false, touchY = null, touchUsed = false, lastScrollY = scrollY;

  // one checkpoint: the moment the section's top edge meets the top of the screen, from either direction
  const st = ScrollTrigger.create({ trigger: section, start: 'top top' });

  function goTo(i) {
    index = i; animating = true;
    gsap.to(state, { rot: -STEP * i, duration: 1, ease: 'power3.inOut', onUpdate: paint, overwrite: true,
      onComplete: () => { animating = false; } });
  }
  function enter(dir) {
    // a nav-link jump that passes straight over the section is not captured
    mode = dir; holdY = st.start;
    scrollTo(0, holdY);
    wheelUsed = true; touchUsed = true;   // the gesture that brought us here does not also move a card
    index = dir === 'down' ? 0 : N - 1;
    gsap.killTweensOf(state); state.rot = -STEP * index; paint(); animating = false;
  }
  function leave(dir) {
    mode = 'exiting';
    const from = scrollY;
    const to = dir === 'down'
      ? st.start + section.offsetHeight            // the next section's top
      : Math.max(0, st.start - innerHeight);
    const o = { y: from };
    gsap.to(o, { y: to, duration: .9, ease: 'power2.inOut', onUpdate: () => scrollTo(0, o.y),
      onComplete: () => { mode = 'idle'; lastScrollY = scrollY; } });
  }
  function step(dir) {               // dir: 'down' | 'up' (gesture direction)
    if (animating || dir !== mode) return;   // only forward in the entry direction
    if (mode === 'down') index < N - 1 ? goTo(index + 1) : leave('down');
    else index > 0 ? goTo(index - 1) : leave('up');
  }
  const locked = () => mode !== 'idle';

  addEventListener('wheel', e => {
    const now = performance.now(), gap = now - lastWheel;
    lastWheel = now;                                 // tracked always, so the entering flick stays one gesture
    if (!locked()) return;
    e.preventDefault();
    if (mode === 'exiting') return;
    if (gap > 160) wheelUsed = false;                // a pause between events = a new gesture
    if (wheelUsed || Math.abs(e.deltaY) < 4) return;
    wheelUsed = true; step(e.deltaY > 0 ? 'down' : 'up');
  }, { passive: false });

  addEventListener('touchstart', e => { touchY = e.touches[0].clientY; touchUsed = false; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!locked()) return;
    e.preventDefault();
    if (mode === 'exiting' || touchUsed || touchY === null) return;
    const dy = touchY - e.touches[0].clientY;
    if (Math.abs(dy) < 40) return;
    touchUsed = true; step(dy > 0 ? 'down' : 'up');
  }, { passive: false });

  addEventListener('keydown', e => {
    if (!locked()) return;
    const down = ['ArrowDown', 'PageDown', 'End'].includes(e.key) || (e.key === ' ' && !e.shiftKey);
    const up = ['ArrowUp', 'PageUp', 'Home'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (!down && !up) return;
    e.preventDefault();
    if (mode !== 'exiting' && !e.repeat) step(down ? 'down' : 'up');
  });

  // menu / in-page links always work: they release the lock and are never captured on the way past
  let navJumpUntil = 0;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    navJumpUntil = performance.now() + 1200;
    if (mode !== 'idle') { gsap.killTweensOf(state); animating = false; mode = 'idle'; }
  }, true);

  // hold the page still while locked (also stops touch momentum and scrollbar drags)
  addEventListener('scroll', () => {
    const y = scrollY, prev = lastScrollY, P = st.start;
    if (mode === 'down' || mode === 'up') { if (Math.abs(y - holdY) > 1) scrollTo(0, holdY); return; }
    if (mode !== 'idle') return;
    lastScrollY = y;
    if (Math.abs(y - prev) > innerHeight * 1.2 || performance.now() < navJumpUntil) return;   // nav-link jumps pass straight over
    if (prev < P && y >= P) enter('down');
    else if (prev > P && y <= P) enter('up');
  }, { passive: true });
  ScrollTrigger.addEventListener('refresh', () => { if (mode === 'down' || mode === 'up') { holdY = st.start; scrollTo(0, holdY); } });

  gsap.from('.aw-head > *, .aw-nav, .aw-press', { scrollTrigger: { trigger: '#awards', start: 'top 70%' }, y: 30, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out' });
})();

/* =========================================================
   REGISTRY — the evolving cell passport
   ========================================================= */
(function registry() {
  // pack grid
  const grid = $('#pkGrid'); const ME = 2 * 11 + 6;
  for (let i = 0; i < 88; i++) { const c = document.createElement('i'); if (i > 40 && i !== ME) c.className = 'empty'; grid.appendChild(c); }
  const cellsEls = $$('i', grid);
  const empties = cellsEls.filter(c => c.classList.contains('empty'));
  cellsEls[ME].classList.add('empty');

  const steps = $$('.reg-steps li');
  const status = $('#ppStatus'), grade = $('#ppGrade');
  const STATES = [['intake', 'INTAKE'], ['tested', 'TESTED'], ['graded', 'GRADED'], ['assigned', 'IN PACK']];
  // ---- guiding arrows: step on the left -> the field it fills on the passport ----
  const pinEl = $('.reg-pin'), arrow = $('#regArrow'), note = $('#regNote'), hls = [$('#regHl1'), $('#regHl2'), $('#regHl3')];
  const GUIDE = [
    { t: '.pp-code-wrap', h: ['.pp-code-wrap', '[data-f=ocv]', '[data-f=dcir]'], note: 'Scan in: code, OCV & DCIR' },
    { t: '.pp-upload', h: ['.pp-upload', '[data-f=cap]'], note: 'Upload UBA5 file: capacity' },
    { t: '#ppGrade', h: ['#ppGrade', '[data-f=soh]'], note: 'Algorithm grades SOH: Tier A' },
    { t: '.pp-pack', h: ['.pp-pack'], note: 'Passes thresholds: into the pack' },
  ];
  const box = sel => { const el = $(sel); return (el.closest('.f') || el); };
  let gStage = 0;
  function placeGuide() {
    const P = pinEl.getBoundingClientRect();
    if (P.bottom < 0 || P.top > innerHeight) return;
    const g = GUIDE[gStage], li = steps[gStage].getBoundingClientRect(), T = box(g.t).getBoundingClientRect();
    let sx, sy, ex, ey, c1x, c1y, c2x, c2y;
    if (T.left > li.right + 40) { // side by side (desktop)
      sx = li.right + 8 - P.left; sy = li.top + li.height / 2 - P.top;
      ex = T.left - 14 - P.left; ey = T.top + T.height / 2 - P.top;
      const dx = ex - sx; c1x = sx + dx * .45; c1y = sy - 90; c2x = ex - dx * .35; c2y = ey - 60;
    } else { // stacked (mobile)
      const edge = P.width - 10;
      sx = li.right - 6 - P.left; sy = li.top + li.height / 2 - P.top;
      ex = T.right - 24 - P.left; ey = T.top - 10 - P.top;
      c1x = edge + 20; c1y = sy; c2x = edge; c2y = ey - 70;
    }
    arrow.setAttribute('d', `M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}`);
    const mx = .125 * sx + .375 * c1x + .375 * c2x + .125 * ex, my = .125 * sy + .375 * c1y + .375 * c2y + .125 * ey;
    note.style.left = Math.max(8, Math.min(P.width - note.offsetWidth - 8, mx - note.offsetWidth / 2)) + 'px'; note.style.top = (my - note.offsetHeight - 10) + 'px';
    hls.forEach((h, i) => {
      const sel = g.h[i]; if (!sel) return;
      const r = box(sel).getBoundingClientRect(), pad = 6;
      Object.assign(h.style, { width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px', left: (r.left - P.left - pad) + 'px', top: (r.top - P.top - pad) + 'px' });
    });
  }
  function showGuide(s) {
    gStage = s; const g = GUIDE[s];
    $('b', note).textContent = s + 1; $('span', note).textContent = g.note;
    placeGuide();
    gsap.fromTo(arrow, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut', overwrite: true });
    gsap.fromTo(note, { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .45, delay: .55, ease: 'back.out(2.2)', overwrite: true });
    hls.forEach((h, i) => g.h[i]
      ? gsap.fromTo(h, { opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1, duration: .4, delay: .75 + i * .15, overwrite: true })
      : gsap.to(h, { opacity: 0, duration: .2, overwrite: true }));
  }
  gsap.ticker.add(placeGuide);

  let cur = -1;
  function setStage(s) {
    if (s === cur) return; cur = s;
    showGuide(s);
    steps.forEach((li, i) => { li.classList.toggle('active', i === s); li.classList.toggle('done', i < s); });
    status.dataset.s = STATES[s][0]; $('span', status).textContent = STATES[s][1];
    const g = s >= 2;
    $('b', grade).textContent = g ? 'A' : '—'; grade.classList.toggle('stamped', g);
    if (s === 2) gsap.fromTo(grade, { scale: 1.8, rotate: -20 }, { scale: 1, rotate: -8, duration: .5, ease: 'back.out(2.5)' });
    if (s < 2) gsap.set(grade, { rotate: 0 });
    if (s === 1) scramble($('[data-f=cap]'), '2,412 mAh', .6);
    if (s === 2) scramble($('[data-f=soh]'), '96.9%', .6);
    cellsEls[ME].classList.toggle('me', s === 3); cellsEls[ME].classList.toggle('empty', s !== 3);
    // card swing + scan sweep
    gsap.fromTo('#passport', { rotateY: -8 }, { rotateY: 0, duration: .8, ease: 'power3.out' });
    gsap.fromTo('.pp-scan', { top: -80 }, { top: '100%', duration: 1, ease: 'power2.inOut' });
  }
  setStage(0);

  const mm = gsap.matchMedia();
  mm.add({ desk: '(min-width: 1025px)', mob: '(max-width: 1024px)' }, () => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#registry', pin: true, refreshPriority: 2, start: 'top top', end: () => '+=' + innerHeight * 3.2, scrub: .8, anticipatePin: 1,
        onUpdate: self => {
          const p = self.progress;
          setStage(p < .22 ? 0 : p < .47 ? 1 : p < .72 ? 2 : 3);
          gsap.set('#regBar', { scaleX: p });
        }
      }
    });
    tl.from('#passport', { y: 80, rotateX: 18, opacity: 0, duration: .6, ease: 'power3.out' }, 0)
      .from('.ghost', { opacity: 0, x: -30, stagger: .1, duration: .4 }, .2)
      .to({}, { duration: .5 })
      // stage 1: upload
      .to('.pp-upload', { opacity: 1, filter: 'blur(0px)', duration: .3 }, 1.0)
      .to('.pp-upload .bar i', { scaleX: 1, duration: .6, ease: 'none' }, 1.05)
      .to('[data-gate="1"].f', { opacity: 1, filter: 'blur(0px)', duration: .3 }, 1.4)
      // stage 2: grade
      .to('[data-gate="2"]', { opacity: 1, filter: 'blur(0px)', duration: .3 }, 2.0)
      .to('#sohRing', { strokeDashoffset: 94.25 * (1 - .969), duration: .6 }, 2.05)
      // stage 3: build
      .to('.pp-pack', { opacity: 1, filter: 'blur(0px)', duration: .3 }, 3.0)
      .to(empties, { backgroundColor: 'rgba(46,230,138,.55)', outlineColor: 'rgba(0,0,0,0)', stagger: .008, duration: .1 }, 3.1)
      .from('.pk-checks li', { opacity: 0, x: -10, stagger: .1, duration: .2 }, 3.4)
      .to({}, { duration: .4 });
  });
})();

/* ---------- launch cards ---------- */
$$('.launch-card').forEach(card => {
  gsap.fromTo($('.browser', card), { scale: .86, rotateX: 14, y: 60, opacity: .4 }, {
    scale: 1, rotateX: 0, y: 0, opacity: 1, ease: 'none', transformPerspective: 1400,
    scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 35%', scrub: true }
  });
  gsap.from($('.launch-overlay', card), { scrollTrigger: { trigger: card, start: 'top 60%' }, y: 30, opacity: 0, duration: .8 });
});

/* ---------- twin intro ---------- */
gsap.from('.twin-intro .lead', { scrollTrigger: { trigger: '.twin-intro', start: 'top 70%' }, y: 20, opacity: 0, duration: .8, delay: .3 });

/* ---------- applications / team / impact ---------- */
ScrollTrigger.batch('.imp', { start: 'top 88%', onEnter: b => gsap.from(b, { y: 50, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out' }) });
const mq = gsap.to('.mq-track', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
ScrollTrigger.create({ trigger: '#impact', start: 'top bottom', end: 'bottom top', onUpdate: s => gsap.to(mq, { timeScale: 1 + Math.abs(s.getVelocity()) / 300, duration: .2, overwrite: true, onComplete: () => gsap.to(mq, { timeScale: 1, duration: .8 }) }) });

/* ---------- contact ---------- */
gsap.from('.contact-title, .contact-list li, .inquiry', { scrollTrigger: { trigger: '#contact', start: 'top 70%' }, y: 40, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out' });


/* =========================================================
   BOOT
   ========================================================= */
try { window.AfterlifeTwin.init(); } catch (err) { console.error('Twin failed', err); }
ScrollTrigger.sort();
if (reduce) gsap.set('#phx, #heroBadge, #emGlow, #emTag span, #emTag small', { opacity: 1 });

(function preload() {
  const o = { v: 0 };
  const done = () => {
    gsap.timeline()
      .to('#preloader', { yPercent: -100, duration: .9, ease: 'power4.inOut' })
      .add(() => { document.body.classList.remove('loading'); $('#preloader').remove(); ScrollTrigger.refresh(); })
      .add(reduce ? () => { } : heroIntro(), '-=.35');
  };
  gsap.to(o, {
    v: 100, duration: 1.6, ease: 'power2.inOut',
    onUpdate: () => { $('#plNum').textContent = Math.round(o.v); $('#plFull').style.clipPath = `inset(${100 - o.v}% 0 0 0)`; },
    onComplete: () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(done)
  });
})();
