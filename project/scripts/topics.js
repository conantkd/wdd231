import { escapeHtml, fetchTriviaTopics } from "./data.js";
import { setSelectedTopicId } from "./storage.js";

const elements = {
  topicsGrid: document.querySelector("#topics-grid"),
  subjectFilter: document.querySelector("#subject-filter"),
  difficultyFilter: document.querySelector("#difficulty-filter"),
  searchInput: document.querySelector("#topic-search"),
  resultsCount: document.querySelector("#topics-count"),
  modal: document.querySelector("#topic-dialog"),
  modalContent: document.querySelector("#topic-dialog-panel"),
  modalCloseBtn: document.querySelector("#close-topic-dialog")
};

let allTopics = [];

function populateSubjectOptions(topics) {
  if (!elements.subjectFilter) return;
  const subjects = [...new Set(topics.map((topic) => topic.subject))];
  elements.subjectFilter.innerHTML = `
    <option value="all">All Subjects</option>
    ${subjects.map((subject) => `<option value="${subject}">${subject}</option>`).join("")}
  `;
}

function getFilteredTopics() {
  const subjectValue = elements.subjectFilter?.value || "all";
  const difficultyValue = elements.difficultyFilter?.value || "all";
  const query = (elements.searchInput?.value || "").trim().toLowerCase();

  return allTopics.filter((topic) => {
    const matchesSubject = subjectValue === "all" || topic.subject === subjectValue;
    const matchesDifficulty =
      difficultyValue === "all" || topic.difficulty === difficultyValue;
    const matchesSearch =
      !query ||
      topic.title.toLowerCase().includes(query) ||
      topic.description.toLowerCase().includes(query) ||
      topic.subject.toLowerCase().includes(query);

    return matchesSubject && matchesDifficulty && matchesSearch;
  });
}

function renderTopics(topics) {
  if (!elements.topicsGrid || !elements.resultsCount) return;

  elements.resultsCount.textContent = `Showing ${topics.length} of ${allTopics.length} classroom trivia packs`;

  if (topics.length === 0) {
    elements.topicsGrid.innerHTML = `
      <p class="empty-state">No trivia packs matched your filters. Try clearing the search box or switching subjects.</p>
    `;
    return;
  }

  elements.topicsGrid.innerHTML = topics
    .map(
      (topic) => `
      <article class="topic-card">
        <img
          src="${topic.image}"
          alt="${topic.imageAlt}"
          width="400"
          height="250"
          loading="lazy"
        >
        <div class="topic-card-inner">
          <div class="topic-tags">
            <span class="topic-tag tag-subject">${escapeHtml(topic.subject)}</span>
            <span class="topic-tag tag-difficulty tag-${escapeHtml(
              topic.difficulty.toLowerCase()
            )}">${escapeHtml(topic.difficulty)}</span>
          </div>
          <h2>${escapeHtml(topic.title)}</h2>
          <p class="topic-description">${escapeHtml(topic.description)}</p>
          <ul class="topic-meta">
            <li><strong>Level:</strong> ${escapeHtml(topic.gradeLevel)}</li>
            <li><strong>Questions:</strong> ${topic.questions.length} items</li>
            <li><strong>Est. Time:</strong> ${topic.estimatedMinutes} min</li>
          </ul>
          <div class="topic-actions">
            <button type="button" class="button-outline preview-button" data-id="${escapeHtml(topic.id)}">
              Preview
            </button>
            <button type="button" class="button-main play-button" data-id="${escapeHtml(topic.id)}">
              Play Topic
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function openTopicModal(topicId) {
  const topic = allTopics.find((item) => item.id === topicId);
  if (!topic || !elements.modal || !elements.modalContent) return;

  const sample = topic.questions[0];

  elements.modalContent.innerHTML = `
    <p class="eyebrow">${escapeHtml(topic.subject)} · ${escapeHtml(topic.difficulty)}</p>
    <h2 id="topic-dialog-heading">${escapeHtml(topic.title)}</h2>
    <p>${escapeHtml(topic.description)}</p>
    <div class="dialog-meta-grid">
      <div><strong>Target Level:</strong> ${escapeHtml(topic.gradeLevel)}</div>
      <div><strong>Round Length:</strong> ${topic.questions.length} questions</div>
      <div><strong>Estimated Time:</strong> ${topic.estimatedMinutes} minutes</div>
      <div><strong>Learning Goal:</strong> ${escapeHtml(topic.learningGoal)}</div>
    </div>
    ${
      sample
        ? `
      <div class="sample-question-box">
        <h3>Sample Question</h3>
        <p class="sample-prompt">${escapeHtml(sample.question)}</p>
        <p class="sample-feedback"><strong>Feedback preview:</strong> ${escapeHtml(sample.feedback)}</p>
      </div>
    `
        : ""
    }
    <div class="dialog-actions">
      <button type="button" class="button-main dialog-play-button" data-id="${escapeHtml(topic.id)}">
        Start Playing This Topic
      </button>
    </div>
  `;

  elements.modal.showModal();
}

function launchTopic(topicId) {
  setSelectedTopicId(topicId);
  window.location.href = "index.html";
}

async function initTopicsPage() {
  try {
    allTopics = await fetchTriviaTopics();
    populateSubjectOptions(allTopics);
    renderTopics(allTopics);
  } catch (error) {
    if (elements.topicsGrid) {
      elements.topicsGrid.innerHTML = `
        <p class="empty-state status-error">Unable to load trivia topics right now. Please refresh or use a local web server.</p>
      `;
    }
  }

  const updateFilteredView = () => renderTopics(getFilteredTopics());

  elements.subjectFilter?.addEventListener("change", updateFilteredView);
  elements.difficultyFilter?.addEventListener("change", updateFilteredView);
  elements.searchInput?.addEventListener("input", updateFilteredView);

  elements.topicsGrid?.addEventListener("click", (event) => {
    const previewBtn = event.target.closest(".preview-button");
    if (previewBtn) {
      openTopicModal(previewBtn.dataset.id);
      return;
    }

    const playBtn = event.target.closest(".play-button");
    if (playBtn) {
      launchTopic(playBtn.dataset.id);
    }
  });

  elements.modalContent?.addEventListener("click", (event) => {
    const modalPlayBtn = event.target.closest(".dialog-play-button");
    if (modalPlayBtn) {
      launchTopic(modalPlayBtn.dataset.id);
    }
  });

  elements.modalCloseBtn?.addEventListener("click", () => {
    elements.modal?.close();
  });

  elements.modal?.addEventListener("click", (event) => {
    if (event.target === elements.modal) {
      elements.modal.close();
    }
  });
}

initTopicsPage();
