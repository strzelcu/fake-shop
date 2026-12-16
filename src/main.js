import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-ext-700.css';
import '@fontsource/barlow-condensed/latin-900.css';
import '@fontsource/barlow-condensed/latin-ext-900.css';
import './styles.css';
import './looks.css';
import { categories, content, looks, productById, products, store } from './config.js';
import { icon } from './icons.js';
import {
  cartView, catalogView, checkoutView, discount, escape, guideView, interpolate,
  productView, revealView, searchResultsView, searchView, storefrontView,
} from './views.js';

const app = document.querySelector('#app');
app.innerHTML = `
  <div id="storefront"></div>
  <dialog id="shop-panel" aria-labelledby="panel-title"></dialog>
  <div id="notice" class="notice" role="status" aria-atomic="true"></div>`;

const storefront = document.querySelector('#storefront');
const panel = document.querySelector('#shop-panel');
const notice = document.querySelector('#notice');
const lookById = new Map(looks.map((look) => [look.id, look]));
const params = new URLSearchParams(location.search);
const preferredLanguage = navigator.language.toLowerCase().split('-')[0];
const requestedLanguage = params.get('lang');
const state = {
  lang: Object.hasOwn(content, requestedLanguage) ? requestedLanguage : preferredLanguage === 'pl' ? 'pl' : store.defaultLanguage,
  look: lookById.get(params.get('look')) ?? lookById.get(store.defaultLook),
  deals: false,
  filter: 'all',
  cart: new Map(),
  panel: null,
};

let formatter;
let noticeTimer;
let returnFocus;
const strings = () => content[state.lang];
const money = (value) => formatter.format(value);
const cartCount = () => [...state.cart.values()].reduce((total, quantity) => total + quantity, 0);
const cartItems = () => [...state.cart].map(([id, quantity]) => ({ product: productById.get(id), quantity }));
const subtotal = () => cartItems().reduce((total, { product, quantity }) => total + Math.round(product.price * 100) * quantity, 0) / 100;

function orderedProducts() {
  const { featured } = state.look;
  return [...featured.map((id) => productById.get(id)), ...products.filter(({ id }) => !featured.includes(id))];
}

function visibleProducts() {
  const matching = orderedProducts().filter(({ category }) => state.filter === 'all' || category === state.filter);
  return state.deals ? matching.sort((first, second) => discount(second) - discount(first)) : matching;
}

function renderStorefront() {
  const t = strings();
  formatter = new Intl.NumberFormat(t.locale, {
    style: 'currency', currency: store.currency, trailingZeroDisplay: 'stripIfInteger',
  });
  document.documentElement.lang = state.lang;
  document.documentElement.dataset.look = state.look.layout;
  document.title = `${state.look.name} · ${store.siteName}`;
  document.querySelector('meta[name="description"]').content = t.pageDescription;
  storefront.innerHTML = storefrontView({ ...state, t, count: cartCount(), visibleProducts: visibleProducts() }, money);
}

