import {
  escapeHtml,
  fetchApiCategories,
  fetchLiveApiTopic,
  fetchTriviaTopics
} from "./data.js";
import {
  clearScoreboard,
  getApiPreferences,
  getBestStreak,
  getPlayerName,
  getScoreboard,
  getSelectedTopicId,
  saveScoreEntry,
  setApiPreferences,
  setPlayerName,
  setSelectedTopicId,
  updateBestStreak
} from "./storage.js";

const OPTION_LETTERS = ["A", "B", "C", "D"];
const POINTS_PER_CORRECT = 10;

const state = {
  topics: [],
  activeTopic: null,
  currentIndex: 0,
  score: 0,
  correctCount: 0,
  wrongCount: 0,
  streak: 0,
  bestRoundStreak: 0,
  answered: [],
  isRoundComplete: false
};

const elements = {
  topicSubject: document.querySelector("#topic-subject"),
  topicTitle: document.querySelector("#topic-title"),
  topicSelect: document.querySelector("#topic-select"),
  apiCategorySelect: document.querySelector("#api-category-select"),
  apiDifficultySelect: document.querySelector("#api-difficulty-select"),
  playerNameInput: document.querySelector("#player-name-input"),
  liveApiButton: document.querySelector("#live-api-btn"),
  openScoreboardButton: document.querySelector("#open-scoreboard-btn"),
  apiStatus: document.querySelector("#api-status"),
  progressLabel: document.querySelector("#question-progress-label"),
  mobileScoreBadge: document.querySelector("#mobile-score-pill"),
  progressFill: document.querySelector("#progress-fill"),
  progressBar: document.querySelector("#progress-track"),
  questionImage: document.querySelector("#question-image"),
  questionText: document.querySelector("#question-text"),
  optionsGrid: document.querySelector("#options-grid"),
  feedbackCard: document.querySelector("#feedback-card"),
  feedbackTitle: document.querySelector("#feedback-title"),
  feedbackText: document.querySelector("#feedback-text"),
  nextQuestionButton: document.querySelector("#next-question-btn"),
  scorePoints: document.querySelector("#score-points"),
  scoreBreakdown: document.querySelector("#score-breakdown"),
  streakBadge: document.querySelector("#streak-pill"),
  progressCircles: document.querySelector("#progress-circles"),
  endgameSummary: document.querySelector("#endgame-summary"),
  scoreboardDialog: document.querySelector("#scoreboard-dialog"),
  closeScoreboardButton: document.querySelector("#close-scoreboard-btn"),
  clearScoreboardButton: document.querySelector("#clear-scoreboard-btn"),
  scoreboardStats: document.querySelector("#scoreboard-stats"),
  scoreboardBody: document.querySelector("#scoreboard-body"),
  roundReviewList: document.querySelector("#round-review-list")
};

function setStatusMessage(message, isError = false) {
  if (!elements.apiStatus) return;
  elements.apiStatus.textContent = message;
  elements.apiStatus.classList.toggle("status-error", isError);
  elements.apiStatus.hidden = !message;
}

function populateTopicSelector(topics, activeId) {
  if (!elements.topicSelect) return;
  elements.topicSelect.innerHTML = topics
    .map(
      (topic) =>
        `<option value="${escapeHtml(topic.id)}" ${topic.id === activeId ? "selected" : ""}>
          ${escapeHtml(topic.subject)}: ${escapeHtml(topic.title)}
        </option>`
    )
    .join("");
}

function populateApiCategories(categories, savedCategoryId) {
  if (!elements.apiCategorySelect) return;
  elements.apiCategorySelect.innerHTML = `
    <option value="any">Any Category</option>
    ${categories
      .map(
        (cat) =>
          `<option value="${cat.id}" ${
            String(cat.id) === String(savedCategoryId) ? "selected" : ""
          }>${escapeHtml(cat.name)}</option>`
      )
      .join("")}
  `;
}

function startRound(topic) {
  state.activeTopic = topic;
  state.currentIndex = 0;
  state.score = 0;
  state.correctCount = 0;
  state.wrongCount = 0;
  state.streak = 0;
  state.bestRoundStreak = 0;
  state.answered = new Array(topic.questions.length).fill(null);
  state.isRoundComplete = false;

  if (!topic.id.startsWith("live-")) {
    setSelectedTopicId(topic.id);
  }

  renderQuestion();
  renderSidebar();
  renderEndgameCard();
}

