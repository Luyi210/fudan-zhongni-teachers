'use strict';

(() => {
  const stage = document.querySelector('#stage');
  const allCards = [...document.querySelectorAll('.portrait-card')];
  const allBios = [...document.querySelectorAll('.bio')];
  const allDots = [...document.querySelectorAll('.slide-dot')];
  const awardButtons = [...document.querySelectorAll('[data-award-go]')];
  const directory = document.querySelector('#teacher-directory');
  const directoryToggle = document.querySelector('#directory-toggle');
  const directorySearch = document.querySelector('#directory-search');
  const directoryPeople = [...document.querySelectorAll('.directory-person')];
  const awards = { distinguished: '仲尼杰出教育奖', excellent: '仲尼优秀教育奖' };
  const displayTitles = {
    distinguished: '仲尼杰出教育奖院系提名候选人展示·教学名片',
    excellent: '仲尼优秀教育奖院系提名候选人展示·教学名片',
  };
  let cards = allCards.filter(el => el.dataset.award === 'distinguished');
  let portraits = cards.map(el => el.querySelector('.portrait'));
  let bios = allBios.filter(el => el.dataset.award === 'distinguished');
  let dots = allDots.filter(el => el.dataset.award === 'distinguished');
  const autoplay = document.querySelector('#autoplay');
  const next = document.querySelector('#next');
  const count = document.querySelector('#slide-count');
  const announcement = document.querySelector('#announcement');
  const progress = document.querySelector('.auto-progress');
  const allReadingPanes = [...document.querySelectorAll('.full-story')];
  let readingPanes = bios.map(el => el.querySelector('.full-story'));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const titleInk = window.createProfileInk?.(document.querySelector('.profile-lettering'), reduceMotion);
  let teacherNames = bios.map(bio => bio.dataset.name);
  const mottoHalves = [...document.querySelectorAll('.motto-half')];
  document.querySelector('.total-count').textContent = String(bios.length).padStart(2, '0');
  const ease = 'cubic-bezier(.2,.75,.2,1)';
  const entryEase = 'cubic-bezier(.4,0,.2,1)';
  const state = { award: 'distinguished', positions: { distinguished: 0, excellent: 0 }, pendingAward: null, pendingTeacher: null, index: 0, busy: true, playing: false, interacted: false, timer: null, progress: null };
  const filmstrip = document.querySelector('.teacher-filmstrip');
  const filmstripPanel = document.querySelector('#filmstrip-panel');
  const filmstripToggle = document.querySelector('#filmstrip-toggle');
  const filmstripViewport = document.querySelector('#filmstrip-viewport');
  const filmstripTrack = document.querySelector('#filmstrip-track');
  const filmstripCompact = window.matchMedia('(max-width: 1100px), (max-height: 490px)');
  const filmstripMotion = document.querySelector('#filmstrip-motion');
  let filmFlow = null;
  let filmFlowTimer = null;
  let filmFlowDirection = 1;
  let filmFlowHovered = false;
  let filmFlowFocused = false;
  let filmFlowTouching = false;
  let filmFlowPaused = false;
  filmstrip.dataset.moving = 'false';
  function freezeFilmFlow() {
    clearTimeout(filmFlowTimer);
    filmFlowTimer = null;
    if (!filmFlow) return;
    // Transfer the compositor position to native scrolling without moving any photo.
    const matrix = getComputedStyle(filmstripTrack).transform.match(/matrix(3d)?\(([^)]+)\)/);
    const x = matrix ? parseFloat(matrix[2].split(',')[matrix[1] ? 12 : 4]) : 0;
    const left = filmstripViewport.scrollLeft - x;
    const animation = filmFlow;
    filmFlow = null;
    animation.cancel();
    filmstripViewport.scrollLeft = Math.max(0, Math.min(left, filmstripViewport.scrollWidth - filmstripViewport.clientWidth));
    filmstrip.dataset.moving = 'false';
    updateFilmstripArrows();
  }
  function scheduleFilmFlow(delay = 1600) {
    clearTimeout(filmFlowTimer);
    if (document.body.dataset.view !== 'profile' || reduceMotion.matches || document.hidden || directory.open || filmFlowPaused || filmFlowHovered || filmFlowFocused || filmFlowTouching || (filmstripCompact.matches && filmstrip.dataset.expanded !== 'true')) return;
    filmFlowTimer = setTimeout(startFilmFlow, delay);
  }
  function startFilmFlow() {
    filmFlowTimer = null;
    if (state.busy) { scheduleFilmFlow(650); return; }
    if (document.body.dataset.view !== 'profile' || reduceMotion.matches || document.hidden || directory.open || filmFlowPaused || filmFlowHovered || filmFlowFocused || filmFlowTouching || (filmstripCompact.matches && filmstrip.dataset.expanded !== 'true')) return;
    const max = filmstripViewport.scrollWidth - filmstripViewport.clientWidth;
    if (max < 2 || !filmstripViewport.clientWidth || filmFlow) return;
    const from = filmstripViewport.scrollLeft;
    if (from >= max - 2) filmFlowDirection = -1;
    else if (from <= 2) filmFlowDirection = 1;
    const target = filmFlowDirection > 0 ? max : 0;
    const animation = filmstripTrack.animate([
      { transform: 'translate3d(0,0,0)' },
      { transform: `translate3d(${from - target}px,0,0)` },
    ], { duration: Math.max(7000, Math.abs(target - from) / 9 * 1000), easing: 'cubic-bezier(.25,.1,.25,1)', fill: 'both' });
    filmFlow = animation;
    filmstrip.dataset.moving = 'true';
    animation.finished.then(() => {
      if (filmFlow !== animation) return;
      filmFlow = null;
      animation.cancel();
      filmstripViewport.scrollLeft = target;
      filmstrip.dataset.moving = 'false';
      updateFilmstripArrows();
      filmFlowDirection *= -1;
      scheduleFilmFlow(1800);
    }, () => {});
  }
  const filmstripPeople = directoryPeople.map(person => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'filmstrip-person';
    button.dataset.filmAward = person.dataset.directoryAward;
    button.dataset.filmIndex = person.dataset.directoryIndex;
    const name = person.querySelector('strong').textContent;
    button.setAttribute('aria-label', `查看${name}的教学名片`);
    button.title = person.dataset.search;
    const photo = document.createElement('span'); photo.className = 'filmstrip-photo';
    const avatar = person.querySelector('img').cloneNode(true);
    avatar.className = '';
    photo.append(avatar);
    const label = document.createElement('span'); label.textContent = name;
    button.append(photo, label); filmstripTrack.append(button);
    return button;
  });
  function scrollFilmstrip(left, smooth = true) {
    freezeFilmFlow();
    const target = Math.max(0, Math.min(left, filmstripViewport.scrollWidth - filmstripViewport.clientWidth));
    if (filmstripViewport.scrollTo) filmstripViewport.scrollTo({ left: target, behavior: smooth && !reduceMotion.matches ? 'smooth' : 'instant' });
    else filmstripViewport.scrollLeft = target;
    updateFilmstripArrows();
    scheduleFilmFlow(5000);
  }
  function scrollFilmstripBy(distance, smooth = true) {
    // Resolve the visible animation offset before measuring a relative step.
    freezeFilmFlow();
    scrollFilmstrip(filmstripViewport.scrollLeft + distance, smooth);
  }
  function centerFilmstrip(button, smooth = true) {
    if (!button || !filmstripViewport.clientWidth) return;
    scrollFilmstrip(button.offsetLeft + button.offsetWidth / 2 - filmstripViewport.clientWidth / 2, smooth);
  }
  function updateFilmstripArrows() {
    const { scrollLeft, scrollWidth, clientWidth } = filmstripViewport;
    document.querySelector('#filmstrip-prev').disabled = scrollLeft <= 2;
    document.querySelector('#filmstrip-next').disabled = scrollLeft + clientWidth >= scrollWidth - 2;
  }
  function setFilmstripOpen(open, returnFocus = false) {
    freezeFilmFlow();
    filmstrip.dataset.expanded = String(open);
    filmstripToggle.setAttribute('aria-expanded', String(open));
    filmstripToggle.setAttribute('aria-label', `${open ? '收起' : '展开'}老师照片胶卷`);
    filmstripPanel.inert = filmstripCompact.matches && !open;
    if (open) {
      state.interacted = true; setPlaying(false);
      requestAnimationFrame(() => {
        centerFilmstrip(filmstripTrack.querySelector('[aria-current="true"]'), false);
        scheduleFilmFlow(1800);
      });
    }
    if (returnFocus) filmstripToggle.focus({ preventScroll: true });
    if (open) scheduleFilmFlow(1800);
  }
  function updateFilmstrip() {
    freezeFilmFlow();
    const visible = filmstripPeople.filter(button => button.dataset.filmAward === state.award);
    filmstripPeople.forEach(button => {
      button.hidden = button.dataset.filmAward !== state.award;
      const active = !button.hidden && Number(button.dataset.filmIndex) === state.index;
      if (active) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    });
    document.querySelector('#filmstrip-award').textContent = `${state.award === 'distinguished' ? '杰出' : '优秀'}教育奖 · ${visible.length}位`;
    const peek = document.querySelector('.filmstrip-peek');
    peek.replaceChildren(...[-1, 0, 1].map(delta => {
      const i = (state.index + delta + visible.length) % visible.length;
      return visible[i].querySelector('img').cloneNode(true);
    }));
    centerFilmstrip(visible[state.index]);
    filmstripMotion.disabled = reduceMotion.matches;
    scheduleFilmFlow(1800);
  }
  filmstripMotion.addEventListener('click', () => {
    freezeFilmFlow();
    filmFlowPaused = !filmFlowPaused;
    filmstripMotion.setAttribute('aria-pressed', String(filmFlowPaused));
    filmstripMotion.setAttribute('aria-label', filmFlowPaused ? '继续照片流动' : '暂停照片流动');
    filmstripMotion.title = filmFlowPaused ? '继续照片流动' : '暂停照片流动';
    filmstripMotion.classList.toggle('is-paused', filmFlowPaused);
    if (!filmFlowPaused) scheduleFilmFlow(500);
  });
  filmstrip.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    filmFlowHovered = true; freezeFilmFlow();
  });
  filmstrip.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    filmFlowHovered = false; scheduleFilmFlow(1800);
  });
  filmstrip.addEventListener('focusin', event => {
    filmFlowFocused = Boolean(event.target.closest('.filmstrip-person'));
    if (filmFlowFocused) freezeFilmFlow();
  });
  filmstrip.addEventListener('focusout', event => {
    if (event.relatedTarget?.closest('.filmstrip-person')) return;
    filmFlowFocused = false; scheduleFilmFlow(3500);
  });
  filmstrip.addEventListener('pointerdown', () => { filmFlowTouching = true; freezeFilmFlow(); });
  const endFilmstripTouch = () => {
    if (!filmFlowTouching) return;
    filmFlowTouching = false; scheduleFilmFlow(5000);
  };
  window.addEventListener('pointerup', endFilmstripTouch, { passive: true });
  window.addEventListener('pointercancel', endFilmstripTouch, { passive: true });
  filmstripToggle.addEventListener('click', () => setFilmstripOpen(filmstrip.dataset.expanded !== 'true'));
  document.querySelector('#filmstrip-close').addEventListener('click', () => setFilmstripOpen(false, true));
  filmstripPeople.forEach(button => button.addEventListener('click', () => {
    const award = button.dataset.filmAward, index = Number(button.dataset.filmIndex);
    setFilmstripOpen(false, filmstripCompact.matches);
    state.interacted = true; setPlaying(false);
    state.pendingTeacher = { award, index }; state.pendingAward = null;
    if (!state.busy) flushPendingAward();
  }));
  for (const [id, direction] of [['filmstrip-prev', -1], ['filmstrip-next', 1]]) {
    document.querySelector('#' + id).addEventListener('click', () => {
      state.interacted = true; setPlaying(false);
      scrollFilmstripBy(direction * filmstripViewport.clientWidth * .75);
    });
  }
  filmstripViewport.addEventListener('scroll', updateFilmstripArrows, { passive: true });
  filmstripViewport.addEventListener('wheel', event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    state.interacted = true; setPlaying(false);
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? filmstripViewport.clientWidth : 1;
    scrollFilmstripBy((Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit, false);
  }, { passive: false });
  filmstrip.addEventListener('keydown', event => {
    if (event.key === 'Escape' && filmstrip.dataset.expanded === 'true') { event.preventDefault(); setFilmstripOpen(false, true); return; }
    if (!event.target.matches('.filmstrip-person') || event.ctrlKey || event.metaKey || event.altKey) return;
    const visible = filmstripPeople.filter(button => !button.hidden);
    const current = visible.indexOf(event.target);
    const targets = { ArrowLeft: Math.max(0, current - 1), ArrowRight: Math.min(visible.length - 1, current + 1), Home: 0, End: visible.length - 1 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const target = visible[targets[event.key]];
    target.focus({ preventScroll: true }); centerFilmstrip(target);
  });
  document.addEventListener('pointerdown', event => {
    if (filmstrip.dataset.expanded === 'true' && !filmstrip.contains(event.target)) setFilmstripOpen(false);
  });
  filmstripCompact.addEventListener('change', () => { setFilmstripOpen(false); updateFilmstrip(); });
  window.addEventListener('resize', () => { freezeFilmFlow(); updateFilmstripArrows(); scheduleFilmFlow(1800); }, { passive: true });
  document.addEventListener('visibilitychange', () => { freezeFilmFlow(); if (!document.hidden) scheduleFilmFlow(1800); });
  window.addEventListener('blur', () => {
    filmFlowTouching = false;
    filmFlowHovered = false;
    freezeFilmFlow();
  });
  window.addEventListener('focus', () => {
    filmFlowHovered = matchMedia('(hover: hover)').matches && filmstrip.matches(':hover');
    scheduleFilmFlow(1800);
  });
  reduceMotion.addEventListener('change', () => { freezeFilmFlow(); filmstripMotion.disabled = reduceMotion.matches; scheduleFilmFlow(1800); });
  let storyFitCache = new WeakMap();
  const visual = document.querySelector('.visual');
  let geometry;
  let liveAnimations = [];
  let counterFrame = null;
  let counterTimer = null;
  let directoryCloseAnimation = null;
  function motionLayer(parent, className) {
    const element = document.createElement('span');
    element.className = className;
    element.setAttribute('aria-hidden', 'true');
    parent.append(element);
    return element;
  }
  const connectionFlow = motionLayer(document.querySelector('.connection'), 'connection-flow');
  const flowBeam = document.createElement('i');
  connectionFlow.append(flowBeam);
  allCards.forEach(card => {
    motionLayer(card, 'portrait-flow');
    motionLayer(card, 'arrival-glow');
    motionLayer(card, 'arrival-sweep');
  });
  async function settleAnimations(animations) {
    let timer;
    try {
      await Promise.race([
        Promise.allSettled(animations.map(animation => animation.finished)),
        new Promise(resolve => { timer = setTimeout(resolve, 3500); }),
      ]);
    } finally { clearTimeout(timer); }
  }
  const wrap = index => (index + bios.length) % bios.length;
  function slotFor(index, current) {
    const delta = wrap(index - current);
    return delta === 0 ? 0 : delta === 1 ? 1 : delta === bios.length - 1 ? -1 : 2;
  }
  function readGeometry() {
    const rect = visual.getBoundingClientRect();
    const css = getComputedStyle(visual);
    geometry = {
      height: rect.height, width: rect.width,
      preview: parseFloat(css.getPropertyValue('--preview-height')),
      gap: parseFloat(css.getPropertyValue('--preview-gap')),
      thumb: parseFloat(css.getPropertyValue('--thumb-width')),
      radius: innerWidth <= 760 ? 22 : 36,
    };
  }
  function cardPose(slot) {
    const current = slot === 0;
    const hidden = Math.abs(slot) > 1;
    const y = current ? 0 : slot < 0 ? -(geometry.preview + geometry.gap) - (hidden ? 80 : 0)
      : geometry.height + geometry.gap + (hidden ? 80 : 0);
    return {
      transform: current ? 'translate3d(0,0,0) scale(1)'
        : `translate3d(${innerWidth <= 760 ? 4 : 12}px,${y}px,-65px) scale(.95)`,
      height: `${current ? geometry.height : geometry.preview}px`,
      opacity: hidden ? 0 : current ? 1 : .9,
      borderRadius: `${current ? geometry.radius : innerWidth <= 760 ? 11 : 18}px`,
      boxShadow: current ? '7px 9px 0 -4px #164395, 0 26px 44px -24px #173f7666' : '0 8px 22px -13px #234c8d3b',
    };
  }
  function layoutCards(current = state.index) {
    readGeometry();
    cards.forEach((card, index) => {
      const slot = slotFor(index, current);
      card.dataset.slot = String(slot);
      Object.assign(card.style, cardPose(slot), { zIndex: slot === 0 ? '5' : '2' });
      portraits[index].style.width = `${slot === 0 ? geometry.width : geometry.thumb}px`;
      const previewOpacity = slot === 0 || Math.abs(slot) > 1 ? '0' : '1';
      card.querySelector('.preview-copy').style.opacity = previewOpacity;
    });
  }
  function updateNavigation() {
    if (document.body.dataset.view === 'profile') gallery.sync();
    count.textContent = String(state.index + 1).padStart(2, '0');
    document.querySelector('.total-count').textContent = String(bios.length).padStart(2, '0');
    const rail = document.querySelector('.slide-nav');
    const current = dots[state.index];
    if (current) rail.scrollTop = current.offsetTop - (rail.clientHeight - current.clientHeight) / 2;
    directoryPeople.forEach(button => {
      const active = button.dataset.directoryAward === state.award && Number(button.dataset.directoryIndex) === state.index;
      if (active) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    });
    updateFilmstrip();
  }
  function flushPendingAward() {
    if (gallery.pendingBack()) return true;
    if (state.pendingTeacher) {
      const { award, index } = state.pendingTeacher;
      state.pendingTeacher = null;
      state.pendingAward = null;
      if (award !== state.award) {
        state.positions[award] = index;
        switchAward(award);
        return true;
      }
      if (index !== state.index) {
        changeSlide(index > state.index ? 1 : -1, true, index);
        return true;
      }
    }
    const requested = state.pendingAward;
    state.pendingAward = null;
    if (requested && requested !== state.award) {
      switchAward(requested);
      return true;
    }
    return false;
  }
  const decoded = new WeakMap();
  const portraitRequests = new WeakMap();
  let neighborWarmTimer = null;
  function preparePortrait(img, urgent = false) {
    if (!img) return Promise.resolve();
    img.loading = 'eager';
    const full = img.dataset.fullSrc;
    if (!full) {
      if (!decoded.has(img)) decoded.set(img, img.decode().catch(() => {}));
      return decoded.get(img);
    }
    if (img.dataset.photoReady === 'true') return Promise.resolve();
    let request = portraitRequests.get(img);
    if (request?.promise) {
      if (urgent && request.loader) request.loader.fetchPriority = 'high';
      return request.promise;
    }
    if (document.hidden || navigator.onLine === false) return Promise.resolve();
    if (request?.failures >= 2 && Date.now() - request.lastFailure < 30000) return Promise.resolve();
    request ??= { failures: 0, promise: null, timer: null, loader: null, lastFailure: 0 };
    clearTimeout(request.timer);
    const loader = new Image();
    loader.decoding = 'async'; loader.fetchPriority = urgent ? 'high' : 'low';
    request.loader = loader;
    portraitRequests.set(img, request);
    const retryUrl = request.failures ? full + (full.includes('?') ? '&' : '?') + 'retry=' + request.failures : full;
    loader.src = retryUrl;
    // Keep the embedded preview visible until a complete image is decoded.
    const ready = typeof loader.decode === 'function' ? loader.decode() : new Promise((resolve, reject) => {
      loader.onload = resolve; loader.onerror = reject;
      if (loader.complete && loader.naturalWidth) resolve();
    });
    request.promise = ready.then(() => {
      img.src = retryUrl;
      img.dataset.photoReady = 'true';
      request.failures = 0;
      if (img === portraits[state.index]) queueNeighborWarm();
    }).catch(() => {
      request.failures++;
      request.lastFailure = Date.now();
      // Retry only visible cards, once; never spin through all 33 on a bad link.
      const card = img.closest('.portrait-card');
      if (request.failures < 2 && !card.hidden && card.dataset.slot !== '2' && !document.hidden) {
        request.timer = setTimeout(() => { void preparePortrait(img, card.dataset.slot === '0'); }, 1600);
      }
    }).finally(() => { request.promise = null; request.loader = null; });
    return request.promise;
  }
  async function waitForPortrait(img) {
    let timer;
    try { await Promise.race([preparePortrait(img, true), new Promise(resolve => { timer = setTimeout(resolve, 320); })]); }
    finally { clearTimeout(timer); }
  }
  function decodeNeighbors() {
    queueNeighborWarm();
  }
  function queueNeighborWarm() {
    clearTimeout(neighborWarmTimer);
    const connection = navigator.connection;
    if (document.hidden || navigator.onLine === false || connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
    const current = portraits[state.index];
    if (current.dataset.fullSrc && current.dataset.photoReady !== 'true') {
      void preparePortrait(current, true);
      return;
    }
    const award = state.award, index = state.index;
    neighborWarmTimer = setTimeout(async () => {
      // Sequential neighbors cannot compete with the first teacher for bandwidth.
      for (const delta of [1, -1]) {
        if (document.hidden || state.award !== award || state.index !== index) break;
        await preparePortrait(portraits[wrap(index + delta)]);
      }
    }, 900);
  }
  window.addEventListener('online', () => {
    const current = portraits[state.index];
    const request = portraitRequests.get(current);
    if (request) request.failures = 0;
    void preparePortrait(current, true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(neighborWarmTimer);
    else { void preparePortrait(portraits[state.index], true); queueNeighborWarm(); }
  });
  function snapshotCard(card) {
    const ghost = card.cloneNode(true);
    ghost.classList.add('transition-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.pointerEvents = 'none';
    ghost.querySelector('.portrait').style.transform = getComputedStyle(card.querySelector('.portrait')).transform;
    card.parentElement.append(ghost);
    return ghost;
  }
  function showTeacher(award, index) {
    state.award = award;
    state.index = state.positions[award] = index;
    document.body.dataset.award = award;
    titleInk?.select(award);
    document.title = displayTitles[award];
    stage.setAttribute('aria-label', `${awards[award]}教师介绍展示`);
    allCards.forEach(el => { el.hidden = el.dataset.award !== award; });
    allDots.forEach(el => { el.hidden = el.dataset.award !== award; });
    allBios.forEach(el => {
      const active = el.dataset.award === award && Number(el.dataset.bio) === state.index;
      el.hidden = el.dataset.award !== award;
      el.classList.toggle('is-current', active);
      el.setAttribute('aria-hidden', String(!active));
      el.inert = !active;
    });
    cards = allCards.filter(el => !el.hidden);
    portraits = cards.map(el => el.querySelector('.portrait'));
    bios = allBios.filter(el => !el.hidden);
    dots = allDots.filter(el => !el.hidden);
    readingPanes = bios.map(el => el.querySelector('.full-story'));
    teacherNames = bios.map(el => el.dataset.name);
    fitStory(readingPanes[state.index]);
    readingPanes[state.index].scrollTop = 0;
    portraits.forEach((el, i) => el.classList.toggle('is-current', i === state.index));
    dots.forEach((el, i) => {
      el.classList.toggle('is-current', i === state.index);
      if (i === state.index) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
    awardButtons.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.awardGo === award)));
    stage.dataset.teacher = String(state.index);
    document.querySelector('.campus-scene').dataset.scene = String(state.index % 2);
    layoutCards();
    updateNavigation();
    decodeNeighbors();
  }
  async function switchAward(award) {
    if (!awards[award]) return;
    state.interacted = true;
    setPlaying(false);
    if (state.busy) { state.pendingAward = award; return; }
    if (award === state.award) return;
    freezeFilmFlow();
    state.busy = true;
    stage.setAttribute('aria-busy', 'true');
    document.body.classList.add('is-transitioning');
    const first = allCards.find(card => card.dataset.award === award && Number(card.dataset.card) === state.positions[award]);
    await waitForPortrait(first?.querySelector('.portrait'));
    state.positions[state.award] = state.index;
    finishCounters();
    const surfaces = [visual, document.querySelector('.copy-stage')];
    const fadeOut = surfaces.map(el => el.animate([
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(-12px) scale(.985)' },
    ], { duration: reduceMotion.matches ? 1 : 300, fill: 'both', easing: entryEase }));
    liveAnimations = fadeOut;
    await settleAnimations(fadeOut);
    showTeacher(award, state.positions[award]);
    if (gallery.motionEnabled) titleInk?.play(award, 'award');
    fadeOut.forEach(a => a.cancel());
    const entering = [];
    const animate = (el, frames, options) => {
      const a = el.animate(frames, { fill: 'both', easing: ease, ...options, ...(reduceMotion.matches ? { duration: 1, delay: 0 } : {}) });
      entering.push(a);
    };
    liveAnimations = entering;
    surfaces.forEach(el => animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }));
    cards.forEach((card, i) => {
      const slot = slotFor(i, state.index);
      if (Math.abs(slot) > 1) return;
      const pose = cardPose(slot);
      const frames = slot === 0 ? [
        { transform: 'translate3d(0,36px,-75px) scale(.94)', opacity: 0 },
        { transform: 'translate3d(0,-2px,14px) scale(1.014)', opacity: 1, offset: .86 },
        { transform: pose.transform, opacity: pose.opacity },
      ] : [{ transform: 'translate3d(0,36px,-75px) scale(.94)', opacity: 0 }, { transform: pose.transform, opacity: pose.opacity }];
      animate(card, frames, { duration: slot === 0 ? 1600 : 1100, delay: slot === 0 ? 0 : 150, easing: entryEase });
    });
    enterText(bios[state.index], 1, animate);
    animateArrival(cards[state.index], 1, animate);
    runCounters(bios[state.index]);
    await settleAnimations(entering);
    finishCounters();
    entering.forEach(a => a.cancel());
    liveAnimations = [];
    state.busy = false;
    stage.setAttribute('aria-busy', 'false');
    document.body.classList.remove('is-transitioning');
    layoutCards();
    layoutReading();
    announcement.textContent = `已切换到${awards[award]}，共${bios.length}位，当前${teacherNames[state.index]}。`;
    if (!flushPendingAward()) startClock();
  }
  function finishCounters() {
    clearTimeout(counterTimer);
    cancelAnimationFrame(counterFrame);
    counterTimer = counterFrame = null;
    bios.forEach(bio => bio.querySelectorAll('[data-count]').forEach(el => { if (el.textContent !== el.dataset.count) el.textContent = el.dataset.count; }));
  }
  function runCounters(bio) {
    finishCounters();
    if (reduceMotion.matches || document.hidden) return;
    const counters = [...bio.querySelectorAll('[data-count]')];
    counters.forEach(el => { el.textContent = '0'; });
    counterTimer = setTimeout(() => {
      let start;
      const tick = now => {
        start ??= now;
        const fraction = Math.min((now - start) / 950, 1);
        const eased = 1 - Math.pow(1 - fraction, 3);
        counters.forEach(el => { el.textContent = String(Math.round(Number(el.dataset.count) * eased)); });
        if (fraction < 1) counterFrame = requestAnimationFrame(tick);
        else counterFrame = null;
      };
      counterFrame = requestAnimationFrame(tick);
      }, 240);
  }
  // Wrap only text nodes, preserving the source's inline marks and line breaks.
  // Prepare each story once, before fitting it to its available space.
  function preparePhrases(pane) {
    if (pane.querySelector('.story-phrase')) return;
    pane.querySelectorAll('.story-section-text').forEach(text => {
      const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const parts = document.createDocumentFragment();
        let phrase = '';
        const append = () => {
          const span = document.createElement('span');
          span.className = 'story-phrase';
          span.textContent = phrase;
          parts.append(span);
          phrase = '';
        };
        for (const token of node.data.match(/[A-Za-z0-9]+|./gsu) || []) {
          if (phrase.length >= 10 && !/[，。；：！？、”’）》]/u.test(token)) append();
          phrase += token;
          if (phrase.length >= 5 && /[，。；：！？]/u.test(token)) append();
        }
        if (phrase) append();
        node.replaceWith(parts);
      }
    });
  }
  const inkFades = new Set();
  function revealPhrases(text, delay) {
    if (reduceMotion.matches) return;
    const phrases = text.querySelectorAll('.story-phrase');
    const reach = Math.min(540, text.textContent.length * 7);
    // The ink can finish after the portrait lands without locking the controls.
    // Backwards fill releases each span to its normal appearance automatically.
    phrases.forEach((phrase, i) => {
      const fade = phrase.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: delay + Math.round(reach * i / Math.max(1, phrases.length - 1)),
        duration: 1160, easing: 'cubic-bezier(.32,.05,.55,1)', fill: 'backwards',
      });
      inkFades.add(fade);
      const release = () => inkFades.delete(fade);
      fade.finished.then(release, release);
    });
  }
  function enterText(bio, direction, animate, opening = false) {
    const offset = opening ? 50 : 0;
    animate(bio.querySelector('.identity-block'), [
      { opacity: 0, transform: `translateY(${direction < 0 ? '-' : ''}17px)` },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 650, delay: 120 + offset, easing: entryEase });
    // The text stays in its final position throughout the reveal.
    const sheet = bio.querySelector('.full-story');
    animate(sheet, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 640, delay: 210, easing: 'ease-in-out',
    });
    sheet.querySelectorAll('.full-story-paragraph').forEach((paragraph, index) => {
      const start = 300 + index * 370;
      const label = paragraph.querySelector('.story-section-label');
      const text = paragraph.querySelector('.story-section-text');
      if (label) animate(label, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: start, easing: 'ease-in-out' });
      if (text) revealPhrases(text, start + 150);
    });
    animate(bio.querySelector('.career-badge'), [
      { opacity: 0, transform: 'translateY(16px) scale(.86)' },
      { opacity: 1, transform: 'translateY(-3px) scale(1.035)', offset: .72 },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 950, delay: 180, easing: entryEase });
    animate(bio.querySelector('.identity h2'), [
      { opacity: 0, transform: 'translateX(18px)' },
      { opacity: 1, transform: 'translateX(0)' },
    ], { duration: 760, delay: 140, easing: entryEase });
  }
  function animateArrival(card, direction, animate) {
    if (reduceMotion.matches) return;
    const compact = innerWidth <= 760 || innerHeight <= 490;
    const beam = compact ? card.querySelector('.portrait-flow') : flowBeam;
    const start = compact ? '-110%' : '-120%';
    const end = compact ? '110%' : '430%';
    animate(beam, [
      { transform: `translate3d(${direction > 0 ? start : end},0,0)`, opacity: 0 },
      { opacity: 1, offset: .14 },
      { opacity: 1, offset: .86 },
      { transform: `translate3d(${direction > 0 ? end : start},0,0)`, opacity: 0 },
    ], { duration: 1300, delay: 240, easing: 'linear' });
    animate(card.querySelector('.arrival-glow'), [
      { opacity: 0 }, { opacity: .95, offset: .3 }, { opacity: .95, offset: .7 }, { opacity: 0 },
    ], { duration: 1000, delay: 950, easing: 'ease-in-out' });
    animate(card.querySelector('.arrival-sweep'), [
      { transform: 'translate3d(-55%,0,0)', opacity: 0 },
      { opacity: .95, offset: .14 },
      { opacity: .95, offset: .84 },
      { transform: 'translate3d(55%,0,0)', opacity: 0 },
    ], { duration: 1250, delay: 980, easing: 'linear' });
  }
  layoutCards();
  new ResizeObserver(() => { if (!state.busy) layoutCards(); }).observe(document.querySelector('.visual'));
  function updateReading(pane) {
    const bio = pane.closest('.bio');
    const maximum = Math.max(0, pane.scrollHeight - pane.clientHeight);
    const fraction = maximum > 1 ? Math.min(pane.scrollTop / maximum, 1) : 1;
    bio.dataset.overflow = String(maximum > 1);
    bio.querySelector('.reading-note').textContent = maximum > 1 ? (fraction >= .99 ? '已到末尾' : '向下阅读 ↓') : '全文已显示';
    bio.querySelector('.reading-progress').setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
    bio.querySelector('.reading-progress i').style.transform = `scaleX(${fraction})`;
  }
  function fitStory(pane) {
    if (!pane || !pane.clientWidth || !pane.clientHeight) return;
    preparePhrases(pane);
    const maximum = innerWidth <= 760 ? 18 : innerWidth >= 1800 ? 22 : 20;
    const key = `${innerWidth}:${innerHeight}:${pane.clientWidth}:${pane.clientHeight}:${maximum}`;
    if (storyFitCache.get(pane) === key) return;
    // Measure at the final layout size before text entry animations begin.
    // Cache each slide so animation frames never run the sizing search.
    // Search the actual tenths of a pixel we display. A fractional rounding step
    // after the search can change CJK line breaks and clip the last line.
    const apply = tenths => pane.style.setProperty('--story-font', `${tenths / 10}px`);
    // Opacity never affects the measured line breaks.
    const fits = () => pane.scrollHeight <= pane.clientHeight;
    let low = 80, high = maximum * 10;
    apply(high);
    if (!pane.hasAttribute("data-reviewed") && !fits()) {
      while (low + 1 < high) {
        const middle = Math.floor((low + high) / 2);
        apply(middle);
        if (fits()) low = middle; else high = middle;
      }
      apply(low);
    }
    pane.scrollTop = 0;
    // Content that fits except for blank trailing padding should still allow slide navigation.
    if (pane.hasAttribute('data-reviewed')) {
      const last = pane.lastElementChild;
      last.style.removeProperty('padding-bottom');
      const excess = pane.scrollHeight - pane.clientHeight;
      if (excess > 1 && excess <= Math.ceil(parseFloat(getComputedStyle(last).paddingBottom))) {
        last.style.paddingBottom = '0px';
      }
    }
    // Keep the existing text bounds and allow longer copy to be read at full size.
    if (pane.scrollHeight > pane.clientHeight + 1) {
      pane.setAttribute('tabindex', '0');
      pane.setAttribute('data-scrollable', '');
    } else {
      pane.removeAttribute('tabindex');
      pane.removeAttribute('data-scrollable');
    }
    storyFitCache.set(pane, key);
  }
  function layoutReading() {
    fitStory(readingPanes[state.index]);
    updateReading(readingPanes[state.index]);
  }
  new ResizeObserver(layoutReading).observe(document.querySelector('.copy-stage'));
  window.addEventListener('resize', layoutReading, { passive: true });
  window.visualViewport?.addEventListener('resize', layoutReading, { passive: true });
  document.fonts?.ready.then(() => { storyFitCache = new WeakMap(); layoutReading(); });
  allReadingPanes.forEach(pane => {
    pane.addEventListener('scroll', () => updateReading(pane), { passive: true });
    const pauseReading = () => { state.interacted = true; setPlaying(false); };
    pane.addEventListener('wheel', pauseReading, { passive: true });
    pane.addEventListener('pointerdown', pauseReading, { passive: true });
    pane.addEventListener('focusin', pauseReading);
  });

  function stopClock() {
    clearTimeout(state.timer);
    state.timer = null;
    state.progress?.cancel();
    state.progress = null;
  }

  function startClock() {
    stopClock();
    if (document.body.dataset.view !== 'profile' || !state.playing || document.hidden || state.busy) return;
    const pane = readingPanes[state.index];
    const duration = Math.max(22000, Math.min(55000, pane.textContent.trim().length * 120));
    state.progress = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration, easing: 'linear', fill: 'both' });
    state.timer = setTimeout(() => changeSlide(1, false), duration);
  }

  function setPlaying(playing) {
    state.playing = playing;
    autoplay.classList.toggle('is-playing', playing);
    autoplay.setAttribute('aria-pressed', String(playing));
    autoplay.setAttribute('aria-label', playing ? '暂停自动播放' : '开启自动播放');
    if (playing) startClock(); else stopClock();
  }

  async function changeSlide(direction, manual = true, requestedTarget = null) {
    if (manual) { state.interacted = true; setPlaying(false); }
    if (state.busy) {
      if (manual) {
        const base = state.pendingTeacher?.award === state.award ? state.pendingTeacher.index : (state.targetIndex ?? state.index);
        state.pendingTeacher = { award: state.award, index: requestedTarget ?? wrap(base + direction) };
        state.pendingAward = null;
      }
      return;
    }
    const previous = state.index;
    const target = requestedTarget === null ? wrap(previous + direction) : requestedTarget;
    if (!Number.isInteger(target) || target < 0 || target >= bios.length || target === previous) return;
    if (requestedTarget !== null) direction = wrap(target - previous) <= bios.length / 2 ? 1 : -1;
    freezeFilmFlow();
    state.busy = true;
    state.targetIndex = target;
    stage.setAttribute('aria-busy', 'true');
    stopClock();
    // Keep the current teacher visible while a cold image starts loading.
    await waitForPortrait(portraits[target]);
    readGeometry();
    const outBio = bios[previous], inBio = bios[target];
    const animations = [], ghosts = [];
    const reduced = reduceMotion.matches;
    const animate = (element, frames, options) => {
      const a = element.animate(frames, { fill: 'both', easing: ease, ...options, ...(reduced ? { duration: 1, delay: 0 } : {}) });
      animations.push(a);
      return a;
    };
    liveAnimations = animations;
    document.body.classList.add('is-transitioning');
    try {
      const outGhost = reduced ? null : snapshotCard(cards[previous]);
      const previewGhost = !reduced && Math.abs(slotFor(target, previous)) === 1 ? snapshotCard(cards[target]) : null;
      if (outGhost) ghosts.push(outGhost);
      if (previewGhost) ghosts.push(previewGhost);
      // Change geometry once, then move independent portrait surfaces using transforms.
      layoutCards(target);
      if (gallery.motionEnabled) titleInk?.play(state.award, 'slide');
      const scale = Math.min(geometry.thumb / geometry.width, .4) * .95;
      const previewY = slot => slot < 0 ? -(geometry.preview + geometry.gap) : geometry.height + geometry.gap;
      cards[target].style.transformOrigin = '0 0';
      cards[target].style.zIndex = '7';
      animate(cards[target], [
        { transform: `translate3d(12px,${previewY(direction)}px,-65px) scale(${scale})`, opacity: .35 },
        { transform: 'translate3d(-2px,-2px,14px) scale(1.014)', opacity: 1, offset: .86 },
        { transform: cardPose(0).transform, opacity: 1 },
      ], { duration: 1600, easing: entryEase });
      if (outGhost) {
        outGhost.style.transformOrigin = '0 0'; outGhost.style.zIndex = '6';
        animate(outGhost, [
          { transform: cardPose(0).transform, opacity: 1 },
          { transform: `translate3d(12px,${previewY(-direction)}px,-90px) scale(${scale})`, opacity: 0 },
        ], { duration: 1350, easing: entryEase });
      }
      if (previewGhost) {
        previewGhost.style.zIndex = '8';
        animate(previewGhost, [{ opacity: .9 }, { opacity: 0 }], { duration: 350 });
      }
      cards.forEach((card, index) => {
        if (index === target || Math.abs(slotFor(index, target)) > 1) return;
        const pose = cardPose(slotFor(index, target));
        animate(card, [
          { transform: pose.transform + ` translateY(${direction * 12}px)`, opacity: 0 },
          { transform: pose.transform, opacity: pose.opacity },
        ], { duration: 680, delay: 600, easing: entryEase });
      });
      inBio.style.visibility = 'visible';
      inBio.inert = true;
      fitStory(readingPanes[target]);
      readingPanes[target].scrollTop = 0;
      stage.dataset.teacher = String(target);
      document.querySelector('.campus-scene').dataset.scene = String(target % 2);
      mottoHalves.forEach((half, i) => half.classList.toggle('is-emphasized', i === target % mottoHalves.length));
      animate(outBio, [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: `translate3d(0,${-direction * 19}px,0) scale(.986)` },
      ], { duration: 320 });
      enterText(inBio, direction, animate);
      animateArrival(cards[target], direction, animate);
      runCounters(inBio);
      animate(document.querySelector('.connection-line'), [
        { transform: 'scaleX(.2)', opacity: .2 }, { transform: 'scaleX(1)', opacity: 1 },
      ], { duration: 1000, delay: 140, easing: entryEase });
      document.querySelectorAll('.connection-dots i').forEach((dot, i) => animate(dot, [
        { transform: 'translateY(0)' }, { transform: `translateY(${-direction * 8}px)`, offset: .4 }, { transform: 'translateY(0)' },
      ], { duration: 700, delay: 280 + i * 65 }));
      animate(document.querySelector('.seal-visual'), [
        { transform: `translateY(${direction * 10}px)`, opacity: .4 }, { transform: 'translateY(0)', opacity: 1 },
      ], { duration: 1400, easing: entryEase });
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-current', i === target);
        if (i === target) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
      });
      await settleAnimations(animations);
    } finally {
      finishCounters();
      bios.forEach((bio, i) => {
        bio.classList.toggle('is-current', i === target);
        bio.style.visibility = '';
        bio.setAttribute('aria-hidden', String(i !== target));
        bio.inert = i !== target;
      });
      portraits.forEach((portrait, i) => portrait.classList.toggle('is-current', i === target));
      // Commit the final geometry before removing animation effects: no one-frame snap.
      state.index = target;
      state.positions[state.award] = target;
      cards[target].style.transformOrigin = '';
      layoutCards();
      animations.forEach(a => a.cancel());
      ghosts.forEach(ghost => ghost.remove());
      liveAnimations = [];
      state.targetIndex = null;
      state.busy = false;
      stage.setAttribute('aria-busy', 'false');
      document.body.classList.remove('is-transitioning');
      updateNavigation();
      layoutReading();
      decodeNeighbors();
      announcement.textContent = `${teacherNames[target]}，${inBio.querySelector('.teacher-school').textContent}，第 ${target + 1} 位，共 ${bios.length} 位。`;
      if (!flushPendingAward()) startClock();
    }
  }

  document.querySelector('#prev').addEventListener('click', () => changeSlide(-1));
  next.addEventListener('click', () => changeSlide(1));
  function filterDirectory() {
    const query = directorySearch.value.trim().toLocaleLowerCase();
    let matches = 0;
    directoryPeople.forEach(button => {
      button.hidden = !button.dataset.search.toLocaleLowerCase().includes(query);
      if (!button.hidden) matches++;
    });
    directory.querySelectorAll('.directory-section').forEach(section => {
      section.hidden = ![...section.querySelectorAll('.directory-person')].some(button => !button.hidden);
    });
    document.querySelector('#directory-count').textContent = `${matches}位教师`;
    document.querySelector('#directory-empty').hidden = matches > 0;
  }
  directoryToggle.addEventListener('click', () => {
    freezeFilmFlow();
    state.interacted = true;
    setPlaying(false);
    directorySearch.value = '';
    filterDirectory();
    directory.showModal();
    directoryToggle.setAttribute('aria-expanded', 'true');
  });
  async function closeDirectory() {
    if (!directory.open || directoryCloseAnimation) return;
    const start = getComputedStyle(directory).transform;
    directory.classList.add('is-closing');
    const animation = directory.animate([
      { transform: start },
      { transform: 'translateX(100%)' },
    ], { duration: reduceMotion.matches ? 1 : 300, easing: ease, fill: 'both' });
    directoryCloseAnimation = animation;
    await settleAnimations([animation]);
    directory.close();
    animation.cancel();
    directory.classList.remove('is-closing');
    directoryCloseAnimation = null;
  }
  document.querySelector('#directory-close').addEventListener('click', closeDirectory);
  directory.addEventListener('cancel', event => { event.preventDefault(); closeDirectory(); });
  directory.addEventListener('close', () => {
    directoryToggle.setAttribute('aria-expanded', 'false');
    directoryToggle.focus({ preventScroll: true });
    scheduleFilmFlow(1800);
  });
  directory.addEventListener('click', event => {
    if (event.target !== directory) return;
    const rect = directory.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDirectory();
  });
  directorySearch.addEventListener('input', filterDirectory);
  directoryPeople.forEach(button => button.addEventListener('click', () => {
    const award = button.dataset.directoryAward;
    const index = Number(button.dataset.directoryIndex);
    state.interacted = true;
    setPlaying(false);
    state.pendingTeacher = { award, index };
    state.pendingAward = null;
    closeDirectory();
    if (!state.busy) flushPendingAward();
  }));
  allDots.forEach(dot => dot.addEventListener('click', () => {
    const i = Number(dot.dataset.go);
    changeSlide(i > state.index ? 1 : -1, true, i);
  }));
  awardButtons.forEach(button => button.addEventListener('click', () => { state.pendingTeacher = null; switchAward(button.dataset.awardGo); }));
  autoplay.addEventListener('click', () => { state.interacted = true; setPlaying(!state.playing); });

  let lastWheel = -Infinity;
  let wheelSum = 0;
  let consumed = false;
  window.addEventListener('wheel', event => {
    if (document.body.dataset.view !== 'profile') return;
    if (directory.open || event.target.closest('.music-player, .slide-nav, .award-switcher, .teacher-filmstrip, .full-story[data-scrollable]')) return;
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 210) { wheelSum = 0; consumed = false; }
    lastWheel = now;
    if (state.busy || consumed) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (Math.sign(delta) !== Math.sign(wheelSum)) wheelSum = 0;
    wheelSum += delta;
    if (Math.abs(wheelSum) >= 42) {
      consumed = true;
      changeSlide(wheelSum > 0 ? 1 : -1);
    }
  }, { passive: false });

  window.addEventListener('keydown', event => {
    if (document.body.dataset.view !== 'profile') return;
    if (event.key === 'Escape' && !directory.open && filmstrip.dataset.expanded === 'true') {
      event.preventDefault(); setFilmstripOpen(false, true); return;
    }
    if (directory.open || event.target.closest('.music-player, .award-switcher, .teacher-filmstrip')) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.target.closest('.full-story[data-scrollable]') && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) return;
    if (event.key === ' ' && event.target.closest('button')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(event.key)) { event.preventDefault(); changeSlide(1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(event.key)) { event.preventDefault(); changeSlide(-1); }
    if (event.key === 'Home') { event.preventDefault(); changeSlide(-1, true, 0); }
    if (event.key === 'End') { event.preventDefault(); changeSlide(1, true, bios.length - 1); }
  });

  let pointerStart = null;
  window.addEventListener('pointerdown', event => {
    if (document.body.dataset.view !== 'profile') return;
    if (directory.open || event.target.closest('.music-player, .slide-nav, .award-switcher, .teacher-filmstrip, .full-story[data-scrollable]')) return;
    if ((event.pointerType === 'touch' || event.pointerType === 'pen') && !event.target.closest('button')) pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  window.addEventListener('pointerup', event => {
    if (document.body.dataset.view !== 'profile') return;
    if (directory.open) { pointerStart = null; return; }
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx) * 1.25) changeSlide(dy < 0 ? 1 : -1);
  });
  window.addEventListener('pointercancel', () => { pointerStart = null; });
  window.addEventListener('blur', () => { pointerStart = null; });

  const fullscreen = document.querySelector('#fullscreen');
  if (!document.fullscreenEnabled) fullscreen.hidden = true;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      announcement.textContent = '当前浏览器未允许全屏，可继续使用滚轮或按钮切换。';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const full = Boolean(document.fullscreenElement);
    fullscreen.setAttribute('aria-label', full ? '退出全屏展示' : '进入全屏展示');
    document.querySelector('.fullscreen-label').textContent = full ? '退出全屏' : '全屏';
  });
  document.addEventListener('visibilitychange', () => { document.body.classList.toggle('motion-sleep', document.hidden); if (document.hidden) stopClock(); else startClock(); });
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      setPlaying(false);
      finishCounters();
      inkFades.forEach(animation => animation.finish());
      liveAnimations.forEach(animation => { if (animation.playState !== 'finished') animation.finish(); });
    }
  });

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let pointerFrame = null;
    let point;
    const pointerLayers = [visual, document.querySelector('.campus-scene'), document.querySelector('.university-watermark')];
    let pointerX = '0.00px', pointerY = '0.00px';
    const applyPointer = (x, y) => {
      if (x === pointerX && y === pointerY) return;
      pointerX = x; pointerY = y;
      // Keep inherited custom-property changes away from all 132 text paragraphs.
      pointerLayers.forEach(layer => {
        layer.style.setProperty('--pointer-x', x);
        layer.style.setProperty('--pointer-y', y);
      });
    };
    const resetPointer = () => {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = null; point = null;
      applyPointer('0.00px', '0.00px');
    };
    window.addEventListener('pointermove', event => {
      if (document.body.dataset.view !== 'profile' || reduceMotion.matches || state.busy || directory.open || document.hidden) return;
      point = { x: event.clientX, y: event.clientY };
      if (pointerFrame !== null) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = null;
        if (!point || reduceMotion.matches || state.busy || directory.open || document.hidden) return;
        applyPointer(`${((point.x / innerWidth - .5) * 8).toFixed(2)}px`, `${((point.y / innerHeight - .5) * 6).toFixed(2)}px`);
      });
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', resetPointer);
    window.addEventListener('blur', resetPointer);
    document.addEventListener('visibilitychange', () => { if (document.hidden) resetPointer(); });
    reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) resetPointer(); });
  }

  // The gallery owns the first view. Both entry points use the same profile deck.
  const gallery = createGallery({
    allCards, allBios, state, stage, directory, reduceMotion, announcement,
    prepare(award, index) {
      state.interacted = true;
      state.positions[state.award] = state.index;
      showTeacher(award, index);
      layoutReading();
      return {card: cards[index], bio: bios[index]};
    },
    settle() { layoutCards(); layoutReading(); updateNavigation(); },
    animateProfile(animate) {
      titleInk?.play(state.award, 'open');
      enterText(bios[state.index], 1, animate, true);
      animateArrival(cards[state.index], 1, animate);
      runCounters(bios[state.index]);
    },
    reset() {
      titleInk?.finish();
      state.pendingAward = state.pendingTeacher = pointerStart = null;
      setPlaying(false);
      setFilmstripOpen(false);
      finishCounters();
      inkFades.forEach(animation => animation.cancel());
      freezeFilmFlow();
      clearTimeout(filmFlowTimer);
    },
    finishSlide() {
      liveAnimations.forEach(a => { if (a.playState !== 'finished') a.finish(); });
    },
  });
  state.busy = false;
  setFilmstripOpen(false);
  layoutReading();
  gallery.init();
})();
