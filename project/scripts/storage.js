const KEYS = {
  selectedTopic: "sabelotodo_selected_topic",
  playerName: "sabelotodo_player_name",
  scoreboard: "sabelotodo_scoreboard",
  bestStreak: "sabelotodo_best_streak",
  customQuestions: "sabelotodo_custom_questions",
  apiCategory: "sabelotodo_api_category",
  apiDifficulty: "sabelotodo_api_difficulty"
};

export function getSelectedTopicId() {
  return localStorage.getItem(KEYS.selectedTopic) || "science-tech-1";
}

export function setSelectedTopicId(topicId) {
  localStorage.setItem(KEYS.selectedTopic, topicId);
}

export function getPlayerName() {
  return localStorage.getItem(KEYS.playerName) || "Classroom Team";
}

export function setPlayerName(name) {
  const cleaned = name.trim() || "Classroom Team";
  localStorage.setItem(KEYS.playerName, cleaned);
  return cleaned;
}

export function getBestStreak() {
  const stored = Number.parseInt(localStorage.getItem(KEYS.bestStreak) || "0", 10);
  return Number.isNaN(stored) ? 0 : stored;
}

export function updateBestStreak(streak) {
  const currentBest = getBestStreak();
  if (streak > currentBest) {
    localStorage.setItem(KEYS.bestStreak, String(streak));
    return streak;
  }
  return currentBest;
}

export function getScoreboard() {
  try {
    const raw = localStorage.getItem(KEYS.scoreboard);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScoreEntry(entry) {
  const history = getScoreboard();
  const updated = [entry, ...history].slice(0, 15);
  localStorage.setItem(KEYS.scoreboard, JSON.stringify(updated));
  return updated;
}

export function clearScoreboard() {
  localStorage.removeItem(KEYS.scoreboard);
}

export function getCustomQuestions() {
  try {
    const raw = localStorage.getItem(KEYS.customQuestions);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestion(questionObj) {
  const existing = getCustomQuestions();
  const updated = [questionObj, ...existing].slice(0, 20);
  localStorage.setItem(KEYS.customQuestions, JSON.stringify(updated));
  return updated;
}

export function getApiPreferences() {
  return {
    categoryId: localStorage.getItem(KEYS.apiCategory) || "17",
    difficulty: localStorage.getItem(KEYS.apiDifficulty) || "any"
  };
}

export function setApiPreferences(categoryId, difficulty) {
  localStorage.setItem(KEYS.apiCategory, String(categoryId));
  localStorage.setItem(KEYS.apiDifficulty, String(difficulty));
}
