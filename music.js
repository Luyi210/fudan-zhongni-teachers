'use strict';

(() => {
  const audio = document.querySelector('#background-music');
  const button = document.querySelector('#music-toggle');
  const label = button.querySelector('.music-label');
  const volume = document.querySelector('#music-volume');
  const player = document.querySelector('.music-player');
  const status = document.querySelector('#music-status');
  let wanted = false;
  let waitingForGesture = false;
  let userPaused = false;
  let request = 0;
  let fadeFrame = null;
  let targetVolume = Number(volume.value) / 100;
  audio.volume = targetVolume;
  function keepNormalSpeed() {
    if (audio.defaultPlaybackRate !== 1) audio.defaultPlaybackRate = 1;
    if (audio.playbackRate !== 1) audio.playbackRate = 1;
    if ('preservesPitch' in audio) audio.preservesPitch = true;
  }
  keepNormalSpeed();
  audio.addEventListener('ratechange', keepNormalSpeed);
  audio.addEventListener('loadedmetadata', keepNormalSpeed);
  // Only one copy of this exhibition at the same origin should play music.
  let musicChannel = null;
  const playerId = Math.random().toString(36).slice(2);
  try { musicChannel = new BroadcastChannel('fudan-zhongni-exhibition-music'); } catch {}
  function pauseMusic(message) {
    ++request;
    userPaused = true;
    wanted = false;
    waitingForGesture = false;
    stopFade();
    audio.pause();
    button.removeAttribute('aria-busy');
    player.dataset.musicState = 'paused';
    sync(false);
    status.textContent = message;
  }
  if (musicChannel) musicChannel.addEventListener('message', event => {
    if (event.data?.type === 'playing' && event.data.player !== playerId && (wanted || !audio.paused)) {
      pauseMusic('另一展示页正在播放音乐，此页已暂停');
    }
  });

  function stopFade() {
    cancelAnimationFrame(fadeFrame);
    fadeFrame = null;
  }
  function fadeTo(target, duration) {
    stopFade();
    const from = audio.volume;
    let start;
    const step = now => {
      start ??= now;
      const fraction = Math.min((now - start) / duration, 1);
      audio.volume = from + (target - from) * fraction;
      if (fraction < 1 && !audio.paused) fadeFrame = requestAnimationFrame(step);
      else fadeFrame = null;
    };
    fadeFrame = requestAnimationFrame(step);
  }
  function sync(playing) {
    button.classList.toggle('is-playing', playing);
    button.setAttribute('aria-pressed', String(playing));
    const description = playing ? '暂停背景音乐' : '播放背景音乐';
    button.setAttribute('aria-label', description);
    button.title = description;
    label.textContent = playing ? '暂停音乐' : '开启音乐';
  }
  function syncVolume() {
    targetVolume = Number(volume.value) / 100;
    volume.setAttribute('aria-valuetext', `${volume.value}%`);
    player.classList.toggle('is-muted', targetVolume === 0);
    volume.style.setProperty('--volume-level', `${volume.value}%`);
    if (audio.paused) audio.volume = targetVolume;
    else fadeTo(targetVolume, 140);
  }
  syncVolume();
  volume.addEventListener('input', syncVolume);
  async function startMusic(origin) {
    if (userPaused || wanted) return;
    const currentRequest = ++request;
    wanted = true;
    waitingForGesture = false;
    player.dataset.musicState = 'loading';
    button.setAttribute('aria-busy', 'true');
    label.textContent = '加载音乐';
    try {
      // An automatic attempt requests audible playback and respects browser policy.
      audio.volume = origin === 'auto' ? targetVolume : 0;
      keepNormalSpeed();
      await audio.play();
      if (currentRequest !== request || !wanted) return;
      musicChannel?.postMessage({ type: 'playing', player: playerId });
      sync(true);
      player.dataset.musicState = 'playing';
      if (origin !== 'auto') fadeTo(targetVolume, 850);
      status.textContent = '背景音乐正在循环播放';
    } catch (error) {
      if (currentRequest !== request) return;
      wanted = false;
      audio.pause();
      sync(false);
      waitingForGesture = error.name === 'NotAllowedError' && !userPaused;
      player.dataset.musicState = waitingForGesture ? 'blocked' : 'error';
      label.textContent = waitingForGesture ? '开启音乐' : '重试音乐';
      status.textContent = waitingForGesture ? '浏览器需要一次交互，首次点击页面时会再次尝试播放音乐' : '音乐暂时未能播放，请点击重试';
      button.title = status.textContent;
    } finally {
      if (currentRequest === request) button.removeAttribute('aria-busy');
    }
  }
  button.addEventListener('click', () => {
    if (wanted || !audio.paused) {
      pauseMusic('背景音乐已暂停');
    } else {
      userPaused = false;
      startMusic('button');
    }
  });
  function retryFromInteraction(event) {
    if (!waitingForGesture || userPaused || wanted || !event.isTrusted) return;
    if (event.target.closest('.music-player')) return;
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    startMusic('gesture');
  }
  document.addEventListener('click', retryFromInteraction, true);
  document.addEventListener('touchend', retryFromInteraction, { capture: true, passive: true });
  document.addEventListener('keydown', retryFromInteraction, true);
  audio.addEventListener('playing', () => { keepNormalSpeed(); if (wanted) sync(true); });
  audio.addEventListener('pause', () => {
    if (!audio.paused) return;
    stopFade();
    // Native/system pauses must also clear the pending play intent.
    if (wanted) {
      ++request;
      wanted = false;
      userPaused = true;
      waitingForGesture = false;
      player.dataset.musicState = 'paused';
      status.textContent = '背景音乐已暂停';
      button.removeAttribute('aria-busy');
    }
    sync(false);
  });
  audio.addEventListener('error', () => {
    ++request;
    wanted = false;
    waitingForGesture = false;
    stopFade();
    audio.pause();
    button.removeAttribute('aria-busy');
    sync(false);
    player.dataset.musicState = 'error';
    label.textContent = '重试音乐';
    status.textContent = '音乐暂时未能播放，请点击重试';
    button.title = status.textContent;
  });
  startMusic('auto');
})();
