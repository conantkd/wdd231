import { places } from "../data/discover.mjs";

const grid = document.querySelector("#discover-grid");

places.forEach((place, i) => {
  const card = document.createElement("article");
  card.className = "card place";
  card.innerHTML = `
    <h2>${place.name}</h2>
    <figure>
      <img src="${place.image}" alt="${place.name}" width="300" height="200" loading="lazy">
    </figure>
    <address>${place.address}</address>
    <p>${place.description}</p>
    <button class="cta-button" type="button">Learn More</button>`;
  grid.appendChild(card);
});

const visitText = document.querySelector("#visit-text");
const lastVisit = Number(localStorage.getItem("lastVisit"));
const now = Date.now();
const msInDay = 86400000;

if (!lastVisit) {
  visitText.textContent = "Welcome! Let us know if you have any questions.";
} else if (now - lastVisit < msInDay) {
  visitText.textContent = "Back so soon! Awesome!";
} else {
  const days = Math.floor((now - lastVisit) / msInDay);
  visitText.textContent = `You last visited ${days} ${days === 1 ? "day" : "days"} ago.`;
}

localStorage.setItem("lastVisit", now);

document.querySelector("#close-visit").addEventListener("click", () => {
  document.querySelector("#visit-msg").remove();
});