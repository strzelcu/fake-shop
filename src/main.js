import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/fraunces/wght.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-ext-700.css';
import '@fontsource/barlow-condensed/latin-900.css';
import '@fontsource/barlow-condensed/latin-ext-900.css';
import './styles.css';
import './checkout.css';
import './looks.css';
import { categories, checkout, content, looks, productById, products, store } from './config.js';
import { canContinueCheckout, checkoutAmounts, checkoutPractice, checkoutSteps, checkoutView } from './checkout-view.js';
import { icon } from './icons.js';
import { normalizePracticeValue, practiceFields, validPracticeValue } from './practice-fields.js';
import {
  cartView, catalogView, discount, escape, guideView, interpolate, merchantView,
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
const lookStorageKey = 'fake-shop.storefront';
const defaultShipping = Object.entries(checkout.shippingFees).reduce((cheapest, option) => option[1] < cheapest[1] ? option : cheapest)[0];
const params = new URLSearchParams(location.search);
const preferredLanguage = navigator.language.toLowerCase().split('-')[0];
const requestedLanguage = params.get('lang');

function lookForSession() {
  const requested = lookById.get(params.get('look'));
  try {
    const saved = lookById.get(sessionStorage.getItem(lookStorageKey));
    if (saved) return saved;
    const selected = requested ?? looks[Math.floor(Math.random() * looks.length)];
    sessionStorage.setItem(lookStorageKey, selected.id);
    return selected;
  } catch {
    return requested ?? lookById.get(store.defaultLook);
  }
}

const state = {
  lang: Object.hasOwn(content, requestedLanguage) ? requestedLanguage : preferredLanguage === 'pl' ? 'pl' : store.defaultLanguage,
  look: lookForSession(),
  deals: false,
  filter: 'all',
  cart: new Map(),
  checkout: null,
  merchantViewed: false,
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
  document.title = state.look.name;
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

function updatePreferences(includeLook = false) {
  const url = new URL(location.href);
  if (includeLook || url.searchParams.has('look')) url.searchParams.set('look', state.look.id);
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
  state.merchantViewed = false;
  try {
    sessionStorage.setItem(lookStorageKey, look.id);
  } catch {
    // The URL also keeps the explicitly selected look when storage is disabled.
  }
  updatePreferences(true);
  document.querySelector('#look-select').focus({ preventScroll: true });
}

function updateBag() {
  const count = cartCount();
  storefront.querySelectorAll('[data-cart-label]').forEach((bag) => {
    bag.setAttribute('aria-label', interpolate(bag.dataset.cartLabel, { count }));
    bag.querySelector('.bag-count').textContent = count;
  });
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
  if (!state.cart.size) state.checkout = null;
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

function renderPanel(detail) {
  const t = strings();
  panel.className = `shop-panel panel-${state.panel}`;
  const views = {
    product: () => productView(detail, t, state.lang, money),
    search: () => searchView(t),
    cart: () => cartView(cartItems(), subtotal(), t, state.lang, money),
    checkout: () => checkoutView({
      draft: state.checkout, items: cartItems(), subtotal: subtotal(),
      shopName: state.look.name, t, lang: state.lang, money,
    }),
    merchant: () => merchantView(state.look, t, money, isViewingPaymentMerchant()),
    reveal: () => revealView(detail, t, state.lang, money),
    guide: () => guideView(t),
  };
  panel.innerHTML = views[state.panel]();
  if (state.panel === 'search') updateSearch('');
}

function openPanel(type, detail) {
  clearNotice();
  if (!panel.open) returnFocus = document.activeElement;
  state.panel = type;
  renderPanel(detail);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  const initialFocus = panel.querySelector(type === 'search' ? '#product-search' : '#panel-title');
  initialFocus.focus({ preventScroll: true });
}

function activeCheckout() {
  return state.panel === 'checkout' ? state.checkout : null;
}

function isViewingPaymentMerchant() {
  return state.panel === 'merchant' && state.checkout?.step === 'authorize';
}

function closePanel() {
  if (isViewingPaymentMerchant()) {
    openPanel('checkout');
    panel.querySelector('.provider-merchant').focus({ preventScroll: true });
  } else {
    panel.close();
  }
}

function startCheckout() {
  if (!state.cart.size) return;
  state.checkout ??= { step: 'delivery', addressEntries: {}, shipping: defaultShipping, method: null, paymentEntries: {} };
  openPanel('checkout');
}

function refreshCheckout(focus) {
  const scroll = panel.querySelector('.checkout-scroll').scrollTop;
  renderPanel();
  panel.querySelector('.checkout-scroll').scrollTop = scroll;
  panel.querySelector(focus)?.focus({ preventScroll: true });
}

function verifyCheckoutStep(draft) {
  let firstInvalid;
  for (const input of panel.querySelectorAll('[data-practice-field]')) {
    if (!updatePracticeInput(input, true) && !firstInvalid) firstInvalid = input;
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }
  if (canContinueCheckout(draft, state.lang)) return true;

  const group = panel.querySelector('.checkout-options');
  if (group) {
    const copy = strings().checkoutFlow;
    group.querySelector('.checkout-choice-error').textContent = draft.step === 'delivery' ? copy.shippingPending : copy.titles.payment;
    group.querySelector('input').focus();
  }
  return false;
}

function nextCheckoutStep() {
  const draft = activeCheckout();
  if (!draft || !verifyCheckoutStep(draft)) return;
  const next = checkoutSteps[checkoutSteps.indexOf(draft.step) + 1];
  if (!next) return;
  draft.step = next;
  openPanel('checkout');
}

function previousCheckoutStep() {
  const draft = activeCheckout();
  if (!draft || draft.step === 'processing') return;
  const previous = checkoutSteps[checkoutSteps.indexOf(draft.step) - 1];
  if (!previous) {
    openPanel('cart');
    return;
  }
  if (draft.step === 'authorize') draft.paymentEntries = {};
  draft.step = previous;
  openPanel('checkout');
}

function approveCheckout() {
  const draft = activeCheckout();
  if (draft?.step !== 'authorize' || !state.cart.size || !verifyCheckoutStep(draft)) return;
  const { total } = checkoutAmounts(subtotal(), draft.shipping);
  const { product } = cartItems().reduce((largest, item) => discount(item.product) > discount(largest.product) ? item : largest);
  const report = { product, amount: total, look: state.look, method: draft.method, merchantViewed: state.merchantViewed };
  draft.addressEntries = {};
  draft.paymentEntries = {};
  draft.step = 'processing';
  openPanel('checkout');
  setTimeout(() => {
    if (activeCheckout() !== draft) return;
    state.cart.clear();
    state.checkout = null;
    state.merchantViewed = false;
    updateBag();
    openPanel('reveal', report);
  }, 1400);
}

function practiceField(input) {
  if (!(input instanceof HTMLInputElement)) return null;
  const field = input.dataset.practiceField;
  const draft = activeCheckout();
  const practice = draft && checkoutPractice(draft, state.lang);
  if (!practice || !Object.hasOwn(practice.examples, field)) return null;
  return { field, entries: practice.entries };
}

function practiceFeedback(input, message) {
  input.setAttribute('aria-invalid', String(Boolean(message)));
  const status = input.closest('.practice-field').querySelector('.practice-error');
  if (status.textContent !== message) status.textContent = message;
}

function updatePracticeInput(input, showError = false) {
  const practice = practiceField(input);
  if (!practice) return;
  const { field, entries } = practice;
  const formatMessage = strings().checkoutFlow.practice.formats[field];
  const value = normalizePracticeValue(field, input.value);
  if (value === null) {
    input.value = entries[field] ?? '';
    practiceFeedback(input, formatMessage);
    return false;
  }

  entries[field] = value;
  if (input.value !== value) input.value = value;
  const valid = validPracticeValue(field, value);
  input.dataset.complete = String(valid);
  const validate = showError || input.getAttribute('aria-invalid') === 'true';
  practiceFeedback(input, !valid && validate ? formatMessage : '');
  return valid;
}

function guardPracticeInsert(event, inserted) {
  const input = event.target;
  const practice = practiceField(input);
  if (!practice || !practiceFields[practice.field].prefix || typeof inserted !== 'string') return;

  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const candidate = input.value.slice(0, start) + inserted + input.value.slice(end);
  if (normalizePracticeValue(practice.field, candidate) === null) {
    event.preventDefault();
    practiceFeedback(input, strings().checkoutFlow.practice.formats[practice.field]);
  }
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
  merchant: () => {
    state.merchantViewed = true;
    openPanel('merchant');
  },
  guide: () => {
    if (state.panel === 'reveal') openPanel('guide');
  },
  cart: () => openPanel('cart'),
  increase: (id) => changeQuantity(id, 1, 'increase'),
  decrease: (id) => changeQuantity(id, -1, 'decrease'),
  remove: (id) => changeQuantity(id, -(state.cart.get(id) ?? 0), 'remove'),
  checkout: startCheckout,
  'checkout-next': nextCheckoutStep,
  'checkout-back': previousCheckoutStep,
  'checkout-approve': approveCheckout,
  close: closePanel,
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
  else updatePracticeInput(event.target);
});

panel.addEventListener('focusout', (event) => updatePracticeInput(event.target, true));

panel.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing || activeCheckout()?.step !== 'delivery' || !practiceField(event.target)) return;
  event.preventDefault();
  nextCheckoutStep();
});

