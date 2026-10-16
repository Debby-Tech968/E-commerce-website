// ===============================
// STATE
// ===============================
let allProducts = [];
let lastRendered = [];
let Allproducts;
let categoryFilter;
let priceFilter;
let sortFilter;
let searchInput;
let resultsCount;

// ===============================
// HELPERS
// ===============================
function truncate(text, maxLength) {
  const value = String(text == null ? "" : text);
  return value.length > maxLength ? value.slice(0, maxLength) + "..." : value;
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ===============================
// PRODUCT CARD
// ===============================
function productCard(product) {
  const inCart = Cart.has(product.id);
  const quantity = inCart
    ? Cart.items.find((item) => String(item.id) === String(product.id)).quantity
    : 0;

  return `
    <article class="fade-in-up group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col">
      <a href="/src/description.html?id=${product.id}" class="relative block bg-gray-50 h-44 sm:h-52 p-6">
        <img
          src="${product.image}"
          alt="${escapeHtml(truncate(product.title, 60))}"
          loading="lazy"
          class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105">
      </a>

      <div class="p-4 flex flex-col flex-1">
        <p class="text-[11px] uppercase tracking-wider text-blue-900/60 font-semibold mb-1 truncate">
          ${escapeHtml(product.category || "")}
        </p>

        <h2 class="text-sm font-semibold text-gray-800 leading-snug line-clamp-2 min-h-[2.5rem]">
          ${escapeHtml(product.title)}
        </h2>

        <p class="text-gray-500 text-xs mt-1 mb-3 line-clamp-2">
          ${escapeHtml(truncate(product.description, 70))}
        </p>

        <div class="mt-auto">
          <span class="text-lg font-bold text-gray-900">$${Number(product.price).toFixed(2)}</span>
        </div>

        ${
          inCart
            ? `<p class="mt-2 inline-flex items-center gap-1 text-xs font-medium text-green-700">
                 <span aria-hidden="true">&#10003;</span> ${quantity} in cart
               </p>`
            : ""
        }

        <button
          type="button"
          data-add-to-cart="${product.id}"
          class="mt-3 w-full inline-flex items-center justify-center gap-1.5 bg-blue-900 text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-blue-800 active:scale-[0.98] transition">
          ${inCart ? "Add another" : "Add to Cart"}
        </button>

        <a
          href="/src/description.html?id=${product.id}"
          class="mt-2 text-center text-xs font-medium text-gray-500 hover:text-blue-900 transition">
          View details
        </a>
      </div>
    </article>
  `;
}

function skeletonCard() {
  return `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div class="skeleton h-44 sm:h-52"></div>
      <div class="p-4 space-y-2">
        <div class="skeleton h-3 w-1/3 rounded"></div>
        <div class="skeleton h-4 w-full rounded"></div>
        <div class="skeleton h-4 w-2/3 rounded"></div>
        <div class="skeleton h-10 w-full rounded-xl mt-4"></div>
      </div>
    </div>
  `;
}

function skeletonGrid(count) {
  return Array.from({ length: count }, skeletonCard).join("");
}

function emptyState() {
  return `
    <div class="col-span-full bg-white border border-gray-100 rounded-2xl px-6 py-16 text-center">
      <div class="w-14 h-14 mx-auto rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-gray-400" fill="none"
             viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
          <path stroke-linecap="round" stroke-linejoin="round"
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
        </svg>
      </div>
      <p class="font-semibold text-gray-800">No products match your filters</p>
      <p class="text-sm text-gray-500 mt-1 mb-5">Try a different category, price range or search term.</p>
      <button type="button" data-clear-filters
              class="inline-flex items-center justify-center bg-blue-900 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-blue-800 transition">
        Clear filters
      </button>
    </div>
  `;
}

// ===============================
// RENDER
// ===============================
function renderProducts(products) {
  if (!Allproducts) return;

  lastRendered = products || [];

  if (!products || products.length === 0) {
    Allproducts.innerHTML = emptyState();
    updateResultsCount(0);
    return;
  }

  Allproducts.innerHTML = products.map(productCard).join("");
  updateResultsCount(products.length);
}

// Re-render the currently displayed products (used when the cart
// changes so the "in cart" labels stay accurate) without refetching.
function renderProductsFromState() {
  if (Allproducts) {
    Allproducts.innerHTML = lastRendered.map(productCard).join("");
  }
}

function updateResultsCount(shown) {
  const label =
    shown === 1 ? `Showing 1${allProducts.length ? ` of ${allProducts.length}` : ""} product`
                : `Showing ${shown}${allProducts.length ? ` of ${allProducts.length}` : ""} products`;

  if (resultsCount) resultsCount.textContent = label;

  const mobileCount = document.getElementById("resultsCountMobile");
  if (mobileCount) mobileCount.textContent = `${shown} shown`;
}

// ===============================
// FETCH PRODUCTS
// ===============================
async function getAllProducts() {
  if (Allproducts) Allproducts.innerHTML = skeletonGrid(6);

  try {
    // One cached request, shared by every page via api.js.
    allProducts = await api.getProducts();

    // Allow ?search=term links (e.g. the navbar search box).
    const params = new URLSearchParams(window.location.search);
    const initialSearch = params.get("search");
    if (initialSearch && searchInput) searchInput.value = initialSearch;

    await applyFilters();
  } catch (error) {
    console.error("Error fetching products:", error.message);

    if (Allproducts) {
      Allproducts.innerHTML = `
        <div class="col-span-full bg-red-50 border border-red-100 rounded-2xl px-6 py-12 text-center">
          <p class="text-sm font-medium text-red-600">${escapeHtml(error.message)}</p>
          <button type="button" onclick="location.reload()"
                  class="mt-4 inline-flex items-center justify-center bg-blue-900 text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-blue-800 transition">
            Try again
          </button>
        </div>
      `;
    }
  }
}

// ===============================
// FILTERS & SEARCH
// ===============================
// Delegates all filtering/sorting to api.js so the logic lives in
// one place and results benefit from the shared cache.
async function applyFilters() {
  const price = priceFilter ? priceFilter.value : "";

  let min;
  let max;

  if (price === "$100 - $200+") {
    min = 100;
  } else if (price && price !== "All Prices") {
    const parts = price.replace(/\$/g, "").split("-");
    min = Number(parts[0]);
    max = Number(parts[1]);
  }

  try {
    const filtered = await api.getProducts({
      category: categoryFilter ? categoryFilter.value : "All",
      search: searchInput ? searchInput.value : "",
      sort: sortFilter ? sortFilter.value : "None",
      min: min,
      max: max,
    });

    renderProducts(filtered);
  } catch (error) {
    console.error("Filter error:", error.message);
  }
}

function clearFilters() {
  if (categoryFilter) categoryFilter.value = "All";
  if (priceFilter) priceFilter.value = "All Prices";
  if (sortFilter) sortFilter.value = "None";
  if (searchInput) searchInput.value = "";
  applyFilters();
}

// ===============================
// INIT AFTER DOM CONTENT LOADED
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  Allproducts = document.getElementById("Allproducts");
  categoryFilter = document.getElementById("categoryFilter");
  priceFilter = document.getElementById("priceFilter");
  sortFilter = document.getElementById("sortFilter");
  resultsCount = document.getElementById("resultsCount");
  searchInput = document.querySelector(
    "input[placeholder='Search products...']",
  );

  // Shared cart: badge + drawer + add/remove handling.
  Cart.init();

  // Keep the "in cart" state on the cards up to date.
  Cart.onChange(() => renderProductsFromState());

  // Add-to-cart via delegation so freshly rendered cards always work.
  if (Allproducts) {
    Allproducts.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add-to-cart]");
      if (!button) return;

      const id = button.getAttribute("data-add-to-cart");
      const product = allProducts.find((p) => String(p.id) === String(id));
      if (product) Cart.add(product, 1);
    });
  }

  // Clear filters works from the sidebar button AND from the empty state.
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-clear-filters]")) clearFilters();
  });

  // Filters & search
  if (categoryFilter) categoryFilter.addEventListener("change", applyFilters);
  if (priceFilter) priceFilter.addEventListener("change", applyFilters);
  if (sortFilter) sortFilter.addEventListener("change", applyFilters);
  if (searchInput) searchInput.addEventListener("input", applyFilters);

  // Fetch products
  getAllProducts();
});
