// Input controls for the walkable studio/gallery view.
// The module deliberately owns no global state: every listener is attached to
// the supplied canvas, joystick, or that canvas's window and can be removed by
// calling release().

const MOVEMENT_KEYS = new Set([
  'w', 'a', 's', 'd',
  'arrowup', 'arrowdown',
  'arrowleft', 'arrowright',
  'shift'
]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const editableTarget = target => {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = String(target.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
};

const modified = event => event.metaKey || event.ctrlKey || event.altKey;

const call = (commands, name, ...args) => {
  if (commands && typeof commands[name] === 'function') commands[name](...args);
};

/**
 * Bind controls for a studio/gallery canvas.
 *
 * move() is intentionally a snapshot rather than an event: the render loop
 * can call it once per frame and receives normalized x/z movement, run state,
 * and the left/right arrow turn state.
 */
export function bindStudioControls({ canvas, stick, blocked, commands } = {}) {
  if (!canvas) throw new TypeError('bindStudioControls requires a canvas');

  const view = canvas.ownerDocument?.defaultView || globalThis.window || globalThis;
  const keys = new Set();
  const pointers = new Map();
  const listeners = [];
  let drag = null;
  let pinch = null;
  let joystick = null;
  let released = false;

  const isBlocked = () => typeof blocked === 'function' ? !!blocked() : !!blocked;
  const listen = (target, type, handler, options) => {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };

  const oldTouchAction = canvas.style?.touchAction;
  if (canvas.style) canvas.style.touchAction = 'none';

  const setPointerCapture = (target, id) => {
    try { target?.setPointerCapture?.(id); } catch (_) { /* capture can race release */ }
  };
  const releasePointerCapture = (target, id) => {
    try {
      if (target?.hasPointerCapture?.(id)) target.releasePointerCapture(id);
      else target?.releasePointerCapture?.(id);
    } catch (_) { /* capture may already have been lost */ }
  };

  const point = event => ({ x: event.clientX, y: event.clientY });
  const span = () => {
    const values = [...pointers.values()];
    if (values.length < 2) return 0;
    return Math.max(1, Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y));
  };

  const finishPointer = (event, cancelled = false) => {
    const id = event.pointerId;
    const current = pointers.get(id);
    if (!current) return;

    pointers.delete(id);
    if (pinch) {
      if (pointers.size < 2) pinch = null;
      return;
    }
    if (!drag || drag.id !== id) return;
    const wasTap = !cancelled && !drag.moved && !isBlocked();
    drag = null;
    if (wasTap) call(commands, 'tap', event.clientX, event.clientY);
  };

  const pointerDown = event => {
    if (released || isBlocked() || modified(event) || event.button > 0) return;
    event.preventDefault?.();
    const p = point(event);
    pointers.set(event.pointerId, p);
    setPointerCapture(canvas, event.pointerId);

    if (pointers.size >= 2) {
      drag = null;
      pinch = span();
      return;
    }
    drag = { id: event.pointerId, x: p.x, y: p.y, moved: false };
  };

  const pointerMove = event => {
    const current = pointers.get(event.pointerId);
    if (!current) return;
    const next = point(event);
    current.x = next.x;
    current.y = next.y;

    if (pinch && pointers.size >= 2) {
      const nextSpan = span();
      // Pinching inward zooms out, hence the positive sign. Keep each update
      // bounded so a single large pointer jump cannot skip the camera range.
      const delta = clamp((pinch - nextSpan) / pinch, -0.1, 0.1);
      if (delta) call(commands, 'zoom', delta);
      pinch = nextSpan;
      return;
    }
    if (!drag || drag.id !== event.pointerId || isBlocked()) return;

    const dx = next.x - drag.x;
    const dy = next.y - drag.y;
    const distance = Math.hypot(next.x - drag.x, next.y - drag.y);
    if (!drag.moved && distance <= 4) return;
    drag.moved = true;
    if (dx || dy) call(commands, 'rotate', dx, dy);
    drag.x = next.x;
    drag.y = next.y;
  };

  const pointerUp = event => {
    finishPointer(event, false);
    releasePointerCapture(canvas, event.pointerId);
  };
  const pointerCancel = event => {
    releasePointerCapture(canvas, event.pointerId);
    finishPointer(event, true);
  };

  const wheel = event => {
    if (released || isBlocked() || modified(event)) return;
    event.preventDefault?.();
    if (event.deltaY) call(commands, 'zoom', event.deltaY > 0 ? 0.1 : -0.1);
  };

  const keydown = event => {
    if (released || isBlocked() || editableTarget(event.target) || modified(event)) return;
    const key = String(event.key || '').toLowerCase();
    if (MOVEMENT_KEYS.has(key)) {
      keys.add(key);
      event.preventDefault?.();
      return;
    }
    if (event.repeat) return;
    const action = ({
      e: 'interact', r: 'recover', b: 'build', c: 'center',
      enter: 'place', escape: 'escape'
    })[key];
    if (action) {
      event.preventDefault?.();
      call(commands, action);
    }
  };

  const keyup = event => {
    keys.delete(String(event.key || '').toLowerCase());
  };

  const clearJoystick = () => {
    if (joystick) releasePointerCapture(stick, joystick.id);
    joystick = null;
    const thumb = stick?.querySelector?.('span') || stick?.firstElementChild || stick?.firstChild;
    if (thumb?.style) thumb.style.transform = '';
  };

  const joystickMove = event => {
    if (!joystick || joystick.id !== event.pointerId || isBlocked()) return;
    const rect = stick.getBoundingClientRect();
    const radius = Math.max(1, Math.min(rect.width, rect.height) / 2);
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    joystick.x = clamp(dx * scale / radius, -1, 1);
    joystick.z = clamp(-dy * scale / radius, -1, 1);
    const thumb = stick.querySelector?.('span') || stick.firstElementChild || stick.firstChild;
    if (thumb?.style) thumb.style.transform = `translate(${joystick.x * 25}px, ${-joystick.z * 25}px)`;
  };

  const joystickDown = event => {
    if (released || !stick || isBlocked() || modified(event) || event.button > 0) return;
    event.preventDefault?.();
    setPointerCapture(stick, event.pointerId);
    joystick = { id: event.pointerId, x: 0, z: 0 };
    joystickMove(event);
  };
  const joystickEnd = event => {
    if (!joystick || joystick.id !== event.pointerId) return;
    clearJoystick();
  };

  listen(canvas, 'pointerdown', pointerDown);
  listen(canvas, 'pointermove', pointerMove);
  listen(canvas, 'pointerup', pointerUp);
  listen(canvas, 'pointercancel', pointerCancel);
  listen(canvas, 'lostpointercapture', pointerCancel);
  listen(canvas, 'wheel', wheel, { passive: false });
  listen(view, 'keydown', keydown, { capture: true });
  listen(view, 'keyup', keyup);
  listen(view, 'blur', clear);
  if (stick) {
    listen(stick, 'pointerdown', joystickDown);
    listen(stick, 'pointermove', joystickMove);
    listen(stick, 'pointerup', joystickEnd);
    listen(stick, 'pointercancel', joystickEnd);
    listen(stick, 'lostpointercapture', joystickEnd);
  }

  function clear() {
    keys.clear();
    pointers.clear();
    drag = null;
    pinch = null;
    clearJoystick();
  }

  function move() {
    if (released || isBlocked()) return { x: 0, z: 0, run: false, turn: 0 };
    let x = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    let z = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    if (joystick) {
      x += joystick.x;
      z += joystick.z;
    }
    const length = Math.hypot(x, z);
    if (length > 1) { x /= length; z /= length; }
    return {
      x,
      z,
      run: keys.has('shift'),
      turn: (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0)
    };
  }

  function release() {
    if (released) return;
    released = true;
    clear();
    for (const remove of listeners.splice(0)) remove();
    if (canvas.style) canvas.style.touchAction = oldTouchAction;
  }

  return { move, release, clear };
}
