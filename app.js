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
  let teacherNames = bios.map(bio => bio.dataset.name);
  const mottoHalves = [...document.querySelectorAll('.motto-half')];
  document.querySelector('.total-count').textContent = String(bios.length).padStart(2, '0');
  const ease = 'cubic-bezier(.22,.72,.17,1)';
  const state = { award: 'distinguished', positions: { distinguished: 0, excellent: 0 }, pendingAward: null, pendingTeacher: null, index: 0, busy: true, playing: false, interacted: false, timer: null, progress: null, readingFrame: null };
  const visual = document.querySelector('.visual');
  let geometry;
  let liveAnimations = [];
  let counterFrame = null;
  let counterTimer = null;
  let directoryCloseAnimation = null;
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
    const side = Math.sign(slot);
    const hidden = Math.abs(slot) > 1;
    const y = current ? 0 : slot < 0 ? -(geometry.preview + geometry.gap) - (hidden ? 80 : 0)
      : geometry.height + geometry.gap + (hidden ? 80 : 0);
    return {
      transform: current ? 'translate3d(0,0,0) rotateX(0deg) rotateZ(0deg) scale(1)'
        : `translate3d(${innerWidth <= 760 ? 4 : 12}px,${y}px,-65px) rotateX(${-side * 7}deg) rotateZ(${side * 1.6}deg) scale(.95)`,
      height: `${current ? geometry.height : geometry.preview}px`,
      opacity: hidden ? 0 : current ? 1 : .9,
      borderRadius: `${current ? geometry.radius : innerWidth <= 760 ? 11 : 18}px`,
      boxShadow: current ? '7px 9px 0 -4px #164395, 0 26px 44px -24px #173f7666' : '0 8px 22px -13px #234c8d3b',
    };
  }
  function layoutCards() {
    readGeometry();
    cards.forEach((card, index) => {
      const slot = slotFor(index, state.index);
      card.dataset.slot = String(slot);
      Object.assign(card.style, cardPose(slot), { zIndex: slot === 0 ? '5' : '2' });
      portraits[index].style.width = `${slot === 0 ? geometry.width : geometry.thumb}px`;
      const previewOpacity = slot === 0 || Math.abs(slot) > 1 ? '0' : '1';
      card.querySelector('.preview-copy').style.opacity = previewOpacity;
    });
  }
  function updateNavigation() {
    count.textContent = String(state.index + 1).padStart(2, '0');
    document.querySelector('.total-count').textContent = String(bios.length).padStart(2, '0');
    const rail = document.querySelector('.slide-nav');
    const current = dots[state.index];
    if (current) rail.scrollTop = current.offsetTop - (rail.clientHeight - current.clientHeight) / 2;
    directoryPeople.forEach(button => {
      const active = button.dataset.directoryAward === state.award && Number(button.dataset.directoryIndex) === state.index;
      if (active) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
    });
  }
  function flushPendingAward() {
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
  async function decodeNeighbors() {
    await Promise.all(portraits.filter((_, i) => Math.abs(slotFor(i, state.index)) <= 1).map(img => {
      img.loading = 'eager';
      return img.decode().catch(() => {});
    }));
  }
  async function switchAward(award) {
    if (!awards[award]) return;
    state.interacted = true;
    setPlaying(false);
    if (state.busy) { state.pendingAward = award; return; }
    if (award === state.award) return;
    state.busy = true;
    stage.setAttribute('aria-busy', 'true');
    state.positions[state.award] = state.index;
    finishCounters();
    const surfaces = [visual, document.querySelector('.copy-stage')];
    const fadeOut = surfaces.map(el => el.animate([
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(-12px) scale(.985)' },
    ], { duration: reduceMotion.matches ? 1 : 220, fill: 'both', easing: ease }));
    liveAnimations = fadeOut;
    await settleAnimations(fadeOut);
    state.award = award;
    state.index = state.positions[award];
    document.body.dataset.award = award;
    document.querySelector('#award-title').textContent = awards[award];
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
    await decodeNeighbors();
    fadeOut.forEach(a => a.cancel());
    const entering = [];
    const animate = (el, frames, options) => {
      const a = el.animate(frames, { fill: 'both', easing: ease, ...options, ...(reduceMotion.matches ? { duration: 1, delay: 0 } : {}) });
      entering.push(a);
    };
    liveAnimations = entering;
    surfaces.forEach(el => animate(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 480 }));
    cards.forEach((card, i) => {
      const slot = slotFor(i, state.index);
      if (Math.abs(slot) > 1) return;
      const pose = cardPose(slot);
      animate(card, [{ ...pose, opacity: 0, transform: 'translate3d(0,28px,-75px) rotateX(7deg) scale(.95)' }, pose], { duration: 850, delay: slot === 0 ? 0 : 130 });
    });
    enterText(bios[state.index], 1, animate);
    runCounters(bios[state.index]);
    await settleAnimations(entering);
    finishCounters();
    entering.forEach(a => a.cancel());
    liveAnimations = [];
    state.busy = false;
    stage.setAttribute('aria-busy', 'false');
    layoutCards();
    layoutReading();
    announcement.textContent = `已切换到${awards[award]}，共${bios.length}位，当前${teacherNames[state.index]}。`;
    if (!flushPendingAward()) startClock();
  }
  function textParts(bio) {
    return [
      { element: bio.querySelector('.identity'), delay: 210, duration: 620, distance: '26px' },
      ...[...bio.querySelectorAll('.full-story-paragraph')].map((element, i) => ({ element, delay: 430 + i * 165, duration: 720, distance: '32px', mask: true })),
      { element: bio.querySelector('.reading-status'), delay: 850, duration: 450, distance: '12px' },
    ];
  }
  function finishCounters() {
    clearTimeout(counterTimer);
    cancelAnimationFrame(counterFrame);
    counterTimer = counterFrame = null;
    bios.forEach(bio => bio.querySelectorAll('[data-count]').forEach(el => { el.textContent = el.dataset.count; }));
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
        const fraction = Math.min((now - start) / 740, 1);
        const eased = 1 - Math.pow(1 - fraction, 3);
        counters.forEach(el => { el.textContent = String(Math.round(Number(el.dataset.count) * eased)); });
        if (fraction < 1) counterFrame = requestAnimationFrame(tick);
        else counterFrame = null;
      };
      counterFrame = requestAnimationFrame(tick);
    }, 430);
  }
  function enterText(bio, direction, animate, opening = false) {
    textParts(bio).forEach(({ element, delay, duration, distance, mask }) => {
      animate(element, [
        { opacity: 0, transform: `translateY(${direction < 0 ? '-' : ''}${distance})`, ...(mask ? { clipPath: 'inset(0 0 100% 0)' } : {}) },
        { opacity: 1, transform: 'translateY(0)', ...(mask ? { clipPath: 'inset(0 0 0% 0)' } : {}) },
      ], { duration, delay: delay + (opening ? 80 : 0) });
    });
    animate(bio.querySelector('.career-badge'), [
      { opacity: 0, transform: 'translateY(16px) scale(.86)' },
      { opacity: 1, transform: 'translateY(-3px) scale(1.035)', offset: .72 },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 920, delay: 250 });
    animate(bio.querySelector('.identity h2'), [
      { opacity: 0, transform: 'translateX(18px)' },
      { opacity: 1, transform: 'translateX(0)' },
    ], { duration: 780, delay: 200 });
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
  function layoutReading() { readingPanes.forEach(updateReading); }
  new ResizeObserver(layoutReading).observe(document.querySelector('.copy-stage'));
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
    cancelAnimationFrame(state.readingFrame);
    state.readingFrame = null;
  }

  function startClock() {
    stopClock();
    if (!state.playing || document.hidden || state.busy) return;
    const pane = readingPanes[state.index];
    const duration = Math.max(22000, Math.min(55000, pane.textContent.trim().length * 120));
    state.progress = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration, easing: 'linear', fill: 'both' });
    state.timer = setTimeout(() => changeSlide(1, false), duration);
    if (!reduceMotion.matches && pane.scrollHeight > pane.clientHeight + 1) {
      const startTop = pane.scrollTop;
      let start;
      const read = now => {
        start ??= now;
        const fraction = Math.max(0, Math.min((now - start - 4000) / (duration - 8000), 1));
        const maximum = Math.max(0, pane.scrollHeight - pane.clientHeight);
        pane.scrollTop = startTop + Math.max(0, maximum - startTop) * fraction;
        if (fraction < 1) state.readingFrame = requestAnimationFrame(read);
        else state.readingFrame = null;
      };
      state.readingFrame = requestAnimationFrame(read);
    }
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
    if (state.busy) return;
    const previous = state.index;
    const target = requestedTarget === null ? (previous + direction + bios.length) % bios.length : requestedTarget;
    if (!Number.isInteger(target) || target < 0 || target >= bios.length || target === previous) return;
    if (requestedTarget !== null) direction = wrap(target - previous) <= bios.length / 2 ? 1 : -1;
    state.busy = true;
    stage.setAttribute('aria-busy', 'true');
    stopClock();
    const outBio = bios[previous];
    const inBio = bios[target];
    const animations = [];
    const reduced = reduceMotion.matches;
    portraits[target].loading = 'eager';
    await portraits[target].decode().catch(() => {});
    readGeometry();
    const animate = (el, keyframes, options) => {
      const a = el.animate(keyframes, { fill: 'both', easing: ease, ...options, ...(reduced ? { duration: 1, delay: 0 } : {}) });
      animations.push(a);
      return a;
    };
    liveAnimations = animations;

    inBio.style.visibility = 'visible';
    inBio.inert = true;
    readingPanes[target].scrollTop = 0;
    stage.dataset.teacher = String(target);
    document.querySelector('.campus-scene').dataset.scene = String(target % 2);
    mottoHalves.forEach((half, i) => half.classList.toggle('is-emphasized', i === target % mottoHalves.length));
    textParts(outBio).forEach(({ element, distance }, i) => {
      animate(element, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${direction > 0 ? '-' : ''}${distance})` }], { duration: 280, delay: Math.min(i * 18, 80) });
    });
    enterText(inBio, direction, animate);
    runCounters(inBio);

    cards.forEach((card, index) => {
      const fromSlot = slotFor(index, previous);
      const toSlot = slotFor(index, target);
      if (Math.abs(fromSlot) > 1 && Math.abs(toSlot) > 1) return;
      let from = cardPose(fromSlot);
      let to = cardPose(toSlot);
      if (index === target && Math.abs(fromSlot) > 1) from = cardPose(direction);
      else if (Math.abs(fromSlot) > 1) from = cardPose(toSlot * 2);
      if (Math.abs(toSlot) > 1) to = { ...cardPose(-direction * (index === previous ? 1 : 2)), opacity: 0 };
      card.style.zIndex = index === target ? '7' : index === previous ? '6' : '2';
      const frames = [from, to];
      if (index === target && !reduced) frames.splice(1, 0, {
        transform: `translate3d(-5px,${direction * geometry.height * .09}px,26px) rotateX(${-direction * 4}deg) rotateZ(${direction * .7}deg) scale(.99)`,
        height: `${geometry.height * .88}px`, opacity: 1, borderRadius: `${geometry.radius}px`, offset: .68,
      });
      animate(card, frames, { duration: 1180 });
      animate(portraits[index], [
        { width: `${fromSlot === 0 ? geometry.width : geometry.thumb}px` },
        { width: `${toSlot === 0 ? geometry.width : geometry.thumb}px` },
      ], { duration: 1180 });
      card.querySelectorAll('.preview-copy').forEach(el => {
        const start = fromSlot === 0 || Math.abs(fromSlot) > 1 ? 0 : 1;
        const end = toSlot === 0 || Math.abs(toSlot) > 1 ? 0 : 1;
        animate(el, [{ opacity: start }, { opacity: end }], { duration: index === target ? 180 : 430, delay: index === target ? 0 : 660 });
      });
    });
    animate(document.querySelector('.connection-line'), [{ transform: 'scaleX(1)', opacity: .9, offset: 0 }, { transform: 'scaleX(.25)', opacity: .25, offset: .3 }, { transform: 'scaleX(1)', opacity: 1, offset: 1 }], { duration: 1000 });
    document.querySelectorAll('.connection-dots i').forEach((dot, i) => {
      animate(dot, [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-direction * 9}px)`, opacity: .35, offset: .4 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 650, delay: 250 + i * 55 });
    });
    animate(document.querySelector('.glow-two'), [{ opacity: .65 }, { opacity: 1, offset: .4 }, { opacity: .65 }], { duration: 1100 });
    animate(document.querySelector('.campus-glaze'), [{ opacity: 1 }, { opacity: .76, offset: .45 }, { opacity: 1 }], { duration: 1300 });
    animate(document.querySelector('.seal-visual'), [{ opacity: 1, transform: 'translateY(0)' }, { opacity: .45, transform: `translateY(${-direction * 10}px)`, offset: .4 }, { opacity: 1, transform: 'translateY(0)' }], { duration: 1300 });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-current', i === target);
      if (i === target) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
    });

    await settleAnimations(animations);
    finishCounters();
    bios.forEach((bio, i) => {
      bio.classList.toggle('is-current', i === target);
      bio.style.visibility = '';
      bio.setAttribute('aria-hidden', String(i !== target));
      bio.inert = i !== target;
    });
    portraits.forEach((portrait, i) => portrait.classList.toggle('is-current', i === target));
    animations.forEach(a => a.cancel());
    liveAnimations = [];
    state.index = target;
    state.positions[state.award] = target;
    updateNavigation();
    announcement.textContent = `${teacherNames[target]}，${inBio.querySelector('.teacher-school').textContent}，${inBio.querySelector('.career-badge').getAttribute('aria-label')}。第 ${target + 1} 位，共 ${bios.length} 位。`;
    state.busy = false;
    stage.setAttribute('aria-busy', 'false');
    layoutCards();
    layoutReading();
    decodeNeighbors();
    if (!flushPendingAward()) startClock();
  }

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
    if (directory.open || event.target.closest('.full-story, .music-player, .slide-nav, .award-switcher')) return;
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
    if (directory.open || event.target.closest('.full-story, .music-player, .award-switcher')) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, textarea, select, [contenteditable]')) return;
    if (event.key === ' ' && event.target.closest('button')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(event.key)) { event.preventDefault(); changeSlide(1); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(event.key)) { event.preventDefault(); changeSlide(-1); }
    if (event.key === 'Home') { event.preventDefault(); changeSlide(-1, true, 0); }
    if (event.key === 'End') { event.preventDefault(); changeSlide(1, true, bios.length - 1); }
  });

  let pointerStart = null;
  window.addEventListener('pointerdown', event => {
    if (directory.open || event.target.closest('.full-story, .music-player, .slide-nav, .award-switcher')) return;
    if ((event.pointerType === 'touch' || event.pointerType === 'pen') && !event.target.closest('button')) pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  window.addEventListener('pointerup', event => {
    if (directory.open) { pointerStart = null; return; }
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx) * 1.25) changeSlide(dy < 0 ? 1 : -1);
  });
  window.addEventListener('pointercancel', () => { pointerStart = null; });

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
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopClock(); else startClock(); });
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      setPlaying(false);
      finishCounters();
      liveAnimations.forEach(animation => { if (animation.playState !== 'finished') animation.finish(); });
    }
  });

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', event => {
      if (reduceMotion.matches || state.busy) return;
      document.documentElement.style.setProperty('--pointer-x', `${((event.clientX / innerWidth) - .5) * 5}px`);
      document.documentElement.style.setProperty('--pointer-y', `${((event.clientY / innerHeight) - .5) * 4}px`);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => {
      document.documentElement.style.setProperty('--pointer-x', '0px');
      document.documentElement.style.setProperty('--pointer-y', '0px');
    });
  }

  async function reveal() {
    stage.setAttribute('aria-busy', 'true');
    await decodeNeighbors();
    if (!reduceMotion.matches) {
      const opening = [];
      const animate = (element, frames, options) => {
        const animation = element.animate(frames, { fill: 'both', easing: ease, ...options });
        opening.push(animation);
      };
      liveAnimations = opening;
      cards.forEach((card, index) => {
        const slot = slotFor(index, 0);
        if (Math.abs(slot) > 1) return;
        const pose = cardPose(slot);
        animate(card, [
          { ...pose, opacity: 0, transform: `translate3d(0,${slot === 0 ? 46 : slot * 28}px,-90px) rotateX(9deg) rotateZ(-2deg) scale(.94)` },
          pose,
        ], { duration: slot === 0 ? 1200 : 950, delay: slot === 0 ? 0 : 260 });
      });
      enterText(bios[0], 1, animate, true);
      runCounters(bios[0]);
      await settleAnimations(opening);
      finishCounters();
      opening.forEach(animation => animation.cancel());
      liveAnimations = [];
    }
    state.busy = false;
    stage.setAttribute('aria-busy', 'false');
    layoutCards();
    layoutReading();
    updateNavigation();
    if (flushPendingAward()) return;
    if (!state.interacted) setPlaying(!reduceMotion.matches);
    else startClock();
  }
  reveal();
})();
