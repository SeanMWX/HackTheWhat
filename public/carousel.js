import { bindSwipe } from './swipe.js';

const INTERVAL = 6800;

export function createCarousel(rack) {
  const rail = rack.querySelector('.rail');
  const slides = Array.from(rail.children);
  const count = slides.length;
  const page = rack.querySelector('.pageNum');
  const clock = rack.querySelector('.clock');
  const status = rack.querySelector('[role="status"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover)');
  const number = n => String(n).padStart(2, '0');
  const wrap = n => (n + count) % count;
  let current = 0;
  let visible = false;
  let playing = !reduced.matches;
  let progress;
  let dragging = false;
  let transitions = [];

  function stopTransition() {
    transitions.forEach(animation => animation.cancel());
    transitions = [];
  }

  const markers = slides.map((slide, i) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', '切换到 ' + slide.querySelector('h2').textContent);
    button.append(document.createElement('i'));
    button.onclick = () => select(i);
    return button;
  });
  rack.querySelector('.segments').append(...markers);
  rack.querySelector('.denom').textContent = number(count);

  // The progress animation is also the clock. Pausing it preserves the time
  // left on this slide, even while a detail page or a dialog is open.
  function syncClock() {
    const blocked = !visible || document.hidden || dragging || document.querySelector('dialog[open]')
      || rack.querySelector(':focus-visible:not(.clock)')
      || (canHover.matches && rack.querySelector('.more :hover, .pager button:hover:not(.clock)'));
    if (!playing || blocked) {
      progress?.pause();
      return;
    }
    if (!progress) {
      progress = markers[current].firstElementChild.animate(
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], INTERVAL);
      progress.onfinish = () => select(wrap(current + 1), { automatic: true });
    } else if (progress.playState === 'paused') {
      progress.play();
    }
  }

  function setPlaying(value) {
    playing = value;
    clock.setAttribute('aria-label', playing ? '暂停轮播' : '自动轮播');
    clock.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    syncClock();
  }

  function select(index, { instant = false, automatic = false, offset = 0 } = {}) {
    const distance = wrap(index - current);
    const direction = distance > count / 2 ? -1 : Math.sign(distance);
    const moveFocus = rail.contains(document.activeElement);
    const previous = current;
    current = index;
    stopTransition();
    rail.style.transform = '';

    // Keep neighbours in their real slots, even after jumping several covers.
    const firstMarker = Math.max(0, Math.min(current - 2, count - 5));
    slides.forEach((slide, i) => {
      const position = wrap(i - current);
      const slot = position === count - 1 ? -1 : position;
      slide.style.transform = `translateX(${slot * 100}%)`;
      slide.inert = i !== current;
      markers[i].hidden = i < firstMarker || i >= firstMarker + 5;
      markers[i].setAttribute('aria-pressed', String(i === current));
    });
    if (!instant && !reduced.matches && (direction || offset)) {
      const timing = { duration: direction ? 680 : 250, easing: 'cubic-bezier(.22,.74,.18,1)' };
      if (distance > 1 && distance < count - 1) {
        transitions = [
          slides[previous].animate({ transform: ['translateX(0)', `translateX(${-direction * 100}%)`] }, timing),
          slides[current].animate({ transform: [`translateX(${direction * 100}%)`, 'translateX(0)'] }, timing),
        ];
      } else {
        transitions = [rail.animate([
          { transform: `translateX(calc(${direction * 100}% + ${offset}px))` },
          { transform: 'translateX(0)' },
        ], timing)];
      }
    }
    page.textContent = number(current + 1);
    if (moveFocus && direction) slides[current].querySelector('a').focus({ preventScroll: true });
    if (!automatic && !instant && direction) {
      status.textContent = `${current + 1} / ${count}　${slides[current].querySelector('h2').textContent}`;
    }
    if (direction || instant) {
      progress?.cancel();
      progress = null;
    }
    syncClock();
  }

  rack.querySelector('.rev').onclick = () => select(wrap(current - 1));
  rack.querySelector('.fwd').onclick = () => select(wrap(current + 1));
  clock.onclick = () => setPlaying(!playing);
  reduced.addEventListener('change', () => setPlaying(!reduced.matches));
  bindSwipe(rack, {
    width: () => rack.clientWidth,
    start() {
      dragging = true;
      syncClock();
    },
    move(dx) {
      stopTransition();
      rail.style.transform = `translateX(${dx}px)`;
    },
    end(step, offset) {
      dragging = false;
      if (step || offset || rail.style.transform) select(wrap(current + step), { offset });
      else syncClock();
    },
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5;
    syncClock();
  }, { threshold: .5 }).observe(rack);
  document.addEventListener('visibilitychange', syncClock);
  document.addEventListener('toggle', syncClock, true);
  for (const event of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
    rack.addEventListener(event, () => queueMicrotask(syncClock));
  }

  select(0, { instant: true });
  setPlaying(playing);
  rack.classList.add('ready');
  return {
    get index() { return current; },
    restore(route, savedIndex) {
      const index = savedIndex ?? slides.findIndex(slide => slide.dataset.route === route);
      if (slides[index]) select(index, { instant: true });
    },
  };
}
