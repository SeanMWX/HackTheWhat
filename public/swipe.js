// Both galleries advance one item per gesture, even on a long trackpad fling.
export function bindSwipe(surface, { links = false, width, start, move, end }) {
  let drag;
  let suppressClick = false;
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest(links ? 'button' : 'button,a')) return;
    suppressClick = false;
    start();
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      time: performance.now(), width: width(), dx: 0,
    };
    // Keep a tap targeted at its original link until a horizontal drag begins.
    event.target.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!suppressClick) {
      const dy = event.clientY - drag.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      // Crossing the threshold cancels a tap in either direction.
      suppressClick = true;
      if (Math.abs(dx) < Math.abs(dy)) {
        drag = null;
        end(0, 0);
        return;
      }
    }
    drag.dx = Math.max(-drag.width, Math.min(drag.width, dx));
    move(drag.dx);
  });
  function release(event) {
    if (event.pointerId !== drag?.id) return;
    const { dx, time, width } = drag;
    drag = null;
    const threshold = performance.now() - time < 300 ? 24 : Math.min(96, width * .15);
    const step = event.type === 'pointerup' && Math.abs(dx) > threshold ? -Math.sign(dx) : 0;
    end(step, dx);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    surface.addEventListener(type, release);
  }
  if (links) {
    surface.addEventListener('dragstart', event => event.preventDefault());
    surface.addEventListener('click', event => {
      if (suppressClick && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }

  let wheelUntil = 0;
  surface.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    const continuing = now < wheelUntil;
    if (continuing || Math.abs(event.deltaX) >= 4) wheelUntil = now + 200;
    if (!drag && !continuing && Math.abs(event.deltaX) >= 4) end(Math.sign(event.deltaX), 0);
  }, { passive: false });

  document.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (drag || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
        || document.querySelector('dialog[open]') || surface.closest('[hidden]')) return;
    const { top, bottom } = surface.getBoundingClientRect();
    if (bottom <= 0 || top >= innerHeight) return;
    if (!surface.contains(event.target) && (top > innerHeight / 2 || bottom <= innerHeight / 2)) return;
    event.preventDefault();
    end(event.key === 'ArrowLeft' ? -1 : 1, 0);
  });
}
