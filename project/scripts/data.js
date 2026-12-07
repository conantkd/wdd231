import { getCustomQuestions } from "./storage.js";

const DATA_URL = "scripts/trivia-data.json";
const OPENTDB_CATEGORIES_URL = "https://opentdb.com/api_category.php";
const OPENTDB_QUESTIONS_URL = "https://opentdb.com/api.php";

const SUBJECT_IMAGES = {
  Science: "images/topic-science.webp",
  History: "images/topic-history.webp",
  Geography: "images/topic-geography.webp",
  Math: "images/topic-math.webp",
  Literature: "images/topic-literature.webp",
  Technology: "images/topic-tech.webp",
  Animals: "images/topic-animals.webp",
  Art: "images/topic-art.webp",
  World: "images/topic-world.webp"
};

const FALLBACK_API_CATEGORIES = [
  { id: 9, name: "General Knowledge" },
  { id: 17, name: "Science & Nature" },
  { id: 18, name: "Science: Computers" },
  { id: 19, name: "Science: Mathematics" },
  { id: 22, name: "Geography" },
  { id: 23, name: "History" },
  { id: 10, name: "Entertainment: Books" }
];

export function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function formatQuestionFeedback(correctAnswer, category, difficulty) {
  return `Correct answer: ${correctAnswer}. (${category} · ${difficulty})`;
}

function formatDifficultyLabel(difficulty) {
  const labels = {
    any: "Mixed",
    easy: "Easy",
    medium: "Medium",
    hard: "Challenge"
  };
  const key = String(difficulty || "").toLowerCase();
  return labels[key] || difficulty;
}

function decodeHtmlEntities(text) {
  const doc = new DOMParser().parseFromString(text, "text/html");
  return doc.documentElement.textContent || "";
}

function pickImageForCategory(categoryName) {
  const lower = categoryName.toLowerCase();
  if (lower.includes("math")) return SUBJECT_IMAGES.Math;
  if (lower.includes("computer") || lower.includes("gadget") || lower.includes("video game")) {
    return SUBJECT_IMAGES.Technology;
  }
  if (lower.includes("animal")) return SUBJECT_IMAGES.Animals;
  if (lower.includes("science")) return SUBJECT_IMAGES.Science;
  if (lower.includes("history") || lower.includes("mythology") || lower.includes("politic")) {
    return SUBJECT_IMAGES.History;
  }
  if (lower.includes("geography")) return SUBJECT_IMAGES.Geography;
  if (lower.includes("art")) return SUBJECT_IMAGES.Art;
  if (lower.includes("book") || lower.includes("music")) {
    return SUBJECT_IMAGES.Literature;
  }
  return SUBJECT_IMAGES.World;
}

export async function fetchTriviaTopics() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Unable to load trivia topics (status ${response.status}).`);
    }

    const payload = await response.json();
    const rawTopics = Array.isArray(payload.topics) ? payload.topics : [];
    const topics = rawTopics.map((topic) => ({
      ...topic,
      questions: (topic.questions || []).map((q) => {
        const correctAnswer = q.options?.[q.correctIndex] || "";
        return {
          ...q,
          feedback: formatQuestionFeedback(correctAnswer, topic.subject, topic.difficulty)
        };
      })
    }));
    const customQuestions = getCustomQuestions();

    if (customQuestions.length > 0) {
      topics.unshift({
        id: "custom-classroom",
        title: "Teacher Custom Questions",
        subject: customQuestions[0].subject || "Classroom",
        difficulty: customQuestions[0].difficulty || "Mixed",
        gradeLevel: "Custom Class Pack",
        estimatedMinutes: Math.max(2, customQuestions.length),
        image: SUBJECT_IMAGES[customQuestions[0].subject] || SUBJECT_IMAGES.Technology,
        imageAlt: "Illustration for custom teacher trivia questions",
        description: "Questions added directly from the Create Quiz page in this browser.",
        learningGoal: "Review custom concepts written by your educator.",
        questions: customQuestions.map((item) => {
          const correctAnswer = item.options?.[item.correctIndex] || "";
          return {
            question: item.question,
            options: item.options,
            correctIndex: item.correctIndex,
            feedback:
              item.feedback ||
              formatQuestionFeedback(
                correctAnswer,
                item.subject || "Classroom",
                item.difficulty || "Mixed"
              )
          };
        })
      });
    }

    return topics;
  } catch (error) {
    console.error("Error fetching local trivia JSON:", error);
    throw error;
  }
}

export async function fetchApiCategories() {
  try {
    const response = await fetch(OPENTDB_CATEGORIES_URL);
    if (!response.ok) {
      throw new Error(`Category lookup returned status ${response.status}.`);
    }

    const data = await response.json();
    if (!Array.isArray(data.trivia_categories) || data.trivia_categories.length === 0) {
      throw new Error("Category list was empty.");
    }

    return { categories: data.trivia_categories, isFallback: false };
  } catch (error) {
    console.warn("Using fallback OpenTDB categories:", error);
    return { categories: FALLBACK_API_CATEGORIES, isFallback: true };
  }
}

export async function fetchLiveApiTopic({
  categoryId = "17",
  categoryName = "Science & Nature",
  difficulty = "any",
  amount = 5
} = {}) {
  const params = new URLSearchParams({
    amount: String(amount),
    type: "multiple"
  });

  if (categoryId && categoryId !== "any") {
    params.set("category", String(categoryId));
  }
  if (difficulty && difficulty !== "any") {
    params.set("difficulty", difficulty);
  }

  const endpoint = `${OPENTDB_QUESTIONS_URL}?${params.toString()}`;

  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`Open Trivia DB responded with status ${response.status}.`);
    }

    const data = await response.json();

    if (data.response_code === 5) {
      throw new Error("Rate limit reached — wait 5 seconds before fetching another live round.");
    }
    if (data.response_code === 1) {
      throw new Error(
        "Not enough live questions exist for that exact category and difficulty. Try 'Any Difficulty'."
      );
    }
    if (data.response_code !== 0 || !Array.isArray(data.results) || data.results.length === 0) {
      throw new Error("No live questions were returned right now.");
    }

    const questions = data.results.map((item) => {
      const correct = decodeHtmlEntities(item.correct_answer);
      const incorrect = item.incorrect_answers.map((ans) => decodeHtmlEntities(ans));
      const options = [...incorrect];
      const insertAt = Math.floor(Math.random() * (options.length + 1));
      options.splice(insertAt, 0, correct);

      const cleanCategory = decodeHtmlEntities(item.category);
      const cleanDifficulty = formatDifficultyLabel(item.difficulty);

      return {
        question: decodeHtmlEntities(item.question),
        options,
        correctIndex: insertAt,
        feedback: formatQuestionFeedback(correct, cleanCategory, cleanDifficulty)
      };
    });

    return {
      id: `live-${categoryId}-${difficulty}`,
      title: `Live API: ${categoryName}`,
      subject: categoryName.split(":")[0].trim(),
      difficulty: formatDifficultyLabel(difficulty),
      gradeLevel: "Open Trivia DB",
      estimatedMinutes: 5,
      image: pickImageForCategory(categoryName),
      imageAlt: `${categoryName} illustration for live API trivia round`,
      description: "Live trivia round fetched asynchronously from the Open Trivia Database API.",
      learningGoal: "Practice quick recall with fresh live questions.",
      questions
    };
  } catch (error) {
    console.error("Error fetching live trivia API:", error);
    throw error;
  }
}
