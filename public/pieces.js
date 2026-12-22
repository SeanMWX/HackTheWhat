const pieces = {
  implicit: {
    code: 'HTW—003',
    type: 'GRAPHIC TEE',
    name: 'Implicit',
    copy: '把这行方程画出来。',
    print: '暖白色像素方程 (x² + y² − 1)³ − x²y³ = 0 和下方的朱红色像素心',
  },
  afterimage: {
    code: 'HTW—002',
    type: 'AFTERIMAGE TEE',
    name: 'Meow~! 喵~!',
    copy: '看它一会儿，再看看白墙。',
    print: '双圆框里的眯眼猫与白色手写字',
  },
  hackthewhat: {
    code: 'HTW—001',
    type: 'GRAPHIC TEE',
    name: 'HackTheWhat',
    copy: '对世界保持质疑。',
    print: '白色 HackTheWhat 字标和下方的四色像素问号',
  },
};

const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow-up-right"/></svg>';

export function renderPiece(container, id) {
  const piece = pieces[id];
  if (!piece) return;

  const views = {
    背面: [
      { file: `${id}-hanger`, label: '背面', alt: `黑色短袖 T 恤背面，印有${piece.print}` },
      { file: `${id}-print`, label: '印花细节', alt: piece.print },
      { file: `${id}-fit`, label: '上身效果', alt: `模特穿着 ${piece.name} 的背影` },
    ],
    正面: [
      { file: 'htw-front', label: '正面', alt: '黑色短袖 T 恤正面，左胸有白色 HTW 猫头小标' },
      { file: 'htw-chest', label: '左胸细节', alt: '白色 HTW 猫头小标特写' },
      { file: `${id}-front-fit`, label: '上身效果', alt: `模特穿着 ${piece.name} 的正面效果` },
    ],
  };
  const photos = Object.values(views).flat();

  container.innerHTML = `
    <article class="piece-layout">
      <button class="piece-main" data-photo>
        <img width="1203" height="1307" alt="" fetchpriority="high">
        <span class="piece-zoom"><span aria-hidden="true">+</span> 放大</span>
      </button>
      <div class="piece-info">
        <div class="piece-meta">
          <p class="piece-code">${piece.code} <span>/</span> ${piece.type}</p>
          <div class="piece-sides" role="group" aria-label="切换展示面">
            ${Object.keys(views).map(side => `<button type="button" data-side="${side}">${side}</button>`).join('')}
          </div>
        </div>
        <h1 class="display piece-name">${piece.name.replace('喵', '<span>喵</span>')}</h1>
        <p class="piece-copy">${piece.copy}</p>
        <div class="piece-photos">
          ${views.背面.slice(1).map(() => `
            <button data-photo>
              <span class="piece-thumb"><img alt=""></span>
              <span class="piece-caption"></span>
            </button>
          `).join('')}
        </div>
        ${id === 'afterimage'
          ? `<button class="piece-action" data-experiment>体验后像 ${arrow}</button>`
          : `<a class="piece-action" href="#afterimage">下一件 <i class="display">Afterimage</i> ${arrow}</a>`}
      </div>
    </article>`;

  const sides = container.querySelectorAll('[data-side]');
  const buttons = container.querySelectorAll('[data-photo]');
  function showSide(side) {
    sides.forEach(button => button.setAttribute('aria-pressed', button.dataset.side === side));
    buttons.forEach((button, i) => {
      const photo = views[side][i];
      const img = button.querySelector('img');
      img.alt = photo.alt;
      img.src = `/images/${photo.file}${i ? '-thumb' : ''}.webp`;
      if (i) button.querySelector('.piece-caption').textContent = photo.label;
      button.setAttribute('aria-label', i ? `查看${side}${photo.label}` : `放大查看${piece.name}${side}`);
      button.onclick = () => openGallery(id, photos, photos.indexOf(photo));
    });
  }

  sides.forEach(button => {
    button.addEventListener('click', () => showSide(button.dataset.side));
  });
  showSide('背面');
}

function openGallery(id, photos, index) {
  const gallery = document.createElement('dialog');
  gallery.className = 'piece-gallery';
  gallery.setAttribute('aria-label', `${pieces[id].name} 单品图片`);
  gallery.innerHTML = `
    <button class="piece-close" aria-label="关闭大图" autofocus>×</button>
    <div class="piece-stage">
      <button class="piece-surface" aria-label="放大图片"><img alt=""></button>
    </div>
    <div class="piece-tools">
      <button aria-label="上一张">←</button>
      <span aria-live="polite"></span>
      <button aria-label="下一张">→</button>
    </div>`;

  const stage = gallery.querySelector('.piece-stage');
  const surface = gallery.querySelector('.piece-surface');
  const image = surface.querySelector('img');
  const label = gallery.querySelector('.piece-tools span');
  const [previous, next] = gallery.querySelectorAll('.piece-tools button');

  function show(offset) {
    index = (index + offset + photos.length) % photos.length;
    const photo = photos[index];
    surface.classList.remove('is-zoomed');
    surface.setAttribute('aria-label', '放大图片');
    image.alt = photo.alt;
    image.src = `/images/${photo.file}.webp`;
    label.textContent = `${photo.label}　${index + 1} / ${photos.length}`;
  }

  image.onload = () => {
    surface.style.setProperty('--ratio', image.naturalWidth / image.naturalHeight);
  };

  // Keep the tapped point in view when changing magnification. Native scrolling
  // lets touch and trackpad users pan the enlarged photo without gesture traps.
  surface.onclick = event => {
    const rect = surface.getBoundingClientRect();
    const x = event.detail ? (event.clientX - rect.left) / rect.width : 0.5;
    const y = event.detail ? (event.clientY - rect.top) / rect.height : 0.5;
    const zoomed = surface.classList.toggle('is-zoomed');
    surface.setAttribute('aria-label', zoomed ? '缩小图片' : '放大图片');
    stage.scrollTo(x * surface.offsetWidth - stage.clientWidth / 2,
      y * surface.offsetHeight - stage.clientHeight / 2);
  };

  const close = () => gallery.close();
  gallery.querySelector('.piece-close').onclick = close;
  previous.onclick = () => show(-1);
  next.onclick = () => show(1);
  stage.onclick = event => {
    if (event.target === stage) close();
  };
  gallery.onkeydown = event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(event.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  gallery.onclose = () => {
    window.removeEventListener('hashchange', close);
    gallery.remove();
  };

  window.addEventListener('hashchange', close);
  document.body.append(gallery);
  show(0);
  gallery.showModal();
}