panel.addEventListener('beforeinput', (event) => {
  if (event.cancelable && event.inputType?.startsWith('insert')) guardPracticeInsert(event, event.data);
});

panel.addEventListener('paste', (event) => guardPracticeInsert(event, event.clipboardData?.getData('text')));

panel.addEventListener('change', (event) => {
  const draft = activeCheckout();
  if (!draft) return;
  const { name, value } = event.target;
  const isShipping = name === 'shipping' && draft.step === 'delivery' && Object.hasOwn(checkout.shippingFees, value);
  const isMethod = name === 'method' && draft.step === 'payment' && Object.hasOwn(strings().checkoutFlow.methods, value);
  if (!isShipping && !isMethod) return;
  panel.querySelectorAll('[data-practice-field]').forEach((input) => updatePracticeInput(input));
  draft[name] = value;
  refreshCheckout(`[name="${name}"]:checked`);
});

let pointerStartedOutside = false;
panel.addEventListener('pointerdown', (event) => {
  pointerStartedOutside = event.target === panel;
});
panel.addEventListener('click', (event) => {
  if (pointerStartedOutside && event.target === panel && activeCheckout()?.step !== 'processing') closePanel();
  pointerStartedOutside = false;
});
panel.addEventListener('cancel', (event) => {
  if (activeCheckout()?.step === 'processing' || isViewingPaymentMerchant()) {
    event.preventDefault();
    if (isViewingPaymentMerchant()) closePanel();
  }
});
panel.addEventListener('close', () => {
  if (panel.open) return;
  state.panel = null;
  state.checkout = null;
  panel.replaceChildren();
  returnFocus?.focus({ preventScroll: true });
});

renderStorefront();
