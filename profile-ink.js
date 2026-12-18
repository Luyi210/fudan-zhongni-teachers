// Stroke guides follow the supplied ink. Each line is a brush diameter, then x,y
// points on a 632 x 123 sheet. Width varies with the original calligraphic hand.
window.createProfileInk = function createProfileInk(lettering, motion) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !lettering) return null;
  canvas.setAttribute('aria-hidden', 'true');
  lettering.append(canvas);

  const guides = {
    '复': [
      [9, 36,44, 40,48, 37,53, 31,59],
      [9, 31,58, 41,54, 52,50, 58,51],
      [7, 39,62, 38,68, 39,72],
      [8, 37,63, 45,59, 51,58, 54,61, 51,71],
      [7, 39,67, 46,65],
      [7, 38,72, 50,70],
      [8, 45,70, 39,74, 30,76],
      [7, 29,81, 43,78, 53,76, 51,85, 46,91, 40,93, 27,91],
      [8, 28,90, 33,84, 39,83, 48,86, 58,91, 68,95]
    ],
    '旦': [
      [9, 85,56, 88,60, 88,73, 91,76],
      [10, 88,58, 101,53, 108,53, 112,56, 109,67, 105,75],
      [8, 89,65, 98,63, 100,65, 94,70],
      [8, 90,75, 97,73, 104,75],
      [9, 75,89, 81,89, 90,86, 111,83, 117,84, 119,86]
    ],
    '·': [[15, 151,70, 153,75]],
    '仲': [
      [10, 191,45, 195,51, 190,58, 181,71],
      [7, 190,61, 189,78, 191,88],
      [8, 195,63, 199,66, 204,75],
      [10, 199,65, 211,60, 221,56, 226,58, 219,67, 219,70],
      [9, 202,74, 212,70, 223,70],
      [9, 213,44, 212,51, 213,67, 213,86, 212,100]
    ],
    '尼': [
      [10, 245,51, 252,52, 262,48, 267,51, 261,59],
      [9, 248,66, 255,62, 266,59],
      [9, 245,56, 249,60, 245,69, 240,81, 234,92, 231,96],
      [9, 263,66, 265,70, 254,78],
      [9, 250,70, 255,72, 252,83, 253,88, 258,91, 269,91, 277,89, 276,81]
    ],
    '杰': [
      [10, 289,62, 295,63, 307,59, 319,54, 323,54],
      [10, 306,45, 312,49, 309,66, 309,82],
      [9, 313,58, 307,65, 295,76],
      [8, 311,63, 320,65, 319,70, 312,74],
      [7, 298,84, 289,89],
      [7, 301,83, 307,86],
      [7, 308,85, 315,86],
      [10, 315,86, 326,85, 333,90]
    ],
    '出': [
      [10, 372,58, 375,64, 370,71, 363,71],
      [8, 348,58, 351,62, 351,74, 370,71],
      [10, 360,46, 364,50, 363,73, 361,88],
      [9, 372,79, 377,84, 377,92],
      [10, 351,72, 347,91, 349,94, 366,86, 376,86]
    ],
    '优': [
      [10, 298,57, 301,63, 296,70, 288,82],
      [8, 295,79, 296,85, 295,98, 297,102],
      [10, 300,82, 309,78, 320,71, 328,70],
      [8, 311,60, 314,56, 317,62, 314,72, 305,95],
      [9, 319,80, 314,93, 317,98, 325,100, 333,98, 331,91],
      [8, 327,59, 331,64]
    ],
    '秀': [
      [9, 365,51, 369,54, 350,63],
      [9, 341,72, 347,74, 362,67, 373,63],
      [9, 365,55, 362,71, 362,79],
      [9, 362,68, 352,79, 345,86],
      [7, 364,69, 373,70, 381,73],
      [9, 354,89, 365,78, 373,79, 369,89, 377,91, 379,95, 375,100, 364,107],
      [8, 367,78, 360,90, 354,101]
    ],
    '教': [
      [9, 400,56, 404,58, 419,53],
      [10, 407,44, 411,47, 410,64],
      [9, 389,71, 394,72, 408,65, 419,61],
      [9, 421,49, 427,51, 424,58, 414,66, 402,77, 391,89],
      [7, 403,76, 412,71, 414,75, 409,80],
      [7, 410,77, 413,88, 411,95, 402,90],
      [8, 401,89, 410,84, 418,87, 427,83],
      [8, 426,51, 422,69],
      [9, 421,70, 434,63],
      [7, 427,68, 428,79, 421,85],
      [9, 414,76, 421,77, 433,87, 443,93]
    ],
    '育': [
      [10, 464,45, 471,49, 472,54],
      [10, 445,59, 450,61, 464,56, 480,53, 490,54],
      [8, 470,53, 456,68, 478,62],
      [8, 475,58, 480,63],
      [6, 461,73, 461,93],
      [8, 461,75, 465,69, 473,68, 475,72, 475,94, 467,86],
      [6, 462,78, 469,75],
      [6, 468,76, 466,82, 472,82]
    ],
    '奖': [
      [8, 503,54, 508,56, 504,62],
      [10, 511,47, 515,50, 512,72, 515,77],
      [10, 515,62, 505,74],
      [6, 525,45, 521,49, 518,59],
      [8, 522,49, 528,46, 531,48, 523,62, 534,56, 536,59, 529,68, 518,76],
      [8, 523,61, 527,66],
      [10, 494,85, 500,85, 518,78, 538,77, 545,79],
      [9, 517,72, 517,83, 512,91, 501,95],
      [9, 525,85, 531,89, 537,97]
    ]
  };

  // The two scans share a baseline except for 优、秀 and the offset of the seal.
  const edges = [0,71,133,170,229,282,340,385,445,492,554];
  const snapshots = new Map();
  function inscription(award) {
    if (snapshots.has(award)) return snapshots.get(award);
    const excellent = award === 'excellent';
    const text = excellent ? '复旦·仲尼优秀教育奖' : '复旦·仲尼杰出教育奖';
    let elapsed = 0;
    const letters = Array.from(text, (glyph, index) => {
      const begin = elapsed;
      const y = excellent && !'优秀'.includes(glyph) ? 8 : 0;
      const lines = guides[glyph].map(([width, x, y0, ...points]) => {
        const path = new Path2D();
        path.moveTo(x, y0 + y);
        let length = 0;
        for (let i = 0; i < points.length; i += 2) {
          const nx = points[i], ny = points[i + 1];
          length += Math.hypot(nx - x, ny - y0);
          path.lineTo(nx, ny + y);
          x = nx; y0 = ny;
        }
        const start = elapsed;
        // Long sweeps carry more momentum than a short dot or a turn.
        const duration = 19 + Math.sqrt(length) * 5.8;
        elapsed += duration + 4;
        return {path, width, length, start, duration};
      });
      elapsed += 35;
      return {begin, end: elapsed, lines, left: edges[index], right: edges[index + 1]};
    });
    const result = {letters, duration: elapsed, shift: excellent ? -10 : 0,
      stamp: excellent ? [560, 50] : [554, 35]};
    snapshots.set(award, result);
    return result;
  }

  const clamp = n => Math.max(0, Math.min(1, n));
  function brush(letter, time) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(letter.left, 36, letter.right - letter.left, 85);
    ctx.clip();
    for (const line of letter.lines) {
      if (time <= line.start) break;
      const progress = clamp((time - line.start) / line.duration);
      const distance = line.length * progress;
      ctx.setLineDash(progress === 1 ? [] : [distance, line.length + 1]);
      ctx.lineWidth = line.width * Math.min(1, .46 + progress * 2.7);
      ctx.stroke(line.path);
    }
    // Wet ink spreads into fine gaps within a connected cursive character.
    ctx.globalAlpha = clamp(1 - (letter.end - time) / 42);
    ctx.fillRect(letter.left, 36, letter.right - letter.left, 85);
    ctx.restore();
  }

  const smallBreaks = [10,52,82,115,151,174,209,240,273,304,336,365,407];
  function draw(image, spec, t, repeat) {
    const {width, height} = canvas;
    ctx.clearRect(0, 0, width, height);
    // Build the mask before drawing the original ink through it. No pixel reads.
    const time = t * spec.duration;
    const active = spec.letters.find(letter => time < letter.end);
    if (active) brush(active, time);
    ctx.fillRect(0, 36, active ? active.left : edges.at(-1), height - 36);
    for (let i = 0; i < smallBreaks.length - 1; i++) {
      ctx.globalAlpha = repeat ? 1 : clamp((t + .11 - i * .022) / .085);
      ctx.fillRect(smallBreaks[i] + spec.shift, 0, smallBreaks[i + 1] - smallBreaks[i], 36);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    const [x, y] = spec.stamp;
    const w = width - x, h = height - y;
    const press = clamp((t - .99) / .135);
    if (press) {
      // A small, slightly overshooting press settles into the printed seal.
      const scale = 1 + .24 * (1 - press) ** 4 - .043 * Math.sin(Math.PI * press);
      ctx.save();
      ctx.globalAlpha = Math.min(1, press * 3.2);
      ctx.translate(x + w / 2, y + h / 2 - 4 * (1 - press));
      ctx.scale(scale, scale);
      ctx.drawImage(image, x, y, w, h, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    // On consecutive profiles the same title retains a soft impression.
    if (repeat && t < 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.globalAlpha = .16 + .84 * clamp(-t * 11);
      ctx.drawImage(image, 0, 0);
      ctx.restore();
    }
  }

  let frame = 0, loading, pending;
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    loading?.removeEventListener('load', start);
    loading = pending = null;
    lettering.classList.remove('is-writing');
  }
  function start() {
    const {image, award, mode} = pending;
    if (!image.naturalWidth || document.hidden || motion.matches ||
        document.body.dataset.award !== award) return;
    const spec = inscription(award);
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    ctx.lineJoin = ctx.lineCap = 'round';
    const repeat = mode === 'slide';
    const duration = repeat ? 2250 : 3250;
    const begin = performance.now() + (mode === 'open' ? 820 : repeat ? 210 : 360);
    function paint(now) {
      const t = (now - begin) / duration;
      if (t >= 1.125) { finish(); return; }
      if (t >= -.115 || !frame) draw(image, spec, t, repeat);
      frame = requestAnimationFrame(paint);
    }
    paint(performance.now());
    lettering.classList.add('is-writing');
  }
  function play(award, mode) {
    // A quick page turn should never flash a finished title then erase it.
    if (mode === 'slide' && pending?.award === award && frame) return;
    finish();
    if (motion.matches || document.hidden || !window.Path2D) return;
    const image = lettering.querySelector('img[data-award="' + award + '"]');
    pending = {image, award, mode};
    if (image.complete) start();
    else {
      loading = image;
      image.addEventListener('load', start, {once: true});
    }
  }
  motion.addEventListener('change', finish);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  return {play, finish};
};

window.createGalleryInk = function createGalleryInk(lettering, motion) {
  const svg = lettering?.querySelector('.gallery-inscription');
  if (!svg) return null;
  const nib = svg.querySelector('#gallery-nib path');
  const sun = svg.querySelector('.ink-sun');
  const seal = svg.querySelector('.ink-seal');
  const notes = [...svg.querySelectorAll('.ink-note > *')];
  const strokes = [];
  const writingMs = 4500;
  const onset = 245;
  const sealAt = onset + writingMs + 325;
  const pressMs = 680;
  let elapsed = 0;
  // The visible outlines and pen trajectories use the same viewBox.
  // Only one stroke needs a mask. Finished strokes render as native paths.
  for (const glyph of svg.querySelectorAll('[data-glyph]')) {
    for (const shape of glyph.children) {
      const guide = shape.dataset.pen;
      // Weight timing by the outline size without mutating the live mask.
      const duration = 29 + 4.2 * Math.sqrt(shape.getTotalLength() / 2);
      strokes.push({shape, guide, start: elapsed, duration});
      elapsed += duration + 6;
    }
    elapsed += glyph.dataset.glyph === '尼' ? 114 : 43;
  }
  lettering.classList.add('ink-ready');
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0, active = 0;
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const {shape} of strokes) {
      shape.removeAttribute('mask');
      shape.removeAttribute('opacity');
    }
    for (const item of [sun, ...notes, seal]) {
      item.removeAttribute('opacity');
      item.removeAttribute('transform');
    }
    lettering.classList.remove('is-writing');
  }

  function play() {
    finish();
    if (motion.matches || document.hidden) return;
    active = 0;
    for (const s of strokes) s.shape.setAttribute('opacity', 0);
    for (const item of [...notes, seal]) item.setAttribute('opacity', 0);
    lettering.classList.add('is-writing');
    const begin = performance.now();
    function paint(now) {
      const ms = now - begin;
      if (ms >= sealAt + pressMs) { finish(); return; }
      const time = (ms - onset) * elapsed / writingMs;
      if (ms < 900) {
        const rise = 1 - (1 - clamp(ms / 720)) ** 3;
        sun.setAttribute('opacity', rise);
        sun.setAttribute('transform', 'translate(0 ' + 44 * (1 - rise) + ')');
      } else if (sun.hasAttribute('opacity')) {
        sun.removeAttribute('opacity');
        sun.removeAttribute('transform');
      }
      while (active < strokes.length) {
        const {shape, guide, start, duration} = strokes[active];
        if (time < start) break;
        const p = clamp((time - start) / duration);
        if (p < 1) {
          if (!shape.hasAttribute('mask')) {
            nib.setAttribute('d', guide);
            shape.setAttribute('mask', 'url(#gallery-nib)');
          }
          nib.setAttribute('stroke-dashoffset', 1 - p);
          nib.setAttribute('stroke-width', 64 * Math.min(1, .18 + p * 3));
          shape.setAttribute('opacity', clamp(p * 6));
          break;
        }
        shape.removeAttribute('mask');
        shape.removeAttribute('opacity');
        active++;
      }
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
