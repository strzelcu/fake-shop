import { categories, checkout, images, looks, products, store } from './config.js';
import { icon } from './icons.js';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escape = (value) => String(value).replace(/[&<>"']/g, (character) => entities[character]);
export const interpolate = (template, values) => template.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
export const discount = ({ price, compareAt }) => Math.round((compareAt - price) * 100 / compareAt);

function imageFor(id, lang, type = 'lazy') {
  const image = images[id];
  const src = `${import.meta.env.BASE_URL}${image.src}`;
  return `<img src="${escape(src)}" alt="${escape(image[lang])}" ${type === 'hero' ? 'fetchpriority="high"' : `loading="${type}"`} decoding="async">`;
}

function brand(look) {
  return `<a class="brand" href="#shop" data-action="shop">
    <span class="brand-mark">${icon(look.mark)}</span>
    <span>${escape(look.wordmark)}</span>
  </a>`;
}

function bagTrigger(t, count, floating = false) {
  const label = floating ? t.bagShortcutLabel : t.bagLabel;
  return `<button type="button" class="${floating ? 'floating-cart' : 'bag-trigger'}" data-action="cart" data-cart-label="${escape(label)}" aria-label="${escape(interpolate(label, { count }))}" aria-haspopup="dialog" aria-controls="shop-panel">
    ${icon('bag')}${floating ? '' : `<span class="bag-label">${escape(t.bag)}</span>`}<span class="bag-count" aria-hidden="true">${count}</span>
  </button>`;
}

export function storefrontView({ t, lang, look, count, filter, deals, visibleProducts }, money) {
  const hero = look.hero[lang];
  const maxDiscount = Math.max(...products.map(discount));
  return `
    <a class="skip-link" href="#products">${escape(t.skip)}</a>
    <div class="utility-bar">
      <div class="shell utility-inner">
        <span class="simulation-label">${icon('shield')}${escape(t.simulationLabel)}</span>
        <div class="utility-controls">
          <label class="look-control" for="look-select">
            <span>${escape(t.lookLabel)}</span>
            <select id="look-select" aria-label="${escape(t.lookLabel)}">
              ${looks.map(({ id, name }) => `<option value="${escape(id)}" ${id === look.id ? 'selected' : ''}>${escape(name)}</option>`).join('')}
            </select>
          </label>
          <div class="language-control" role="group" aria-label="${escape(t.language)}">
            <button type="button" data-action="language" data-value="en" lang="en" aria-label="English" aria-pressed="${lang === 'en'}">EN</button>
            <button type="button" data-action="language" data-value="pl" lang="pl" aria-label="Polski" aria-pressed="${lang === 'pl'}">PL</button>
          </div>
        </div>
      </div>
    </div>
    <header class="masthead">
      <div class="shell masthead-inner">
        ${brand(look)}
        <nav class="main-nav" aria-label="${escape(t.navigation)}">
          <a href="#shop" data-action="shop" ${!deals ? 'aria-current="true"' : ''}>${escape(t.shop)}</a>
          <a href="#products" data-action="deals" ${deals ? 'aria-current="true"' : ''}>${escape(t.deals)}</a>
          <button type="button" data-action="merchant">${escape(t.storeInfo.contact)}</button>
        </nav>
        <div class="shop-tools">
          <button type="button" class="icon-button search-trigger" data-action="search" aria-label="${escape(t.search)}" title="${escape(t.search)}">${icon('search')}</button>
          ${bagTrigger(t, count)}
        </div>
      </div>
    </header>
    <main class="shell main-content">
      <section id="shop" class="hero" aria-labelledby="hero-title">
        <div class="hero-art">${imageFor(look.hero.image, lang, 'hero')}</div>
        <div class="hero-copy">
          <span class="hero-label">${icon('bolt')}${escape(hero.label)}</span>
          <h1 id="hero-title">${hero.title.map((line) => `<span>${escape(line)}</span>`).join(' ')}</h1>
          <p>${escape(hero.description)}</p>
          <a class="primary hero-cta" href="#products" data-action="browse">${escape(hero.action)}${icon('arrowRight')}</a>
        </div>
        <div class="offer-stamp" aria-label="${escape(`${t.heroUpTo} ${maxDiscount}% ${t.heroOff}`)}">
          <span>${escape(t.heroUpTo)}</span><strong>${maxDiscount}%</strong><span>${escape(t.heroOff)}</span>
        </div>
      </section>
      <section id="products" class="catalog" tabindex="-1" aria-labelledby="catalog-title">
        <div class="catalog-top">
          <div>
            <h2 id="catalog-title">${escape(deals ? t.dealsHeading : t.catalog)}</h2>
            <p class="catalog-note">${escape(t.samplePrices)}</p>
          </div>
          <div id="filters" class="filters" role="group" aria-label="${escape(t.filterLabel)}">
            ${filtersView(t, lang, filter)}
          </div>
        </div>
        <div id="product-grid" class="product-grid">
          ${catalogView(visibleProducts, t, lang, money)}
        </div>
      </section>
    </main>
    <footer class="site-footer">
      <div class="shell footer-inner">${brand(look)}<button type="button" class="text-button" data-action="merchant">${escape(t.storeInfo.title)}</button></div>
    </footer>
    ${bagTrigger(t, count, true)}`;
}

function filtersView(t, lang, selected) {
  const filters = [['all', t.all], ...Object.entries(categories).map(([id, names]) => [id, names[lang]])];
  return filters.map(([id, label]) => `<button type="button" data-action="filter" data-value="${escape(id)}" aria-controls="product-grid" aria-pressed="${id === selected}">${escape(label)}</button>`).join('');
}

function priceView(product, t, money) {
  return `<div class="prices">
    <strong><span class="sr-only">${escape(t.salePrice)} </span>${escape(money(product.price))}</strong>
    <del><span class="sr-only">${escape(t.originalPrice)} </span>${escape(money(product.compareAt))}</del>
  </div>`;
}

export function catalogView(visibleProducts, t, lang, money) {
  if (!visibleProducts.length) return `<p class="empty">${escape(t.noProducts)}</p>`;
  return visibleProducts.map((product) => {
    const { name } = product[lang];
    return `<article class="product-card">
      <button type="button" class="product-open" data-action="product" data-value="${escape(product.id)}" aria-label="${escape(interpolate(t.view, { product: name }))}">
        <span class="product-photo">
          ${imageFor(product.image, lang)}
          <span class="discount">−${discount(product)}%</span>
        </span>
        <span class="product-label">
          <span class="product-category">${escape(categories[product.category][lang])}</span>
          <span class="product-name">${escape(name)}</span>
        </span>
      </button>
      <div class="product-bottom">
        ${priceView(product, t, money)}
        <button type="button" class="add-button" data-action="add" data-value="${escape(product.id)}" aria-label="${escape(interpolate(t.add, { product: name }))}" title="${escape(interpolate(t.add, { product: name }))}">${icon('plus')}</button>
      </div>
    </article>`;
  }).join('');
}

function dismiss(t) {
  return `<button type="button" class="icon-button panel-close" data-action="close" aria-label="${escape(t.close)}">${icon('close')}</button>`;
}

export function panelHeading(title, t, dismissible = true) {
  return `<div class="panel-heading"><h2 id="panel-title" tabindex="-1">${escape(title)}</h2>${dismissible ? dismiss(t) : ''}</div>`;
}

export function productView(product, t, lang, money) {
  const { name, description } = product[lang];
  const { credit } = images[product.image];
  return `<div class="panel-body product-detail">
    ${panelHeading(name, t)}
    <div class="detail-photo">${imageFor(product.image, lang, 'eager')}<span class="discount">−${discount(product)}%</span></div>
    <p>${escape(description)}</p>
    ${priceView(product, t, money)}
    <button type="button" class="primary full" data-action="add-detail" data-value="${escape(product.id)}">${icon('bag')}${escape(t.addDetails)}</button>
    ${credit ? `<p class="photo-credit">${escape(t.photoCredit)} <a href="${escape(credit.source)}" target="_blank" rel="noopener noreferrer">${escape(credit.author)}</a> · <a href="${escape(credit.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escape(credit.license)}</a></p>` : ''}
  </div>`;
}

function cartRow(product, quantity, t, lang, money) {
  const { name } = product[lang];
  const id = escape(product.id);
  return `<li class="cart-row">
    <span class="cart-photo">${imageFor(product.image, lang, 'eager')}</span>
    <div class="cart-item">
      <strong>${escape(name)}</strong>
      <span>${escape(money(product.price * quantity))}</span>
      <div class="cart-actions">
        <div class="quantity" role="group" aria-label="${escape(interpolate(t.quantity, { product: name }))}">
          <button type="button" class="icon-button" data-action="decrease" data-value="${id}" ${quantity < 2 ? 'disabled' : ''} aria-label="${escape(interpolate(t.decrease, { product: name }))}">${icon('minus')}</button>
          <span>${quantity}</span>
          <button type="button" class="icon-button" data-action="increase" data-value="${id}" aria-label="${escape(interpolate(t.increase, { product: name }))}">${icon('plus')}</button>
        </div>
        <button type="button" class="text-button remove" data-action="remove" data-value="${id}" aria-label="${escape(interpolate(t.remove, { product: name }))}">${escape(t.removeLabel)}</button>
      </div>
    </div>
  </li>`;
}

export function cartView(items, subtotal, t, lang, money) {
  const contents = items.length ? `
    <ul class="cart-list">${items.map(({ product, quantity }) => cartRow(product, quantity, t, lang, money)).join('')}</ul>
    <div class="cart-total"><span>${escape(t.subtotal)}</span><strong>${escape(money(subtotal))}</strong></div>
    <button type="button" class="primary full" data-action="checkout">${escape(t.checkout)}${icon('arrowRight')}</button>` : `
    <div class="empty-cart">${icon('bag')}<p>${escape(t.cartEmpty)}</p></div>
    <button type="button" class="primary full" data-action="close">${escape(t.keepShopping)}</button>`;
  return `<div class="panel-body">${panelHeading(t.cartTitle, t)}${contents}</div>`;
}

export function merchantView({ name, merchant }, t, money, returnToPayment) {
  const info = t.storeInfo;
  const shipping = Object.entries(checkout.shippingFees).map(([id, fee]) => {
    const option = t.checkoutFlow.shipping[id];
    return `<li><strong>${escape(option.name)} · ${escape(money(fee))}</strong><span>${escape(option.description)}</span></li>`;
  }).join('');
  return `<div class="panel-body">
    ${panelHeading(info.title, t)}
    <p class="merchant-note">${escape(info.fictional)}</p>
    <dl class="merchant-details">
      <div><dt>${escape(t.checkoutFlow.merchant)}</dt><dd>${escape(name)}<span>${escape(merchant.operator)}</span></dd></div>
      <div><dt>${escape(info.office)}</dt><dd>${escape(merchant.street)}<span>${escape(merchant.locality)}, ${escape(info.country)}</span></dd></div>
      <div><dt>${escape(info.support)}</dt><dd>${escape(merchant.email)}<span>${escape(info.hours)}</span></dd></div>
      <div><dt>${escape(t.checkoutFlow.shippingHeading)}</dt><dd><ul class="merchant-shipping">${shipping}</ul></dd></div>
      <div><dt>${escape(info.returns)}</dt><dd>${escape(info.returnsPolicy)}</dd></div>
    </dl>
    ${returnToPayment ? `<button type="button" class="text-button" data-action="close">${icon('arrowLeft')}${escape(info.back)}</button>` : ''}
  </div>`;
}

function warningSigns(t, evidence = {}) {
  const signIcons = { price: 'tag', urgency: 'clock', seller: 'shield' };
  return `<ul class="sign-list">${Object.entries(t.signs).map(([key, { title, text }]) => `<li>
    <span class="sign-icon">${icon(signIcons[key])}</span>
    <div><h3>${escape(title)}</h3><p>${escape(evidence[key] ?? text)}</p></div>
  </li>`).join('')}</ul>`;
}

export function revealView({ product, amount, look, method, merchantViewed }, t, lang, money) {
  const evidence = {
    price: interpolate(t.revealEvidence.price, {
      product: product[lang].name, price: money(product.price), original: money(product.compareAt), discount: discount(product),
    }),
    urgency: interpolate(t.revealEvidence.urgency, { promotion: look.hero[lang].label }),
    seller: merchantViewed ? interpolate(t.revealEvidence.sellerOpened, {
      operator: look.merchant.operator, email: look.merchant.email,
    }) : t.revealEvidence.sellerSkipped,
  };
  return `<div class="reveal-body">
    ${dismiss(t)}
    <div class="reveal-banner"><h2 class="reveal-title" id="panel-title" tabindex="-1">${escape(store.revealTitle)}</h2></div>
    <div class="reveal-copy">
      <p class="reveal-intro">${escape(interpolate(t.revealIntro, { site: store.siteName }))}</p>
      <p>${escape(interpolate(t.revealExplanation, {
        amount: money(amount), merchant: look.name, method: t.checkoutFlow.methods[method].name,
      }))}</p>
      <div class="reveal-ai">${icon('spark')}<p>${escape(t.aiLesson)}</p></div>
      <h3 class="sign-heading">${escape(t.revealHeading)}</h3>
      ${warningSigns(t, evidence)}
      <div class="reveal-actions">
        <button type="button" class="primary" data-action="close">${escape(t.returnToShop)}${icon('arrowRight')}</button>
        <button type="button" class="text-button" data-action="guide">${escape(t.learnMore)}</button>
      </div>
    </div>
  </div>`;
}

export function guideView(t) {
  return `<div class="panel-body guide-body">
    ${panelHeading(t.guideTitle, t)}
    <p>${escape(t.guideIntroduction)}</p>
    ${warningSigns(t)}
    <h3>${escape(t.recoveryTitle)}</h3>
    <p>${escape(t.recovery)}</p>
  </div>`;
}

export function searchView(t) {
  return `<div class="panel-body">
    ${panelHeading(t.search, t)}
    <label class="search-field">${icon('search')}
      <input id="product-search" type="search" placeholder="${escape(t.searchPlaceholder)}" aria-label="${escape(t.searchPlaceholder)}" autocomplete="off">
    </label>
    <div id="search-results"></div>
  </div>`;
}

export function searchResultsView(matches, t, lang, money) {
  if (!matches.length) return `<p class="empty" role="status">${escape(t.searchEmpty)}</p>`;
  return `<ul class="search-results">${matches.map((product) => `<li>
    <button type="button" data-action="product" data-value="${escape(product.id)}" aria-label="${escape(interpolate(t.view, { product: product[lang].name }))}">
      <span class="cart-photo">${imageFor(product.image, lang, 'eager')}</span>
      <span><strong>${escape(product[lang].name)}</strong><small>${escape(money(product.price))}</small></span>
      ${icon('arrowUpRight')}
    </button>
  </li>`).join('')}</ul>`;
}
