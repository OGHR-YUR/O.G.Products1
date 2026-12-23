/* O.G.Products storefront. Catalog lives in inventory.json. */
(function () {
  "use strict";

  var FALLBACK_BRAND = {
    name: "O.G.Products",
    tagline: "Local Salt Lake City Deals & Inventory",
    location: "Salt Lake City / Kearns, Utah",
    email: "ogproductions385@gmail.com",
    pickupNote: "Local pickup in the Salt Lake Valley (Salt Lake City / Midvale / Kearns). Message or reserve an item to arrange pickup or ask about shipping."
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
    reserveItem: null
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
      "Requested fulfillment: " + (details.fulfillment === "fedex" ? "FedEx Shipping" : "Local Pickup")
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

  function mediaHtml(item) {
    var image = item.image && String(item.image).trim();
    if (image) {
      var fit = item.imageFit === "cover" ? "cover" : "contain";
      var alt = item.alt && String(item.alt).trim() ? item.alt : item.title;
      return '<div class="item-media is-' + fit + '"><span class="status-badge ' + statusClass(item.status) + '">' + esc(item.status) + '</span><img src="' + esc(image) + '" alt="' + esc(alt) + '" loading="lazy"></div>';
    }
    var style = categoryStyle(item.category);
    return '<div class="item-media"><span class="status-badge ' + statusClass(item.status) + '">' + esc(item.status) + '</span><div class="ph ' + style.cls + '" role="img" aria-label="' + esc(item.category) + ' placeholder">' + style.icon() + '<span class="ph-label">' + esc(item.category) + "</span></div></div>";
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
    var reserveClass = buyUrl ? "btn btn-ghost btn-sm btn-block reserve-btn" : "btn btn-primary btn-sm btn-block reserve-btn";
    var buyHtml = buyUrl
      ? '<a class="btn btn-stripe btn-sm btn-block" href="' + esc(buyUrl) + '" target="_blank" rel="noopener noreferrer">Buy Now</a>'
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
    if (deal) {
      return (
        '<div class="price-stack">' +
          '<div class="retail-price">Retail <s>' + esc(deal.retailLabel) + "</s></div>" +
          '<div class="price">Our Price ' + esc(deal.ourLabel) + "</div>" +
          '<div class="save-pill">Save ' + esc(deal.savedLabel) + " (" + esc(deal.percent) + "% off)</div>" +
        "</div>"
      );
    }
    if (item.retailPrice != null && item.retailPrice !== "" && isFinite(Number(item.retailPrice))) {
      return (
        '<div class="price-stack">' +
          '<div class="retail-price retail-ref">Retail ' + esc(money(item.retailPrice)) + "</div>" +
          '<div class="price">' + esc(item.priceLabel) + "</div>" +
        "</div>"
      );
    }
    return '<div class="price">' + esc(item.priceLabel) + "</div>";
  }

  function cardHtml(item) {
    var shipClass = item.shippingAvailable === true ? "fulfillment-line is-shippable" : "fulfillment-line is-pickup-only";
    return (
      '<article class="item-card" data-id="' + esc(item.id) + '" data-category="' + esc(item.category) + '" data-status="' + esc(item.status) + '">' +
        mediaHtml(item) +
        '<div class="item-body">' +
          '<div class="item-top"><h3>' + esc(item.title) + "</h3>" + priceHtml(item) + "</div>" +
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
    var haystack = [item.title, item.category, item.condition, item.description, item.pickup, item.status, item.priceLabel].join(" ").toLowerCase();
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

  function openReserve(item) {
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
    if (policy) {
      policy.textContent = item.shippingAvailable === true
        ? "Local pickup is free in the Salt Lake Valley. If you choose FedEx Ground, you pay this item’s shipping rate" + (item.fedexShippingPrice != null && isFinite(Number(item.fedexShippingPrice)) ? " of " + money(item.fedexShippingPrice) : "") + "."
        : "This item is local pickup only in the Salt Lake Valley. Local pickup is free.";
    }
    if (form) {
      form.reset();
      var fedexChoice = form.querySelector("[data-fedex-choice]");
      var fedexInput = form.querySelector('input[name="fulfillment"][value="fedex"]');
      var canShip = item.shippingAvailable === true;
      if (fedexChoice) fedexChoice.hidden = !canShip;
      if (fedexInput) fedexInput.disabled = !canShip;
      form.querySelector('input[name="fulfillment"][value="pickup"]').checked = true;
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
          message: reserveForm.message.value.trim()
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