function renderQuestion() {
  const topic = state.activeTopic;
  if (!topic) return;

  const total = topic.questions.length;
  const current = topic.questions[state.currentIndex];
  const answeredRecord = state.answered[state.currentIndex];

  elements.topicSubject.textContent = `Topic: ${topic.subject.toUpperCase()}`;
  elements.topicTitle.textContent = topic.title;
  elements.progressLabel.textContent = `Question ${state.currentIndex + 1} of ${total}`;

  const percent = Math.round(((state.currentIndex + (answeredRecord ? 1 : 0)) / total) * 100);
  elements.progressFill.style.width = `${percent}%`;
  elements.progressBar.setAttribute("aria-valuenow", String(percent));

  elements.questionImage.src = topic.image;
  elements.questionImage.alt = topic.imageAlt;
  elements.questionText.textContent = current.question;

  elements.optionsGrid.innerHTML = current.options
    .map((optionText, index) => {
      const letter = OPTION_LETTERS[index] || String(index + 1);
      let extraClass = "";
      let statusIcon = "";

      if (answeredRecord !== null) {
        if (index === current.correctIndex) {
          extraClass = "option-correct";
          statusIcon = " ✓";
        } else if (index === answeredRecord.selectedIndex) {
          extraClass = "option-wrong";
          statusIcon = " ✕";
        }
      }

      return `
        <button
          type="button"
          class="option-button ${extraClass}"
          data-index="${index}"
          ${answeredRecord !== null ? "disabled" : ""}
        >
          <span class="option-letter">${letter}.</span>
          <span class="option-text">${escapeHtml(optionText)}${statusIcon}</span>
        </button>
      `;
    })
    .join("");

  if (answeredRecord !== null) {
    elements.feedbackCard.hidden = false;
    elements.feedbackCard.className = `feedback-card ${
      answeredRecord.isCorrect ? "feedback-success" : "feedback-error"
    }`;
    elements.feedbackTitle.textContent = answeredRecord.isCorrect
      ? "✓ Correct!"
      : "✕ Not quite!";
    elements.feedbackText.textContent = current.feedback;
    elements.nextQuestionButton.disabled = false;
    elements.nextQuestionButton.textContent =
      state.currentIndex === total - 1 ? "Finish Round" : "Next Question";
  } else {
    elements.feedbackCard.hidden = false;
    elements.feedbackCard.className = "feedback-card feedback-pending";
    elements.feedbackTitle.textContent = "Choose an answer";
    elements.feedbackText.textContent =
      "Select one of the options above to see instant classroom feedback.";
    elements.nextQuestionButton.disabled = true;
    elements.nextQuestionButton.textContent = "Next Question";
  }
}

function renderSidebar() {
  const topic = state.activeTopic;
  if (!topic) return;

  elements.scorePoints.textContent = `${state.score} pts`;
  elements.mobileScoreBadge.textContent = `Score: ${state.score}`;
  elements.scoreBreakdown.textContent = `${state.correctCount} correct · ${state.wrongCount} wrong`;
  elements.streakBadge.textContent = `Streak: ${state.streak} 🔥 (Best: ${getBestStreak()})`;

  elements.progressCircles.innerHTML = topic.questions
    .map((_, index) => {
      const record = state.answered[index];
      let circleClass = "progress-circle";
      let statusLabel = "upcoming";

      if (record !== null) {
        circleClass += record.isCorrect ? " circle-correct" : " circle-wrong";
        statusLabel = record.isCorrect ? "answered correctly" : "answered incorrectly";
      } else if (index === state.currentIndex && !state.isRoundComplete) {
        circleClass += " circle-current";
        statusLabel = "current question";
      }

      return `<span class="${circleClass}" aria-label="Question ${index + 1}: ${statusLabel}">${
        index + 1
      }</span>`;
    })
    .join("");
}

