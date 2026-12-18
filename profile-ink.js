'use strict';

// A single live mask traces the current stroke. All completed strokes are
// unfiltered vector outlines, including at high zoom and on Retina screens.
function createBrush(svg, maskName, glyphs) {
  const nib = svg.querySelector('#' + maskName + ' path');
  const strokes = [];
  let elapsed = 0, active = 0;
  for (const glyph of glyphs) {
    const width = glyph.closest('[data-edition]') || glyph.dataset.glyph === '·' ? 46 : 64;
    for (const shape of glyph.children) {
      const duration = 29 + 4.2 * Math.sqrt(shape.getTotalLength() / 2);
      strokes.push({shape, guide: shape.dataset.pen, start: elapsed, duration, width});
      elapsed += duration + 6;
    }
    elapsed += glyph.dataset.glyph === '尼' ? 114 : 43;
  }
  function reset() {
    active = 0;
    for (const {shape} of strokes) shape.setAttribute('opacity', 0);
  }
  function finish() {
    for (const {shape} of strokes) {
      shape.removeAttribute('mask');
      shape.removeAttribute('opacity');
    }
  }
  function write(fraction) {
    const time = fraction * elapsed;
    while (active < strokes.length) {
      const {shape, guide, start, duration, width} = strokes[active];
      if (time < start) break;
      const p = (time - start) / duration;
      if (p < 1) {
        if (!shape.hasAttribute('mask')) {
          nib.setAttribute('d', guide);
          shape.setAttribute('mask', 'url(#' + maskName + ')');
        }
        nib.setAttribute('stroke-dashoffset', 1 - p);
        nib.setAttribute('stroke-width', width * Math.min(1, .18 + p * 3));
        shape.setAttribute('opacity', Math.min(1, p * 6));
        break;
      }
      shape.removeAttribute('mask');
      shape.removeAttribute('opacity');
      active++;
    }
  }
  return {reset, finish, write};
}

window.createProfileInk = function createProfileInk(lettering, motion) {
  const svg = lettering?.querySelector('.profile-inscription');
  const home = document.querySelector('.gallery-inscription');
  if (!svg || !home) return null;
  const script = svg.querySelector('.profile-script');
  const note = svg.querySelector('.profile-note');
  const seal = svg.querySelector('.profile-seal');
  for (const slot of script.querySelectorAll('[data-letter]')) {
    slot.append(home.querySelector('[data-glyph="' + slot.dataset.letter + '"]').cloneNode(true));
  }
  const [year, line] = home.querySelectorAll('.ink-note');
  note.querySelector('[data-part="year"]').append(year.cloneNode(true));
  note.querySelector('[data-part="line"]').append(line.cloneNode(true));
  seal.firstElementChild.append(home.querySelector('.ink-seal').cloneNode(true));
  const notes = [...note.querySelectorAll('.ink-note > *, :scope > circle')];
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0, brush, edition, underlay, centerX, centerY;
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    brush?.finish();
    underlay?.setAttribute('display', 'none');
    for (const item of [...notes, seal]) item.removeAttribute('opacity');
    seal.removeAttribute('transform');
    lettering.classList.remove('is-writing');
  }

  // Match each supplied header's own aspect ratio and baseline.
  function select(award) {
    if (edition === award) return;
    finish();
    edition = award;
    const excellent = award === 'excellent';
    svg.setAttribute('viewBox', excellent ? '0 0 1917 393' : '0 0 1896 369');
    svg.setAttribute('aria-label', '二〇二六 · 院系提名候选人 复旦·仲尼' +
      (excellent ? '优秀' : '杰出') + '教育奖 教学名片');
    note.setAttribute('transform', excellent ? 'translate(-29 0)' : 'translate(0 0)');
    script.setAttribute('transform', excellent ? 'translate(0 24)' : 'translate(0 0)');
    seal.firstElementChild.setAttribute('transform',
      (excellent ? 'translate(704.5 57.1)' : 'translate(682 11.6)') + ' scale(.866)');
    centerX = excellent ? 1784 : 1762;
    centerY = excellent ? 248 : 203;
    for (const pair of script.querySelectorAll('[data-edition]')) {
      pair.setAttribute('display', pair.dataset.edition === award ? 'inline' : 'none');
    }
    const glyphs = [...script.querySelectorAll('[data-glyph]')].filter(g => !g.closest('[display="none"]'));
    brush = createBrush(svg, 'profile-nib', glyphs);
    // A faint wash preserves the title while the same award is being retraced.
    underlay?.remove();
    underlay = script.cloneNode(true);
    underlay.removeAttribute('class');
    underlay.setAttribute('aria-hidden', 'true');
    underlay.setAttribute('display', 'none');
    script.before(underlay);
  }

  function play(award, mode) {
    select(award);
    const repeat = mode === 'slide';
    if (repeat && frame) return;
    finish();
    if (motion.matches || document.hidden) return;
    const onset = mode === 'open' ? 620 : repeat ? 160 : 300;
    const writingMs = repeat ? 4500 : 5600;
    const sealAt = onset + writingMs + 220;
    const pressMs = 620;
    brush.reset();
    if (repeat) underlay.removeAttribute('display');
    else for (const item of [...notes, seal]) item.setAttribute('opacity', 0);
    lettering.classList.add('is-writing');
    const begin = performance.now();
    let washDone = false, notesDone = false;
    function paint(now) {
      const ms = now - begin;
      if (ms >= sealAt + pressMs) { finish(); return; }
      if (repeat && !washDone) {
        washDone = ms >= 360;
        underlay.setAttribute('opacity', .16 + .84 * clamp(1 - ms / 360));
      }
      brush.write((ms - onset) / writingMs);
      if (!repeat && !notesDone) notes.forEach((item, i) => {
        const p = (ms - 140 - i * 78) / 480;
        if (p >= 1) item.removeAttribute('opacity');
        else if (p > 0) item.setAttribute('opacity', p);
      });
      notesDone = ms >= 1600;
      if (ms > sealAt) {
        const p = (ms - sealAt) / pressMs;
        const depth = (1 - p) ** 4;
        const scale = 1 + (repeat ? 0 : .32 * depth) - .065 * Math.sin(Math.PI * p);
        if (!repeat) seal.setAttribute('opacity', clamp(p * 3.2));
        seal.setAttribute('transform', 'translate(' + centerX + ' ' + centerY + ') scale(' + scale +
          ') translate(' + -centerX + ' ' + -centerY + ')');
      }
      frame = requestAnimationFrame(paint);
    }
    paint(begin);
  }
  select(document.body.dataset.award);
  motion.addEventListener('change', finish);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  return {select, play, finish};
};

