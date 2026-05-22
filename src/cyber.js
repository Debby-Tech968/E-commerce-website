const menuicon = document.getElementById("menuicon");
const menutoggle = document.getElementById("menutoggle");
const productlist = document.getElementById("productlist");
const productlist2 = document.getElementById("productlist2");
const productlist3 = document.getElementById("productlist3");
const cartCount = document.getElementById("cartCount");
const logoutBtn = document.getElementById("logout");



let cart = [];

logoutBtn.addEventListener("click", function () {
  localStorage.removeItem("email");
  localStorage.removeItem("password");
  window.location.href = "/src/index.html";
});

// Toggle menu
menuicon.addEventListener("click", function () {
  menutoggle.classList.toggle("hidden");
});

async function getProducts() {
  try {
    // First API
    const response = await fetch("https://fakestoreapi.com/products?limit=8");
    const products = await response.json();

    // Second API
    const response2 = await fetch("https://fakestoreapi.com/products?limit=4");
    const products2 = await response2.json();

    //Thrid API
    const response3 = await fetch("https://fakestoreapi.com/products?limit=4");
    const products3 = await response3.json();

    // First Product Section
    const productCards = products.map(function (product) {
      return `
        <div class="bg-white shadow rounded flex flex-col  p-4 m-2 mt-10">
          <img src="${product.image}" alt="${product.title}" class="w-32 h-32 object-contain mb-4 p-4 mx-auto">
          <h2 class="font-semibold text-lg mb-2">${product.title}</h2>

          <p class="text-gray-500 font-light mb-2 mt-auto">${product.description.length > 60 ? product.description.slice(0, 60) + "..." : product.description}</p>
          <p class="text-blue-800 font-bold mb-2 mt-auto">$${product.price}</p>
          <a href="/src/description.html?id=${product.id}" class="bg-blue-800 text-white px-4 py-2 rounded hover:bg-blue-700 hover:text-black border border-black mt-auto md:w-65 text-center">
            View Details
          </a>

        </div>
      `;
    });

    productlist.innerHTML = productCards.join("");

    // Second Product Section
    const productCards2 = products2.map(function (product) {
      return `
        <div class="bg-blue-50 border-2 border-blue-300 rounded flex flex-col items-center text-center p-4 m-2 mt-10 shadow-lg">
          <img src="${product.image}" alt="${
            product.title
          }" class="w-40 h-40 object-contain">
          <h2 class="font-bold text-xl mb-2 text-blue-800">${product.title}</h2>
          <p class="text-gray-500 font-light mb-2 mt-auto">${product.description.length > 60 ? product.description.slice(0, 60) + "..." : product.description}</p>
          <p class="text-blue-900 font-extrabold mb-2 text-lg mt-auto">$${product.price}</p>
          <a href="/src/description.html?id=${product.id}" class="bg-blue-800 text-white px-4 py-2 rounded hover:bg-blue-700 hover:text-black border border-black mt-auto md:w-65 text-center">
            View details
          </a>
        </div>
      `;
    });

    productlist2.innerHTML = productCards2.join("");

    //Thrid product section
    const productCards3 = products3.map(function (product) {
      console.log("Product:", product);
      const discountPercent = 50;
      const discountedPrice = (
        product.price -
        (product.price * discountPercent) / 100
      ).toFixed(2);

      return `
     <div class="bg-white shadow rounded flex flex-col p-4 m-2 mt-10 w-72">
      
      <img src="${product.image}" 
           alt="${product.title}" 
           class="w-32 h-32 object-contain mb-4 p-4 mx-auto">

      <h2 class="text-[16px] mb-2">${product.title}</h2>

      <p class="text-gray-500 font-light mb-2 mt-auto">
        ${
          product.description.length > 60
            ? product.description.slice(0, 60) + "..."
            : product.description
        }
      </p>

      <!-- Price Section -->
      <div class="mb-2 mt-auto">
        <span class="text-gray-400 line-through text-sm mr-2">
          $${product.price}
        </span>
        <span class="text-red-600 font-extrabold text-lg">
          $${discountedPrice}
        </span>
        <span class="bg-red-100 text-red-600 text-xs px-2 py-1 rounded ml-2">
          -${discountPercent}%
        </span>
      </div>

      <a href="/src/description.html?id=${product.id}" 
         class="bg-blue-800 text-white px-4 py-2 rounded hover:bg-blue-700 hover:text-black border border-black mt-auto text-center">
        View Details
      </a>

    </div>
  `;
    });

    productlist3.innerHTML = productCards3.join("");
  } catch (error) {
    console.error("Error:", error.message);
  }
}



// ===============================
// CATEGORY FILTER SYSTEM
// ===============================

const categories = document.querySelectorAll(".category");

categories.forEach(category => {
  category.addEventListener("click", async function () {

    const selectedCategory = this.dataset.category;

    try {
      const response = await fetch(
        `https://fakestoreapi.com/products/category/${selectedCategory}`
      );

      const products = await response.json();

      // If category has no products
      if (!products || products.length === 0) {
        productlist.innerHTML = `
          <p class="text-center text-red-600 text-xl col-span-4 mt-10">
            No products available in this category.
          </p>
        `;
        return;
      }

      const productCards = products.map(product => {
        return `
          <div class="bg-white shadow rounded flex flex-col p-4 m-2 mt-10">
            <img src="${product.image}" 
                 class="w-32 h-32 object-contain mb-4 p-4 mx-auto">

            <h2 class="font-semibold text-lg mb-2">
              ${product.title}
            </h2>

            <p class="text-blue-800 font-bold mt-auto">
              $${product.price}
            </p>

            <a href="/src/description.html?id=${product.id}" 
              class="bg-blue-800 text-white px-4 py-2 rounded hover:bg-blue-700 hover:text-black border border-black mt-auto text-center">
              View Details
           </a>
          </div>
        `;
      });

      productlist.innerHTML = productCards.join("");

    } catch (error) {
      productlist.innerHTML = `
        <p class="text-center text-red-600 text-xl col-span-4 mt-10">
          Something went wrong. Please try again.
        </p>
      `;
    }

  });
});

getProducts();
