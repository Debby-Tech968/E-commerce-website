// ===============================
// STATE
// ===============================
let allProducts = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];

let Allproducts;
let categoryFilter;
let priceFilter;
let sortFilter;
let searchInput;
let cartIcons; // both desktop & mobile icons
let cartCounts; // both desktop & mobile badges
let cartModal;

// ===============================
// FETCH PRODUCTS
// ===============================
async function getAllProducts() {
  try {
    // One cached request, shared by every page via api.js.
    allProducts = await api.getProducts();
    updateCartCount();
    renderCart();
    applyFilters(); // render using the current filter values
  } catch (error) {
    console.error("Error fetching products:", error.message);

    if (Allproducts) {
      Allproducts.innerHTML = `
        <p class="col-span-full text-center text-red-600 text-lg mt-10">
          ${error.message}
        </p>
      `;
    }
  }
}

// ===============================
// RENDER PRODUCTS (Disable button if already in cart)
// ===============================
function renderProducts(products) {
  const savedCart = JSON.parse(localStorage.getItem("cart")) || [];

  Allproducts.innerHTML = products
    .map((product) => {
      const inCart = savedCart.find((item) => item.id === product.id);
      return `
        <div class="bg-white shadow rounded p-4 flex flex-col gap-2">
          <img src="${product.image}" class="w-32 h-32 object-contain mx-auto">
          <h2 class="text-gray-500 text-sm line-clamp-2">${product.title}</h2>
          <p class="font-bold text-blue-800">$${product.price}</p>
          <button 
            class="bg-blue-800 text-white px-4 py-2 rounded hover:bg-blue-700 transition
              ${inCart ? "opacity-50 cursor-not-allowed" : ""}"
            onclick="addToCart(${product.id}, this)"
            ${inCart ? "disabled" : ""}>
            ${inCart ? "Added to Cart ✅" : "Add to Cart"}
          </button>
        </div>
      `;
    })
    .join("");
}

// ===============================
// ADD TO CART (Disable button after adding)
// ===============================
function addToCart(id, btn) {
  const product = allProducts.find((p) => p.id === id);

  const existingIndex = cart.findIndex((item) => item.id === id);
  if (existingIndex >= 0) {
    // Should not happen because button is disabled, but safeguard
    return;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  localStorage.setItem("cart", JSON.stringify(cart));

  // Disable the button after adding
  if (btn) {
    btn.textContent = "Added to Cart ✅";
    btn.disabled = true;
    btn.classList.add("opacity-50", "cursor-not-allowed");
  }

  updateCartCount();
  renderCart();
}

// ===============================
// CART FUNCTIONS
// ===============================
function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartCount();
  renderCart();
  renderProducts(allProducts); // Re-render buttons
}

function updateQuantity(id, change) {
  const item = cart.find((p) => p.id === id);
  if (!item) return;

  item.quantity += change;

  if (item.quantity <= 0) {
    removeFromCart(id);
  } else {
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
    renderCart();
  }
}

// ===============================
// UPDATE CART COUNT (Desktop + Mobile)
// ===============================
function updateCartCount() {
  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  cartCounts.forEach((badge) => {
    badge.textContent = totalItems;
  });
}

// ===============================
// RENDER CART MODAL (Responsive Drawer)
// ===============================
function renderCart() {
  if (cart.length === 0) {
    cartModal.innerHTML = `
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-xl font-bold">Your Cart</h2>
        <button onclick="closeCart()" class="text-2xl">&times;</button>
      </div>
      <p class="text-gray-500">Your cart is empty.</p>
    `;
    return;
  }

  const totalPrice = cart.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  );

  cartModal.innerHTML = `
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-xl font-bold">Your Cart</h2>
      <button onclick="closeCart()" class="text-2xl">&times;</button>
    </div>

    ${cart
      .map(
        (item) => `
        <div class="flex justify-between items-center mb-4">
          <div class="flex gap-3">
            <img src="${item.image}" class="w-14 h-14 object-contain">
            <div>
              <p class="text-sm line-clamp-2">${item.title}</p>
              <p class="font-bold">$${(item.price * item.quantity).toFixed(2)}</p>
              <div class="flex items-center gap-2 mt-1">
                <button class="bg-gray-200 px-2 rounded" onclick="updateQuantity(${item.id}, -1)">−</button>
                <span>${item.quantity}</span>
                <button class="bg-gray-200 px-2 rounded" onclick="updateQuantity(${item.id}, 1)">+</button>
              </div>
            </div>
          </div>
          <button class="text-red-500 font-bold" onclick="removeFromCart(${item.id})">×</button>
        </div>
      `,
      )
      .join("")}

    <hr class="my-4">

    <div class="flex justify-between font-bold text-lg">
      <span>Total:</span>
      <span>$${totalPrice.toFixed(2)}</span>
    </div>

    <button onclick="checkout()" class="bg-blue-800 text-white py-3 rounded w-full mt-6 hover:bg-blue-700 transition">
      Checkout
    </button>
  `;
}

// ===============================
// OPEN / CLOSE CART
// ===============================
function openCart() {
  cartModal.classList.remove("translate-x-full");
}
function closeCart() {
  cartModal.classList.add("translate-x-full");
}

// ===============================
// CHECKOUT
// ===============================
function checkout() {
  if (cart.length === 0) return;

  alert("Payment Successful ✅");

  cart = [];
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartCount();
  renderCart();
  renderProducts(allProducts);
  closeCart();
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

// ===============================
// INIT AFTER DOM CONTENT LOADED
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  Allproducts = document.getElementById("Allproducts");
  categoryFilter = document.getElementById("categoryFilter");
  priceFilter = document.getElementById("priceFilter");
  sortFilter = document.getElementById("sortFilter");
  searchInput = document.querySelector(
    "input[placeholder='Search products...']",
  );

  // Select BOTH desktop & mobile cart icons & badges
  cartIcons = document.querySelectorAll("nav img[src*='Cart']");
  cartCounts = document.querySelectorAll("nav .relative span");

  // Create responsive cart modal
  cartModal = document.createElement("div");
  cartModal.className =
    "fixed inset-y-0 right-0 w-full sm:max-w-md bg-white shadow-2xl p-5 overflow-y-auto transition-transform duration-300 transform translate-x-full z-50";
  document.body.appendChild(cartModal);

  // Add event listeners to open cart from any icon
  cartIcons.forEach((icon) => icon.addEventListener("click", openCart));

  // Filters & search
  if (categoryFilter) categoryFilter.addEventListener("change", applyFilters);
  if (priceFilter) priceFilter.addEventListener("change", applyFilters);
  if (sortFilter) sortFilter.addEventListener("change", applyFilters);
  if (searchInput) searchInput.addEventListener("input", applyFilters);

  // Fetch products
  getAllProducts();
});