window.createGalleryInk = function createGalleryInk(lettering, motion) {
  const svg = lettering?.querySelector('.gallery-inscription');
  if (!svg) return null;
  const brush = createBrush(svg, 'gallery-nib', svg.querySelectorAll('[data-glyph]'));
  const sun = svg.querySelector('.ink-sun');
  const seal = svg.querySelector('.ink-seal');
  const notes = [...svg.querySelectorAll('.ink-note > *')];
  const writingMs = 4500;
  const onset = 245;
  const sealAt = onset + writingMs + 325;
  const pressMs = 680;
  lettering.classList.add('ink-ready');
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0;
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    brush.finish();
    for (const item of [sun, ...notes, seal]) {
      item.removeAttribute('opacity');
      item.removeAttribute('transform');
    }
    lettering.classList.remove('is-writing');
  }

  function play() {
    finish();
    if (motion.matches || document.hidden) return;
    brush.reset();
    for (const item of [...notes, seal]) item.setAttribute('opacity', 0);
    lettering.classList.add('is-writing');
    const begin = performance.now();
    function paint(now) {
      const ms = now - begin;
      if (ms >= sealAt + pressMs) { finish(); return; }
      if (ms < 900) {
        const rise = 1 - (1 - clamp(ms / 720)) ** 3;
        sun.setAttribute('opacity', rise);
        sun.setAttribute('transform', 'translate(0 ' + 44 * (1 - rise) + ')');
      } else if (sun.hasAttribute('opacity')) {
        sun.removeAttribute('opacity');
        sun.removeAttribute('transform');
      }
      brush.write((ms - onset) / writingMs);
      const noteTime = ms - (onset + writingMs - 655);
      if (noteTime > 0) notes.forEach((item, i) => {
        const opacity = (noteTime - i * 66) / 345;
        if (opacity >= 1) item.removeAttribute('opacity');
        else if (opacity > 0) item.setAttribute('opacity', opacity);
      });
      if (ms > sealAt) {
        const press = (ms - sealAt) / pressMs;
        const depth = (1 - press) ** 4;
        const size = 1 + .38 * depth - .065 * Math.sin(Math.PI * press);
        seal.setAttribute('opacity', clamp(press * 3.2));
        seal.setAttribute('transform', 'translate(1246 ' + (220 - 24 * depth) +
          ') rotate(' + (-6 * depth) + ') scale(' + size + ') translate(-1246 -220)');
      }
      frame = requestAnimationFrame(paint);
    }
    paint(begin);
  }
  motion.addEventListener('change', finish);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  return {play, finish};
};
