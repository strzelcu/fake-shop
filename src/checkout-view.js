import { checkout } from './config.js';
import { icon } from './icons.js';
import { normalizePracticeValue, practiceFields, validPracticeValue } from './practice-fields.js';
import { escape, interpolate, panelHeading } from './views.js';

export const checkoutSteps = ['delivery', 'payment', 'review', 'authorize'];
const methodIcons = { card: 'card', mobile: 'phone', transfer: 'bank' };

export function checkoutAmounts(subtotal, shipping) {
  const fee = checkout.shippingFees[shipping] ?? null;
  const total = (Math.round(subtotal * 100) + Math.round((fee ?? 0) * 100)) / 100;
  return { subtotal, fee, total };
}

export function checkoutPractice(draft, lang) {
  const { sampleProfile, samplePayments } = checkout;
  if (draft.step === 'delivery') {
    const { name, street, city } = sampleProfile[lang];
    return {
      examples: { name, street, postalCode: sampleProfile.postalCode, city, email: sampleProfile.email },
      entries: draft.addressEntries,
    };
  }
  if (draft.step !== 'authorize') return null;
  const payment = samplePayments[draft.method];
  return {
    examples: draft.method === 'card' ? { holder: sampleProfile[lang].name, ...payment } : payment,
    entries: draft.paymentEntries,
  };
}

export function canContinueCheckout(draft, lang) {
  const practice = checkoutPractice(draft, lang);
  const complete = practice && Object.keys(practice.examples).every((field) => validPracticeValue(field, practice.entries[field]));
  switch (draft.step) {
    case 'delivery': return complete && Boolean(draft.shipping);
    case 'payment': return Boolean(draft.method);
    case 'review': return true;
    case 'authorize': return complete;
    default: return false;
  }
}

function progressView(step, copy) {
  const current = checkoutSteps.indexOf(step);
  return `<ol class="checkout-steps" aria-label="${escape(copy.progress)}">${checkoutSteps.map((id, index) => {
    const complete = index < current;
    return `<li ${index === current ? 'aria-current="step"' : ''} class="${complete ? 'step-done' : ''}">
      <span class="step-number" aria-hidden="true">${complete ? icon('check') : index + 1}</span>
      <span>${escape(copy.steps[id])}</span>
    </li>`;
  }).join('')}</ol>`;
}

function profileView({ name, street, postalCode, city, email }) {
  const formattedCode = postalCode.trim().replace(/^(\d{2})[- ]?(\d{3})$/, '$1-$2');
  return `<div class="checkout-address">
    <strong>${escape(name.trim())}</strong>
    <span>${escape(street.trim())} · ${escape(formattedCode)} ${escape(city.trim())}</span>
    <span>${escape(email.trim())}</span>
  </div>`;
}

function practiceView({ examples, entries }, copy, hint) {
  return `<p class="practice-hint">${escape(hint)}</p>
    <div class="practice-fields">${Object.entries(examples).map(([field, example]) => {
      const id = `practice-${escape(field)}`;
      const { prefix, maxLength, inputMode = 'text' } = practiceFields[field];
      const value = entries[field] ?? '';
      const hintValue = normalizePracticeValue(field, example);
      return `<div class="practice-field" data-field="${escape(field)}">
        <label for="${id}">${escape(copy.fields[field])}</label>
        <small id="${id}-example" class="practice-example">${escape(copy.sample)} <b>${escape(hintValue)}</b></small>
        <div class="practice-control">
          ${prefix ? `<span class="practice-prefix" id="${id}-prefix">${escape(prefix)}</span>` : ''}
          <input id="${id}" data-practice-field="${escape(field)}" data-complete="${validPracticeValue(field, value)}" type="text" inputmode="${inputMode}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="${maxLength}" aria-required="true" aria-describedby="${prefix ? `${id}-prefix ` : ''}${id}-example ${id}-error" value="${escape(value)}">
        </div>
        <small id="${id}-error" class="practice-error" role="status"></small>
      </div>`;
    }).join('')}</div>`;
}

function choicesView({ name, legend, choices, selected, prices = {}, showLegend = true }) {
  return `<fieldset class="checkout-options" aria-describedby="checkout-${name}-error">
    <legend${showLegend ? '' : ' class="sr-only"'}>${escape(legend)}</legend>
    ${Object.entries(choices).map(([id, choice]) => `<label class="checkout-choice">
      <input type="radio" name="${name}" value="${escape(id)}" ${selected === id ? 'checked' : ''}>
      ${methodIcons[id] ? icon(methodIcons[id], 'checkout-method-icon') : ''}
      <span class="choice-description"><strong>${escape(choice.name)}</strong><small>${escape(choice.description)}</small></span>
      ${prices[id] ? `<strong class="choice-price">${escape(prices[id])}</strong>` : ''}
    </label>`).join('')}
    <small id="checkout-${name}-error" class="checkout-choice-error practice-error" role="status"></small>
  </fieldset>`;
}

function deliveryView(draft, copy, lang, money) {
  const prices = Object.fromEntries(Object.entries(checkout.shippingFees).map(([id, fee]) => [id, money(fee)]));
  return `<section class="checkout-profile" aria-labelledby="checkout-profile-title">
    <h3 id="checkout-profile-title">${escape(copy.profileHeading)}</h3>
    ${practiceView(checkoutPractice(draft, lang), copy.practice, copy.practice.addressHint)}
  </section>
  ${choicesView({ name: 'shipping', legend: copy.shippingHeading, choices: copy.shipping, selected: draft.shipping, prices })}`;
}

