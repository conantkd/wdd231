const yearEl = document.querySelector("#currentyear");
const lastModifiedEl = document.querySelector("#lastModified");
const today = new Date();

if (yearEl) {
  yearEl.textContent = `${today.getFullYear()}`;
}

if (lastModifiedEl) {
  lastModifiedEl.textContent = `Last Modification: ${document.lastModified}`;
}
