function toggleMenu() {
  const nav = document.getElementById("navMenu");
  const button = document.getElementById("menuButton");
  nav.classList.toggle("active");
  const isOpen = nav.classList.contains("active");
  button.setAttribute("aria-expanded", String(isOpen));
  button.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
}

document.getElementById("menuButton").addEventListener("click", toggleMenu);
document.getElementById("searchInput").addEventListener("input", searchProducts);
document.getElementById("siteSearchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  searchProducts();
});
document.getElementById("shareButton").addEventListener("click", shareWebsite);

async function shareWebsite() {
  const shareStatus = document.getElementById("shareStatus");
  const fallbackLink = document.getElementById("shareFallbackLink");
  const url = document.querySelector('link[rel="canonical"]').href;
  const shareData = {
    title: "Tenzy-Hub",
    text: "Explore Tenzy-Hub’s useful product recommendations.",
    url,
  };

  shareStatus.hidden = true;
  fallbackLink.hidden = true;

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }
      console.error("Could not open the system share sheet:", error);
    }
  }

  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(url);
      shareStatus.textContent = "Website link copied. Send it to a friend.";
      shareStatus.hidden = false;
      return;
    } catch (error) {
      console.error("Could not copy the website link:", error);
    }
  }

  fallbackLink.href = url;
  fallbackLink.textContent = url;
  fallbackLink.hidden = false;
  shareStatus.textContent = "Copy this website link to share it:";
  shareStatus.hidden = false;
}

document.querySelectorAll("#navMenu a").forEach((link) => {
  link.addEventListener("click", () => {
    const nav = document.getElementById("navMenu");
    const button = document.getElementById("menuButton");
    nav.classList.remove("active");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open navigation");
  });
});

let currentProducts = [];
let showAllProducts = false;

function safeHttpsUrl(value) {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function isValidProduct(product) {
  return product
    && typeof product.name === "string"
    && typeof product.category === "string"
    && typeof product.summary === "string"
    && typeof product.reason === "string"
    && typeof product.sourceName === "string"
    && safeHttpsUrl(product.officialUrl)
    && (!product.affiliateUrl || safeHttpsUrl(product.affiliateUrl))
    && !Number.isNaN(Date.parse(product.checkedAt));
}

async function loadProductRecommendations() {
  const status = document.getElementById("updatesStatus");
  const notificationSummary = document.getElementById("notificationSummary");

  try {
    const response = await fetch("product-recommendations.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Product recommendations request failed (${response.status})`);
    }

    const recommendations = await response.json();
    if (!Array.isArray(recommendations.items) || !recommendations.items.every(isValidProduct)) {
      throw new Error("The product recommendations file has an invalid format");
    }

    currentProducts = recommendations.items;
    const seenKeys = readSeenProductKeys();
    const unread = seenKeys === null
      ? currentProducts.slice(0, 1)
      : currentProducts.filter((product) => !seenKeys.has(getProductKey(product)));
    renderNotifications(recommendations, new Set(unread.map(getProductKey)));
    searchProducts();

    if (currentProducts.length === 0) {
      status.textContent = "No product recommendations have been published yet.";
      notificationSummary.textContent = "There are no product picks yet.";
      return;
    }

    const checkedAt = new Date(recommendations.updatedAt);
    status.textContent = Number.isNaN(checkedAt.valueOf())
      ? `Showing ${Math.min(6, currentProducts.length)} of ${currentProducts.length} product picks.`
      : `Recommendations checked ${checkedAt.toLocaleString()}. Showing ${Math.min(6, currentProducts.length)} of ${currentProducts.length}.`;
  } catch (error) {
    console.error("Could not load product recommendations:", error);
    status.textContent = "Product recommendations are temporarily unavailable.";
    notificationSummary.textContent = "Product notifications are temporarily unavailable.";
  }
}

function searchProducts() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const matchingProducts = currentProducts
    .map((product, index) => ({ product, index }))
    .filter(({ product }) => `${product.name} ${product.category} ${product.summary} ${product.reason}`.toLowerCase().includes(query));
  const showAll = showAllProducts || query.length > 0;
  const visibleProducts = showAll ? matchingProducts : matchingProducts.slice(0, 6);

  document.getElementById("productRecommendations")
    .replaceChildren(...visibleProducts.map(({ product, index }) => createProductCard(product, index)));

  const hasProducts = currentProducts.length > 0;
  const emptyState = document.getElementById("productEmptyState");
  const noSearchResults = document.getElementById("noSearchResults");
  const showAllButton = document.getElementById("showUpdatesButton");
  emptyState.hidden = hasProducts;
  noSearchResults.hidden = !hasProducts || matchingProducts.length > 0 || !query;
  showAllButton.hidden = !hasProducts || hasProducts && currentProducts.length <= 6 || Boolean(query);
  showAllButton.setAttribute("aria-expanded", String(showAllProducts));
  showAllButton.textContent = showAllProducts
    ? "Show fewer product picks"
    : `Show all ${currentProducts.length} product picks`;

  document.getElementById("searchStatus").textContent = query
    ? `${matchingProducts.length} product pick${matchingProducts.length === 1 ? "" : "s"} found.`
    : "Search published product recommendations.";
}

const seenProductStorageKey = "tenzyHubSeenProductRecommendations";

function getProductKey(product) {
  return product.id || [product.name, product.officialUrl, product.checkedAt].join("|");
}

function readSeenProductKeys() {
  try {
    const savedKeys = localStorage.getItem(seenProductStorageKey);
    if (savedKeys === null) {
      return null;
    }

    const parsedKeys = JSON.parse(savedKeys);
    if (!Array.isArray(parsedKeys)) {
      throw new TypeError("Saved product notifications must be an array");
    }
    return new Set(parsedKeys.filter((key) => typeof key === "string"));
  } catch (error) {
    console.warn("Could not read saved product notifications:", error);
    return new Set();
  }
}

