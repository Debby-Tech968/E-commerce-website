/* =============================================================
 * cart.js — Shared shopping cart (state + drawer UI)
 * -------------------------------------------------------------
 * Used by every page so the cart works consistently everywhere:
 *   - localStorage persistence under the "cart" key
 *   - a responsive drawer (full-width sheet on mobile, side panel
 *     from the sm breakpoint up)
 *   - automatic badge counts on any [data-cart-count]
 *   - onChange subscribers so pages can re-render product buttons
 *   - a small toast confirmation when something is added
 *
 * Usage:
 *   <script src="cart.js"></script>
 *   Cart.init();                 // once the DOM is ready
 *   Cart.add(product, quantity);
 *   Cart.onChange(function () { ... });
 * ============================================================= */
(function (global) {
  "use strict";

  const STORAGE_KEY = "cart";

  let items = load();
  let drawer = null;
  let overlay = null;
  let toastEl = null;
  let toastTimer = null;
  const listeners = [];

  /* -----------------------------------------------------------
   * Storage
   * --------------------------------------------------------- */
  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable — cart stays in memory for this page */
    }
  }

  function emit() {
    listeners.forEach(function (fn) {
      try {
        fn(items);
      } catch (error) {
        console.error("Cart listener failed:", error);
      }
    });
  }

  /* -----------------------------------------------------------
   * Helpers
   * --------------------------------------------------------- */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function money(value) {
    return "$" + Number(value || 0).toFixed(2);
  }

  const FREE_SHIPPING_THRESHOLD = 50;

  function totalItems() {
    return items.reduce(function (sum, item) {
      return sum + Number(item.quantity || 0);
    }, 0);
  }

  function subtotal() {
    return items.reduce(function (sum, item) {
      return sum + Number(item.price || 0) * Number(item.quantity || 0);
    }, 0);
  }

  function shipping() {
    if (items.length === 0) return 0;
    return subtotal() >= FREE_SHIPPING_THRESHOLD ? 0 : 4.99;
  }

  function total() {
    return subtotal() + shipping();
  }

  /* -----------------------------------------------------------
   * Mutations
   * --------------------------------------------------------- */
  function findIndex(id) {
    return items.findIndex(function (item) {
      return String(item.id) === String(id);
    });
  }

  function has(id) {
    return findIndex(id) !== -1;
  }

  function add(product, quantity) {
    if (!product) return;
    const qty = Math.max(1, Number(quantity) || 1);
    const index = findIndex(product.id);

    if (index >= 0) {
      items[index].quantity += qty;
    } else {
      items.push({
        id: product.id,
        title: product.title,
        price: product.price,
        image: product.image,
        category: product.category,
        quantity: qty,
      });
    }

    save();
    render();
    emit();
    showToast("\u2713 Added to cart");
  }

  function remove(id) {
    items = items.filter(function (item) {
      return String(item.id) !== String(id);
    });
    save();
    render();
    emit();
  }

  function setQuantity(id, quantity) {
    const index = findIndex(id);
    if (index === -1) return;

    if (quantity <= 0) {
      remove(id);
      return;
    }

    items[index].quantity = quantity;
    save();
    render();
    emit();
  }

  function increment(id, delta) {
    const index = findIndex(id);
    if (index === -1) return;
    setQuantity(id, Number(items[index].quantity || 0) + delta);
  }

  function clear() {
    items = [];
    save();
    render();
    emit();
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  /* -----------------------------------------------------------
   * Drawer construction
   * --------------------------------------------------------- */
  function buildDrawer() {
    overlay = document.createElement("div");
    overlay.className =
      "fixed inset-0 bg-black/50 backdrop-blur-[2px] opacity-0 pointer-events-none transition-opacity duration-300 z-40";
    overlay.setAttribute("data-cart-overlay", "");

    drawer = document.createElement("aside");
    drawer.setAttribute("data-cart-drawer", "");
    drawer.setAttribute("aria-label", "Shopping cart");
    drawer.setAttribute("aria-hidden", "true");
    drawer.className =
      "fixed inset-y-0 right-0 z-50 w-full sm:max-w-md bg-white shadow-2xl " +
      "flex flex-col translate-x-full transition-transform duration-300 ease-out";

    drawer.innerHTML =
      '<header class="flex items-start justify-between px-5 py-4 border-b border-gray-100">' +
      '<div>' +
      '<h2 class="text-lg font-bold text-gray-900">Your Cart</h2>' +
      '<p class="text-xs text-gray-500 mt-0.5" data-cart-summary></p>' +
      "</div>" +
      '<button type="button" data-cart-close aria-label="Close cart" ' +
      'class="text-gray-400 hover:text-gray-800 text-3xl leading-none -mt-1 transition-colors">&times;</button>' +
      "</header>" +
      '<div class="flex-1 overflow-y-auto cart-scroll px-5 py-3" data-cart-items></div>' +
      '<footer class="border-t border-gray-100 px-5 py-4 space-y-3 bg-white" data-cart-footer></footer>';

    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    overlay.addEventListener("click", close);

    // Event delegation for the dynamic rows.
    drawer.addEventListener("click", function (event) {
      const target = event.target;
      const row = target.closest("[data-cart-row]");
      const id = row ? row.getAttribute("data-id") : null;

      if (target.closest("[data-cart-close]")) return close();
      if (!id) return;

      if (target.closest("[data-cart-inc]")) increment(id, 1);
      else if (target.closest("[data-cart-dec]")) increment(id, -1);
      else if (target.closest("[data-cart-remove]")) remove(id);
    });

    // Recalculate after images load so heights settle nicely.
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });
  }

  /* -----------------------------------------------------------
   * Render
   * --------------------------------------------------------- */
  function itemRow(item) {
    const lineTotal = Number(item.price || 0) * Number(item.quantity || 0);

    return (
      '<div data-cart-row data-id="' +
      escapeHtml(item.id) +
      '" class="flex gap-3 py-4 border-b border-gray-100 last:border-0">' +
      '<div class="w-20 h-20 shrink-0 bg-gray-50 rounded-xl p-2 flex items-center justify-center">' +
      '<img src="' +
      escapeHtml(item.image) +
      '" alt="" class="w-full h-full object-contain" loading="lazy">' +
      "</div>" +
      '<div class="flex-1 min-w-0">' +
      '<div class="flex items-start justify-between gap-2">' +
      '<p class="text-sm font-medium text-gray-800 leading-snug line-clamp-2">' +
      escapeHtml(item.title) +
      "</p>" +
      '<button type="button" data-cart-remove aria-label="Remove item" ' +
      'class="text-gray-300 hover:text-red-500 text-xl leading-none transition-colors">&times;</button>' +
      "</div>" +
      '<p class="text-xs text-gray-400 mt-1">' +
      money(item.price) +
      " each</p>" +
      '<div class="flex items-center justify-between mt-2.5">' +
      '<div class="inline-flex items-center rounded-lg border border-gray-200 overflow-hidden">' +
      '<button type="button" data-cart-dec aria-label="Decrease quantity" ' +
      'class="w-8 h-8 text-gray-600 hover:bg-gray-50 transition-colors">&minus;</button>' +
      '<span class="w-9 text-center text-sm font-semibold text-gray-800">' +
      escapeHtml(item.quantity) +
      "</span>" +
      '<button type="button" data-cart-inc aria-label="Increase quantity" ' +
      'class="w-8 h-8 text-gray-600 hover:bg-gray-50 transition-colors">+</button>' +
      "</div>" +
      '<span class="font-semibold text-gray-900 text-sm">' +
      money(lineTotal) +
      "</span>" +
      "</div>" +
      "</div>" +
      "</div>"
    );
  }

  function emptyState() {
    return (
      '<div class="h-full flex flex-col items-center justify-center text-center px-6 py-16">' +
      '<div class="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">' +
      '<svg xmlns="http://www.w3.org/2000/svg" class="w-7 h-7 text-gray-400" fill="none" ' +
      'viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">' +
      '<path stroke-linecap="round" stroke-linejoin="round" ' +
      'd="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 4.6a1 1 0 00.9 1.4H19" />' +
      "</svg>" +
      "</div>" +
      '<p class="font-semibold text-gray-800">Your cart is empty</p>' +
      '<p class="text-sm text-gray-500 mt-1 mb-5">Add a few products to get started.</p>' +
      '<a href="/src/product.html" class="text-sm font-semibold text-blue-900 hover:underline">' +
      "Browse products &rarr;</a>" +
      "</div>"
    );
  }

  function render() {
    // Badge counts.
    const count = totalItems();
    document.querySelectorAll("[data-cart-count]").forEach(function (badge) {
      badge.textContent = count;
      badge.style.display = count === 0 ? "none" : "flex";
    });

    if (!drawer) return;

    const itemsHost = drawer.querySelector("[data-cart-items]");
    const footerHost = drawer.querySelector("[data-cart-footer]");
    const summary = drawer.querySelector("[data-cart-summary]");

    if (items.length === 0) {
      summary.textContent = "No items yet";
      itemsHost.innerHTML = emptyState();
      footerHost.innerHTML = "";
      return;
    }

    summary.textContent =
      count + (count === 1 ? " item" : " items") + " \u00b7 " + money(subtotal());

    itemsHost.innerHTML = items.map(itemRow).join("");

    const ship = shipping();
    const remaining = FREE_SHIPPING_THRESHOLD - subtotal();

    footerHost.innerHTML =
      (ship > 0
        ? '<p class="text-xs text-blue-900 bg-blue-50 rounded-lg px-3 py-2">' +
          "Add " +
          money(remaining) +
          " more for free shipping.</p>"
        : '<p class="text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">' +
          "You qualify for free shipping.</p>") +
      '<div class="flex justify-between text-sm text-gray-600">' +
      "<span>Subtotal</span><span>" +
      money(subtotal()) +
      "</span></div>" +
      '<div class="flex justify-between text-sm text-gray-600">' +
      "<span>Shipping</span><span" +
      (ship === 0 ? ' class="text-green-600 font-medium"' : "") +
      ">" +
      (ship === 0 ? "Free" : money(ship)) +
      "</span></div>" +
      '<div class="flex justify-between text-base font-bold text-gray-900 border-t border-dashed border-gray-200 pt-3">' +
      "<span>Total</span><span>" +
      money(total()) +
      "</span></div>" +
      '<button type="button" data-cart-checkout ' +
      'class="w-full bg-blue-900 text-white py-3 rounded-xl font-semibold hover:bg-blue-800 active:scale-[0.99] transition">' +
      "Checkout</button>" +
      '<button type="button" data-cart-close ' +
      'class="w-full text-sm text-gray-500 hover:text-gray-900 transition">Continue shopping</button>';

    footerHost
      .querySelector("[data-cart-checkout]")
      .addEventListener("click", checkout);
  }

  /* -----------------------------------------------------------
   * Open / close / toast
   * --------------------------------------------------------- */
  function open() {
    if (!drawer) return;
    overlay.classList.remove("opacity-0", "pointer-events-none");
    drawer.classList.remove("translate-x-full");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function close() {
    if (!drawer) return;
    overlay.classList.add("opacity-0", "pointer-events-none");
    drawer.classList.add("translate-x-full");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className =
        "fixed z-[60] left-1/2 -translate-x-1/2 bottom-6 sm:left-auto sm:translate-x-0 " +
        "sm:right-6 sm:bottom-6 bg-gray-900 text-white text-sm font-medium " +
        "px-4 py-3 rounded-xl shadow-xl pointer-events-none opacity-0 hidden";
      document.body.appendChild(toastEl);
    }

    toastEl.textContent = message;
    toastEl.classList.remove("hidden", "opacity-0");
    toastEl.classList.add("toast-in");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add("opacity-0");
      setTimeout(function () {
        toastEl.classList.add("hidden");
      }, 250);
    }, 1800);
  }

  function checkout() {
    if (items.length === 0) return;
    showToast("\u2713 Payment successful");
    clear();
    close();
  }

  /* -----------------------------------------------------------
   * Init
   * --------------------------------------------------------- */
  function init() {
    // Bind every cart trigger (icons marked in the markup, plus any
    // element whose src points at a Cart asset, for backwards compat).
    const triggers = new Set();
    document
      .querySelectorAll("[data-cart-open]")
      .forEach(function (el) {
        triggers.add(el);
      });
    document.querySelectorAll("img[src*='Cart']").forEach(function (img) {
      triggers.add(img.closest("[data-cart-open]") || img);
    });

    triggers.forEach(function (el) {
      el.classList.add("cursor-pointer");
      el.addEventListener("click", function (event) {
        event.preventDefault();
        open();
      });
    });

    buildDrawer();
    render();
  }

  global.Cart = {
    init: init,
    add: add,
    remove: remove,
    setQuantity: setQuantity,
    increment: increment,
    clear: clear,
    has: has,
    onChange: onChange,
    open: open,
    close: close,
    totalItems: totalItems,
    subtotal: subtotal,
    total: total,
    escapeHtml: escapeHtml,
    money: money,
    get items() {
      return items;
    },
  };
})(window);
