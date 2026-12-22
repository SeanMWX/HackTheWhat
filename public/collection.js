import { bindSwipe } from './swipe.js';

export function enableCollection(section) {
  const grid = section.querySelector('.collection-grid');
  if (grid.children.length < 3) return;
  const status = section.querySelector('[role="status"]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  grid.classList.add('ready');

  // Measure the real CSS grid, including the larger first item on phones.
  // Only the two offscreen neighbours are copies, and only during a slide.
  let slide;
  function prepare() {
    const bounds = grid.getBoundingClientRect();
    const cards = Array.from(grid.children).slice(0, 3);
    const slots = cards.map(card => {
      const { left, top, width } = card.getBoundingClientRect();
      return { x: left - bounds.left, y: top - bounds.top, width };
    });
    const stride = slots[2].width;
    slots.unshift({ ...slots[0], x: -slots[0].width });
    slots.push({ ...slots[3], x: bounds.width });
    const previous = grid.lastElementChild.cloneNode(true);
    const next = (grid.children[3] || cards[0]).cloneNode(true);
    for (const copy of [previous, next]) {
      copy.inert = true;
      copy.classList.add('incoming');
      copy.querySelector('img').loading = 'eager';
    }
    grid.style.height = bounds.height + 'px';
    grid.classList.add('sliding');
    grid.append(previous, next);
    slide = { slots, cards: [previous, ...cards, next], step: 0, stride };
  }

  function draw(delta) {
    const { slots, cards } = slide;
    const fraction = Math.abs(delta);
    cards.forEach((card, i) => {
      const from = slots[i];
      const to = slots[i + Math.sign(delta)] || from;
      const mix = key => from[key] + (to[key] - from[key]) * fraction;
      card.style.width = mix('width') + 'px';
      card.style.transform = `translate3d(${mix('x')}px, ${mix('y')}px, 0)`;
    });
  }

  function finish() {
    if (!slide) return;
    const { cards, step, frame } = slide;
    cancelAnimationFrame(frame);
    slide = null;
    cards[0].remove();
    cards[4].remove();
    for (const card of cards.slice(1, 4)) {
      card.style.width = '';
      card.style.transform = '';
    }
    grid.classList.remove('sliding');
    grid.style.height = '';
    if (!step) return;

    // Rotate the real links so visual order and keyboard order always agree.
    const focus = grid.querySelector(':focus-visible');
    const column = Array.from(grid.children).indexOf(focus);
    if (step > 0) grid.append(grid.firstElementChild);
    else grid.prepend(grid.lastElementChild);
    if (column >= 0) grid.children[column].focus({ preventScroll: true });
    status.textContent = Array.from(grid.children).slice(0, 3)
      .map(card => card.querySelector('h3').textContent.trim()).join('、');
  }

  bindSwipe(grid, {
    links: true,
    width: () => grid.children[2].getBoundingClientRect().width,
    start: finish,
    move(dx) {
      if (reduced.matches) return;
      if (!slide) prepare();
      draw(dx / slide.stride);
    },
    end(step, dx) {
      if (slide?.frame) finish();
      if (!step && !slide) return;
      if (!slide) prepare();
      slide.step = step;
      if (reduced.matches) return finish();
      const start = performance.now();
      const offset = dx / slide.stride;
      if (Math.abs(offset + step) < .001) return finish();
      function animate(now) {
        const time = Math.max(0, (now - start) / (step ? 460 : 240));
        if (time >= 1) return finish();
        draw((offset + step) * (1 - time) ** 4 - step);
        slide.frame = requestAnimationFrame(animate);
      }
      animate(start);
    },
  });
  window.addEventListener('resize', finish);
}
