const submitted = new URLSearchParams(window.location.search);

const fields = {
  "first-name": "submitted-first-name",
  "last-name": "submitted-last-name",
  email: "submitted-email",
  mobile: "submitted-mobile",
  organization: "submitted-organization"
};

Object.entries(fields).forEach(([name, id]) => {
  document.getElementById(id).textContent = submitted.get(name) || "Not provided";
});

const submittedDate = submitted.get("timestamp");
const parsedDate = submittedDate ? new Date(submittedDate) : null;
document.getElementById("submitted-timestamp").textContent =
  parsedDate && !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleString()
    : "Not provided";