function updateCatalog() {
  const t = strings();
  document.querySelector('#catalog-title').textContent = state.deals ? t.dealsHeading : t.catalog;
  document.querySelector('#product-grid').innerHTML = catalogView(visibleProducts(), t, state.lang, money);
  document.querySelectorAll('#filters button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.value === state.filter));
  });
  document.querySelectorAll('.main-nav [data-action="shop"], .main-nav [data-action="deals"]').forEach((link) => {
    const isCurrent = state.deals === (link.dataset.action === 'deals');
    if (isCurrent) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function updatePreferences() {
  const url = new URL(location.href);
  url.searchParams.set('look', state.look.id);
  url.searchParams.set('lang', state.lang);
  history.replaceState(null, '', url);
  clearNotice();
  renderStorefront();
}

function setLanguage(lang) {
  if (!Object.hasOwn(content, lang) || lang === state.lang) return;
  state.lang = lang;
  updatePreferences();
  document.querySelector(`.language-control [data-value="${CSS.escape(lang)}"]`).focus({ preventScroll: true });
}

function setLook(id) {
  const look = lookById.get(id);
  if (!look || look === state.look) return;
  state.look = look;
  state.filter = 'all';
  state.deals = false;
  updatePreferences();
  document.querySelector('#look-select').focus({ preventScroll: true });
}

function updateBag() {
  const count = cartCount();
  const bag = document.querySelector('.bag-trigger');
  bag.setAttribute('aria-label', interpolate(strings().bagLabel, { count }));
  bag.querySelector('.bag-count').textContent = count;
}

function clearNotice() {
  clearTimeout(noticeTimer);
  notice.classList.remove('visible');
  notice.replaceChildren();
}

function announceAdded(product) {
  const message = interpolate(strings().added, { product: product[state.lang].name });
  clearTimeout(noticeTimer);
  notice.innerHTML = `${icon('check')}<span>${escape(message)}</span>`;
  notice.classList.add('visible');
  noticeTimer = setTimeout(clearNotice, 2500);
}

function addProduct(id) {
  const product = productById.get(id);
  if (!product) return;
  state.cart.set(id, (state.cart.get(id) ?? 0) + 1);
  updateBag();
  announceAdded(product);
}

function changeQuantity(id, amount, action) {
  const quantity = state.cart.get(id);
  if (!quantity) return;
  const next = quantity + amount;
  if (next > 0) state.cart.set(id, next);
  else state.cart.delete(id);
  updateBag();
  renderPanel();
  const control = panel.querySelector(`[data-action="${action}"][data-value="${CSS.escape(id)}"]:not(:disabled)`);
  (control ?? panel.querySelector('#panel-title')).focus({ preventScroll: true });
}

const searchable = (text) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł', 'l');

function updateSearch(query) {
  const term = searchable(query.trim());
  const ordered = orderedProducts();
  const matches = term ? ordered.filter((product) => {
    const { name, description } = product[state.lang];
    return searchable(`${name} ${description} ${categories[product.category][state.lang]}`).includes(term);
  }) : ordered.slice(0, 4);
  panel.querySelector('#search-results').innerHTML = searchResultsView(matches, strings(), state.lang, money);
}

function renderPanel(product) {
  const t = strings();
  panel.className = `shop-panel panel-${state.panel}`;
  const views = {
    product: () => productView(product, t, state.lang, money),
    search: () => searchView(t),
    cart: () => cartView(cartItems(), subtotal(), t, state.lang, money),
    checkout: () => checkoutView(subtotal(), t, money),
    reveal: () => revealView(t),
    guide: () => guideView(t),
  };
  panel.innerHTML = views[state.panel]();
  if (state.panel === 'search') updateSearch('');
}

function openPanel(type, product) {
  clearNotice();
  if (!panel.open) returnFocus = document.activeElement;
  state.panel = type;
  renderPanel(product);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  const initialFocus = panel.querySelector(type === 'search' ? '#product-search' : '#panel-title');
  initialFocus.focus({ preventScroll: true });
}

function confirmCheckout() {
  if (state.panel !== 'checkout' || !state.cart.size) return;
  state.cart.clear();
  updateBag();
  openPanel('reveal');
}

function navigate(deals, destination) {
  state.deals = deals;
  state.filter = 'all';
  updateCatalog();
  const target = document.querySelector(destination);
  if (destination === '#products') target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}

const actions = {
  language: setLanguage,
  shop: () => navigate(false, '#shop'),
  deals: () => navigate(true, '#products'),
  browse: () => navigate(false, '#products'),
  filter: (id) => {
    if (id !== 'all' && !Object.hasOwn(categories, id)) return;
    state.filter = id;
    updateCatalog();
  },
  product: (id) => {
    const product = productById.get(id);
    if (product) openPanel('product', product);
  },
  add: addProduct,
  'add-detail': (id) => {
    panel.close();
    addProduct(id);
  },
  search: () => openPanel('search'),
  guide: () => openPanel('guide'),
  cart: () => openPanel('cart'),
  increase: (id) => changeQuantity(id, 1, 'increase'),
  decrease: (id) => changeQuantity(id, -1, 'decrease'),
  remove: (id) => changeQuantity(id, -(state.cart.get(id) ?? 0), 'remove'),
  checkout: () => {
    if (state.cart.size) openPanel('checkout');
  },
  confirm: confirmCheckout,
  close: () => panel.close(),
};

app.addEventListener('click', (event) => {
  const control = event.target.closest('[data-action]');
  if (!control || !Object.hasOwn(actions, control.dataset.action)) return;
  if (control instanceof HTMLAnchorElement && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  actions[control.dataset.action](control.dataset.value);
});

storefront.addEventListener('change', (event) => {
  if (event.target.id === 'look-select') setLook(event.target.value);
});

panel.addEventListener('input', (event) => {
  if (event.target.id === 'product-search') updateSearch(event.target.value);
});

let pointerStartedOutside = false;
panel.addEventListener('pointerdown', (event) => {
  pointerStartedOutside = event.target === panel;
});
panel.addEventListener('click', (event) => {
  if (pointerStartedOutside && event.target === panel) panel.close();
  pointerStartedOutside = false;
});
panel.addEventListener('close', () => {
  state.panel = null;
  returnFocus?.focus({ preventScroll: true });
});

renderStorefront();
