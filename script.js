function toggleMenu() {
  const nav = document.getElementById("navMenu");
  const button = document.getElementById("menuButton");
  nav.classList.toggle("active");
  const isOpen = nav.classList.contains("active");
  button.setAttribute("aria-expanded", String(isOpen));
  button.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
}

document.getElementById("menuButton").addEventListener("click", toggleMenu);
document.getElementById("searchInput").addEventListener("input", searchContent);
document.getElementById("siteSearchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  searchContent();
});


function searchContent() {
  const input = document
    .getElementById("searchInput")
    .value
    .toLowerCase();
  renderUpdateCards();
  const searchableItems = document.querySelectorAll("[data-searchable]");
  const status = document.getElementById("searchStatus");
  let visibleItems = 0;

  searchableItems.forEach((item) => {
    const matches = item.textContent.toLowerCase().includes(input);
    item.hidden = !matches;
    if (matches) {
      visibleItems += 1;
    }
  });

  status.textContent = input
    ? `${visibleItems} result${visibleItems === 1 ? "" : "s"} found.`
    : "Search across updates, projects, and learning.";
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

let currentUpdates = [];
let showAllUpdates = false;

async function loadTechnologyUpdates() {
  const container = document.getElementById("technologyUpdates");
  const status = document.getElementById("updatesStatus");
  const notificationSummary = document.getElementById("notificationSummary");

  try {
    const response = await fetch("technology-updates.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Update request failed (${response.status})`);
    }

    const updates = await response.json();
    if (!Array.isArray(updates.items)) {
      throw new Error("The updates file has an invalid format");
    }

    currentUpdates = updates.items;
    const seenUpdateKeys = readSeenUpdateKeys();
    const unreadUpdates = seenUpdateKeys === null
      ? updates.items.slice(0, 1)
      : updates.items.filter((update) => !seenUpdateKeys.has(getUpdateKey(update)));
    const unreadKeys = new Set(unreadUpdates.map(getUpdateKey));
    renderNotifications(updates, unreadKeys);
    searchContent();

    if (updates.items.length === 0) {
      status.textContent = "No technology updates have been published yet.";
      return;
    }

    const updatedAt = new Date(updates.updatedAt);
    const feedStatus = Number.isNaN(updatedAt.valueOf())
      ? "Latest stories are shown below."
      : `Feed checked ${updatedAt.toLocaleString()}.`;
    status.textContent = `${feedStatus} Showing ${Math.min(6, updates.items.length)} of ${updates.items.length} stories.`;
  } catch (error) {
    console.error("Could not load technology updates:", error);
    status.textContent = "Technology updates are temporarily unavailable.";
    notificationSummary.textContent = "Notifications are temporarily unavailable.";
  }
}

function renderUpdateCards() {
  const container = document.getElementById("technologyUpdates");
  const showUpdatesButton = document.getElementById("showUpdatesButton");
  const hasSearch = document.getElementById("searchInput").value.trim().length > 0;
  const showAll = showAllUpdates || hasSearch;
  const visibleUpdates = showAll ? currentUpdates : currentUpdates.slice(0, 6);

  container.replaceChildren(...visibleUpdates.map(createUpdateCard));
  showUpdatesButton.hidden = currentUpdates.length <= 6 || hasSearch;
  showUpdatesButton.setAttribute("aria-expanded", String(showAllUpdates));
  showUpdatesButton.textContent = showAllUpdates ? "Show fewer updates" : `Show all ${currentUpdates.length} updates`;
}

const seenUpdateStorageKey = "tenzyHubSeenTechnologyUpdates";

function getUpdateKey(update) {
  return [update.type, update.source, update.url || update.title, update.publishedAt].join("|");
}

function readSeenUpdateKeys() {
  try {
    const savedKeys = localStorage.getItem(seenUpdateStorageKey);
    if (savedKeys === null) {
      return null;
    }

    const parsedKeys = JSON.parse(savedKeys);
    if (!Array.isArray(parsedKeys)) {
      throw new TypeError("Saved update notifications must be an array");
    }
    return new Set(parsedKeys.filter((key) => typeof key === "string"));
  } catch (error) {
    console.warn("Could not read saved update notifications:", error);
    return new Set();
  }
}

function saveSeenUpdateKeys(updates) {
  try {
    localStorage.setItem(seenUpdateStorageKey, JSON.stringify(updates.map(getUpdateKey)));
    return true;
  } catch (error) {
    console.warn("Could not save viewed update notifications:", error);
    return false;
  }
}

function renderNotifications(updates, unreadKeys) {
  const badge = document.getElementById("notificationBadge");
  const summary = document.getElementById("notificationSummary");
  const list = document.getElementById("notificationList");
  const unreadCount = unreadKeys.size;
  const updatedAt = new Date(updates.updatedAt);

  badge.hidden = unreadCount === 0;
  badge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
  notificationButton.setAttribute(
    "aria-label",
    unreadCount > 0
      ? `Open site update notifications, ${unreadCount} new`
      : "Open site update notifications"
  );

  if (unreadCount > 0) {
    summary.textContent = `${unreadCount} new technology update${unreadCount === 1 ? "" : "s"}.`;
  } else if (Number.isNaN(updatedAt.valueOf())) {
    summary.textContent = "Here are the latest technology updates.";
  } else {
    summary.textContent = `No new updates. Last checked ${updatedAt.toLocaleString()}.`;
  }

  const notifications = updates.items.slice(0, 5).map((update, index) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "notification-item";
    link.href = `#technology-update-${index}`;

    const source = document.createElement("span");
    source.className = "notification-source";
    source.textContent = update.type === "editorial" ? "TENZY-HUB" : update.source;
    link.append(source);

    if (unreadKeys.has(getUpdateKey(update))) {
      const label = document.createElement("span");
      label.className = "notification-new";
      label.textContent = "NEW";
      link.append(label);
    }

    const title = document.createElement("span");
    title.className = "notification-title";
    title.textContent = update.title;
    link.append(title);
    item.append(link);
    return item;
  });
  list.replaceChildren(...notifications);
}

