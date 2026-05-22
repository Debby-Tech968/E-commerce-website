const productContainer = document.getElementById("productDetails");

// Get ID from URL
const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

async function getProduct() {
  try {
    const response = await fetch(
      `https://fakestoreapi.com/products/${productId}`,
    );

    const product = await response.json();

    if (!product || !product.id) {
      productContainer.innerHTML = `
        <p class="text-red-600 text-xl text-center w-full mt-10">
          Product not found.
        </p>
      `;
      return;
    }

    // Use the original price
    const price = product.price;

    productContainer.innerHTML = `
      <div class="flex-1 flex justify-center">
        <img src="${product.image}" class="w-80 h-80 object-contain">
      </div>

      <div class="flex-1 flex flex-col gap-4">
        <h1 class="text-3xl font-bold">${product.title}</h1>

        <p class="text-gray-600">${product.description}</p>

        <div class="flex items-center gap-4 mt-2">
          <span class="text-red-600 text-2xl font-bold">
            $${price}
          </span>
        </div>

        <div class="flex items-center gap-4 mt-2">
          <label for="quantity" class="font-medium">Quantity:</label>
          <input type="number" id="quantity" min="1" value="1" class="border px-2 py-1 w-16 rounded">
        </div>

        <button id="addToCartBtn" 
                class="bg-blue-800 text-white px-6 py-3 rounded mt-4 hover:bg-blue-700">
          Add to Cart
        </button>
      </div>
    `;

    // Add to cart functionality
    const addBtn = document.getElementById("addToCartBtn");
    addBtn.addEventListener("click", () => {
      const quantity = parseInt(document.getElementById("quantity").value) || 1;

      let cart = JSON.parse(localStorage.getItem("cart")) || [];

      const cartItem = {
        id: product.id,
        title: product.title,
        price: price,
        image: product.image,
        quantity: quantity,
      };

      const existingIndex = cart.findIndex((item) => item.id === product.id);
      if (existingIndex >= 0) {
        cart[existingIndex].quantity += quantity;
      } else {
        cart.push(cartItem);
      }

      localStorage.setItem("cart", JSON.stringify(cart));

      // Redirect to product page after adding to cart
      window.location.href = "product.html";
    });
  } catch (error) {
    productContainer.innerHTML = `
      <p class="text-red-600 text-xl text-center w-full mt-10">
        Something went wrong. Please try again.
      </p>
    `;
  }
}

getProduct();
