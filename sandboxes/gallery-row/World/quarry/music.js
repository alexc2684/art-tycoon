// Reuse the player unlocked by the first gesture, even across doorways.
export function bindMusic(button) {
  const track = new Audio(window.artSong);
  const gain = .52, positions = new Map();
  track.loop = true;
  track.volume = gain;
  let current = null, requested = null, frame;
  let muted = false, started = false, pending = false, attempt = 0;

  function fade(target, done) {
    cancelAnimationFrame(frame);
    const from = track.volume, start = performance.now();
    function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 150));
      track.volume = from + (target - from) * t;
      if (t < 1) frame = requestAnimationFrame(step);
      else done?.();
    }
    frame = requestAnimationFrame(step);
  }
  function update() {
    const playing = pending || !track.paused;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Mute music' : muted ? 'Unmute music' : 'Play music';
  }
  function pause() {
    cancelAnimationFrame(frame);
    ++attempt;
    pending = false;
    track.pause();
    // Muting or hiding the tab mid-fade must also finish the room change.
    if (current !== requested) {
      positions.set(current, track.currentTime);
      current = requested;
      track.src = window.shopSongs[current] ?? window.artSong;
      track.currentTime = positions.get(current) ?? 0;
    }
    track.volume = gain;
    update();
  }
  async function play() {
    if (document.hidden || muted || pending || !track.paused) return;
    started = pending = true;
    const token = ++attempt;
    update();
    try {
      await track.play();
    } catch {
      // A browser may require a later tap, particularly after changing tabs.
      // Leave the control and the next user gesture available to retry.
    } finally {
      if (attempt === token) {
        pending = false;
        update();
      }
    }
  }
  function gesture(event) {
    if (event.repeat || event.metaKey || event.altKey || event.ctrlKey) return;
    if (button.contains(event.target)) return;
    if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
    play();
  }
  for (const type of ['pointerdown','pointerup','touchend','keydown','click']) {
    document.addEventListener(type, gesture, {capture:true, passive:true});
  }
  button.addEventListener('click', () => {
    muted = pending || !track.paused;
    if (muted) pause();
    else play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (started) play();
  });
  update();
  return function setMusic(place) {
    const next = window.shopSongs[place] ? place : null;
    if (next === requested) return;
    requested = next;
    if (track.paused || pending) {
      pause();
      if (started) play();
    } else if (current === requested) {
      fade(gain);
    } else {
      fade(0, () => {
        pause();
        track.volume = 0;
        play();
        fade(gain);
      });
    }
  };
}
