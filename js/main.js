/* ==========================================================================
   Club Sportislois — animations (GSAP + ScrollTrigger + Lenis)
   ========================================================================== */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  const yearNow = $('.js-year-now');
  if (yearNow) yearNow.textContent = new Date().getFullYear();

  /* ---------- helpers ---------------------------------------------------- */

  // wrap each character in a span.char (spaces kept)
  function splitChars(el) {
    const text = el.textContent;
    el.setAttribute('role', 'img'); // aria-label is ignored on a plain span
    el.setAttribute('aria-label', text);
    el.innerHTML = [...text]
      .map(c => `<span class="char" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`)
      .join('');
    return $$('.char', el);
  }

  // split a block on <br> into masked lines
  function splitLines(el) {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(p => `<span class="line-mask"><span>${p.trim()}</span></span>`).join('');
    return $$('.line-mask > span', el);
  }

  // hero words: fill viewport width, capped by available height.
  // Picks the bigger of "one line" (wide screens) or "stacked" layouts.
  function fitHero() {
    const hero = $('.hero');
    const title = $('.hero-title');
    const lines = $$('.hero .js-fit');
    if (!hero || !lines.length) return;
    const inner = $('.hero-inner');
    const cs = getComputedStyle(inner);
    const availW = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    lines.forEach(l => (l.style.fontSize = '100px'));
    const widths = lines.map(l => l.scrollWidth);
    const widest = Math.max(...widths);
    const total = widths.reduce((a, b) => a + b, 0) + 16 * (lines.length - 1);

    const other = $$('.hero-title .bridge, .hero-bottom', hero).reduce((h, e) => h + e.offsetHeight, 0);
    const topZone = window.innerWidth < 641 ? 150 : 180;
    const availH = hero.clientHeight - topZone - other - parseFloat(cs.paddingBottom) - 24;

    const stacked = Math.min((availW / widest) * 99.5, availH / (lines.length * 0.82));
    const inline = Math.min((availW / total) * 99.5, availH / 0.82);
    const useInline = inline > stacked;
    title.classList.toggle('is-inline', useInline);
    const size = Math.max(64, useInline ? inline : stacked);
    lines.forEach(l => (l.style.fontSize = size + 'px'));
  }

  function fitFooter() {
    const w = $('.js-footer-word');
    if (!w) return;
    w.style.fontSize = '100px';
    const avail = document.documentElement.clientWidth;
    w.style.fontSize = (avail / w.scrollWidth) * 100 * 0.985 + 'px';
  }

  // generic: make .js-fitw fill its parent's content width
  function fitWidth() {
    $$('.js-fitw').forEach(el => {
      const parent = el.parentElement;
      const cs = getComputedStyle(parent);
      const avail = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.fontSize = '100px';
      el.style.fontSize = (avail / el.scrollWidth) * 99 + 'px';
    });
  }

  // services chapters: the widest verb must always fit its column
  function fitVerbs() {
    const box = $('.ch-verbs');
    if (!box) return;
    box.style.fontSize = '';
    const max = Math.max(...$$('.ch-verb', box).map(v => v.scrollWidth));
    const avail = box.clientWidth * 0.97;
    if (max > avail) box.style.fontSize = parseFloat(getComputedStyle(box).fontSize) * (avail / max) + 'px';
  }

  function fitAll() { fitHero(); fitWidth(); fitVerbs(); fitFooter(); }

  /* ---------- no-GSAP / reduced motion fallback ------------------------- */

  const heroChars = [];
  $$('.js-split').forEach(el => heroChars.push(...splitChars(el)));
  const footerChars = splitChars($('.js-footer-word'));

  fitAll();
  document.fonts && document.fonts.ready.then(() => { fitAll(); });

  setupMenu();
  setupVideo();
  setupSportPills();
  setupContact();

  if (!hasGsap || reduced) {
    document.body.classList.remove('is-loading');
    $$('.loader, .curtain').forEach(el => el.remove());
    window.addEventListener('resize', () => { fitAll(); });
    return;
  }

  /* ---------- GSAP setup ------------------------------------------------- */

  gsap.registerPlugin(ScrollTrigger);
  gsap.config({ nullTargetWarn: false });
  // phones: the address bar showing/hiding must not recompute the pinned sections (avoids jumps)
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });

  // Lenis smooth scroll
  // touch screens: native scroll runs off the main thread, which makes pinned sections judder.
  // There, scrolling goes through ScrollTrigger.normalizeScroll instead of Lenis (enabled in unlock()).
  const touchScroll = !finePointer;
  const setTouchScroll = on => { if (touchScroll) ScrollTrigger.normalizeScroll(on); };
  window.setTouchScroll_ = setTouchScroll;
  let lenis = null;
  if (typeof window.Lenis !== 'undefined' && !touchScroll) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    window.lenis_ = lenis;
  }

  // anchor links through Lenis
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.6 }) : target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  const unlock = () => {
    const w0 = document.documentElement.clientWidth;
    document.body.classList.remove('is-loading');
    // the scrollbar comes back now: pinned sections were measured without it, so measure again
    if (document.documentElement.clientWidth !== w0) ScrollTrigger.refresh();
    lenis && lenis.start();
    setTouchScroll(true);
    // arriving with a #hash from another page
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) lenis ? lenis.scrollTo(target, { duration: 1.6 }) : target.scrollIntoView();
  };
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => setTimeout(r, 2200))
  ]);
  const isHome = !!$('.hero');

  setupCurtain();

  if (isHome) {
    /* ---------- Intro: loader + hero entrance ----------------------------- */

    const heroBridges = $$('.hero-title .line-mask > span');
    const heroFades = $$('.js-hero-fade');
    const heroImg = $('.hero-media img');
    const heroMedia = $('.hero-media');

    gsap.set(heroChars, { yPercent: 115, rotate: 8, transformOrigin: '0% 100%' });
    gsap.set(heroBridges, { yPercent: 110 });
    gsap.set(heroFades, { autoAlpha: 0, y: 24 });
    gsap.set('.hero-top > *', { autoAlpha: 0, y: -16 });
    gsap.set('#nav', { yPercent: -100, autoAlpha: 0 });
    gsap.set(heroMedia, { clipPath: 'inset(18% 22% 18% 22% round 24px)' });
    gsap.set(heroImg, { scale: 1.45 });

    const count = $('.js-count');
    const counter = { v: 0 };
    const loaderTl = gsap.timeline({ paused: true });
    loaderTl
      .to(counter, {
        v: 100, duration: 1.6, ease: 'power2.inOut',
        onUpdate: () => (count.textContent = Math.round(counter.v))
      })
      .to('.loader-bar', { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, 0);

    const intro = gsap.timeline({ paused: true });
    intro
      .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' })
      .to(heroMedia, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.6, ease: 'expo.inOut' }, '-=0.75')
      .to(heroImg, { scale: 1, duration: 2.2, ease: 'expo.out' }, '<')
      .to(heroBridges[0], { yPercent: 0, duration: 1 }, '-=1.5')
      .to(heroChars, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.035 }, '-=1.3')
      .to(heroBridges.slice(1), { yPercent: 0, duration: 1 }, '-=1')
      .to('#nav', { yPercent: 0, autoAlpha: 1, duration: 1 }, '-=1')
      .to('.hero-top > *', { autoAlpha: 1, y: 0, stagger: 0.1, duration: 1 }, '<')
      .to(heroFades, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 1 }, '-=0.9')
      .add(unlock, 1.4)
      .add(() => $('.loader') && ($('.loader').style.display = 'none'));

    loaderTl.play();
    Promise.all([fontsReady, new Promise(r => loaderTl.eventCallback('onComplete', r))]).then(() => {
      fitAll();
      ScrollTrigger.refresh();
      intro.play();
    });

    /* ---------- Hero scroll (pinned) -------------------------------------- */

    const rows = $$('.hero .fit-row');
    gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=70%', scrub: 0.8, pin: true, anticipatePin: 1, pinSpacing: true }
    })
      .to(heroImg, { scale: 1.18, yPercent: 8, ease: 'none' }, 0)
      .to(rows[0], { xPercent: -14, ease: 'none' }, 0)
      .to(rows[1], { xPercent: 9, ease: 'none' }, 0)
      .to('.hero-title .bridge', { autoAlpha: 0, y: -30, ease: 'none' }, 0)
      .to('.hero-bottom', { autoAlpha: 0, y: -40, ease: 'none' }, 0)
      .to('.hero-inner', { yPercent: -6, ease: 'none' }, 0)
      .to('.hero-media', { autoAlpha: 0.35, ease: 'none' }, 0.3);

  } else {
    pageIntro();
  }

  /* ---------- Inner pages: curtain lifts, title rises ------------------- */

  function pageIntro() {
    const bridges = $$('.page-hero .line-mask > span');
    const fades = $$('.js-hero-fade');
    gsap.set(heroChars, { yPercent: 115, rotate: 6, transformOrigin: '0% 100%' });
    gsap.set(bridges, { yPercent: 110 });
    gsap.set(fades, { autoAlpha: 0, y: 24 });
    gsap.set('#nav', { yPercent: -100, autoAlpha: 0 });
    const tl = gsap.timeline({ paused: true });
    tl.to('.curtain', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' })
      .to(heroChars, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.03 }, '-=0.55')
      .to(bridges, { yPercent: 0, duration: 1, stagger: 0.08 }, '-=1.1')
      .to('#nav', { yPercent: 0, autoAlpha: 1, duration: 1 }, '-=1')
      .to(fades, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 1 }, '-=0.9')
      .add(unlock, 0.7);
    const pimg = $('.page-hero-media img');
    if (pimg) {
      tl.fromTo(pimg, { scale: 1.3 }, { scale: 1, duration: 2.4, ease: 'expo.out' }, 0.2);
      gsap.to(pimg, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.page-hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.page-title', { yPercent: -25, ease: 'none', scrollTrigger: { trigger: '.page-hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    fontsReady.then(() => { fitAll(); ScrollTrigger.refresh(); tl.play(); });
  }

  /* ---------- Page transitions (leave) ---------------------------------- */

  function setupCurtain() {
    let curtain = $('.curtain');
    if (!curtain) {
      curtain = document.createElement('div');
      curtain.className = 'curtain';
      curtain.setAttribute('aria-hidden', 'true');
      curtain.innerHTML = '<span>Club Sportislois</span>';
      curtain.style.clipPath = 'inset(100% 0% 0% 0%)';
      document.body.appendChild(curtain);
    }
    $$('a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || a.target === '_blank' || /^(mailto|tel|https?):/i.test(href)) return;
      a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const url = new URL(href, location.href);
        if (url.pathname === location.pathname && url.hash) return;
        e.preventDefault();
        closeMenu();
        gsap.fromTo(curtain, { clipPath: 'inset(100% 0% 0% 0%)' }, {
          clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'expo.inOut',
          onComplete: () => (location.href = url.href)
        });
      });
    });
    // back/forward cache: never come back to a closed curtain
    window.addEventListener('pageshow', e => { if (e.persisted) gsap.set(curtain, { clipPath: 'inset(0% 0% 100% 0%)' }); });
  }

  /* ---------- Galerie: horizontal scroll (desktop) — created early so every
     later trigger accounts for its pin spacing --------------------- */

  const mm = gsap.matchMedia();
  mm.add('all', () => {
    const gtrack = $('.gallery-track');
    if (!gtrack) return;
    const gsec = gtrack.closest('.gallery');
    if (gsec) gsec.classList.add('is-pinned');
    const dist = () => Math.max(0, gtrack.scrollWidth - document.documentElement.clientWidth);
    const tween = gsap.to(gtrack, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.gallery-pin', start: 'top top', end: () => '+=' + dist(),
        pin: true, anticipatePin: 1, scrub: 1, invalidateOnRefresh: true
      }
    });
    $$('.shot img', gtrack).forEach(img => {
      gsap.fromTo(img, { scale: 1.25 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'center center', scrub: true }
      });
    });
    $$('.shot, .shot-end', gtrack).forEach((s, i) => {
      gsap.from(s, {
        yPercent: i % 2 ? 12 : -12, ease: 'none',
        scrollTrigger: { trigger: s, containerAnimation: tween, start: 'left right', end: 'right right', scrub: true }
      });
    });
  });

  /* ---------- À propos: pinned sections (created before generic triggers) */

  const expand = $('.expand');
  if (expand) {
    const card = $('.expand-card', expand);
    const img = $('img', card);
    const cap = $$('.expand-cap > *', expand);
    gsap.set(cap, { autoAlpha: 0, y: 30 });
    gsap.timeline({
      scrollTrigger: { trigger: expand, start: 'top top', end: '+=110%', scrub: 1, pin: true, anticipatePin: 1, invalidateOnRefresh: true }
    })
      .fromTo(card,
        { width: () => Math.min(window.innerWidth * (window.innerWidth < 641 ? 0.84 : 0.5), 720), height: () => window.innerHeight * 0.58, borderRadius: 24 },
        { width: () => document.documentElement.clientWidth, height: () => window.innerHeight, borderRadius: 0, ease: 'none', duration: 1 })
      .fromTo(img, { scale: 1.35 }, { scale: 1, ease: 'none', duration: 1 }, 0)
      .to(cap, { autoAlpha: 1, y: 0, stagger: 0.08, ease: 'none', duration: 0.25 }, 0.75);
  }

  const stack = $('.stack');
  if (stack) {
    const cards = $$('.stack-card', stack);
    gsap.set(cards, { filter: 'brightness(1)' });
    gsap.set(cards.slice(1), { yPercent: 160, rotate: i => (i % 2 ? -4 : 4) });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: stack, start: 'top top', end: () => '+=' + (cards.length - 1) * window.innerHeight * 0.75,
        scrub: 1, pin: true, anticipatePin: 1, invalidateOnRefresh: true
      }
    });
    cards.forEach((c, i) => {
      if (!i) return;
      tl.to(c, { yPercent: 0, rotate: 0, ease: 'none', duration: 1 }, i - 1)
        .to(cards[i - 1], { scale: 0.9, yPercent: -6, filter: 'brightness(0.7)', ease: 'none', duration: 1 }, i - 1);
    });
  }

  /* ---------- Services: pinned chapters (the 5 expertises) ----------- */

  const chapters = $('.chapters');
  if (chapters) {
    const verbs = $$('.ch-verb', chapters);
    const imgs = $$('.ch-img', chapters);
    const descs = $$('.ch-desc', chapters);
    const n = verbs.length;
    const cur = $('.js-ch-cur', chapters);
    gsap.set(verbs.slice(1), { yPercent: 130 });
    gsap.set(imgs.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(descs.slice(1), { autoAlpha: 0, y: 30 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: chapters, start: 'top top', end: () => '+=' + (n - 1) * window.innerHeight * 0.8,
        scrub: 0.6, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: self => { cur.textContent = String(Math.min(n, Math.round(self.progress * (n - 1)) + 1)).padStart(2, '0'); }
      }
    });
    tl.fromTo($('.ch-bar i', chapters), { scaleX: 1 / n }, { scaleX: 1, ease: 'none', duration: n - 1 }, 0);
    for (let i = 1; i < n; i++) {
      const t = i - 1;
      tl.to(verbs[i - 1], { yPercent: -130, ease: 'power2.inOut', duration: 1 }, t)
        .to(verbs[i], { yPercent: 0, ease: 'power2.inOut', duration: 1 }, t)
        .to(imgs[i], { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 1 }, t)
        .fromTo($('img', imgs[i]), { scale: 1.3 }, { scale: 1, ease: 'none', duration: 1 }, t)
        .to(descs[i - 1], { autoAlpha: 0, y: -30, duration: 0.4, ease: 'power2.in' }, t)
        .to(descs[i], { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, t + 0.5);
    }
  }

  /* ---------- Nav: hide on scroll down, colour over light sections ------ */

  const nav = $('#nav');
  ScrollTrigger.create({
    start: 'top top', end: 'max',
    onUpdate: self => {
      if (document.body.classList.contains('menu-open')) return;
      const past = self.scroll() > window.innerHeight * 0.6;
      nav.classList.toggle('is-hidden', past && self.direction === 1);
    }
  });
  $$('[data-nav="light"]').forEach(sec => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 32px', end: 'bottom 32px',
      onToggle: self => nav.classList.toggle('on-light', self.isActive)
    });
  });

  /* ---------- Marquee (speed reacts to scroll velocity) ----------------- */

  const track = $('.marquee-track');
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
    let resetTween;
    ScrollTrigger.create({
      trigger: '.marquee', start: 'top bottom', end: 'bottom top',
      onUpdate: self => {
        const v = self.getVelocity() / 300;
        const ts = gsap.utils.clamp(-6, 6, v === 0 ? 1 : v);
        loop.timeScale(ts === 0 ? 1 : ts);
        resetTween && resetTween.kill();
        resetTween = gsap.to(loop, { timeScale: Math.sign(ts || 1), duration: 1.2, ease: 'power3.out', delay: 0.1 });
      }
    });
  }

  /* ---------- Generic reveals ------------------------------------------- */

  $$('.js-lines').forEach(el => {
    const lines = splitLines(el);
    gsap.set(lines, { yPercent: 110 });
    ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to(lines, { yPercent: 0, duration: 1.3, stagger: 0.09 })
    });
  });

  gsap.set('.reveal-up', { autoAlpha: 0, y: 40 });
  ScrollTrigger.batch('.reveal-up', {
    start: 'top 90%', once: true,
    onEnter: b => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 })
  });

  gsap.set('.reveal-pop', { autoAlpha: 0, scale: 0.85, y: 16 });
  ScrollTrigger.batch('.reveal-pop', {
    start: 'top 92%', once: true,
    onEnter: b => gsap.to(b, { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, stagger: 0.07, ease: 'back.out(1.6)' })
  });

  gsap.set('.reveal-card', { autoAlpha: 0, y: 80 });
  ScrollTrigger.batch('.reveal-card', {
    start: 'top 88%', once: true,
    onEnter: b => gsap.to(b, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.12 })
  });

  // image clip reveals
  $$('.js-clip').forEach(fig => {
    const img = $('img', fig);
    gsap.set(fig, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(img, { scale: 1.3 });
    ScrollTrigger.create({
      trigger: fig, start: 'top 85%', once: true,
      onEnter: () => {
        gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' });
        gsap.to(img, { scale: 1, duration: 1.8, ease: 'expo.out', delay: 0.2 });
      }
    });
  });

  // parallax inside frames
  $$('.js-parallax-img').forEach(img => {
    gsap.fromTo(img, { yPercent: -12 }, {
      yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // depth: elements moving at different speeds
  $$('[data-speed]').forEach(el => {
    const s = parseFloat(el.dataset.speed);
    gsap.to(el, {
      y: () => s * window.innerHeight, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });
  });

  // counters
  $$('.js-counter').forEach(el => {
    const to = parseFloat(el.dataset.to);
    const from = parseFloat(el.dataset.from || 0);
    const o = { v: from };
    el.textContent = from;
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => (el.textContent = Math.round(o.v)) })
    });
  });

  // words lighting up as you read
  $$('.js-words').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    gsap.fromTo($$('.w', el), { opacity: 0.14 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: true }
    });
  });

  // rows sliding in opposite directions
  $$('.js-row').forEach((row, i) => {
    const dir = i % 2 ? 1 : -1;
    gsap.fromTo(row, { xPercent: dir * -8 }, {
      xPercent: dir * 8, ease: 'none',
      scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  // timeline line drawing
  $$('.timeline').forEach(tlEl => {
    gsap.fromTo($('.tl-fill', tlEl), { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: tlEl, start: 'top 70%', end: 'bottom 60%', scrub: true }
    });
    $$('.tl-item', tlEl).forEach(item => {
      ScrollTrigger.create({ trigger: item, start: 'top 65%', toggleClass: { targets: item, className: 'is-on' } });
    });
  });

  /* ---------- Story: 1988 ----------------------------------------------- */

  const year = $('.js-year');
  if (year) {
    const chars = splitChars(year);
    year.style.display = 'flex';
    year.style.overflow = 'hidden';
    gsap.set(chars, { yPercent: 100 });
    ScrollTrigger.create({
      trigger: year, start: 'top 80%', once: true,
      onEnter: () => gsap.to(chars, { yPercent: 0, duration: 1.4, stagger: 0.08 })
    });
    gsap.fromTo(year, { xPercent: 6 }, {
      xPercent: -6, ease: 'none',
      scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ---------- Expertises: fill on scroll + floating preview ------------- */

  const items = $$('.exp-item');
  items.forEach(item => {
    ScrollTrigger.create({
      trigger: item, start: 'top 56%', end: 'bottom 44%',
      toggleClass: { targets: item, className: 'is-active' }
    });
    gsap.from(item.querySelector('.exp-desc'), {
      autoAlpha: 0, x: finePointer ? 30 : 0, y: finePointer ? 0 : 24, duration: 1,
      scrollTrigger: { trigger: item, start: 'top 85%', once: true }
    });
  });

  const float = $('.exp-float');
  if (float && finePointer) {
    const imgs = $$('img', float);
    const xTo = gsap.quickTo(float, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(float, 'y', { duration: 0.6, ease: 'power3' });
    const rTo = gsap.quickTo(float, 'rotate', { duration: 0.8, ease: 'power3' });
    let lastX = 0;
    $('.exp-list').addEventListener('mousemove', e => {
      xTo(e.clientX + 24);
      yTo(e.clientY - float.offsetHeight / 2);
      rTo(gsap.utils.clamp(-10, 10, (e.clientX - lastX) * 0.6));
      lastX = e.clientX;
    });
    items.forEach(item => {
      item.addEventListener('mouseenter', () => {
        imgs.forEach((im, i) => im.classList.toggle('is-on', i === +item.dataset.img));
        gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'power3.out' });
      });
    });
    $('.exp-list').addEventListener('mouseleave', () => gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: 'power3.in' }));
  } else if (float) {
    // touch screens: no cursor to follow, so each expertise gets its photo under the text
    const srcs = $$('img', float).map(im => im.getAttribute('src').replace('w_600', 'w_900'));
    items.forEach(item => {
      const fig = document.createElement('figure');
      fig.className = 'exp-thumb';
      fig.innerHTML = `<img src="${srcs[+item.dataset.img]}" alt="" loading="lazy" />`;
      $('.exp-desc', item).appendChild(fig);
      const img = $('img', fig);
      gsap.fromTo(fig, { clipPath: 'inset(0% 0% 100% 0% round 16px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 16px)', ease: 'expo.out', duration: 1.3,
        scrollTrigger: { trigger: fig, start: 'top 88%', once: true }
      });
      gsap.fromTo(img, { yPercent: -8, scale: 1.18 }, {
        yPercent: 8, scale: 1.05, ease: 'none',
        scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  }

  /* ---------- Différenciateur: video grows into place ------------------- */

  const vwrap = $('.js-video-wrap');
  if (vwrap) {
    gsap.fromTo(vwrap, { scale: 0.78, rotate: -3, borderRadius: 120 }, {
      scale: 1, rotate: 0, borderRadius: 24, ease: 'none',
      scrollTrigger: { trigger: vwrap, start: 'top bottom', end: 'center center', scrub: 1 }
    });
  }

  /* ---------- Tarifs ---------------------------------------------------- */

  if ($('.price-hero')) {
    gsap.fromTo('.price-hero', { yPercent: 20 }, {
      yPercent: -10, ease: 'none',
      scrollTrigger: { trigger: '#tarifs', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ---------- Section transitions: white sections open out of the plum - */

  $$('main > section.light').filter(sec => {
    const prev = sec.previousElementSibling;
    return prev && prev.classList.contains('dark');
  }).forEach(sec => {
    gsap.fromTo(sec, { clipPath: 'inset(0% 4% 0% 4% round 32px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 30%', scrub: true }
    });
  });

  /* ---------- Footer wordmark ------------------------------------------ */

  gsap.set(footerChars, { yPercent: 100 });
  const fw = $('.js-footer-word');
  fw.style.overflow = 'hidden';
  ScrollTrigger.create({
    trigger: fw, start: 'top 95%', once: true,
    onEnter: () => gsap.to(footerChars, { yPercent: 0, duration: 1.2, stagger: 0.05 })
  });

  /* ---------- Micro-interactions --------------------------------------- */

  if (finePointer) {
    // magnetic buttons
    $$('[data-magnetic]').forEach(btn => {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.25);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      btn.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });

    // cursor
    const cursor = $('.cursor');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.25, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.25, ease: 'power3' });
    window.addEventListener('mousemove', e => { cx(e.clientX); cy(e.clientY); cursor.classList.add('is-visible'); });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    $$('a, button, .exp-item').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
    });
  }

  /* ---------- Resize ---------------------------------------------------- */

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { fitAll(); ScrollTrigger.refresh(); }, 150);
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* ====================================================================== */

  function setupMenu() {
    const burger = $('.burger');
    const menu = $('#menu');
    if (!burger || !menu) return;
    burger.addEventListener('click', () => {
      document.body.classList.contains('menu-open') ? closeMenu() : openMenu();
    });
    $$('.menu a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => e.key === 'Escape' && closeMenu());
  }

  function openMenu() {
    const menu = $('#menu');
    document.body.classList.add('menu-open');
    $('.burger').setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-hidden', 'false');
    $('#nav').classList.remove('is-hidden');
    window.lenis_ && window.lenis_.stop();
    window.setTouchScroll_ && window.setTouchScroll_(false);
    if (window.gsap && !reduced) {
      gsap.set(menu, { visibility: 'visible' });
      gsap.to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.inOut' });
      gsap.fromTo('.menu-link', { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.06, ease: 'expo.out', delay: 0.35 });
      gsap.fromTo('.menu-foot', { autoAlpha: 0 }, { autoAlpha: 1, delay: 0.6, duration: 0.6 });
    } else {
      menu.style.visibility = 'visible';
      menu.style.clipPath = 'none';
    }
  }

  function closeMenu() {
    const menu = $('#menu');
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    window.lenis_ && window.lenis_.start();
    window.setTouchScroll_ && window.setTouchScroll_(true);
    $('.burger').setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
    if (window.gsap && !reduced) {
      gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.7, ease: 'expo.inOut', onComplete: () => gsap.set(menu, { visibility: 'hidden' }) });
    } else {
      menu.style.visibility = 'hidden';
      menu.style.clipPath = '';
    }
  }

  function setupVideo() {
    const video = $('.js-video');
    const btn = $('.js-video-toggle');
    if (!video) return;
    let userPaused = reduced;
    const setIcon = () => {
      btn.innerHTML = `<svg><use href="#${video.paused ? 'i-play' : 'i-pause'}"/></svg>`;
      btn.setAttribute('aria-label', video.paused ? 'Lire la vidéo' : 'Mettre la vidéo en pause');
    };
    video.addEventListener('play', setIcon);
    video.addEventListener('pause', setIcon);
    btn.addEventListener('click', () => {
      if (video.paused) { userPaused = false; video.play(); } else { userPaused = true; video.pause(); }
    });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !userPaused) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.25 }).observe(video);
    setIcon();
  }

  function setupSportPills() {
    const pills = $$('.sport-pill');
    const label = $('.js-switch-label');
    pills.forEach(p => p.addEventListener('click', () => {
      pills.forEach(o => { o.classList.toggle('is-active', o === p); o.setAttribute('aria-pressed', o === p); });
      if (!label) return;
      if (window.gsap && !reduced) {
        gsap.to(label, { yPercent: -60, autoAlpha: 0, duration: 0.25, ease: 'power2.in', onComplete: () => {
          label.textContent = p.dataset.label;
          gsap.fromTo(label, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' });
        } });
      } else label.textContent = p.dataset.label;
    }));
  }

  /* ---------- page Mentions légales: highlight the section being read ---------- */
  function setupLegalToc() {
    const links = $$('.legal-toc a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-35% 0px -60% 0px' });
    links.forEach(l => { const t = $(l.getAttribute('href')); if (t) io.observe(t); });
  }

  /* ---------- page Contact: live opening status, copy buttons, mailto form ---------- */
  function setupContact() {
    setupLegalToc();
    // opening hours: 0 = dimanche ... 6 = samedi (Europe/Paris)
    const HOURS = { 1: [9, 21], 2: [9, 21], 3: [9, 21], 4: [9, 21], 5: [9, 21], 6: [9, 13], 0: null };
    const status = $('.js-oh-status');
    if (status) {
      const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const get = t => (parts.find(p => p.type === t) || {}).value || '';
      const dayIdx = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'].indexOf(get('weekday'));
      const day = dayIdx < 0 ? new Date().getDay() : dayIdx;
      const now = parseInt(get('hour'), 10) + parseInt(get('minute'), 10) / 60;
      const h = HOURS[day];
      const open = !!h && now >= h[0] && now < h[1];
      const txt = $('span', status);
      status.classList.toggle('is-open', open);
      if (txt) {
        if (open) txt.textContent = 'Ouvert maintenant · jusqu’à ' + h[1] + 'h';
        else if (h && now < h[0]) txt.textContent = 'Fermé · ouvre à ' + h[0] + 'h';
        else txt.textContent = 'Fermé · ouvre ' + (day === 6 || day === 0 ? 'lundi' : 'demain') + ' à 9h';
      }
      const row = $('.oh-list [data-days~="' + day + '"]');
      if (row) {
        row.classList.add('is-today');
        const tag = document.createElement('span');
        tag.className = 'tag tag-lav'; tag.textContent = 'Aujourd’hui';
        row.firstElementChild.appendChild(tag);
      }
    }

    // copy buttons
    let toast = null, tId;
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch (e) { return; }
      if (!toast) { toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
      toast.textContent = 'Copié : ' + b.dataset.copy;
      toast.classList.add('is-on');
      clearTimeout(tId); tId = setTimeout(() => toast.classList.remove('is-on'), 2200);
    }));

    // big contact rows: fill the outlined text when the row reaches the middle of the screen
    const rows = $$('.c-row');
    if (rows.length && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-active', e.isIntersecting)), { rootMargin: '-42% 0px -42% 0px' });
      rows.forEach(r => io.observe(r));
    }

    // form: opens the visitor's mail app with a pre-filled message (no server needed)
    const form = $('.js-contact-form');
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      const subject = (d.get('sujet') || 'Demande') + ' – ' + d.get('nom');
      const body = [
        'Nom : ' + d.get('nom'),
        d.get('tel') ? 'Téléphone : ' + d.get('tel') : '',
        d.get('email') ? 'E-mail : ' + d.get('email') : '',
        '', d.get('message')
      ].filter((l, i) => l !== '' || i === 3).join('\n');
      location.href = 'mailto:club-sportislois@orange.fr?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }
})();