function saveSeenProductKeys(products) {
  try {
    localStorage.setItem(seenProductStorageKey, JSON.stringify(products.map(getProductKey)));
    return true;
  } catch (error) {
    console.warn("Could not save viewed product notifications:", error);
    return false;
  }
}

function renderNotifications(recommendations, unreadKeys) {
  const badge = document.getElementById("notificationBadge");
  const summary = document.getElementById("notificationSummary");
  const list = document.getElementById("notificationList");
  const unreadCount = unreadKeys.size;

  badge.hidden = unreadCount === 0;
  badge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
  notificationButton.setAttribute(
    "aria-label",
    unreadCount > 0
      ? `Open product notifications, ${unreadCount} new`
      : "Open product notifications"
  );

  summary.textContent = unreadCount > 0
    ? `${unreadCount} new product recommendation${unreadCount === 1 ? "" : "s"}.`
    : recommendations.items.length > 0
      ? "You’re up to date with product picks."
      : "There are no product picks yet.";

  const notifications = recommendations.items.slice(0, 5).map((product, index) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "notification-item";
    link.href = `#product-recommendation-${index}`;

    const source = document.createElement("span");
    source.className = "notification-source";
    source.textContent = product.category;
    link.append(source);

    if (unreadKeys.has(getProductKey(product))) {
      const label = document.createElement("span");
      label.className = "notification-new";
      label.textContent = "NEW";
      link.append(label);
    }

    const title = document.createElement("span");
    title.className = "notification-title";
    title.textContent = product.name;
    link.append(title);
    item.append(link);
    return item;
  });
  list.replaceChildren(...notifications);
}

function createProductCard(product, index) {
  const article = document.createElement("article");
  article.className = "update-card product-card";
  article.id = `product-recommendation-${index}`;
  article.dataset.searchable = "";

  const category = document.createElement("p");
  category.className = "update-source";
  category.textContent = product.category;
  article.append(category);

  const title = document.createElement("h3");
  title.textContent = product.name;
  article.append(title);

  const summary = document.createElement("p");
  summary.className = "update-summary";
  summary.textContent = product.summary;
  article.append(summary);

  const reasonTitle = document.createElement("h4");
  reasonTitle.className = "product-reason-title";
  reasonTitle.textContent = "Why it may help";
  article.append(reasonTitle);

  const reason = document.createElement("p");
  reason.className = "product-reason";
  reason.textContent = product.reason;
  article.append(reason);

  const source = document.createElement("p");
  source.className = "update-date";
  const date = new Date(product.checkedAt);
  source.textContent = `Source: ${product.sourceName} · Checked ${date.toLocaleDateString()}`;
  article.append(source);

  const officialUrl = safeHttpsUrl(product.officialUrl);
  if (officialUrl) {
    article.append(createExternalLink(officialUrl, "Official product details"));
  }

  const affiliateUrl = safeHttpsUrl(product.affiliateUrl);
  if (affiliateUrl) {
    const disclosure = document.createElement("p");
    disclosure.className = "affiliate-card-disclosure";
    disclosure.textContent = "Affiliate link: Tenzy-Hub may earn a commission if you buy.";
    article.append(disclosure);

    const affiliateLink = createExternalLink(affiliateUrl, "View offer");
    affiliateLink.classList.add("product-offer-link");
    article.append(affiliateLink);
  }

  return article;
}

function createExternalLink(url, label) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer sponsored";
  link.textContent = label;
  return link;
}

const notificationWidget = document.getElementById("notificationWidget");
const notificationButton = document.getElementById("notificationButton");
const notificationPanel = document.getElementById("notificationPanel");
const showUpdatesButton = document.getElementById("showUpdatesButton");

showUpdatesButton.addEventListener("click", () => {
  showAllProducts = !showAllProducts;
  searchProducts();
});

notificationButton.addEventListener("click", () => {
  const isOpening = notificationPanel.hidden;
  notificationPanel.hidden = !isOpening;
  notificationButton.setAttribute("aria-expanded", String(isOpening));

  if (isOpening && saveSeenProductKeys(currentProducts)) {
    document.getElementById("notificationBadge").hidden = true;
    notificationButton.setAttribute("aria-label", "Open product notifications");
    document.getElementById("notificationSummary").textContent =
      "You’re up to date with product picks.";
    document.querySelectorAll(".notification-new").forEach((label) => label.remove());
  }
});

notificationPanel.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("a")) {
    notificationPanel.hidden = true;
    notificationButton.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("click", (event) => {
  if (!notificationWidget.contains(event.target)) {
    notificationPanel.hidden = true;
    notificationButton.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !notificationPanel.hidden) {
    notificationPanel.hidden = true;
    notificationButton.setAttribute("aria-expanded", "false");
    notificationButton.focus();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    loadProductRecommendations();
  }
});

let installPrompt = null;
const installAppButton = document.getElementById("installAppButton");
const installHelp = document.getElementById("installHelp");

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});

installAppButton.addEventListener("click", async () => {
  if (!installPrompt) {
    installHelp.hidden = !installHelp.hidden;
    return;
  }

  try {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
  } catch (error) {
    console.error("Could not open the Tenzy-Hub install prompt:", error);
  }
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installAppButton.hidden = true;
  installHelp.hidden = true;
});

if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) {
  installAppButton.hidden = true;
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch((error) => {
        console.error("Could not register the Tenzy-Hub offline app:", error);
      });
  });
}

loadProductRecommendations();
window.setInterval(() => {
  if (document.visibilityState === "visible") {
    loadProductRecommendations();
  }
}, 5 * 60 * 1000);
