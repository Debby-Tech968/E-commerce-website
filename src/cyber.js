// ===============================
// ELEMENTS
// ===============================
const menuicon = document.getElementById("menuicon");
const menutoggle = document.getElementById("menutoggle");
const productlist = document.getElementById("productlist");
const productlist2 = document.getElementById("productlist2");
const productlist3 = document.getElementById("productlist3");
const logoutBtn = document.getElementById("logout");

// ===============================
// HELPERS
// ===============================
// Safely shorten an API description for the product cards.
function truncate(text, maxLength) {
  const value = String(text == null ? "" : text);
  return value.length > maxLength ? value.slice(0, maxLength) + "..." : value;
}

// Shared, responsive product card used by every section on this page.
function productCard(product, options) {
  const opts = options || {};
  const hasDiscount = typeof opts.discountPercent === "number";
  const finalPrice = hasDiscount
    ? (product.price - (product.price * opts.discountPercent) / 100).toFixed(2)
    : product.price;

  return `
    <article class="fade-in-up group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col ${
      opts.accent ? "ring-1 ring-blue-100" : ""
    }">
      <div class="relative bg-gray-50 flex items-center justify-center h-40 sm:h-48 p-6">
        <img
          src="${product.image}"
          alt="${truncate(product.title, 60)}"
          loading="lazy"
          class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105">
        ${
          hasDiscount
            ? `<span class="absolute top-3 left-3 bg-red-500 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">-${opts.discountPercent}%</span>`
            : ""
        }
      </div>

      <div class="p-4 flex flex-col flex-1">
        <p class="text-[11px] uppercase tracking-wider text-blue-900/60 font-semibold mb-1 truncate">
          ${product.category || ""}
        </p>

        <h2 class="text-sm font-semibold text-gray-800 leading-snug line-clamp-2 min-h-[2.5rem]">
          ${product.title}
        </h2>

        <p class="text-gray-500 text-xs mt-1 mb-3 line-clamp-2">
          ${truncate(product.description, 70)}
        </p>

        <div class="mt-auto">
          ${
            hasDiscount
              ? `<span class="block text-gray-400 line-through text-xs">$${product.price}</span>`
              : ""
          }
          <span class="text-lg font-bold text-gray-900">$${finalPrice}</span>
        </div>

        <a
          href="/src/description.html?id=${product.id}"
          class="mt-3 inline-flex items-center justify-center gap-1.5 bg-blue-900 text-white text-sm font-medium px-4 py-2.5 rounded-xl hover:bg-blue-800 active:scale-[0.98] transition">
          View Details
          <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
    </article>
  `;
}

// Placeholder shown while products are in flight.
function skeletonCard() {
  return `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div class="skeleton h-40 sm:h-48"></div>
      <div class="p-4 space-y-2">
        <div class="skeleton h-3 w-1/3 rounded"></div>
        <div class="skeleton h-4 w-full rounded"></div>
        <div class="skeleton h-4 w-2/3 rounded"></div>
        <div class="skeleton h-9 w-full rounded-xl mt-4"></div>
      </div>
    </div>
  `;
}

function skeletonGrid(count) {
  return Array.from({ length: count }, skeletonCard).join("");
}

function messageBlock(message, tone) {
  const styles =
    tone === "error"
      ? "text-red-600 bg-red-50 border-red-100"
      : "text-gray-600 bg-gray-50 border-gray-100";

  return `
    <div class="col-span-full border rounded-2xl px-6 py-12 text-center ${styles}">
      <p class="text-sm font-medium">${message}</p>
    </div>
  `;
}

// ===============================
// SECTIONS
// ===============================
// All three sections read from the same cached request in api.js,
// so the network is hit once instead of three separate times.
async function getProducts() {
  productlist.innerHTML = skeletonGrid(4);
  productlist2.innerHTML = skeletonGrid(4);
  productlist3.innerHTML = skeletonGrid(4);

  try {
    const [products, products2, products3] = await Promise.all([
      api.getProducts({ limit: 8 }),
      api.getProducts({ limit: 4 }),
      api.getProducts({ limit: 4 }),
    ]);

    productlist.innerHTML = products
      .slice(0, 8)
      .map((product) => productCard(product))
      .join("");

    productlist2.innerHTML = products2
      .slice(0, 4)
      .map((product) => productCard(product, { accent: true }))
      .join("");

    productlist3.innerHTML = products3
      .slice(0, 4)
      .map((product) => productCard(product, { discountPercent: 50 }))
      .join("");
  } catch (error) {
    console.error("Error:", error.message);
    const block = messageBlock(error.message, "error");
    productlist.innerHTML = block;
    productlist2.innerHTML = messageBlock("", "plain");
    productlist3.innerHTML = messageBlock("", "plain");

    // Keep the layout tidy if the API is unreachable.
    productlist2.innerHTML = "";
    productlist3.innerHTML = "";
  }
}

// ===============================
// CATEGORY FILTER
// ===============================
const categories = document.querySelectorAll(".category");

function setActiveCategory(activeTile) {
  categories.forEach((tile) => {
    tile.classList.remove("border-blue-900", "ring-1", "ring-blue-900", "bg-blue-50");
    tile.classList.add("border-gray-200");
  });

  if (activeTile) {
    activeTile.classList.remove("border-gray-200");
    activeTile.classList.add("border-blue-900", "ring-1", "ring-blue-900", "bg-blue-50");
  }
}

categories.forEach((category) => {
  category.addEventListener("click", async function () {
    const selectedCategory = this.dataset.category;
    setActiveCategory(this);

    productlist.innerHTML = skeletonGrid(4);

    try {
      const products = await api.getProductsByCategory(selectedCategory);

      if (!products || products.length === 0) {
        productlist.innerHTML = messageBlock(
          "No products available in this category yet.",
          "plain"
        );
        return;
      }

      productlist.innerHTML = products
        .map((product) => productCard(product))
        .join("");

      // Bring the results into view on smaller screens.
      productlist.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      console.error(error);
      productlist.innerHTML = messageBlock(
        "Something went wrong loading this category. Please try again.",
        "error"
      );
    }
  });
});

// ===============================
// INIT
// ===============================
if (logoutBtn) {
  logoutBtn.addEventListener("click", function () {
    localStorage.removeItem("email");
    localStorage.removeItem("password");
    localStorage.removeItem("currentUser");
    window.location.href = "/src/index.html";
  });
}

if (menuicon && menutoggle) {
  menuicon.addEventListener("click", function () {
    const isHidden = menutoggle.classList.contains("hidden");

    if (isHidden) {
      menutoggle.classList.remove("hidden");
      menutoggle.style.display = "flex";
    } else {
      menutoggle.classList.add("hidden");
      menutoggle.style.display = "";
    }
  });
}

Cart.init();
getProducts();
