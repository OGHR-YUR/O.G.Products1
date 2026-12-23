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
3. Give it a unique `"id"` and update the title, price, `priceLabel`, `retailPrice`, status, category, condition, pickup, description, links, `stripePaymentLink`, `shippingAvailable`, and `fedexShippingPrice`.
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

## Add a verified retail price

Every item includes `retailPrice`. Use a verified MSRP or regular retail price, or `null` if it is not verified yet. Do not invent retail prices.

When both `retailPrice` and `price` are numbers and `retailPrice` is greater than `price`, the card shows the retail price struck through, **Our Price**, and a savings pill such as `Save $249.99 (29% off)`. If `retailPrice` is less than or equal to `price`, the card shows the retail reference without a savings pill.

```json
"price": 600,
"priceLabel": "$600",
"retailPrice": 899
```

## Set pickup or FedEx shipping

Every item includes:

```json
"shippingAvailable": false,
"fedexShippingPrice": null
```

- `shippingAvailable: true` shows `Local Pickup (SLC) · FedEx Ground available — buyer pays FedEx shipping`.
- If `fedexShippingPrice` is a number, the card also shows `+ $XX FedEx shipping`.
- `shippingAvailable: false` shows `Local Pickup Only — Salt Lake Valley`. Use this for oversized items such as the acrylic tub and 60x40 mirror.

Leave `fedexShippingPrice` as `null` until a real FedEx rate is known. Local pickup is free in the Salt Lake Valley. For shipped items, the buyer pays FedEx shipping rates, added at Stripe checkout or quoted by ZIP code.

## Add a Stripe Payment Link

Every item includes `stripePaymentLink`. Paste the live Stripe Payment Link URL into that field when checkout is ready:

```json
"stripePaymentLink": "https://buy.stripe.com/your-payment-link"
```

When the field has a URL, the item card shows a **Buy Now** button that opens Stripe checkout in a new tab. Leave the field empty to hide Buy Now and keep **Reserve / Ask About Item** as the primary button. Do not invent placeholder checkout URLs.

Stripe checkout collects the buyer’s name, email, phone number, and shipping address for order and delivery updates.

## Reserve / Ask About Item

The on-site reservation form requires the buyer’s full name, email, and phone number. If they choose Local Pickup, it also requires a pickup preference. If the item is shippable and they choose FedEx Shipping, it requires a shipping address. The form then opens an email to `ogproductions385@gmail.com` with the item, price, and buyer details filled in.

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
