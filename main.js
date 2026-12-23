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
    query: ""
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

  function mailtoFor(item) {
    var email = state.brand.email || FALLBACK_BRAND.email;
    var price = item.priceLabel || "Message for Price";
    var subject = "Reserve / Ask About: " + item.title;
    var body = [
      "Hi O.G.Products,",
      "",
      "I'd like to reserve or ask about this item:",
      "",
      "Item: " + item.title,
      "Price: " + price,
      "Status: " + (item.status || ""),
      "Pickup: " + (item.pickup || ""),
      "",
      "Thanks!"
    ].join("\n");
    return "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  function mediaHtml(item) {
    var image = item.image && String(item.image).trim();
    if (image) {
      return '<div class="item-media"><span class="status-badge ' + statusClass(item.status) + '">' + esc(item.status) + '</span><img src="' + esc(image) + '" alt="' + esc(item.title) + '" loading="lazy"></div>';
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

  function cardHtml(item) {
    return (
      '<article class="item-card" data-id="' + esc(item.id) + '" data-category="' + esc(item.category) + '" data-status="' + esc(item.status) + '">' +
        mediaHtml(item) +
        '<div class="item-body">' +
          '<div class="item-top"><h3>' + esc(item.title) + '</h3><div class="price">' + esc(item.priceLabel) + "</div></div>" +
          '<div class="meta-row"><span class="meta-tag">' + esc(item.category) + '</span><span class="meta-tag">' + esc(item.condition) + "</span></div>" +
          "<p>" + esc(item.description) + "</p>" +
          '<div class="pickup-line">' + esc(item.pickup) + "</div>" +
          linksHtml(item) +
          '<div class="item-actions"><button class="btn btn-primary btn-sm btn-block reserve-btn" type="button" data-id="' + esc(item.id) + '">Reserve / Ask About Item</button></div>' +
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

  function openReserve(item) {
    var dialog = document.getElementById("reserve-dialog");
    if (!dialog || !item) return;
    dialog.querySelector("[data-reserve-title]").textContent = item.title;
    dialog.querySelector("[data-reserve-price]").textContent = item.priceLabel;
    dialog.querySelector("[data-reserve-status]").textContent = item.status;
    var mail = dialog.querySelector("[data-reserve-mailto]");
    mail.href = mailtoFor(item);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else window.location.href = mailtoFor(item);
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
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        var name = form.name.value.trim();
        var from = form.email.value.trim();
        var topic = form.topic.value;
        var message = form.message.value.trim();
        var subject = "O.G.Products inquiry: " + topic;
        var body = "Name: " + name + "\nEmail: " + from + "\nTopic: " + topic + "\n\n" + message;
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
