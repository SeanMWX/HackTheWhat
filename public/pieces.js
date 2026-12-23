const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow-up-right"/></svg>';

export function renderPiece(container, piece, next) {
  const { images, detailName: name } = piece;
  const sharedFront = images.front === '/images/htw-front.webp';
  const views = {
    背面: [
      { file: 'back', label: '背面', alt: piece.print ? `黑色短袖 T 恤背面，印有${piece.print}` : `${name} 背面` },
      { file: 'detail', label: '印花细节', alt: piece.print || `${name} 印花细节` },
      { file: 'fit', label: '上身效果', alt: `模特穿着 ${name} 的背影` },
    ].filter(photo => images[photo.file]),
    正面: [
      { file: 'front', label: '正面', alt: piece.frontAlt || (sharedFront ? '黑色短袖 T 恤正面，左胸有白色 HTW 猫头小标' : `${name} 正面`) },
      { file: 'chest', label: '左胸细节', alt: piece.chestAlt || (images.chest === '/images/htw-chest.webp' ? '白色 HTW 猫头小标特写' : `${name} 左胸细节`) },
      { file: 'front-fit', label: '上身效果', alt: `模特穿着 ${name} 的正面效果` },
    ].filter(photo => images[photo.file]),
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
          <p class="piece-code">HTW—${piece.number} <span>/</span> <bdi></bdi></p>
          <div class="piece-sides" role="group" aria-label="切换展示面">
            ${Object.keys(views).map(side => `<button type="button" data-side="${side}">${side}</button>`).join('')}
          </div>
        </div>
        <h1 class="display piece-name"></h1>
        <p class="piece-copy"></p>
        <div class="piece-photos"></div>
        ${piece.afterimage
          ? `<button class="piece-action" data-experiment>体验后像 ${arrow}</button>`
          : next ? `<a class="piece-action" href="#${next.slug}">下一件 <i class="display"></i> ${arrow}</a>` : ''}
      </div>
    </article>`;

  // Insert the product's copy as text, including symbols in formulas and names.
  container.querySelector('.piece-code bdi').textContent = piece.type;
  container.querySelector('.piece-copy').textContent = piece.story;
  const title = container.querySelector('.piece-name');
  if (piece.afterimage && name.includes('喵')) {
    const index = name.indexOf('喵');
    const cat = document.createElement('span');
    cat.textContent = '喵';
    title.append(name.slice(0, index), cat, name.slice(index + 1));
  } else {
    title.textContent = name;
  }
  if (!piece.afterimage && next) container.querySelector('.piece-action i').textContent = next.name;

  const sides = container.querySelectorAll('[data-side]');
  const thumbs = container.querySelector('.piece-photos');
  function showSide(side) {
    sides.forEach(button => button.setAttribute('aria-pressed', button.dataset.side === side));
    thumbs.innerHTML = views[side].slice(1).map(() => `
      <button data-photo>
        <span class="piece-thumb"><img alt=""></span>
        <span class="piece-caption"></span>
      </button>`).join('');
    container.querySelectorAll('[data-photo]').forEach((button, i) => {
      const photo = views[side][i];
      const img = button.querySelector('img');
      img.alt = photo.alt;
      img.src = (i && images[photo.file + '-thumb']) || images[photo.file];
      if (i) button.querySelector('.piece-caption').textContent = photo.label;
      button.setAttribute('aria-label', i ? `查看${side}${photo.label}` : `放大查看${name}${side}`);
      button.onclick = () => openGallery(piece, photos, photos.indexOf(photo));
    });
  }

  sides.forEach(button => {
    button.addEventListener('click', () => showSide(button.dataset.side));
  });
  showSide('背面');
}

function openGallery(piece, photos, index) {
  const gallery = document.createElement('dialog');
  gallery.className = 'piece-gallery';
  gallery.setAttribute('aria-label', `${piece.detailName} 单品图片`);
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
    image.src = piece.images[photo.file];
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
