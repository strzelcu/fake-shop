import { JSON_SCHEMA, load } from 'js-yaml';
import storeSource from '../config/store.yaml?raw';
import catalogSource from '../config/products.yaml?raw';
import imagesSource from '../config/images.yaml?raw';
import looksSource from '../config/storefronts.yaml?raw';
import checkoutSource from '../config/checkout.yaml?raw';
import englishSource from '../config/content.en.yaml?raw';
import polishSource from '../config/content.pl.yaml?raw';

const parse = (source) => load(source, { schema: JSON_SCHEMA });

export const store = parse(storeSource);
export const { categories, products } = parse(catalogSource);
export const images = parse(imagesSource);
export const looks = parse(looksSource);
export const checkout = parse(checkoutSource);
export const content = { en: parse(englishSource), pl: parse(polishSource) };
export const productById = new Map(products.map((product) => [product.id, product]));
