import { escapeHtml } from "./data.js";

const summaryContainer = document.querySelector("#submission-summary");

const FIELD_LABELS = [
  { key: "teacherName", label: "Educator Name" },
  { key: "teacherEmail", label: "Educator Email" },
  { key: "className", label: "Class / Group" },
  { key: "subject", label: "Subject" },
  { key: "difficulty", label: "Difficulty" },
  { key: "gradeLevel", label: "Grade Level" },
  { key: "questionText", label: "Trivia Question" },
  { key: "optionA", label: "Option A" },
  { key: "optionB", label: "Option B" },
  { key: "optionC", label: "Option C" },
  { key: "optionD", label: "Option D" },
  { key: "correctOption", label: "Correct Option" },
  { key: "feedback", label: "Student Feedback Explanation" },
  { key: "submittedAt", label: "Submitted At" }
];

if (summaryContainer) {
  const params = new URLSearchParams(window.location.search);

  const filledFields = FIELD_LABELS.filter((item) => params.get(item.key));

  if (filledFields.length === 0) {
    summaryContainer.innerHTML = `
      <p class="empty-state">No form submission data was found in the URL. Fill out the <a href="create.html">Create Quiz</a> form to submit a classroom question.</p>
    `;
  } else {
    const optionMap = {
      "1": `Option A (${params.get("optionA") || ""})`,
      "2": `Option B (${params.get("optionB") || ""})`,
      "3": `Option C (${params.get("optionC") || ""})`,
      "4": `Option D (${params.get("optionD") || ""})`
    };

    summaryContainer.innerHTML = `
      <dl class="summary-list">
        ${filledFields
          .map(({ key, label }) => {
            let value = params.get(key) || "";
            if (key === "correctOption" && optionMap[value]) {
              value = optionMap[value];
            }
            return `
              <div class="summary-row">
                <dt>${label}</dt>
                <dd>${escapeHtml(value)}</dd>
              </div>
            `;
          })
          .join("")}
      </dl>
    `;
  }
}
