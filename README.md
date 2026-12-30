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
3. Give it a unique `"id"` and update the title, price, `priceLabel`, `previousPrice`, `retailPrice`, status, category, condition, pickup, description, links, `stripePaymentLink`, `stripeProcessingFee`, `shippingAvailable`, `fedexShippingPrice`, `weightLbs`, and `dimensionsIn`.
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

To mark a price drop, set `previousPrice` above the current `price`. The card and gallery then show a **Price Reduced · Was $X** pill next to the new price.

Every card also shows a labeled **Condition** row from the item’s `condition` field, so quality is visible at a glance.

```json
"previousPrice": 600,
"price": 590,
"priceLabel": "$590",
"retailPrice": 849.99
```

## Set pickup or FedEx shipping

Every item includes:

```json
"shippingAvailable": true,
"fedexShippingPrice": 28.99,
"weightLbs": 14.7,
"dimensionsIn": "19x16x11"
```

- `weightLbs` is the packed weight in pounds. `dimensionsIn` is the box size in inches, written as `LxWxH`.
- Set `fedexShippingPrice` from that item’s own FedEx Ground quote. Do not reuse one flat rate for every item.
- `shippingAvailable: true` with a price shows `+ $28.99 FedEx Ground · Free Local Pickup`.
- `shippingAvailable: false` shows `Local Pickup Only — Salt Lake Valley`. Use this for items 70 lbs and over and for oversized items such as the acrylic tub, 60x40 mirror, and 65-inch bed cover.

Leave `fedexShippingPrice`, `weightLbs`, or `dimensionsIn` as `null` until they are known. Local pickup is free in the Salt Lake Valley.

Standard FedEx shipping is available on eligible items under 70 lbs (buyer pays the item's FedEx Ground rate). Items 70 lbs and over are local in-person pickup in the Salt Lake Valley by default; custom shipping can be arranged by request if the buyer covers the full carrier shipping quote.

On local-pickup-only Checkout and Reserve, Free Local Pickup stays the default, and the listing shows: `Local pickup by default (70 lbs+ / oversized). Need shipping? Contact us for a custom buyer-paid carrier quote.`

## Add a Stripe Payment Link

Every item includes `stripePaymentLink` and `stripeProcessingFee`. Keep `price` and `priceLabel` at the regular listed price. Put the fee-inclusive Stripe Payment Link in `stripePaymentLink`, and put that item’s online processing fee in `stripeProcessingFee`:

```json
"previousPrice": 600,
"price": 590,
"priceLabel": "$590",
"stripeProcessingFee": 17.93,
"stripePaymentLink": "https://buy.stripe.com/your-payment-link"
```

When an item has a listed price, the card shows **Buy / Checkout**. That opens a live order breakdown and payment-method selector:

- **Card / Apple Pay (Stripe)** adds the `Online Checkout Processing Fee (2.9% + $0.30)` and continues to `stripePaymentLink`. Apple Pay and cards are supported automatically by Stripe Checkout.
- **Cash at Pickup ($0 fee)** is for local Salt Lake Valley pickup and opens the reservation form with payment method Cash at Pickup.
- **Venmo ($0 card fee)** and **Zelle ($0 fee)** have no card processing fee.

Leave `stripePaymentLink` empty to hide the Stripe checkout button. Do not invent placeholder checkout URLs.

The breakdown always shows Item Price, Shipping, Online Processing Fee, Taxes (`$0.00`), and Estimated Total. Shipping is `$0.00` for free local pickup, or that item’s FedEx Ground rate when FedEx is selected.

In `brand`, leave these blank until the real handles are ready. Do not invent a Venmo handle or Zelle contact:

```json
"venmoHandle": "",
"zelleContact": ""
```

If `venmoHandle` is set, checkout shows a Venmo pay link for the estimated total. If `zelleContact` is set, checkout shows that contact and the exact total. When either field is blank, the buyer reserves the item and O.G.Products sends the payment details.

Stripe checkout collects the buyer’s name, email, phone number, and shipping address for order and delivery updates.

## Reserve / Ask About Item

The on-site reservation form requires the buyer’s full name, email, and phone number, and records the selected payment method. If they choose Local Pickup, it also requires a pickup preference. If the item is shippable and they choose FedEx Shipping, it requires a shipping address. The form then opens an email to `ogproductions385@gmail.com` with the item, price, payment method, and buyer details filled in.

## Add a photo

1. Save a local JPEG in `assets/products/`, named after the item id, for example `assets/products/nespresso-creatista-pro.jpg`.
2. Point the item at that local file. Do not hotlink an outside image URL.
3. For extra listing photos, save `assets/products/<id>-1.jpg`, `<id>-2.jpg`, and so on, then list every local path in `images`. Keep `image` set to the primary photo.

```json
"image": "assets/products/nespresso-creatista-pro.jpg",
"images": [
  "assets/products/nespresso-creatista-pro.jpg",
  "assets/products/nespresso-creatista-pro-1.jpg"
],
"alt": "Breville Nespresso Creatista Pro espresso machine in Black Truffle",
"imageFit": "contain"
```

- `alt` is the image description shown to screen readers.
- Use `"imageFit": "contain"` for white-background product shots, or for tall photos that should not be cropped.
- Use `"imageFit": "cover"` for full-bleed lifestyle photos.
- If `image` is missing or empty, the card shows a category-styled placeholder instead.
- Clicking a card photo or title opens the gallery. Extra photos show a count badge such as `6 photos`.

## Add a 3D model or 360° spin

The gallery stays photo-only until an item has a real 3D file or walk-around frames. Do not invent a 3D model from a single flat photo.

For a local GLB model, save the file under `assets/models/` and set `model3d`:

```json
"model3d": "assets/models/nespresso-creatista-pro.glb"
```

The gallery then shows a **Photos** tab and a **3D / 360° View** tab. The 3D tab loads Google’s `<model-viewer>` only for that item, with camera controls, auto-rotate, `touch-action="pan-y"`, and the listing photo as the poster.

For a walk-around photo set instead of a GLB, list sequential local frames:

```json
"spin360Frames": [
  "assets/products/nespresso-creatista-pro-spin-01.jpg",
  "assets/products/nespresso-creatista-pro-spin-02.jpg",
  "assets/products/nespresso-creatista-pro-spin-03.jpg"
]
```

Use at least two real frames. The 360° tab lets the buyer drag left or right to spin. If both `model3d` and `spin360Frames` are present, the GLB viewer is used.

## Preview locally

From this folder:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Opening `index.html` as a file can block `inventory.json` from loading.

## Deploy

This site is static, so it can keep deploying from the repo root on Netlify or GitHub Pages. Publish directory: `.` / root. No build command is required.
