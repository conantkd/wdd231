import { getCustomQuestions, saveCustomQuestion } from "./storage.js";

const form = document.querySelector("#create-question-form");
const timestampField = document.querySelector("#submitted-at");
const saveLocalCheckbox = document.querySelector("#save-to-browser");
const customCountText = document.querySelector("#custom-pack-count");
const previewPrompt = document.querySelector("#preview-prompt");
const previewSubject = document.querySelector("#preview-subject");
const previewFeedback = document.querySelector("#preview-feedback");

const questionInput = document.querySelector("#question-text");
const subjectSelect = document.querySelector("#subject");
const difficultySelect = document.querySelector("#difficulty");
const feedbackInput = document.querySelector("#feedback");

function updateLivePreview() {
  if (previewSubject && subjectSelect && difficultySelect) {
    previewSubject.textContent = `${subjectSelect.value || "Subject"} · ${
      difficultySelect.value || "Difficulty"
    }`;
  }

  if (previewPrompt && questionInput) {
    previewPrompt.textContent =
      questionInput.value.trim() ||
      "Your classroom question preview will appear here as you type.";
  }

  if (previewFeedback && feedbackInput) {
    previewFeedback.textContent =
      feedbackInput.value.trim() ||
      "Explain why the correct answer works so students learn during the round.";
  }
}

function updateCustomCount() {
  if (!customCountText) return;
  const count = getCustomQuestions().length;
  customCountText.textContent =
    count > 0
      ? `You currently have ${count} custom question${count === 1 ? "" : "s"} saved in this browser.`
      : "No custom questions saved in this browser yet.";
}

if (form) {
  updateLivePreview();
  updateCustomCount();

  [questionInput, subjectSelect, difficultySelect, feedbackInput].forEach((input) => {
    input?.addEventListener("input", updateLivePreview);
    input?.addEventListener("change", updateLivePreview);
  });

  form.addEventListener("submit", () => {
    if (timestampField) {
      timestampField.value = new Date().toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short"
      });
    }

    if (saveLocalCheckbox?.checked) {
      const formData = new FormData(form);
      const correctOptionNumber = Number.parseInt(
        String(formData.get("correctOption") || "1"),
        10
      );

      saveCustomQuestion({
        subject: String(formData.get("subject") || "Science"),
        difficulty: String(formData.get("difficulty") || "Easy"),
        question: String(formData.get("questionText") || "").trim(),
        options: [
          String(formData.get("optionA") || "").trim(),
          String(formData.get("optionB") || "").trim(),
          String(formData.get("optionC") || "").trim(),
          String(formData.get("optionD") || "").trim()
        ],
        correctIndex: Math.max(0, Math.min(3, correctOptionNumber - 1)),
        feedback: String(formData.get("feedback") || "").trim()
      });
    }
  });
}
