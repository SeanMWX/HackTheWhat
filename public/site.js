import { openExperience } from './experience.js';
import { renderPiece } from './pieces.js';
import { createCarousel } from './carousel.js';
import { enableCollection } from './collection.js';

const lookbook = document.querySelector('#lookbook');
const collection = document.querySelector('#collection');
const piece = document.querySelector('#piece');
const header = document.querySelector('.masthead');
const collectionLink = header.querySelector('a[href="#collection"]');
const menu = document.querySelector('#menu');
const carousel = createCarousel(document.querySelector('#rack'));
const compact = matchMedia('(max-width: 700px)');
enableCollection(collection);
const homepageTitle = document.title;
const catalog = JSON.parse(document.querySelector('#catalog').textContent);
const products = new Map(catalog.map(product => [product.slug, product]));

function updateHeader() {
  const { top, bottom } = collection.getBoundingClientRect();
  const midpoint = header.offsetHeight / 2;
  header.classList.toggle('over-paper', piece.hidden && top <= midpoint && bottom > midpoint);
}

function adaptNavigation() {
  if (compact.matches) {
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  } else {
    menu.close();
    window.removeEventListener('scroll', updateHeader);
    header.classList.remove('over-paper');
  }
}

// Keep deep links usable with the same static server, including reload and Back.
function showRoute() {
  if (location.hash === '#no-conference') {
    history.replaceState(history.state, '', '#hackthewhat');
  }
  const id = location.hash.slice(1);
  const product = products.get(id);
  const isPiece = Boolean(product);
  const wasPiece = !piece.hidden;
  menu.close();
  lookbook.hidden = isPiece;
  piece.hidden = !isPiece;
  document.body.classList.toggle('is-detail', isPiece);
  document.title = product?.pageTitle ?? homepageTitle;
  if (isPiece) collectionLink.setAttribute('aria-current', 'page');
  else collectionLink.removeAttribute('aria-current');

  if (isPiece) {
    renderPiece(piece, product, products.get(product.next));
    piece.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } else if (wasPiece || id) {
    carousel.restore(id, history.state?.campaign);
    const section = Array.from(lookbook.children).find(el => id && el.id === id);
    if (history.state?.lookbookY != null) {
      window.scrollTo(0, history.state.lookbookY);
    } else {
      (section || lookbook).scrollIntoView();
    }
  }
  if (compact.matches) updateHeader();
}

document.querySelector('.menu-toggle').addEventListener('click', () => menu.showModal());
menu.querySelector('button').addEventListener('click', () => menu.close());
document.addEventListener('click', event => {
  if (event.target.closest('[data-experiment]')) {
    openExperience();
    return;
  }
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  if (menu.open) menu.close();
  if (piece.hidden && products.has(link.hash.slice(1))) {
    history.replaceState({ lookbookY: window.scrollY, campaign: carousel.index }, '');
  } else if (link.hash === '#meow' && location.hash === link.hash) {
    carousel.restore('meow');
    lookbook.scrollIntoView();
  }
});

compact.addEventListener('change', adaptNavigation);
window.addEventListener('hashchange', showRoute);
adaptNavigation();
showRoute();
