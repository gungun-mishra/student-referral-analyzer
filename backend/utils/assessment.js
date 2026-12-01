// Pure helpers for the skill quiz: easy to test without a database or an API key.

const QUESTION_COUNT = 5;

// Keeps the skill name safe to put into a prompt: short, no line breaks or odd symbols.
const safeSkill = (s) => String(s || '').replace(/\s+/g, ' ').replace(/[^\w .+#/&-]/g, '').trim().slice(0, 40);

// Accepts the model's JSON and returns clean questions, or throws if it is not a usable quiz.
function validateQuiz(parsed) {
  const list = Array.isArray(parsed) ? parsed : parsed?.questions;
  if (!Array.isArray(list) || list.length < QUESTION_COUNT) throw new Error('The AI did not return enough questions.');
  const questions = list.slice(0, QUESTION_COUNT).map((q, i) => {
    const options = Array.isArray(q?.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [];
    const correctIndex = Number(q?.correctIndex);
    if (!q?.question || options.length !== 4 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      throw new Error(`Question ${i + 1} was malformed.`);
    }
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) throw new Error(`Question ${i + 1} had duplicate options.`);
    return { question: String(q.question).trim(), options, correctIndex, explanation: String(q.explanation || '').trim() };
  });
  return questions;
}

// Removes the answers before sending questions to the student.
const publicQuestions = (questions) => questions.map((q) => ({ question: q.question, options: q.options }));

// answers: array of chosen option indexes (one per question). Returns the score and per-question detail.
function grade(questions, answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length) throw new Error('Answer every question before submitting.');
  const clean = answers.map((a) => Number(a));
  if (clean.some((a) => !Number.isInteger(a) || a < 0 || a > 3)) throw new Error('Invalid answer.');
  const detail = questions.map((q, i) => ({
    chosen: clean[i],
    correctIndex: q.correctIndex,
    correct: clean[i] === q.correctIndex,
    explanation: q.explanation,
  }));
  return { answers: clean, score: detail.filter((d) => d.correct).length, total: questions.length, detail };
}

module.exports = { QUESTION_COUNT, safeSkill, validateQuiz, publicQuestions, grade };