function paymentView(draft, copy) {
  return choicesView({ name: 'method', legend: copy.titles.payment, choices: copy.methods, selected: draft.method, showLegend: false });
}

function reviewView(draft, copy) {
  const shipping = copy.shipping[draft.shipping];
  const method = copy.methods[draft.method];
  return `<div class="checkout-review">
    <section><h3>${escape(copy.profileHeading)}</h3>${profileView(draft.addressEntries)}</section>
    <section><h3>${escape(copy.shippingHeading)}</h3><strong>${escape(shipping.name)}</strong><p>${escape(shipping.description)}</p></section>
    <section><h3>${escape(copy.steps.payment)}</h3><strong>${escape(method.name)}</strong></section>
  </div>`;
}

function orderSummary(items, amounts, t, lang, money) {
  const copy = t.checkoutFlow;
  const shipping = amounts.fee === null ? copy.shippingPending : money(amounts.fee);
  return `<aside class="checkout-summary" aria-labelledby="checkout-summary-title">
    <h3 id="checkout-summary-title">${escape(copy.orderSummary)}</h3>
    <ul class="checkout-items">${items.map(({ product, quantity }) => `<li>
      <span>${quantity} × ${escape(product[lang].name)}</span><strong>${escape(money(product.price * quantity))}</strong>
    </li>`).join('')}</ul>
    <dl class="checkout-math">
      <div><dt>${escape(t.subtotal)}</dt><dd>${escape(money(amounts.subtotal))}</dd></div>
      <div><dt>${escape(copy.shippingFee)}</dt><dd>${escape(shipping)}</dd></div>
      ${amounts.fee === null ? '' : `<div class="checkout-total"><dt>${escape(copy.total)}</dt><dd>${escape(money(amounts.total))}</dd></div>`}
    </dl>
  </aside>`;
}

function paymentProvider(draft, shopName, amount, t, lang) {
  const copy = t.checkoutFlow;
  const processing = draft.step === 'processing';
  const method = copy.methods[draft.method];
  return `<div class="checkout-shell payment-provider">
    <div class="checkout-scroll">
      <span class="checkout-tag">${icon('shield')}${escape(copy.provider)}</span>
      ${panelHeading(copy.titles[draft.step], t, !processing)}
      <dl class="provider-transaction">
        <div><dt>${escape(copy.merchant)}</dt><dd>${processing ? escape(shopName) : `<button type="button" class="provider-merchant" data-action="merchant">${escape(shopName)}</button>`}</dd></div>
        <div><dt>${escape(copy.total)}</dt><dd>${escape(amount)}</dd></div>
      </dl>
      ${processing ? `<div class="payment-processing" role="status"><span class="payment-spinner" aria-hidden="true"></span><p>${escape(copy.processing)}</p></div>` : `
        <p class="provider-note">${escape(copy.authorizationHint)}</p>
        <section class="provider-instrument" aria-labelledby="instrument-title">
          <div class="instrument-heading">
            <span class="instrument-icon">${icon(methodIcons[draft.method])}</span>
            <h3 id="instrument-title">${escape(method.name)}</h3>
          </div>
          ${practiceView(checkoutPractice(draft, lang), copy.practice, copy.practice.paymentHint)}
        </section>`}
    </div>
    ${processing ? '' : `<div class="checkout-actions">
      <button type="button" class="primary" data-action="checkout-approve">${escape(copy.approve)}${icon('arrowRight')}</button>
      <button type="button" class="text-button" data-action="checkout-back">${icon('arrowLeft')}${escape(copy.cancel)}</button>
    </div>`}
  </div>`;
}

export function checkoutView({ draft, items, subtotal, shopName, t, lang, money }) {
  const copy = t.checkoutFlow;
  const amounts = checkoutAmounts(subtotal, draft.shipping);
  if (draft.step === 'authorize' || draft.step === 'processing') return paymentProvider(draft, shopName, money(amounts.total), t, lang);

  const stages = {
    delivery: { body: () => deliveryView(draft, copy, lang, money), next: copy.continueToPayment, back: copy.backToBag },
    payment: { body: () => paymentView(draft, copy), next: copy.continueToReview, back: copy.back },
    review: { body: () => reviewView(draft, copy), next: interpolate(copy.payAmount, { amount: money(amounts.total) }), back: copy.back },
  };
  const stage = stages[draft.step];
  return `<div class="checkout-shell checkout-body">
    <div class="checkout-scroll">
      <span class="checkout-tag">${icon('bag')}${escape(copy.orderLabel)}</span>
      ${panelHeading(copy.titles[draft.step], t)}
      ${progressView(draft.step, copy)}
      <div class="checkout-layout">
        <div class="checkout-main">${stage.body()}</div>
        ${orderSummary(items, amounts, t, lang, money)}
      </div>
    </div>
    <div class="checkout-actions">
      <button type="button" class="primary" data-action="checkout-next">${escape(stage.next)}${icon('arrowRight')}</button>
      <button type="button" class="text-button" data-action="checkout-back">${icon('arrowLeft')}${escape(stage.back)}</button>
    </div>
  </div>`;
}
