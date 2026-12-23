# Gonzalez Feed website and e-commerce build

The Shopify storefront for Gonzalez Feed in Jurupa Valley, CA.

## What is here

- `theme/`: the Shopify theme files written or changed for this site: home, catalog, product, wholesale, delivery, standing orders, hay calculator, header and footer, search details and settings.
- `images/`: the logo and photos sized for the site. The theme finds them by file name in Shopify under Content > Files, so do not rename them.

## What is not here

- The rest of the base Shopify theme. These files sit on top of it and will not run alone. Once the store is saved to a Shopify account, `shopify theme pull` downloads the complete theme.
- `assets/styles.min.css`, which Shopify builds by itself.
- Products, pages, menus and articles, which live in the store.
- Original videos and full-size photos.

## Status

- Prices are not set. A product at $0 shows a price request form; saving a price turns on add to cart.
- The Spanish toggle is unfinished. `theme/assets/gf-spanish.js` (translations) and `theme/assets/s-language.js` (switcher) are written but not connected to the pages yet.

Design notes are in `theme/DESIGN.md`.