function renderEndgameCard() {
  const topic = state.activeTopic;
  if (!topic) return;

  const totalQuestions = topic.questions.length;
  const maxPoints = totalQuestions * POINTS_PER_CORRECT;

  if (!state.isRoundComplete) {
    elements.endgameSummary.innerHTML = `
      <h3>End of game</h3>
      <p class="endgame-note">Finish all ${totalQuestions} questions to post your score to the class scoreboard.</p>
      <div class="endgame-actions">
        <button type="button" class="button-outline" id="restart-round-btn">Play Again</button>
        <a class="button-main" href="topics.html">Choose Topic</a>
      </div>
    `;
  } else {
    const accuracy = Math.round((state.correctCount / totalQuestions) * 100);
    elements.endgameSummary.innerHTML = `
      <h3>End of game: Your Score</h3>
      <p class="final-score-big">${state.score} / ${maxPoints}</p>
      <p class="endgame-note">${state.correctCount} of ${totalQuestions} correct (${accuracy}%) · Best round streak: ${state.bestRoundStreak}</p>
      <div class="endgame-actions">
        <button type="button" class="button-outline" id="restart-round-btn">Play Again</button>
        <a class="button-main" href="topics.html">Choose Topic</a>
        <button type="button" class="button-highlight" id="review-scoreboard-btn">View Scoreboard</button>
      </div>
    `;

    const reviewBtn = document.querySelector("#review-scoreboard-btn");
    if (reviewBtn) {
      reviewBtn.addEventListener("click", openScoreboardModal);
    }
  }

  const restartBtn = document.querySelector("#restart-round-btn");
  if (restartBtn) {
    restartBtn.addEventListener("click", () => startRound(state.activeTopic));
  }
}

function handleOptionClick(event) {
  const button = event.target.closest(".option-button");
  if (!button || state.isRoundComplete) return;
  if (state.answered[state.currentIndex] !== null) return;

  const selectedIndex = Number.parseInt(button.dataset.index, 10);
  const current = state.activeTopic.questions[state.currentIndex];
  const isCorrect = selectedIndex === current.correctIndex;

  state.answered[state.currentIndex] = {
    selectedIndex,
    isCorrect
  };

  if (isCorrect) {
    state.score += POINTS_PER_CORRECT;
    state.correctCount += 1;
    state.streak += 1;
    state.bestRoundStreak = Math.max(state.bestRoundStreak, state.streak);
    updateBestStreak(state.streak);
  } else {
    state.wrongCount += 1;
    state.streak = 0;
  }

  renderQuestion();
  renderSidebar();
}

function finishRound() {
  state.isRoundComplete = true;
  const totalQuestions = state.activeTopic.questions.length;
  const maxPoints = totalQuestions * POINTS_PER_CORRECT;
  const player = setPlayerName(elements.playerNameInput?.value || getPlayerName());

  saveScoreEntry({
    id: Date.now(),
    player,
    topicTitle: state.activeTopic.title,
    subject: state.activeTopic.subject,
    score: state.score,
    totalPoints: maxPoints,
    correct: state.correctCount,
    totalQuestions,
    bestStreak: state.bestRoundStreak,
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    })
  });

  renderSidebar();
  renderEndgameCard();
  openScoreboardModal();
}

function handleNextQuestion() {
  if (!state.activeTopic) return;
  const total = state.activeTopic.questions.length;

  if (state.currentIndex < total - 1) {
    state.currentIndex += 1;
    renderQuestion();
    renderSidebar();
  } else {
    finishRound();
  }
}

function renderScoreboardModal() {
  const entries = getScoreboard();
  const totalGames = entries.length;
  const avgAccuracy =
    totalGames > 0
      ? Math.round(
          entries.reduce((sum, item) => sum + (item.correct / item.totalQuestions) * 100, 0) /
            totalGames
        )
      : 0;

  elements.scoreboardStats.innerHTML = `
    <span><strong>Games saved:</strong> ${totalGames}</span>
    <span><strong>Avg accuracy:</strong> ${avgAccuracy}%</span>
    <span><strong>All-time best streak:</strong> ${getBestStreak()} 🔥</span>
  `;

  if (entries.length === 0) {
    elements.scoreboardBody.innerHTML = `
      <tr>
        <td colspan="5">No completed rounds yet. Finish a trivia round to record a score!</td>
      </tr>
    `;
  } else {
    elements.scoreboardBody.innerHTML = entries
      .map(
        (entry) => `
        <tr>
          <td>${escapeHtml(entry.player)}</td>
          <td>${escapeHtml(entry.topicTitle)}</td>
          <td><strong>${entry.score} / ${entry.totalPoints}</strong></td>
          <td>${entry.correct}/${entry.totalQuestions}</td>
          <td>${escapeHtml(entry.date)}</td>
        </tr>
      `
      )
      .join("");
  }

  if (state.activeTopic) {
    const answeredItems = state.activeTopic.questions
      .map((q, index) => {
        const record = state.answered[index];
        if (!record) return "";
        return `
          <li class="review-item ${record.isCorrect ? "review-correct" : "review-wrong"}">
            <strong>Q${index + 1}: ${escapeHtml(q.question)}</strong>
            <span>Your answer: ${escapeHtml(q.options[record.selectedIndex])} ${
              record.isCorrect ? "✓" : `✕ (Correct: ${escapeHtml(q.options[q.correctIndex])})`
            }</span>
            <small>${escapeHtml(q.feedback)}</small>
          </li>
        `;
      })
      .filter(Boolean);

    elements.roundReviewList.innerHTML =
      answeredItems.length > 0
        ? answeredItems.join("")
        : `<li class="review-empty">Answer questions in the current round to see a detailed review here.</li>`;
  }
}

