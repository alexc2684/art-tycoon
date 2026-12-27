// Same score, loop and gain as Content/Gallery/sound.js. The preview only needs
// the music channel. Keep its element alive when the active 3D room changes.
export function bindMusic(button) {
  const track = new Audio(window.artSong);
  track.loop = true;
  track.volume = .52;
  let muted = false, started = false, pending = false, attempt = 0;

  function update() {
    const playing = pending || !track.paused;
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'Mute music' : muted ? 'Unmute music' : 'Play music';
  }
  function pause() {
    ++attempt;
    pending = false;
    track.pause();
    update();
  }
  async function play() {
    if (document.hidden || muted || pending || !track.paused) return;
    started = pending = true;
    const token = ++attempt;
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
}
