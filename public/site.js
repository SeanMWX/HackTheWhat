import { openExperience } from './experience.js';
import { renderPiece } from './pieces.js';

const lookbook = document.querySelector('#lookbook');
const collection = document.querySelector('#collection');
const piece = document.querySelector('#piece');
const header = document.querySelector('.masthead');
const collectionLink = header.querySelector('a[href="#collection"]');
const menu = document.querySelector('#menu');
const compact = matchMedia('(max-width: 700px)');
const homepageTitle = document.title;
const titles = new Map([
  ['afterimage', 'Afterimage — HackTheWhat'],
  ['hackthewhat', 'HackTheWhat — HTW 001'],
]);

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
  const isPiece = titles.has(id);
  const wasPiece = !piece.hidden;
  menu.close();
  lookbook.hidden = isPiece;
  piece.hidden = !isPiece;
  document.body.classList.toggle('is-detail', isPiece);
  document.title = titles.get(id) ?? homepageTitle;
  if (isPiece) collectionLink.setAttribute('aria-current', 'page');
  else collectionLink.removeAttribute('aria-current');

  if (isPiece) {
    renderPiece(piece, id);
    piece.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } else if (wasPiece || id) {
    const section = [lookbook, document.querySelector('#original'), collection, document.querySelector('#about')]
      .find(el => el.id === id);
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
  if (piece.hidden && titles.has(link.hash.slice(1))) {
    history.replaceState({ lookbookY: window.scrollY }, '');
  }
});

compact.addEventListener('change', adaptNavigation);
window.addEventListener('hashchange', showRoute);
adaptNavigation();
showRoute();
