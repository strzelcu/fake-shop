import { existsSync, readFileSync } from 'node:fs';
import { JSON_SCHEMA, load } from 'js-yaml';

const languages = ['en', 'pl'];
const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const yaml = (file) => load(read(`config/${file}.yaml`), { schema: JSON_SCHEMA });
const slug = /^[a-z][a-z0-9-]*$/;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function text(value, field) {
  check(typeof value === 'string' && value.trim(), `${field} needs text`);
}

function uniqueById(items, file) {
  check(Array.isArray(items) && items.length > 0, `${file} needs at least one entry`);
  const ids = new Set();
  for (const { id } of items) {
    check(typeof id === 'string' && slug.test(id), `${file} has an invalid ID: ${id}`);
    check(!ids.has(id), `${file} repeats ID: ${id}`);
    ids.add(id);
  }
  return ids;
}

function translationFields(value, prefix = '') {
  return Object.entries(value).flatMap(([key, child]) => {
    const field = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) return translationFields(child, field);
    text(child, field);
    return [field];
  }).sort();
}

try {
  const store = yaml('store');
  const looks = yaml('storefronts');
  const { products, categories } = yaml('products');
  const images = yaml('images');
  const { sampleProfile, samplePayments, shippingFees } = yaml('checkout');
  const translations = languages.map((language) => yaml(`content.${language}`));
  const lookIds = uniqueById(looks, 'storefronts.yaml');
  const productIds = uniqueById(products, 'products.yaml');
  const styles = ['src/styles.css', 'src/looks.css'].map(read).join('\n');

  check(lookIds.has(store.defaultLook), 'store.yaml must select an existing defaultLook');
  check(languages.includes(store.defaultLanguage), 'store.yaml defaultLanguage must be en or pl');
  check(/^[A-Z]{3}$/.test(store.currency), 'store.yaml currency must be a three-letter ISO currency code');
  text(store.siteName, 'store.siteName');
  text(store.revealTitle, 'store.revealTitle');

  text(sampleProfile.email, 'checkout.sampleProfile.email');
  text(sampleProfile.postalCode, 'checkout.sampleProfile.postalCode');
  for (const lang of languages) {
    for (const field of ['name', 'street', 'city']) text(sampleProfile[lang]?.[field], `checkout.sampleProfile.${lang}.${field}`);
  }
  const shipping = Object.entries(shippingFees);
  check(shipping.length > 0, 'checkout.yaml needs at least one delivery method');
  for (const [id, fee] of shipping) {
    check(slug.test(id) && Number.isFinite(fee) && fee >= 0, `Invalid delivery fee for ${id}`);
  }
  check(typeof samplePayments.card.number === 'string' && /^0000\d{12}$/.test(samplePayments.card.number), 'The practice card number must have 16 digits starting with 0000');
  check(typeof samplePayments.card.expiration === 'string' && /^00\d{2}$/.test(samplePayments.card.expiration), 'The practice expiration must start with the fictional month 00');
  check(samplePayments.card.verification === '000', 'The practice card code must be the string 000');
  check(typeof samplePayments.mobile.mobileCode === 'string' && /^\d{6}$/.test(samplePayments.mobile.mobileCode), 'The practice wallet code must be a six-digit string');
  text(samplePayments.transfer.transferReference, 'checkout.samplePayments.transfer.transferReference');

  for (const [id, image] of Object.entries(images)) {
    check(/^images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|avif|png|jpe?g)$/i.test(image.src), `${id} must use a local path in public/images`);
    check(existsSync(new URL(`public/${image.src}`, root)), `${id} references a missing image: ${image.src}`);
    for (const lang of languages) text(image[lang], `images.${id}.${lang}`);
  }

  for (const [id, category] of Object.entries(categories)) {
    check(slug.test(id) && id !== 'all', `Invalid category ID: ${id}`);
    for (const lang of languages) text(category[lang], `categories.${id}.${lang}`);
  }
  for (const product of products) {
    const { id, price, compareAt, category, image } = product;
    check(Object.hasOwn(categories, category), `${id} references an unknown category`);
    check(Object.hasOwn(images, image), `${id} references an unknown image`);
    check(Number.isFinite(price) && price > 0 && Number.isFinite(compareAt) && compareAt > price, `${id} needs positive prices with compareAt above price`);
    for (const lang of languages) {
      text(product[lang]?.name, `${id}.${lang}.name`);
      text(product[lang]?.description, `${id}.${lang}.description`);
    }
  }

  for (const { id, name, wordmark, layout, mark, featured, hero } of looks) {
    text(name, `${id}.name`);
    text(wordmark, `${id}.wordmark`);
    text(mark, `${id}.mark`);
    check(slug.test(layout) && styles.includes(`[data-look='${layout}']`), `${id} references an unknown layout`);
    check(Array.isArray(featured) && featured.length > 0 && new Set(featured).size === featured.length && featured.every((product) => productIds.has(product)), `${id} needs a list of distinct existing featured products`);
    check(Object.hasOwn(images, hero?.image), `${id} references an unknown hero image`);
    for (const lang of languages) {
      const copy = hero[lang];
      for (const key of ['label', 'description', 'action']) text(copy?.[key], `${id}.hero.${lang}.${key}`);
      check(Array.isArray(copy?.title) && copy.title.length > 0, `${id}.hero.${lang}.title needs at least one line`);
      copy.title.forEach((line) => text(line, `${id}.hero.${lang}.title`));
    }
  }

  const [english, polish] = translations.map((translation, index) => {
    new Intl.NumberFormat(translation.locale, { style: 'currency', currency: store.currency });
    const delivery = translation.checkoutFlow.shipping;
    check(Object.keys(delivery).length === shipping.length && shipping.every(([id]) => Object.hasOwn(delivery, id)), `checkoutFlow.shipping in content.${languages[index]}.yaml must match the delivery methods in checkout.yaml`);
    return translationFields(translation);
  });
  check(english.join('\n') === polish.join('\n'), 'English and Polish must define the same interface text fields');
  console.log(`Validated ${looks.length} storefronts, ${products.length} products, and ${Object.keys(images).length} images in English and Polish.`);
} catch (error) {
  console.error(`Invalid shop configuration: ${error.message}`);
  process.exitCode = 1;
}
