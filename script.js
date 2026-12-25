function toggleMenu() {
  const nav = document.getElementById("navMenu");

  nav.classList.toggle("active");
}


function searchContent() {
  const input = document
    .getElementById("searchInput")
    .value
    .toLowerCase();

  const cards = document.querySelectorAll(".card");

  cards.forEach(function(card) {

    const text = card.textContent.toLowerCase();

    if (text.includes(input)) {
      card.style.display = "block";
    } else {
      card.style.display = "none";
    }

  });
}

async function loadTechnologyUpdates() {
  const container = document.getElementById("technologyUpdates");
  const status = document.getElementById("updatesStatus");

  try {
    const response = await fetch("technology-updates.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Update request failed (${response.status})`);
    }

    const updates = await response.json();
    if (!Array.isArray(updates.items)) {
      throw new Error("The updates file has an invalid format");
    }

    if (updates.items.length === 0) {
      status.textContent = "No technology updates have been published yet.";
      return;
    }

    container.replaceChildren(...updates.items.map(createUpdateCard));
    const updatedAt = new Date(updates.updatedAt);
    status.textContent = Number.isNaN(updatedAt.valueOf())
      ? "Updates are shown below."
      : `Feed checked ${updatedAt.toLocaleString()}.`;
  } catch (error) {
    console.error("Could not load technology updates:", error);
    status.textContent = "Technology updates are temporarily unavailable.";
  }
}

function createUpdateCard(update) {
  const article = document.createElement("article");
  article.className = "update-card";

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

loadTechnologyUpdates();
