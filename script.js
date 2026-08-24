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
