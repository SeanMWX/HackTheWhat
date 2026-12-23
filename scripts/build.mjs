import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readCatalog } from './catalog.mjs';

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function slide({ number, name, label, slug, route, images, claim, bannerAlt, afterimage }, index) {
  const title = `${route || slug}-title`;
  const experiment = afterimage ? `
                <button data-experiment aria-haspopup="dialog" aria-label="试试看，25 秒后像体验">
                  <svg aria-hidden="true" viewBox="0 0 24 24"><use href="#play"/></svg>试试看
                </button>` : '';
  return `<article class="frame item-${number}"${route ? ` data-route="${route}"` : ''} aria-labelledby="${title}"${index ? ' inert' : ''}>
            <picture>
              <source media="(max-width: 700px) and (orientation: portrait)" srcset="${images.mobile}">
              <img src="${images.banner}" fetchpriority="${index ? 'low' : 'high'}" draggable="false"
                   alt="${escape(bannerAlt || name + ' 画报')}">
            </picture>
            <div class="coverText">
              <p class="issue"${/^[\x20-\x7e]+$/.test(label) ? ' lang="en"' : ''}>NO.${number} <span>/</span> ${escape(label)}</p>
              <h2 class="display" lang="en" id="${title}">${escape(name)}</h2>
              <p class="claim">${escape(claim)}</p>
              <div class="more">
                <a class="view-piece" href="#${slug}" aria-label="查看单品 ${escape(name)}">
                  查看单品 <svg class="icon" aria-hidden="true"><use href="#arrow-up-right"/></svg>
                </a>${experiment}
              </div>
            </div>
          </article>`;
}

function card({ number, slug, images, name, flatAlt }) {
  return `<a href="#${slug}">
          <img src="${images.flat}" loading="lazy" alt="${escape(flatAlt || name + ' 单品图')}">
          <h3 class="display" lang="en">
            <span>${number}</span> ${escape(name)} <svg class="icon" aria-hidden="true"><use href="#arrow-up-right"/></svg>
          </h3>
        </a>`;
}

// Render the initial view at build time so the first photo loads before JS.
const products = readCatalog();
const fields = {
  description: escape('HackTheWhat 服装画报。' + products.slice(0, 3)
    .map(p => `${p.number} ${p.name}，${p.claim}`).join('')),
  slides: products.map(slide).join('\n          '),
  cards: products.map(card).join('\n        '),
  catalog: JSON.stringify(products).replaceAll('<', '\\u003c'),
};
const html = readFileSync('public/index.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key) => fields[key]);

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
for (const { number, images } of products) {
  mkdirSync(`dist/products/${number}`, { recursive: true });
  for (const url of Object.values(images)) {
    if (url.startsWith('/products/')) copyFileSync(url.slice(1), `dist${url}`);
  }
}
writeFileSync('dist/index.html', html);
console.log(`HackTheWhat · ${products.length} 款 · ${products.map(p => p.number).join(' → ')}`);
