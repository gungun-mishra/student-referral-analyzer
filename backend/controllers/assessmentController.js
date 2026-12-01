const SkillAssessment = require('../models/SkillAssessment');
const User = require('../models/User');
const { generateSkillQuiz, explainError } = require('../utils/geminiService');
const { canon } = require('../utils/matching');
const { safeSkill, validateQuiz, publicQuestions, grade } = require('../utils/assessment');

const RETAKE_AFTER_MS = 24 * 60 * 60 * 1000; // one finished attempt per skill per day
const MAX_NEW_QUIZZES_PER_DAY = 8; // protects the free Gemini quota

// GET /api/assessments/mine  (student) — their skills, with the latest finished result for each.
const getMyAssessments = async (req, res) => {
  const student = await User.findById(req.user._id).select('skills');
  const done = await SkillAssessment.find({ student: req.user._id, status: 'completed' })
    .select('skill score total completedAt')
    .sort({ completedAt: -1 });

  const latestByKey = {};
  done.forEach((a) => { if (!latestByKey[canon(a.skill)]) latestByKey[canon(a.skill)] = a; });

  const skills = (student.skills || []).map((skill) => {
    const last = latestByKey[canon(skill)];
    return {
      skill,
      last: last ? { score: last.score, total: last.total, completedAt: last.completedAt } : null,
      canRetakeAt: last ? new Date(last.completedAt.getTime() + RETAKE_AFTER_MS) : null,
    };
  });
  res.json({ skills });
};

// POST /api/assessments/start  { skill }  (student)
const startAssessment = async (req, res) => {
  try {
    const student = await User.findById(req.user._id).select('skills');
    const requested = String(req.body.skill || '');
    // Only skills the student has listed can be quizzed, so results always describe their own claims.
    const skill = (student.skills || []).find((s) => canon(s) === canon(requested));
    if (!skill) return res.status(400).json({ message: 'Add this skill to your profile first, then take the quiz.' });

    // An unfinished quiz for this skill is resumed, so nobody can re-roll for an easier set of questions.
    const open = await SkillAssessment.findOne({ student: req.user._id, status: 'in_progress', skill });
    if (open) return res.json({ assessmentId: open._id, skill, questions: publicQuestions(open.questions), resumed: true });

    const last = await SkillAssessment.findOne({ student: req.user._id, status: 'completed', skill }).sort({ completedAt: -1 });
    if (last && Date.now() - last.completedAt.getTime() < RETAKE_AFTER_MS) {
      return res.status(429).json({ message: `You can retake the ${skill} quiz 24 hours after your last attempt.` });
    }
    const recent = await SkillAssessment.countDocuments({ student: req.user._id, createdAt: { $gte: new Date(Date.now() - RETAKE_AFTER_MS) } });
    if (recent >= MAX_NEW_QUIZZES_PER_DAY) return res.status(429).json({ message: 'Daily quiz limit reached. Try again tomorrow.' });

    let questions;
    try {
      const name = safeSkill(skill);
      try { questions = validateQuiz(await generateSkillQuiz(name)); }
      catch (e) { if (e.code === 'NO_API_KEY') throw e; questions = validateQuiz(await generateSkillQuiz(name)); } // one retry for a malformed reply
    } catch (err) {
      if (err.code === 'NO_API_KEY') return res.status(503).json({ message: err.message });
      return res.status(502).json({ message: `Could not generate the quiz right now. ${explainError(err)}` });
    }

    const doc = await SkillAssessment.create({ student: req.user._id, skill, questions });
    res.status(201).json({ assessmentId: doc._id, skill, questions: publicQuestions(questions) });
  } catch (err) {
    res.status(500).json({ message: 'Could not start the quiz', error: err.message });
  }
};

// POST /api/assessments/:id/submit  { answers: [0..3, ...] }  (student, owner)
const submitAssessment = async (req, res) => {
  try {
    const doc = await SkillAssessment.findOne({ _id: req.params.id, student: req.user._id });
    if (!doc) return res.status(404).json({ message: 'Quiz not found' });
    if (doc.status === 'completed') return res.status(409).json({ message: 'This quiz was already submitted.' });

    let result;
    try { result = grade(doc.questions, req.body.answers); }
    catch (e) { return res.status(400).json({ message: e.message }); }

    doc.answers = result.answers;
    doc.score = result.score;
    doc.total = result.total;
    doc.status = 'completed';
    doc.completedAt = new Date();
    await doc.save();

    res.json({ skill: doc.skill, score: result.score, total: result.total, detail: result.detail });
  } catch (err) {
    res.status(500).json({ message: 'Could not submit the quiz', error: err.message });
  }
};

module.exports = { getMyAssessments, startAssessment, submitAssessment };