function openScoreboardModal() {
  if (!elements.scoreboardDialog) return;
  renderScoreboardModal();
  elements.scoreboardDialog.showModal();
}

async function handleLiveApiClick() {
  if (!elements.liveApiButton) return;
  const originalLabel = elements.liveApiButton.textContent;
  const categoryId = elements.apiCategorySelect?.value || "17";
  const categoryName =
    elements.apiCategorySelect?.selectedOptions?.[0]?.textContent || "Science & Nature";
  const difficulty = elements.apiDifficultySelect?.value || "any";

  setApiPreferences(categoryId, difficulty);

  elements.liveApiButton.disabled = true;
  elements.liveApiButton.textContent = "Loading Live API...";
  setStatusMessage(`Fetching 5 "${categoryName}" questions from Open Trivia DB...`);

  try {
    const liveTopic = await fetchLiveApiTopic({
      categoryId,
      categoryName,
      difficulty,
      amount: 5
    });
    setStatusMessage(`Loaded "${liveTopic.title}" (${liveTopic.difficulty}) from Open Trivia DB!`);
    startRound(liveTopic);
  } catch (error) {
    setStatusMessage(
      `Live API notice: ${error.message} Playing local classroom topics instead.`,
      true
    );
  } finally {
    elements.liveApiButton.disabled = false;
    elements.liveApiButton.textContent = originalLabel;
  }
}

async function initGame() {
  if (elements.playerNameInput) {
    elements.playerNameInput.value = getPlayerName();
    elements.playerNameInput.addEventListener("change", (event) => {
      event.target.value = setPlayerName(event.target.value);
    });
  }

  const apiPrefs = getApiPreferences();
  if (elements.apiDifficultySelect) {
    elements.apiDifficultySelect.value = apiPrefs.difficulty;
  }

  try {
    const [topics, categoryResult] = await Promise.all([
      fetchTriviaTopics(),
      fetchApiCategories()
    ]);

    state.topics = topics;
    populateApiCategories(categoryResult.categories, apiPrefs.categoryId);

    const savedId = getSelectedTopicId();
    const initialTopic =
      state.topics.find((topic) => topic.id === savedId) || state.topics[0];

    populateTopicSelector(state.topics, initialTopic.id);
    startRound(initialTopic);
    setStatusMessage(
      categoryResult.isFallback
        ? "Offline category list loaded. Local classroom packs are ready to play."
        : ""
    );
  } catch (error) {
    setStatusMessage(
      "Could not load trivia questions. Please refresh or serve via a local web server.",
      true
    );
    elements.questionText.textContent = "Unable to load trivia dataset.";
  }

  elements.topicSelect?.addEventListener("change", (event) => {
    const chosen = state.topics.find((topic) => topic.id === event.target.value);
    if (chosen) {
      setStatusMessage("");
      startRound(chosen);
    }
  });

  elements.optionsGrid?.addEventListener("click", handleOptionClick);
  elements.nextQuestionButton?.addEventListener("click", handleNextQuestion);
  elements.liveApiButton?.addEventListener("click", handleLiveApiClick);
  elements.openScoreboardButton?.addEventListener("click", openScoreboardModal);

  elements.closeScoreboardButton?.addEventListener("click", () => {
    elements.scoreboardDialog?.close();
  });

  elements.clearScoreboardButton?.addEventListener("click", () => {
    clearScoreboard();
    renderScoreboardModal();
    renderSidebar();
  });

  elements.scoreboardDialog?.addEventListener("click", (event) => {
    if (event.target === elements.scoreboardDialog) {
      elements.scoreboardDialog.close();
    }
  });
}

initGame();
