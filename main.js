/* O.G.Products storefront. Catalog lives in inventory.json. */
(function () {
  "use strict";

  var FALLBACK_BRAND = {
    name: "O.G.Products",
    tagline: "Local Salt Lake City Deals & Inventory",
    location: "Salt Lake City / Kearns, Utah",
    email: "ogproductions385@gmail.com",
    pickupNote: "Local pickup in the Salt Lake Valley (Salt Lake City / Midvale / Kearns). Message or reserve an item to arrange pickup or ask about shipping.",
    venmoHandle: "",
    zelleContact: ""
  };

  var MARKETPLACES = [
    { key: "facebook", label: "Facebook Marketplace" },
    { key: "ksl", label: "KSL Classifieds" },
    { key: "offerup", label: "OfferUp" },
    { key: "ebay", label: "eBay" }
  ];

  var CATEGORY_STYLES = {
    "Home & Kitchen": { cls: "ph-kitchen", icon: kitchenIcon },
    "Automotive": { cls: "ph-auto", icon: autoIcon },
    "Home & Bath": { cls: "ph-bath", icon: bathIcon },
    "Home & Appliances": { cls: "ph-appliance", icon: applianceIcon },
    "Electronics & Audio": { cls: "ph-audio", icon: audioIcon },
    "General Merchandise": { cls: "ph-general", icon: boxIcon }
  };

  var state = {
    brand: FALLBACK_BRAND,
    items: [],
    category: "All",
    status: "All",
    query: "",
    reserveItem: null,
    checkoutItem: null,
    galleryItem: null,
    galleryIndex: 0,
    galleryView: "photos",
    galleryBound: false,
    checkoutBound: false,
    modelViewerPromise: null,
    spinIndex: 0
  };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function kitchenIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 10h14v9H5z"/><path d="M8 10V6h8v4"/><path d="M9 14h6"/></svg>';
  }
  function autoIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 13l2-5h14l2 5v5H3z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>';
  }
  function bathIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h16v3a4 4 0 01-4 4H8a4 4 0 01-4-4z"/><path d="M7 12V7a2 2 0 012-2h1"/></svg>';
  }
  function applianceIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>';
  }
  function audioIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="7" width="16" height="10" rx="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="12" r="2"/></svg>';
  }
  function boxIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 8l9-4 9 4-9 4-9-4z"/><path d="M3 8v8l9 4 9-4V8"/></svg>';
  }

  function statusClass(status) {
    if (status === "Available") return "status-available";
    if (status === "Just Arrived") return "status-arrived";
    return "status-soon";
  }

  function categoryStyle(category) {
    return CATEGORY_STYLES[category] || { cls: "ph-default", icon: boxIcon };
  }

  function money(value) {
    var num = Number(value);
    if (!isFinite(num)) return "";
    return "$" + (Math.round(num * 100) % 100 === 0 ? String(Math.round(num)) : num.toFixed(2));
  }

  function moneyExact(value) {
    var num = Number(value);
    if (!isFinite(num)) num = 0;
    return "$" + num.toFixed(2);
  }

  function listedPrice(item) {
    if (item && item.priceLabel) return item.priceLabel;
    if (item && item.price != null && isFinite(Number(item.price))) return money(item.price);
    return "Message for Price";
  }

  function localAsset(path) {
    var value = path && String(path).trim();
    if (!value || /^https?:\/\//i.test(value) || value.indexOf("..") !== -1) return "";
    return value;
  }

  function modelPath(item) {
    var path = localAsset(item && item.model3d);
    return path && /\.glb$/i.test(path) ? path : "";
  }

  function spinFrames(item) {
    var frames = [];
    var listed = Array.isArray(item && item.spin360Frames) ? item.spin360Frames : [];
    listed.forEach(function (src) {
      var path = localAsset(src);
      if (path && frames.indexOf(path) === -1) frames.push(path);
    });
    return frames;
  }

  function hasSpinView(item) {
    return !!(modelPath(item) || spinFrames(item).length > 1);
  }

  function paymentLabel(method) {
    if (method === "stripe") return "Card / Apple Pay (Stripe)";
    if (method === "cash") return "Cash at Pickup";
    if (method === "venmo") return "Venmo";
    if (method === "zelle") return "Zelle";
    return method || "Ask / Other";
  }

  function checkoutTotals(item, fulfillment, method) {
    var price = item && item.price != null && isFinite(Number(item.price)) ? Number(item.price) : 0;
    var ship = 0;
    if (fulfillment === "fedex" && item && item.shippingAvailable === true && item.fedexShippingPrice != null && isFinite(Number(item.fedexShippingPrice))) {
      ship = Number(item.fedexShippingPrice);
    }
    var fee = 0;
    if (method === "stripe" && item && item.stripeProcessingFee != null && isFinite(Number(item.stripeProcessingFee))) {
      fee = Number(item.stripeProcessingFee);
    }
    var tax = 0;
    return {
      item: price,
      shipping: ship,
      fee: fee,
      tax: tax,
      total: price + ship + fee + tax
    };
  }

  function priceDrop(item) {
    if (!item || item.previousPrice == null || item.price == null || item.previousPrice === "" || item.price === "") return null;
    var previous = Number(item.previousPrice);
    var price = Number(item.price);
    if (!isFinite(previous) || !isFinite(price) || !(previous > price) || price < 0) return null;
    return {
      previousLabel: money(previous),
      dropLabel: money(previous - price)
    };
  }

  function priceDropHtml(item) {
    var drop = priceDrop(item);
    if (!drop) return "";
    return '<div class="price-drop-pill">Price Reduced · Was ' + esc(drop.previousLabel) + "</div>";
  }

  function retailComparison(item) {
    if (item.retailPrice == null || item.price == null || item.retailPrice === "" || item.price === "") return null;
    var retail = Number(item.retailPrice);
    var price = Number(item.price);
    if (!isFinite(retail) || !isFinite(price) || !(retail > price) || price < 0) return null;
    var saved = retail - price;
    var percent = Math.round((saved / retail) * 100);
    return {
      retailLabel: money(retail),
      ourLabel: item.priceLabel || money(price),
      savedLabel: money(saved),
      percent: percent
    };
  }

  function fulfillmentText(item) {
    if (item.shippingAvailable === true) {
      if (item.fedexShippingPrice != null && item.fedexShippingPrice !== "" && isFinite(Number(item.fedexShippingPrice))) {
        return "+ " + money(item.fedexShippingPrice) + " FedEx Ground · Free Local Pickup";
      }
      return "FedEx Ground available · Free Local Pickup";
    }
    return "Local Pickup Only — Salt Lake Valley";
  }

  function mailtoFor(item, inquiry) {
    var email = state.brand.email || FALLBACK_BRAND.email;
    var price = item.priceLabel || "Message for Price";
    var subject = "Reserve / Ask About: " + item.title + " (" + price + ")";
    var details = inquiry || {};
    var body = [
      "Hi O.G.Products,",
      "",
      "I'd like to reserve or ask about this item:",
      "",
      "Item: " + item.title,
      "Price: " + price,
      "Status: " + (item.status || ""),
      "Pickup: " + (item.pickup || ""),
      "Fulfillment: " + fulfillmentText(item),
      "",
      "Buyer details:",
      "Full Name: " + (details.fullName || ""),
      "Email: " + (details.email || ""),
      "Phone Number: " + (details.phone || ""),
      "Requested fulfillment: " + (details.fulfillment === "fedex" ? "FedEx Shipping" : "Local Pickup"),
      "Payment method: " + (details.paymentMethod || "Ask / Other")
    ];
    if (details.fulfillment === "fedex") {
      body.push("Shipping Address: " + [details.shipStreet, details.shipCity, details.shipState, details.shipZip].filter(Boolean).join(", "));
    } else {
      body.push("Pickup preference: " + (details.pickupPreference || ""));
    }
    if (details.message) {
      body.push("", "Message:", details.message);
    }
    body.push("", "Local pickup is free in the Salt Lake Valley. For shipped items, the buyer pays FedEx shipping rates.", "", "Thanks!");
    return "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body.join("\n"));
  }

  function itemImages(item) {
    var images = [];
    var listed = Array.isArray(item && item.images) ? item.images : [];
    listed.forEach(function (src) {
      var path = src && String(src).trim();
      if (path && images.indexOf(path) === -1) images.push(path);
    });
    var primary = item && item.image && String(item.image).trim();
    if (primary && images.indexOf(primary) === -1) images.unshift(primary);
    return images;
  }

  function photoBadgeHtml(item) {
    var count = itemImages(item).length;
    if (count > 1) return '<span class="photo-count">' + count + " photos</span>";
    if (count === 1) return '<span class="photo-count">View photo</span>';
    return "";
  }

  function mediaHtml(item) {
    var image = item.image && String(item.image).trim();
    var badge = photoBadgeHtml(item);
    if (image) {
      var fit = item.imageFit === "cover" ? "cover" : "contain";
      var alt = item.alt && String(item.alt).trim() ? item.alt : item.title;
      return '<button class="item-media is-' + fit + ' gallery-open" type="button" data-id="' + esc(item.id) + '" aria-label="View photos of ' + esc(item.title) + '"><span class="status-badge ' + statusClass(item.status) + '">' + esc(item.status) + "</span>" + badge + '<img src="' + esc(image) + '" alt="' + esc(alt) + '" loading="lazy"></button>';
    }
    var style = categoryStyle(item.category);
    return '<button class="item-media gallery-open" type="button" data-id="' + esc(item.id) + '" aria-label="View details for ' + esc(item.title) + '"><span class="status-badge ' + statusClass(item.status) + '">' + esc(item.status) + "</span>" + badge + '<div class="ph ' + style.cls + '" role="img" aria-label="' + esc(item.category) + ' placeholder">' + style.icon() + '<span class="ph-label">' + esc(item.category) + "</span></div></button>";
  }

  function linksHtml(item) {
    var links = item.links || {};
    var html = MARKETPLACES.filter(function (market) {
      return links[market.key];
    }).map(function (market) {
      return '<a href="' + esc(links[market.key]) + '" target="_blank" rel="noopener noreferrer">' + esc(market.label) + "</a>";
    }).join("");
    return html ? '<div class="market-links">' + html + "</div>" : "";
  }

  function stripePaymentLink(item) {
    var url = item && item.stripePaymentLink != null ? String(item.stripePaymentLink).trim() : "";
    if (!url || !/^https?:\/\//i.test(url)) return "";
    return url;
  }

  function actionsHtml(item) {
    var buyUrl = stripePaymentLink(item);
    var canCheckout = !!(buyUrl || (item && item.price != null && isFinite(Number(item.price))));
    var reserveClass = canCheckout ? "btn btn-ghost btn-sm btn-block reserve-btn" : "btn btn-primary btn-sm btn-block reserve-btn";
    var buyHtml = canCheckout
      ? '<button class="btn btn-stripe btn-sm btn-block checkout-btn" type="button" data-id="' + esc(item.id) + '">Buy / Checkout</button>'
      : "";
    return '<div class="item-actions">' + buyHtml + '<button class="' + reserveClass + '" type="button" data-id="' + esc(item.id) + '">Reserve / Ask About Item</button></div>';
  }

  function conditionHtml(item) {
    var condition = item && item.condition != null ? String(item.condition).trim() : "";
    if (!condition) return "";
    return (
      '<div class="condition-row">' +
        '<span class="condition-label">Condition</span>' +
        '<span class="condition-value">' + esc(condition) + "</span>" +
      "</div>"
    );
  }

  function priceHtml(item) {
    var deal = retailComparison(item);
    var dropHtml = priceDropHtml(item);
    if (deal) {
      return (
        '<div class="price-stack">' +
          '<div class="retail-price">Retail <s>' + esc(deal.retailLabel) + "</s></div>" +
          '<div class="price">Our Price ' + esc(deal.ourLabel) + "</div>" +
          dropHtml +
          '<div class="save-pill">Save ' + esc(deal.savedLabel) + " (" + esc(deal.percent) + "% off)</div>" +
        "</div>"
      );
    }
    if (item.retailPrice != null && item.retailPrice !== "" && isFinite(Number(item.retailPrice))) {
      return (
        '<div class="price-stack">' +
          '<div class="retail-price retail-ref">Retail ' + esc(money(item.retailPrice)) + "</div>" +
          '<div class="price">' + esc(item.priceLabel) + "</div>" +
          dropHtml +
        "</div>"
      );
    }
    return '<div class="price-stack"><div class="price">' + esc(item.priceLabel) + "</div>" + dropHtml + "</div>";
  }

  function cardHtml(item) {
    var shipClass = item.shippingAvailable === true ? "fulfillment-line is-shippable" : "fulfillment-line is-pickup-only";
    return (
      '<article class="item-card" data-id="' + esc(item.id) + '" data-category="' + esc(item.category) + '" data-status="' + esc(item.status) + '">' +
        mediaHtml(item) +
        '<div class="item-body">' +
          '<div class="item-top"><h3><button class="item-title gallery-open" type="button" data-id="' + esc(item.id) + '">' + esc(item.title) + "</button></h3>" + priceHtml(item) + "</div>" +
          '<div class="meta-row"><span class="meta-tag">' + esc(item.category) + "</span></div>" +
          conditionHtml(item) +
          "<p>" + esc(item.description) + "</p>" +
          '<div class="pickup-line">' + esc(item.pickup) + "</div>" +
          '<div class="' + shipClass + '">' + esc(fulfillmentText(item)) + "</div>" +
          linksHtml(item) +
          actionsHtml(item) +
        "</div>" +
      "</article>"
    );
  }

  function uniqueValues(key) {
    var seen = {};
    var values = [];
    state.items.forEach(function (item) {
      var value = item[key];
      if (value && !seen[value]) {
        seen[value] = true;
        values.push(value);
      }
    });
    return values;
  }

  function matches(item) {
    if (state.category !== "All" && item.category !== state.category) return false;
    if (state.status !== "All" && item.status !== state.status) return false;
    if (!state.query) return true;
    var haystack = [item.title, item.category, item.condition, item.description, item.pickup, item.status, item.priceLabel, item.previousPrice].join(" ").toLowerCase();
    return haystack.indexOf(state.query) !== -1;
  }

  function renderPills(container, values, current, attr) {
    if (!container) return;
    container.innerHTML = ['<button class="pill" type="button" data-' + attr + '="All" aria-pressed="' + (current === "All") + '">All</button>']
      .concat(values.map(function (value) {
        return '<button class="pill" type="button" data-' + attr + '="' + esc(value) + '" aria-pressed="' + (current === value) + '">' + esc(value) + "</button>";
      }))
      .join("");
  }

  function renderCatalog() {
    var grid = document.getElementById("catalog-grid");
    if (!grid) return;
    var visible = state.items.filter(matches);
    var count = document.getElementById("results-count");
    if (count) {
      count.textContent = visible.length + (visible.length === 1 ? " item" : " items") + " showing";
    }
    if (!visible.length) {
      grid.innerHTML = '<div class="empty-state">No items match those filters. Try another category, status, or search.</div>';
      return;
    }
    grid.innerHTML = visible.map(cardHtml).join("");
  }

  function applyBrand() {
    var brand = state.brand;
    document.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = brand.name; });
    document.querySelectorAll("[data-tagline]").forEach(function (el) { el.textContent = brand.tagline; });
    document.querySelectorAll("[data-location]").forEach(function (el) { el.textContent = brand.location; });
    document.querySelectorAll("[data-pickup-note]").forEach(function (el) { el.textContent = brand.pickupNote; });
    document.querySelectorAll("[data-email]").forEach(function (el) {
      var link = el.tagName === "A" ? el : el.querySelector("a");
      if (!link) return;
      link.href = "mailto:" + brand.email;
      link.textContent = brand.email;
    });
    document.querySelectorAll("[data-count-available]").forEach(function (el) {
      el.textContent = String(state.items.filter(function (item) { return item.status === "Available"; }).length);
    });
    document.querySelectorAll("[data-count-total]").forEach(function (el) {
      el.textContent = String(state.items.length);
    });
  }

  function syncReserveFields() {
    var form = document.getElementById("reserve-form");
    if (!form) return;
    var method = (form.querySelector('input[name="fulfillment"]:checked') || {}).value || "pickup";
    var pickupFields = document.getElementById("reserve-pickup-fields");
    var shipFields = document.getElementById("reserve-ship-fields");
    var pickupPref = form.pickupPreference;
    var shipInputs = [form.shipStreet, form.shipCity, form.shipState, form.shipZip];
    if (pickupFields) pickupFields.hidden = method !== "pickup";
    if (shipFields) shipFields.hidden = method !== "fedex";
    if (pickupPref) pickupPref.required = method === "pickup";
    shipInputs.forEach(function (input) {
      if (input) input.required = method === "fedex";
    });
  }

  function openReserve(item, paymentMethod) {
    var dialog = document.getElementById("reserve-dialog");
    var form = document.getElementById("reserve-form");
    if (!dialog || !item) return;
    state.reserveItem = item;
    dialog.querySelector("[data-reserve-title]").textContent = item.title;
    dialog.querySelector("[data-reserve-price]").textContent = item.priceLabel;
    dialog.querySelector("[data-reserve-status]").textContent = item.status;
    var reserveCondition = dialog.querySelector("[data-reserve-condition]");
    if (reserveCondition) reserveCondition.textContent = item.condition || "";
    var fulfillment = dialog.querySelector("[data-reserve-fulfillment]");
    if (fulfillment) fulfillment.textContent = fulfillmentText(item);
    var policy = dialog.querySelector("[data-reserve-policy]");
    var pickupNote = dialog.querySelector("[data-reserve-pickup-note]");
    var canShipItem = item.shippingAvailable === true;
    if (policy) {
      policy.textContent = canShipItem
        ? "Local pickup is free in the Salt Lake Valley. Standard FedEx shipping is available on this eligible item under 70 lbs. If you choose FedEx Ground, you pay this item’s shipping rate" + (item.fedexShippingPrice != null && isFinite(Number(item.fedexShippingPrice)) ? " of " + money(item.fedexShippingPrice) : "") + "."
        : "Local pickup is free in the Salt Lake Valley.";
    }
    if (pickupNote) pickupNote.hidden = canShipItem;
    if (form) {
      form.reset();
      var fedexChoice = form.querySelector("[data-fedex-choice]");
      var fedexInput = form.querySelector('input[name="fulfillment"][value="fedex"]');
      var canShip = item.shippingAvailable === true;
      if (fedexChoice) fedexChoice.hidden = !canShip;
      if (fedexInput) fedexInput.disabled = !canShip;
      form.querySelector('input[name="fulfillment"][value="pickup"]').checked = true;
      if (form.paymentMethod) form.paymentMethod.value = paymentMethod || "Ask / Other";
      var status = document.getElementById("reserve-status");
      if (status) {
        status.textContent = "";
        status.className = "form-status";
      }
      syncReserveFields();
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    var card = dialog.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
  }

  function galleryImages() {
    return state.galleryItem ? itemImages(state.galleryItem) : [];
  }

  function renderGallery() {
    var dialog = document.getElementById("gallery-dialog");
    var item = state.galleryItem;
    if (!dialog || !item) return;
    var images = galleryImages();
    var index = state.galleryIndex;
    if (index < 0) index = 0;
    if (index >= images.length) index = Math.max(0, images.length - 1);
    state.galleryIndex = index;
    var card = dialog.querySelector(".gallery-card");
    if (card) card.scrollTop = 0;
    var alt = item.alt && String(item.alt).trim() ? item.alt : item.title;
    var stage = dialog.querySelector("[data-gallery-image]");
    if (stage) {
      stage.src = images[index] || "";
      stage.alt = alt + (images.length > 1 ? " (" + (index + 1) + " of " + images.length + ")" : "");
    }
    var counter = dialog.querySelector("[data-gallery-counter]");
    if (counter) counter.textContent = images.length ? (index + 1) + " / " + images.length : "0 / 0";
    var thumbs = dialog.querySelector("[data-gallery-thumbs]");
    if (thumbs) {
      thumbs.innerHTML = images.map(function (src, i) {
        return '<button class="gallery-thumb' + (i === index ? " is-active" : "") + '" type="button" data-gallery-index="' + i + '" aria-label="Show photo ' + (i + 1) + '" aria-pressed="' + (i === index) + '"><img src="' + esc(src) + '" alt=""></button>';
      }).join("");
      thumbs.hidden = images.length < 2;
    }
    dialog.querySelectorAll("[data-gallery-prev], [data-gallery-next]").forEach(function (btn) {
      btn.hidden = images.length < 2;
    });
    dialog.querySelector("[data-gallery-title]").textContent = item.title;
    dialog.querySelector("[data-gallery-price]").innerHTML = priceHtml(item);
    dialog.querySelector("[data-gallery-condition]").innerHTML = conditionHtml(item);
    dialog.querySelector("[data-gallery-description]").textContent = item.description || "";
    dialog.querySelector("[data-gallery-pickup]").textContent = item.pickup || "";
    var ship = dialog.querySelector("[data-gallery-fulfillment]");
    if (ship) {
      ship.textContent = fulfillmentText(item);
      ship.className = "fulfillment-line " + (item.shippingAvailable === true ? "is-shippable" : "is-pickup-only");
    }
    var canCheckout = !!(stripePaymentLink(item) || (item.price != null && isFinite(Number(item.price))));
    var buy = dialog.querySelector("[data-gallery-buy]");
    if (buy) buy.hidden = !canCheckout;
    var reserve = dialog.querySelector("[data-gallery-reserve]");
    if (reserve) {
      reserve.setAttribute("data-id", item.id);
      reserve.className = canCheckout ? "btn btn-ghost btn-sm btn-block" : "btn btn-primary btn-sm btn-block";
    }
    renderGalleryView(dialog, item);
  }

  function ensureModelViewer() {
    if (window.customElements && customElements.get("model-viewer")) return Promise.resolve();
    if (state.modelViewerPromise) return state.modelViewerPromise;
    state.modelViewerPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.type = "module";
      script.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js";
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("model-viewer")); };
      document.head.appendChild(script);
    });
    return state.modelViewerPromise;
  }

  function renderSpinViewer(container, item) {
    if (!container) return;
    var model = modelPath(item);
    var frames = spinFrames(item);
    var poster = localAsset(item.image) || "";
    if (model) {
      container.innerHTML = '<p class="spin-hint">Loading 3D view…</p>';
      ensureModelViewer().then(function () {
        if (state.galleryItem !== item || state.galleryView !== "spin") return;
        container.innerHTML = '<model-viewer src="' + esc(model) + '" poster="' + esc(poster) + '" camera-controls auto-rotate touch-action="pan-y" alt="' + esc(item.title) + '"></model-viewer><p class="spin-hint">Drag to rotate the 3D model.</p>';
      }).catch(function () {
        container.innerHTML = (poster ? '<img src="' + esc(poster) + '" alt="' + esc(item.title) + '">' : "") + '<p class="spin-hint">The 3D view could not be loaded. The listing photo is shown instead.</p>';
      });
      return;
    }
    if (frames.length < 2) {
      container.innerHTML = "";
      return;
    }
    if (state.spinIndex < 0 || state.spinIndex >= frames.length) state.spinIndex = 0;
    container.innerHTML = '<img data-spin-frame src="' + esc(frames[state.spinIndex]) + '" alt="' + esc(item.title) + ' 360 view"><p class="spin-hint">Drag left or right to spin. Frame ' + (state.spinIndex + 1) + " / " + frames.length + "</p>";
    var img = container.querySelector("[data-spin-frame]");
    var startX = null;
    var startIndex = 0;
    function showFrame(index) {
      state.spinIndex = (index + frames.length) % frames.length;
      if (img) img.src = frames[state.spinIndex];
      var hint = container.querySelector(".spin-hint");
      if (hint) hint.textContent = "Drag left or right to spin. Frame " + (state.spinIndex + 1) + " / " + frames.length;
    }
    if (!img) return;
    img.addEventListener("pointerdown", function (event) {
      startX = event.clientX;
      startIndex = state.spinIndex;
      img.setPointerCapture(event.pointerId);
    });
    img.addEventListener("pointermove", function (event) {
      if (startX == null) return;
      var step = Math.round((startX - event.clientX) / 12);
      showFrame(startIndex + step);
    });
    img.addEventListener("pointerup", function () { startX = null; });
    img.addEventListener("pointercancel", function () { startX = null; });
  }

  function renderGalleryView(dialog, item) {
    var tabs = dialog.querySelector("[data-gallery-tabs]");
    var photos = dialog.querySelector("[data-gallery-photos]");
    var spin = dialog.querySelector("[data-gallery-spin]");
    var canSpin = hasSpinView(item);
    if (!canSpin) state.galleryView = "photos";
    if (tabs) {
      tabs.hidden = !canSpin;
      tabs.querySelectorAll("[data-gallery-view]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-gallery-view") === state.galleryView ? "true" : "false");
      });
    }
    if (photos) photos.hidden = state.galleryView !== "photos";
    if (spin) {
      spin.hidden = state.galleryView !== "spin";
      if (state.galleryView === "spin") renderSpinViewer(spin, item);
      else spin.innerHTML = "";
    }
  }

  function openGallery(item) {
    var dialog = document.getElementById("gallery-dialog");
    if (!dialog || !item) return;
    state.galleryItem = item;
    state.galleryIndex = 0;
    state.galleryView = "photos";
    state.spinIndex = 0;
    renderGallery();
    if (typeof dialog.showModal === "function") dialog.showModal();
    var card = dialog.querySelector(".gallery-card");
    if (card) card.scrollTop = 0;
  }

  function closeGallery() {
    var dialog = document.getElementById("gallery-dialog");
    if (dialog && dialog.open) dialog.close();
    state.galleryItem = null;
    state.galleryIndex = 0;
    state.galleryView = "photos";
    state.spinIndex = 0;
  }

  function stepGallery(delta) {
    var images = galleryImages();
    if (images.length < 2) return;
    state.galleryIndex = (state.galleryIndex + delta + images.length) % images.length;
    renderGallery();
  }

  function bindGallery() {
    if (state.galleryBound) return;
    var dialog = document.getElementById("gallery-dialog");
    if (!dialog) return;
    state.galleryBound = true;
    dialog.querySelectorAll("[data-close-gallery]").forEach(function (btn) {
      btn.addEventListener("click", function () { closeGallery(); });
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeGallery();
      var thumb = event.target.closest("[data-gallery-index]");
      if (thumb) {
        state.galleryIndex = Number(thumb.getAttribute("data-gallery-index")) || 0;
        renderGallery();
      }
    });
    var prev = dialog.querySelector("[data-gallery-prev]");
    var next = dialog.querySelector("[data-gallery-next]");
    if (prev) prev.addEventListener("click", function () { stepGallery(-1); });
    if (next) next.addEventListener("click", function () { stepGallery(1); });
    var buy = dialog.querySelector("[data-gallery-buy]");
    if (buy) {
      buy.addEventListener("click", function () {
        var item = state.galleryItem;
        closeGallery();
        openCheckout(item);
      });
    }
    var reserve = dialog.querySelector("[data-gallery-reserve]");
    if (reserve) {
      reserve.addEventListener("click", function () {
        var item = state.galleryItem;
        closeGallery();
        openReserve(item);
      });
    }
    dialog.querySelectorAll("[data-gallery-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.galleryView = btn.getAttribute("data-gallery-view") === "spin" ? "spin" : "photos";
        renderGallery();
      });
    });
    var stage = dialog.querySelector("[data-gallery-stage]");
    var touchX = null;
    if (stage) {
      stage.addEventListener("touchstart", function (event) {
        touchX = event.changedTouches[0] ? event.changedTouches[0].clientX : null;
      }, { passive: true });
      stage.addEventListener("touchend", function (event) {
        if (touchX == null || !event.changedTouches[0]) return;
        var dx = event.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) < 40) return;
        stepGallery(dx < 0 ? 1 : -1);
      }, { passive: true });
    }
    document.addEventListener("keydown", function (event) {
      if (!dialog.open) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepGallery(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepGallery(1);
      } else if (event.key === "Escape") {
        closeGallery();
      }
    });
    dialog.addEventListener("close", function () {
      state.galleryItem = null;
      state.galleryIndex = 0;
      state.galleryView = "photos";
      state.spinIndex = 0;
    });
  }

  function checkoutSelection() {
    var dialog = document.getElementById("checkout-dialog");
    var fulfillment = "pickup";
    var method = "stripe";
    if (dialog) {
      fulfillment = (dialog.querySelector('input[name="checkout-fulfillment"]:checked') || {}).value || "pickup";
      method = (dialog.querySelector('input[name="checkout-payment"]:checked') || {}).value || "stripe";
    }
    if (method === "cash") fulfillment = "pickup";
    return { fulfillment: fulfillment, method: method };
  }

  function venmoPayUrl(item, total) {
    var handle = String((state.brand && state.brand.venmoHandle) || "").trim().replace(/^@/, "");
    if (!handle) return "";
    var note = "O.G.Products: " + (item && item.title ? item.title : "item");
    return "https://venmo.com/" + encodeURIComponent(handle) + "?txn=pay&amount=" + encodeURIComponent(Number(total).toFixed(2)) + "&note=" + encodeURIComponent(note);
  }

  function renderCheckout() {
    var dialog = document.getElementById("checkout-dialog");
    var item = state.checkoutItem;
    if (!dialog || !item) return;
    var selected = checkoutSelection();
    var cashInput = dialog.querySelector('input[name="checkout-payment"][value="cash"]');
    var fedexChoice = dialog.querySelector("[data-checkout-fedex]");
    var fedexInput = dialog.querySelector('input[name="checkout-fulfillment"][value="fedex"]');
    var pickupInput = dialog.querySelector('input[name="checkout-fulfillment"][value="pickup"]');
    var canShip = item.shippingAvailable === true;
    if (fedexChoice) fedexChoice.hidden = !canShip;
    if (fedexInput) fedexInput.disabled = !canShip || selected.method === "cash";
    if (selected.method === "cash" && pickupInput) pickupInput.checked = true;
    if (!canShip && pickupInput) pickupInput.checked = true;
    var pickupNote = dialog.querySelector("[data-checkout-pickup-note]");
    if (pickupNote) pickupNote.hidden = canShip;
    selected = checkoutSelection();
    var totals = checkoutTotals(item, selected.fulfillment, selected.method);
    dialog.querySelector("[data-checkout-title]").textContent = item.title;
    dialog.querySelector("[data-checkout-listed]").textContent = listedPrice(item);
    dialog.querySelector("[data-break-item]").textContent = moneyExact(totals.item);
    var shipLabel = dialog.querySelector("[data-break-ship-label]");
    if (shipLabel) shipLabel.textContent = selected.fulfillment === "fedex" ? "Shipping (FedEx Ground)" : "Shipping (Free Local Pickup)";
    dialog.querySelector("[data-break-ship]").textContent = moneyExact(totals.shipping);
    var feeEl = dialog.querySelector("[data-break-fee]");
    if (feeEl) {
      feeEl.textContent = selected.method === "stripe" ? moneyExact(totals.fee) : "$0.00";
    }
    dialog.querySelector("[data-break-tax]").textContent = "$0.00";
    dialog.querySelector("[data-break-total]").textContent = moneyExact(totals.total);

    var detail = dialog.querySelector("[data-checkout-pay-detail]");
    var stripeBtn = dialog.querySelector("[data-checkout-stripe]");
    var reserveBtn = dialog.querySelector("[data-checkout-reserve]");
    var buyUrl = stripePaymentLink(item);
    if (detail) {
      if (selected.method === "stripe") {
        detail.innerHTML = "Card and Apple Pay continue to Stripe Checkout. The listed price stays " + esc(listedPrice(item)) + ", and the online processing fee is shown above.";
      } else if (selected.method === "cash") {
        detail.innerHTML = "Cash at pickup has a $0.00 processing fee. Continue to reserve the item for local Salt Lake Valley pickup.";
      } else if (selected.method === "venmo") {
        var venmoUrl = venmoPayUrl(item, totals.total);
        detail.innerHTML = venmoUrl
          ? 'Pay with Venmo: <a href="' + esc(venmoUrl) + '" target="_blank" rel="noopener noreferrer">Open Venmo for ' + esc(moneyExact(totals.total)) + "</a>. You can also reserve the item if you want O.G.Products to confirm first."
          : "Venmo handle is not posted yet. Reserve this item with payment method Venmo and O.G.Products will send the Venmo handle.";
      } else {
        var zelle = String((state.brand && state.brand.zelleContact) || "").trim();
        detail.innerHTML = zelle
          ? "Send " + esc(moneyExact(totals.total)) + " with Zelle to " + esc(zelle) + ". You can also reserve the item if you want O.G.Products to confirm first."
          : "Zelle details are not posted yet. Reserve this item with payment method Zelle and O.G.Products will send the Zelle contact and exact total.";
      }
    }
    if (stripeBtn) {
      var showStripe = selected.method === "stripe" && !!buyUrl;
      stripeBtn.hidden = !showStripe;
      if (showStripe) stripeBtn.href = buyUrl;
      else stripeBtn.removeAttribute("href");
    }
    if (reserveBtn) {
      reserveBtn.hidden = selected.method === "stripe" && !!buyUrl;
      reserveBtn.textContent = selected.method === "stripe" ? "Reserve / Ask About Item" : "Reserve with " + paymentLabel(selected.method);
    }
    if (cashInput) cashInput.disabled = false;
  }

  function openCheckout(item) {
    var dialog = document.getElementById("checkout-dialog");
    if (!dialog || !item) return;
    state.checkoutItem = item;
    var stripeInput = dialog.querySelector('input[name="checkout-payment"][value="stripe"]');
    var pickupInput = dialog.querySelector('input[name="checkout-fulfillment"][value="pickup"]');
    if (stripeInput) stripeInput.checked = true;
    if (pickupInput) pickupInput.checked = true;
    renderCheckout();
    if (typeof dialog.showModal === "function") dialog.showModal();
    var card = dialog.querySelector(".checkout-card");
    if (card) card.scrollTop = 0;
  }

  function closeCheckout() {
    var dialog = document.getElementById("checkout-dialog");
    if (dialog && dialog.open) dialog.close();
    state.checkoutItem = null;
  }

  function bindCheckout() {
    if (state.checkoutBound) return;
    var dialog = document.getElementById("checkout-dialog");
    if (!dialog) return;
    state.checkoutBound = true;
    dialog.querySelectorAll("[data-close-checkout]").forEach(function (btn) {
      btn.addEventListener("click", function () { closeCheckout(); });
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeCheckout();
    });
    dialog.addEventListener("change", function (event) {
      if (!event.target) return;
      if (event.target.name === "checkout-payment" || event.target.name === "checkout-fulfillment") renderCheckout();
    });
    var reserveBtn = dialog.querySelector("[data-checkout-reserve]");
    if (reserveBtn) {
      reserveBtn.addEventListener("click", function () {
        var item = state.checkoutItem;
        var selected = checkoutSelection();
        closeCheckout();
        openReserve(item, paymentLabel(selected.method));
        var form = document.getElementById("reserve-form");
        if (form && selected.fulfillment === "fedex") {
          var fedexInput = form.querySelector('input[name="fulfillment"][value="fedex"]');
          if (fedexInput && !fedexInput.disabled) {
            fedexInput.checked = true;
            syncReserveFields();
          }
        }
      });
    }
    dialog.addEventListener("close", function () {
      state.checkoutItem = null;
    });
  }

  function bindCatalog() {
    var search = document.getElementById("catalog-search");
    if (search) {
      search.addEventListener("input", function () {
        state.query = search.value.trim().toLowerCase();
        renderCatalog();
      });
    }

    var categoryPills = document.getElementById("category-pills");
    var statusPills = document.getElementById("status-pills");
    renderPills(categoryPills, uniqueValues("category"), state.category, "category");
    renderPills(statusPills, uniqueValues("status"), state.status, "status");

    if (categoryPills) {
      categoryPills.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-category]");
        if (!btn) return;
        state.category = btn.getAttribute("data-category");
        renderPills(categoryPills, uniqueValues("category"), state.category, "category");
        renderCatalog();
      });
    }
    if (statusPills) {
      statusPills.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-status]");
        if (!btn) return;
        state.status = btn.getAttribute("data-status");
        renderPills(statusPills, uniqueValues("status"), state.status, "status");
        renderCatalog();
      });
    }

    var grid = document.getElementById("catalog-grid");
    if (grid) {
      grid.addEventListener("click", function (event) {
        var galleryBtn = event.target.closest(".gallery-open");
        if (galleryBtn) {
          var galleryItem = state.items.find(function (entry) { return entry.id === galleryBtn.getAttribute("data-id"); });
          openGallery(galleryItem);
          return;
        }
        var checkoutBtn = event.target.closest(".checkout-btn");
        if (checkoutBtn) {
          var checkoutItem = state.items.find(function (entry) { return entry.id === checkoutBtn.getAttribute("data-id"); });
          openCheckout(checkoutItem);
          return;
        }
        var btn = event.target.closest(".reserve-btn");
        if (!btn) return;
        var item = state.items.find(function (entry) { return entry.id === btn.getAttribute("data-id"); });
        openReserve(item);
      });
    }

    var dialog = document.getElementById("reserve-dialog");
    if (dialog) {
      dialog.querySelectorAll("[data-close-modal]").forEach(function (btn) {
        btn.addEventListener("click", function () { dialog.close(); });
      });
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) dialog.close();
      });
    }

    var reserveForm = document.getElementById("reserve-form");
    if (reserveForm) {
      reserveForm.addEventListener("change", function (event) {
        if (event.target && event.target.name === "fulfillment") syncReserveFields();
      });
      reserveForm.addEventListener("submit", function (event) {
        event.preventDefault();
        syncReserveFields();
        if (!reserveForm.checkValidity()) {
          reserveForm.reportValidity();
          return;
        }
        var item = state.reserveItem;
        if (!item) return;
        var inquiry = {
          fullName: reserveForm.fullName.value.trim(),
          email: reserveForm.email.value.trim(),
          phone: reserveForm.phone.value.trim(),
          fulfillment: (reserveForm.querySelector('input[name="fulfillment"]:checked') || {}).value || "pickup",
          pickupPreference: reserveForm.pickupPreference.value.trim(),
          shipStreet: reserveForm.shipStreet.value.trim(),
          shipCity: reserveForm.shipCity.value.trim(),
          shipState: reserveForm.shipState.value.trim(),
          shipZip: reserveForm.shipZip.value.trim(),
          message: reserveForm.message.value.trim(),
          paymentMethod: reserveForm.paymentMethod ? reserveForm.paymentMethod.value : "Ask / Other"
        };
        var href = mailtoFor(item, inquiry);
        reserveForm.setAttribute("data-last-mailto", href);
        var status = document.getElementById("reserve-status");
        if (status) {
          status.textContent = "Opening your email app with this reservation inquiry ready to send.";
          status.classList.add("ok");
        }
        window.location.href = href;
      });
    }
  }

  function bindChrome() {
    var btn = document.querySelector(".menu-btn");
    var menu = document.getElementById("mobile-menu");
    if (btn && menu) {
      btn.addEventListener("click", function () {
        var open = menu.classList.toggle("open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && menu.classList.contains("open")) {
          menu.classList.remove("open");
          btn.setAttribute("aria-expanded", "false");
          btn.focus();
        }
      });
    }
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });

    var form = document.getElementById("contact-form");
    if (form) {
      function syncContactFields() {
        var method = (form.querySelector('input[name="fulfillment"]:checked') || {}).value || "pickup";
        var pickupFields = document.getElementById("contact-pickup-fields");
        var shipFields = document.getElementById("contact-ship-fields");
        if (pickupFields) pickupFields.hidden = method !== "pickup";
        if (shipFields) shipFields.hidden = method !== "fedex";
        if (form.pickupPreference) form.pickupPreference.required = method === "pickup";
        [form.shipStreet, form.shipCity, form.shipState, form.shipZip].forEach(function (input) {
          if (input) input.required = method === "fedex";
        });
      }
      form.addEventListener("change", function (event) {
        if (event.target && event.target.name === "fulfillment") syncContactFields();
      });
      syncContactFields();
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        syncContactFields();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        var name = form.name.value.trim();
        var from = form.email.value.trim();
        var phone = form.phone.value.trim();
        var topic = form.topic.value;
        var method = (form.querySelector('input[name="fulfillment"]:checked') || {}).value || "pickup";
        var message = form.message.value.trim();
        var subject = "O.G.Products inquiry: " + topic;
        var bodyLines = [
          "Full Name: " + name,
          "Email: " + from,
          "Phone Number: " + phone,
          "Topic: " + topic,
          "Fulfillment: " + (method === "fedex" ? "FedEx Shipping" : "Local Pickup")
        ];
        if (method === "fedex") {
          bodyLines.push("Shipping Address: " + [form.shipStreet.value, form.shipCity.value, form.shipState.value, form.shipZip.value].map(function (part) { return part.trim(); }).filter(Boolean).join(", "));
        } else {
          bodyLines.push("Pickup preference: " + form.pickupPreference.value.trim());
        }
        bodyLines.push("", message);
        var body = bodyLines.join("\n");
        window.location.href = "mailto:" + (state.brand.email || FALLBACK_BRAND.email) + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
        var status = document.getElementById("form-status");
        if (status) {
          status.textContent = "Opening your email app with this message ready to send.";
          status.classList.add("ok");
        }
      });
    }
  }

  function showCatalogError() {
    var grid = document.getElementById("catalog-grid");
    var loading = document.getElementById("catalog-loading");
    if (loading) loading.hidden = true;
    if (grid) {
      grid.innerHTML = '<div class="catalog-error">Inventory could not be loaded. Email <a href="mailto:' + esc(FALLBACK_BRAND.email) + '">' + esc(FALLBACK_BRAND.email) + "</a> to ask about current items.</div>";
    }
  }

  function start(data) {
    state.brand = Object.assign({}, FALLBACK_BRAND, data.brand || {});
    state.items = Array.isArray(data.items) ? data.items : [];
    applyBrand();
    var loading = document.getElementById("catalog-loading");
    if (loading) loading.hidden = true;
    if (document.getElementById("catalog-grid")) {
      bindCatalog();
      bindGallery();
      bindCheckout();
      renderCatalog();
    }
  }

  bindChrome();
  applyBrand();

  fetch("inventory.json", { cache: "no-cache" })
    .then(function (response) {
      if (!response.ok) throw new Error("inventory");
      return response.json();
    })
    .then(start)
    .catch(function () {
      showCatalogError();
    });
})();
