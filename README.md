# Fake Shop / Fałszywy sklep

[Live demo / Wersja online](https://strzelcu.github.io/fake-shop/)

Fake Shop is a bilingual shopping-scam simulator. The storefront design, product images and copy were generated with AI in a few minutes. Add a product to your bag, choose a delivery option with the sample profile, and review your order. Then approve a demo card, mobile code or bank transfer payment to see **Scammed** and learn the warning signs. Checkout uses built-in test details and runs entirely in the browser.

Fake Shop to dwujęzyczna symulacja oszustwa zakupowego. Wygląd sklepu, zdjęcia produktów i teksty powstały z pomocą AI w kilka minut. Dodaj produkt do koszyka, wybierz dostawę, korzystając z przykładowego profilu, i sprawdź zamówienie. Zatwierdź płatność testową kartą, kodem mobilnym lub przelewem, aby zobaczyć ekran **Scammed** i poznać sygnały ostrzegawcze. Zamówienie korzysta z gotowych danych testowych i przebiega w całości w przeglądarce.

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
| `config/storefronts.yaml` | Ten shop names, hero images, bilingual hero text and featured product order / Nazwy dziesięciu sklepów, zdjęcia główne, teksty w obu językach i kolejność wyróżnionych produktów |
| `config/products.yaml` | Product names, categories, descriptions, prices and image IDs / Nazwy produktów, kategorie, opisy, ceny i identyfikatory zdjęć |
| `config/images.yaml` | Image paths and alt text in both languages / Ścieżki obrazów i opisy alternatywne w obu językach |
| `config/content.en.yaml`, `config/content.pl.yaml` | Navigation, cart, checkout and scam lesson text / Teksty nawigacji, koszyka, zamówienia i poradnika |
| `config/checkout.yaml` | Sample delivery profile and delivery fees / Przykładowy profil dostawy i koszty dostawy |
| `config/store.yaml` | Default storefront and language, currency and reveal title / Domyślny sklep i język, waluta oraz tytuł ekranu oszustwa |

Place new images in `public/images/` and reference their IDs from the catalog or storefront YAML. Rebuild after editing the files. Prices are illustrative and use PLN in both languages. The starter photos and product brands are fictional.

Dodaj zdjęcia do `public/images/` i użyj ich identyfikatorów w plikach YAML produktów lub sklepów. Po zmianach uruchom ponownie `npm run build`. Przykładowe ceny są podane w PLN w obu wersjach językowych. Zdjęcia i marki produktów przygotowano na potrzeby symulacji.

The included looks are Drop District, Pixel Supply, Sole Rush, Studio Still, Volt Audio, Petal & Co., Arcade Relay, Summit Goods, Sunday Home and Good Finds. Use `?look=arcade&lang=pl` to link directly to the Polish Arcade Relay storefront.
