/* =============================================================
 * api.js — Centralised Fake Store API client
 * -------------------------------------------------------------
 * One place to talk to the Fake Store API, so every page shares
 * the same base URL, caching, timeout and error handling instead
 * of scattering raw `fetch()` calls around the codebase.
 *
 * Load this BEFORE any page script:
 *   <script src="api.js"></script>
 *
 * Public API (available as both `FakeStore` and `window.api`):
 *   api.getProducts({ limit, category, search, sort, min, max })
 *   api.getProduct(id)
 *   api.getCategories()
 *   api.getProductsByCategory(category, { limit })
 *   api.normalizeCategory(name)
 *   api.clearCache()
 * ============================================================= */
(function (global) {
  "use strict";

  const BASE_URL = "https://fakestoreapi.com";

  // How long a cache entry stays fresh (5 minutes).
  const CACHE_TTL = 5 * 60 * 1000;

  // Give up on a single request after this long.
  const REQUEST_TIMEOUT = 10000;

  // How many extra attempts on network / 5xx failures.
  const MAX_RETRIES = 2;

  const CACHE_PREFIX = "fakestore:cache:";

  // In-memory cache so a second read on the same page never hits the network.
  const memoryCache = new Map();

  /* -----------------------------------------------------------
   * Cache helpers
   * --------------------------------------------------------- */
  function readCache(key) {
    // Memory first.
    const inMemory = memoryCache.get(key);
    if (inMemory && Date.now() < inMemory.expires) return inMemory.value;
    memoryCache.delete(key);

    // Then localStorage (survives page navigation).
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || Date.now() >= parsed.expires) {
        localStorage.removeItem(CACHE_PREFIX + key);
        return null;
      }
      memoryCache.set(key, parsed);
      return parsed.value;
    } catch {
      // Private mode / storage full / corrupt JSON — just skip the cache.
      return null;
    }
  }

  function writeCache(key, value) {
    const entry = { value: value, expires: Date.now() + CACHE_TTL };
    memoryCache.set(key, entry);
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
    } catch {
      // Quota exceeded or storage unavailable — memory cache still works.
    }
  }

  function clearCache() {
    memoryCache.clear();
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(CACHE_PREFIX))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
  }

  /* -----------------------------------------------------------
   * Fetch with timeout + retry
   * --------------------------------------------------------- */
  class ApiError extends Error {
    constructor(message, status, url) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.url = url;
    }
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // De-duplicate concurrent identical requests. Without this, three
  // simultaneous getProducts() calls (e.g. from Promise.all) would all
  // miss the cache and fire three separate network requests.
  const inFlight = new Map();

  async function fetchJSON(path, options) {
    if (inFlight.has(path)) return inFlight.get(path);

    const promise = performFetchJSON(path, options);
    inFlight.set(path, promise);

    try {
      return await promise;
    } finally {
      inFlight.delete(path);
    }
  }

  async function performFetchJSON(path, options) {
    const url = BASE_URL + path;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await fetchWithTimeout(url, options, REQUEST_TIMEOUT);

        // 4xx are not worth retrying (bad id, unknown category, ...).
        if (response.status >= 400 && response.status < 500) {
          throw new ApiError(
            response.status === 404
              ? "Resource not found."
              : "Request failed (" + response.status + ").",
            response.status,
            url,
          );
        }

        if (!response.ok) {
          throw new ApiError(
            "Server error (" + response.status + ").",
            response.status,
            url,
          );
        }

        return await response.json();
      } catch (error) {
        lastError = error;

        // A 404/4xx is final — do not retry.
        if (error instanceof ApiError && error.status < 500) throw error;

        if (attempt < MAX_RETRIES) {
          // Small backoff: 300ms, 600ms...
          await sleep(300 * (attempt + 1));
          continue;
        }
      }
    }

    if (lastError instanceof ApiError) throw lastError;
    throw new ApiError(
      "Could not reach the store. Please check your connection.",
      0,
      url,
    );
  }

  /* -----------------------------------------------------------
   * Category helpers
   * -------------------------------------------------------------
   * Fake Store uses names like "men's clothing"; the UI shows
   * "Men's Clothing". Compare case-insensitively everywhere.
   * --------------------------------------------------------- */
  function normalizeCategory(name) {
    return String(name || "")
      .trim()
      .toLowerCase();
  }

  /* -----------------------------------------------------------
   * Sorting helper
   * --------------------------------------------------------- */
  function sortProducts(products, sort) {
    const sorted = products.slice();
    switch (sort) {
      case "Name A-Z":
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case "Name Z-A":
        return sorted.sort((a, b) => b.title.localeCompare(a.title));
      case "Price Low-High":
        return sorted.sort((a, b) => a.price - b.price);
      case "Price High-Low":
        return sorted.sort((a, b) => b.price - a.price);
      default:
        return sorted;
    }
  }

  /* -----------------------------------------------------------
   * Public API
   * --------------------------------------------------------- */
  async function getProducts(options) {
    const opts = options || {};
    const cached = readCache("products");

    let products;
    if (cached) {
      products = cached;
    } else {
      products = await fetchJSON("/products");
      if (!Array.isArray(products)) {
        throw new ApiError("Unexpected response from the store.", 0, BASE_URL);
      }
      writeCache("products", products);
    }

    let result = products;

    // Filter by category (case-insensitive).
    if (opts.category && normalizeCategory(opts.category) !== "all") {
      const wanted = normalizeCategory(opts.category);
      result = result.filter((p) => normalizeCategory(p.category) === wanted);
    }

    // Filter by free-text search across title and category.
    if (opts.search) {
      const term = String(opts.search).toLowerCase();
      result = result.filter(
        (p) =>
          String(p.title || "")
            .toLowerCase()
            .includes(term) ||
          String(p.category || "")
            .toLowerCase()
            .includes(term),
      );
    }

    // Filter by price range.
    if (typeof opts.min === "number") {
      result = result.filter((p) => p.price >= opts.min);
    }
    if (typeof opts.max === "number") {
      result = result.filter((p) => p.price <= opts.max);
    }

    // Sort.
    result = sortProducts(result, opts.sort);

    // Limit.
    if (typeof opts.limit === "number" && opts.limit > 0) {
      result = result.slice(0, opts.limit);
    }

    return result;
  }

  async function getProduct(id) {
    if (id === null || id === undefined || id === "") {
      throw new ApiError("No product id supplied.", 400, BASE_URL);
    }
    return fetchJSON("/products/" + encodeURIComponent(id));
  }

  async function getCategories() {
    const cached = readCache("categories");
    if (cached) return cached;

    const categories = await fetchJSON("/products/categories");
    writeCache("categories", categories);
    return categories;
  }

  async function getProductsByCategory(category, options) {
    return getProducts({
      ...(options || {}),
      category: category,
    });
  }

  global.FakeStore = {
    BASE_URL: BASE_URL,
    ApiError: ApiError,
    getProducts: getProducts,
    getProduct: getProduct,
    getCategories: getCategories,
    getProductsByCategory: getProductsByCategory,
    normalizeCategory: normalizeCategory,
    clearCache: clearCache,
  };

  // Convenience alias.
  global.api = global.FakeStore;
})(window);
