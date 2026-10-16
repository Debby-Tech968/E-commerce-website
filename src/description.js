/* =============================================================
 * description.js — product details page
 * ============================================================= */
const productContainer = document.getElementById("productDetails");

// Get the product id from the URL (?id=...)
const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

let quantity = 1;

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

function stars(rate) {
  const rounded = Math.round(Number(rate) || 0);
  let output = "";
  for (let i = 1; i <= 5; i++) {
    output += `<span class="${i <= rounded ? "text-amber-400" : "text-gray-300"}">&#9733;</span>`;
  }
  return output;
}

function messageBlock(title, message, tone) {
  const border = tone === "error" ? "border-red-200" : "border-gray-200";
  const color = tone === "error" ? "text-red-600" : "text-gray-800";

  return `
    <div class="w-full bg-white ${border} border rounded-2xl px-6 py-16 text-center">
      <p class="font-semibold ${color}">${escapeHtml(title)}</p>
      <p class="text-sm text-gray-500 mt-1 mb-6">${escapeHtml(message)}</p>
      <a href="/src/product.html"
         class="inline-flex items-center justify-center bg-blue-900 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-blue-800 transition">
        Back to all products
      </a>
    </div>
  `;
}

function skeleton() {
  return `
    <div class="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
      <div class="skeleton h-72 sm:h-96 rounded-2xl"></div>
      <div class="space-y-4">
        <div class="skeleton h-4 w-24 rounded"></div>
        <div class="skeleton h-8 w-4/5 rounded"></div>
        <div class="skeleton h-4 w-full rounded"></div>
        <div class="skeleton h-4 w-3/4 rounded"></div>
        <div class="skeleton h-10 w-32 rounded mt-6"></div>
        <div class="skeleton h-12 w-full rounded-xl mt-6"></div>
      </div>
    </div>
  `;
}

/* -----------------------------------------------------------
 * Render
 * --------------------------------------------------------- */
function renderProduct(product) {
  const price = Number(product.price) || 0;
  const rating = product.rating || {};

  productContainer.innerHTML = `
    <div class="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">

      <!-- Image -->
      <div class="bg-gray-50 rounded-2xl border border-gray-100 p-8 sm:p-12 flex items-center justify-center">
        <img
          src="${escapeHtml(product.image)}"
          alt="${escapeHtml(product.title)}"
          class="max-h-64 sm:max-h-80 w-full object-contain">
      </div>

      <!-- Details -->
      <div class="flex flex-col">
        <p class="text-[11px] uppercase tracking-wider text-blue-900/60 font-semibold">
          ${escapeHtml(product.category || "")}
        </p>

        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight mt-2">
          ${escapeHtml(product.title)}
        </h1>

        ${
          rating.rate
            ? `<div class="flex items-center gap-2 mt-3">
                 <span class="text-lg leading-none">${stars(rating.rate)}</span>
                 <span class="text-sm text-gray-500">${rating.rate} (${rating.count || 0} reviews)</span>
               </div>`
            : ""
        }

        <p class="text-gray-600 text-sm leading-relaxed mt-4">
          ${escapeHtml(product.description)}
        </p>

        <div class="mt-6">
          <span class="text-3xl font-bold text-gray-900">$${price.toFixed(2)}</span>
        </div>

        <!-- Quantity -->
        <div class="mt-6 flex flex-wrap items-center gap-4">
          <span class="text-sm font-medium text-gray-700">Quantity</span>
          <div class="inline-flex items-center rounded-xl border border-gray-300 overflow-hidden">
            <button type="button" data-qty-dec aria-label="Decrease quantity"
                    class="w-10 h-10 text-gray-600 hover:bg-gray-50 transition-colors">&minus;</button>
            <input type="number" id="quantity" value="1" min="1" max="99"
                   class="qty-input w-14 h-10 text-center text-sm font-semibold text-gray-800 border-x border-gray-300 focus:outline-none">
            <button type="button" data-qty-inc aria-label="Increase quantity"
                    class="w-10 h-10 text-gray-600 hover:bg-gray-50 transition-colors">+</button>
          </div>
        </div>

        <!-- Actions -->
        <div class="mt-6 flex flex-col sm:flex-row gap-3">
          <button type="button" id="addToCartBtn"
                  class="flex-1 inline-flex items-center justify-center gap-2 bg-blue-900 text-white font-medium px-6 py-3 rounded-xl hover:bg-blue-800 active:scale-[0.99] transition">
            Add to Cart
          </button>
          <button type="button" id="buyNowBtn"
                  class="flex-1 inline-flex items-center justify-center gap-2 border border-blue-900 text-blue-900 font-medium px-6 py-3 rounded-xl hover:bg-blue-50 active:scale-[0.99] transition">
            Buy Now
          </button>
        </div>

        <div class="mt-2 min-h-[1.25rem] text-sm font-medium text-green-700" id="cartFeedback"></div>

        <!-- Trust badges -->
        <div class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-gray-100 pt-6">
          <div class="flex items-center gap-2 text-xs text-gray-600">
            <span aria-hidden="true">&#128666;</span> Free shipping over $50
          </div>
          <div class="flex items-center gap-2 text-xs text-gray-600">
            <span aria-hidden="true">&#8617;</span> 30-day returns
          </div>
          <div class="flex items-center gap-2 text-xs text-gray-600">
            <span aria-hidden="true">&#128274;</span> Secure checkout
          </div>
        </div>
      </div>
    </div>
  `;

  bindActions(product);
}

function currentQuantity() {
  const input = document.getElementById("quantity");
  const parsed = parseInt(input ? input.value : "1", 10);
  return Math.min(99, Math.max(1, Number.isNaN(parsed) ? 1 : parsed));
}

function setQuantity(next) {
  quantity = Math.min(99, Math.max(1, next));
  const input = document.getElementById("quantity");
  if (input) input.value = quantity;
}

function bindActions(product) {
  const feedback = document.getElementById("cartFeedback");

  productContainer
    .querySelector("[data-qty-dec]")
    .addEventListener("click", () => setQuantity(currentQuantity() - 1));

  productContainer
    .querySelector("[data-qty-inc]")
    .addEventListener("click", () => setQuantity(currentQuantity() + 1));

  const input = document.getElementById("quantity");
  input.addEventListener("change", () => setQuantity(currentQuantity()));

  document.getElementById("addToCartBtn").addEventListener("click", () => {
    Cart.add(product, currentQuantity());
    if (feedback) {
      feedback.textContent = `\u2713 ${currentQuantity()} added to your cart`;
      setTimeout(() => {
        feedback.textContent = "";
      }, 2500);
    }
  });

  document.getElementById("buyNowBtn").addEventListener("click", () => {
    Cart.add(product, currentQuantity());
    Cart.open();
  });
}

/* -----------------------------------------------------------
 * Load
 * --------------------------------------------------------- */
async function loadProduct() {
  if (!productContainer) return;

  if (!productId) {
    productContainer.innerHTML = messageBlock(
      "No product selected",
      "Pick a product from the catalogue to see its details.",
      "plain"
    );
    return;
  }

  productContainer.innerHTML = skeleton();

  try {
    const product = await api.getProduct(productId);

    if (!product || !product.id) {
      productContainer.innerHTML = messageBlock(
        "Product not found",
        "We could not find that product. It may have been removed.",
        "plain"
      );
      return;
    }

    renderProduct(product);
  } catch (error) {
    console.error("Error loading product:", error.message);
    productContainer.innerHTML = messageBlock(
      "Something went wrong",
      error.message || "Please try again in a moment.",
      "error"
    );
  }
}

Cart.init();
loadProduct();
