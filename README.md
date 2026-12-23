# O.G.Products

Static storefront for **O.G.Products**, a local Salt Lake City deals and inventory board.

Plain HTML, CSS, and JavaScript. No build step. The catalog lives in `inventory.json` and is loaded by `main.js`.

## Pages

| File | What it is |
|---|---|
| `index.html` | Home, hero, inventory, and pickup info |
| `shop.html` | Full catalog with search and filters |
| `about.html` | What the storefront is |
| `contact.html` | Email inquiry form |
| `404.html` | Page not found |
| `inventory.json` | Brand info and every item |
| `main.js` | Loads the catalog, filters, and reserve flow |
| `styles.css` | Site design |

## Add a new item tomorrow

1. Open `inventory.json`.
2. Copy one existing item object inside `"items"`.
3. Give it a unique `"id"` and update the title, price, `priceLabel`, status, category, condition, pickup, description, and links.
4. Save the file and commit. The site reads the new item automatically.

Use these status values so the badges and filters stay consistent:

- `Available`
- `Just Arrived`
- `Coming Soon`

If an item has no marketplace listing yet, leave `"links": {}`. Only the links you include are shown. Supported keys:

- `facebook`
- `ksl`
- `offerup`
- `ebay`

If the price is not set yet, use `"price": null` and a `priceLabel` such as `"Message for Price"` or `"Coming Soon"`.

## Add a photo

1. Put the image in the repo, for example `images/nespresso-creatista-pro.jpg`.
2. Add an `"image"` field on that item:

```json
"image": "images/nespresso-creatista-pro.jpg"
```

If `image` is missing or empty, the card shows a category-styled placeholder instead.

## Preview locally

From this folder:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Opening `index.html` as a file can block `inventory.json` from loading.

## Deploy

This site is static, so it can keep deploying from the repo root on Netlify or GitHub Pages. Publish directory: `.` / root. No build command is required.
