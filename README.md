# Fake Shop / Fałszywy sklep

[Live demo / Wersja online](https://strzelcu.github.io/fake-shop/)

Fake Shop is a bilingual shopping-scam simulator. The browser assigns one fictional storefront at the start of the session. Use **Shop look** to try any of the ten designs. Your choice is saved for the session. During checkout, enter fictional delivery and payment details. The examples show the expected format. After payment approval, **Scammed** explains the warning signs in the chosen storefront and shows that the first version of the shop was generated with AI in a few minutes. Card and code fields use fixed training prefixes, and the exercise runs entirely in the browser.

Fake Shop to dwujęzyczna symulacja oszustwa zakupowego. Przeglądarka wybiera jeden wygląd fikcyjnego sklepu na początku sesji. Pole **Wygląd sklepu** pozwala przełączyć się między dziesięcioma wersjami, a wybór zapisuje się w sesji. Podczas zakupów uczestnik podaje wymyślone dane dostawy i płatności, a przykłady pokazują wymagany format. Po zatwierdzeniu płatności ekran **Scammed** omawia sygnały ostrzegawcze z odwiedzonego sklepu i ujawnia, że pierwsza wersja sklepu powstała z pomocą AI w kilka minut. Karta i kody mają stałe prefiksy ćwiczebne, a całość działa w przeglądarce.

## Run locally / Uruchomienie lokalne

Requires Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Run `npm run check` to validate the YAML. `npm run build` validates it and writes a static site to `dist/`. `npm run preview` serves that build locally. Any static web server can serve `dist/`, including from a subdirectory.

`npm run check` sprawdza konfigurację YAML. `npm run build` generuje statyczną stronę w katalogu `dist/`, a `npm run preview` uruchamia lokalny podgląd wersji produkcyjnej.

## GitHub Pages

Each push to `main` builds and deploys `dist/` to `/fake-shop/` through GitHub Actions. Po każdej zmianie na gałęzi `main` GitHub Actions buduje i publikuje stronę pod adresem `/fake-shop/`.

## Configure the shop / Konfiguracja sklepu

| File / Plik | What to edit / Co można zmienić |
| --- | --- |
| `config/storefronts.yaml` | Ten shop names, fictional merchant profiles, hero images, bilingual hero text and featured product order / Nazwy dziesięciu sklepów, fikcyjne dane sprzedawców, ilustracje główne, teksty w obu językach i kolejność wyróżnionych produktów |
| `config/products.yaml` | Product names, categories, descriptions, prices and image IDs / Nazwy produktów, kategorie, opisy, ceny i identyfikatory zdjęć |
| `config/images.yaml` | Image paths, alt text in both languages, photo sources and licences / Ścieżki obrazów, opisy alternatywne w obu językach, źródła i licencje zdjęć |
| `config/content.en.yaml`, `config/content.pl.yaml` | Navigation, cart, checkout and scam lesson text / Teksty nawigacji, koszyka, zamówienia i poradnika |
| `config/checkout.yaml` | Fictional address and payment examples, delivery fees / Fikcyjne dane adresowe i płatnicze oraz koszty dostawy |
| `config/store.yaml` | Fallback storefront and language, currency and reveal title / Zapasowy wygląd sklepu, domyślny język, waluta oraz tytuł ekranu oszustwa |

Place new images in `public/images/` and reference their IDs from the catalog or storefront YAML. Rebuild after editing the files. The catalog features real product models with simulated PLN prices and licensed photos from Wikimedia Commons. The local WebP versions are resized and reframed under the licence listed for each photo in `config/images.yaml` and the product detail. Storefront banners use generated illustrations.

Dodaj zdjęcia do `public/images/` i użyj ich identyfikatorów w plikach YAML produktów lub sklepów. Po zmianach uruchom ponownie `npm run build`. Katalog prezentuje prawdziwe modele produktów ze zdjęciami na otwartych licencjach z Wikimedia Commons i z przykładowymi cenami w PLN. Kadrowane wersje WebP podlegają licencjom podanym w `config/images.yaml` i na kartach produktów. Banery sklepów używają ilustracji generowanych przez AI.

The included looks are Drop District, Pixel Supply, Sole Rush, Studio Still, Volt Audio, Petal & Co., Arcade Relay, Summit Goods, Sunday Home and Good Finds. Use `?look=arcade&lang=pl` to start a new session in the Polish Arcade Relay storefront. A saved storefront takes precedence during an existing session.
