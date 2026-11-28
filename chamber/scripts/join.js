const timestampField = document.querySelector("#timestamp");
timestampField.value = new Date().toISOString();

document.querySelectorAll("[data-dialog]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    document.getElementById(link.dataset.dialog).showModal();
  });
});

document.querySelectorAll(".close-dialog").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
