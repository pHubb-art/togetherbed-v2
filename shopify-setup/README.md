# together bed on Shopify: setup

Versions: 2.1 was the first Shopify build, 2.2 the Fable pass (clips moved into the theme, store prices on PureCare pages, cart failure handling). The number lives in `v2/shopify/config/settings_schema.json`.

The Shopify theme in `../shopify-theme/` is built from the concept site in `../v2/`. The concept site stays the source: change a page there, then rebuild the theme.

```
cd v2
npm install
npm run build      # the concept pages
npm run shopify    # products.csv + the theme
npm run shopify:preview   # look at the theme locally: http://localhost:9292/
```

The preview is a stand-in, not Shopify. It renders the Liquid with liquidjs, imitates the cart API, and is good for checking pages, links and the bed-to-cart flow. A development store is still needed before launch.

## What is in the theme

| Shopify piece | Comes from |
| --- | --- |
| `templates/index.json`, `page.*.json`, `cart.json` | One section per concept page (`sections/tb-page-*.liquid`) |
| `templates/product.json` | `sections/tb-product.liquid` picks the concept page by product handle; any other product gets `snippets/tb-product-plain.liquid` |
| `templates/collection.json` | Same, by collection handle; others get `snippets/tb-collection-plain.liquid` |
| Header, footer | The concept site's header and footer |
| `assets/tb-*.js` | The concept site's scripts, bundled by esbuild; `js/shared/paths.js` and `cart-store.js` swapped for `v2/shopify/js/` versions |
| `assets/tb-*.css`, font, `tb-data-*.json` | Copied from the concept site |

Bed prices on the bed pages come from the store's variants (`snippets/tb-bed-price.liquid`), so Shopify admin is the source of price once imported.

## Store setup, in order

1. **Pages.** Create these pages in Online Store > Pages, each with the template of the same name: `sleep-fit`, `customize`, `your-bed`, `presets`, `compare`, `inside`, `stores`, `how-to-build`, `about`, `help`, `help-delivery`, `help-faq`, `help-trial`, `help-warranty`. The handles must match `v2/shopify/js/routes.js`.
2. **Products.** Import `products.csv` (Products > Import). It holds the three beds, the hidden "Comfort foam" product and the twelve PureCare products. SKUs matter: the cart finds bed and foam variants by SKU (`TB-<bed>-<size>`, `TB-FOAM-<foam>-<size>`).
3. **Hide Comfort foam** from search and collections: Search & Discovery or the `seo.hidden` metafield set to 1. It is only ever added by the fitting.
4. **Collections.** Create `sheets`, `pillows`, `protectors` and `beds` (automated by product type or tag).
5. **Files.** Upload every picture listed in `files-manifest.txt` to Content > Files, under the flattened name on the left. `node tools/build-shopify-theme.mjs --files-out <folder>` copies them, already renamed, into one folder for upload. About 500 pictures.
   **Clips and 3D models are not in Files.** Shopify gives an uploaded video its own hashed address, so a clip can't be found there by name. The build copies the 52 clips and models into the theme as `assets/tb-media-*` (about 58 MB; they are not kept in git, so run the build before uploading the theme). To serve one from elsewhere, list its address in `shopify-setup/media-urls.json` as `{ "tb-media-<name>.mp4": "https://..." }` and rebuild. Not yet tried on a real store: whether Shopify accepts a theme this large. If it does not, the media-urls file is the way out.
6. **Theme.** Upload `shopify-theme/` as a theme (zip it, or `shopify theme push --path shopify-theme`).
7. **Redirects** from the old site's addresses go in Online Store > Navigation > URL redirects at launch.

## How a bed reaches the cart

The fitting (Sleep Fit, Customize your own, Enter your pattern) ends with a nine-character pattern. "Add to cart" sends Shopify:

- the bed's variant for its model and size, with the line property `Pattern` (shown to the customer) and `_pattern_version` (hidden)
- one "Comfort foam" item per comfort block in memory foam or natural latex foam, with `_for_pattern` (hidden)

The cart page shows them as one bed line and removes them together. `v2/tests/shopify.test.mjs` checks on 400 random beds that the Shopify lines add up to exactly the site's price. Nothing about the sleeper is sent: only the pattern, which describes a bed.

Still to do before launch: a check before payment that the foam lines match the pattern (a cart validation function, or a Shopify Flow rule that holds mismatched orders); team-editable content in metaobjects instead of generated sections; real product photos on the Shopify products.