function createUpdateCard(update, index) {
  const article = document.createElement("article");
  article.className = "update-card";
  article.id = `technology-update-${index}`;
  article.dataset.searchable = "";

  const label = document.createElement("p");
  label.className = "update-source";
  label.textContent = update.type === "editorial" ? "TENZY-HUB" : update.source;
  article.append(label);

  const title = document.createElement("h3");
  title.textContent = update.title;
  article.append(title);

  const summary = document.createElement("p");
  summary.className = "update-summary";
  summary.textContent = update.summary;
  article.append(summary);

  const date = document.createElement("p");
  date.className = "update-date";
  const publishedAt = new Date(update.publishedAt);
  date.textContent = Number.isNaN(publishedAt.valueOf())
    ? ""
    : publishedAt.toLocaleDateString();
  article.append(date);

  if (/^https?:\/\//i.test(update.url)) {
    const link = document.createElement("a");
    link.href = update.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = update.type === "editorial" ? "Read more →" : "Read source →";
    article.append(link);
  }

  return article;
}

const notificationWidget = document.getElementById("notificationWidget");
const notificationButton = document.getElementById("notificationButton");
const notificationPanel = document.getElementById("notificationPanel");
const showUpdatesButton = document.getElementById("showUpdatesButton");

showUpdatesButton.addEventListener("click", () => {
  showAllUpdates = !showAllUpdates;
  searchContent();
});

notificationButton.addEventListener("click", () => {
  const isOpening = notificationPanel.hidden;
  notificationPanel.hidden = !isOpening;
  notificationButton.setAttribute("aria-expanded", String(isOpening));

  if (isOpening && saveSeenUpdateKeys(currentUpdates)) {
    document.getElementById("notificationBadge").hidden = true;
    notificationButton.setAttribute("aria-label", "Open site update notifications");
    document.getElementById("notificationSummary").textContent =
      "You’re up to date with the latest technology updates.";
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
    loadTechnologyUpdates();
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

loadTechnologyUpdates();
window.setInterval(() => {
  if (document.visibilityState === "visible") {
    loadTechnologyUpdates();
  }
}, 5 * 60 * 1000);
