const Job = require('../models/Job');
const User = require('../models/User');
const Resume = require('../models/Resume');
const { explainGap } = require('../utils/matching');
const { tailorResumeForJob, explainError } = require('../utils/geminiService');

// Free-tier protection: a few tailored resumes per student per day (resets when the server restarts).
const DAILY_LIMIT = 10;
const used = new Map(); // `${studentId}:${yyyy-mm-dd}` -> count
const dayKey = (id) => `${id}:${new Date().toISOString().slice(0, 10)}`;

async function loadContext(req) {
  const job = await Job.findOne({ _id: req.params.id, isActive: true });
  if (!job) return { error: { status: 404, message: 'Job not found or no longer open' } };
  const student = await User.findById(req.user._id);
  const resume = await Resume.findOne({ student: req.user._id }).sort({ createdAt: -1 }).select('extractedText fileName atsScore');
  return { job, student, resume };
}

// GET /api/jobs/:id/gap  (student) — what would raise the match for this job. No AI, no quota used.
const getGap = async (req, res) => {
  try {
    const ctx = await loadContext(req);
    if (ctx.error) return res.status(ctx.error.status).json({ message: ctx.error.message });
    const { job, student, resume } = ctx;
    const gap = explainGap(job, student, resume);
    res.json({
      job: { _id: job._id, title: job.title, company: job.company, skills: job.skills },
      hasResume: !!resume,
      score: gap.match.score,
      potential: gap.potential,
      actions: gap.actions,
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not build the gap report', error: err.message });
  }
};

// POST /api/jobs/:id/tailor  (student) — AI rewrite of THEIR latest resume for THIS job.
const tailorForJob = async (req, res) => {
  try {
    const ctx = await loadContext(req);
    if (ctx.error) return res.status(ctx.error.status).json({ message: ctx.error.message });
    const { job, student, resume } = ctx;
    if (!resume || !resume.extractedText) return res.status(400).json({ message: 'Upload a resume first, then tailor it for this job.' });

    const key = dayKey(req.user._id);
    if ((used.get(key) || 0) >= DAILY_LIMIT) return res.status(429).json({ message: 'Daily limit for tailored resumes reached. Try again tomorrow.' });

    let out;
    try {
      out = await tailorResumeForJob(resume.extractedText, job);
    } catch (err) {
      if (err.code === 'NO_API_KEY') return res.status(503).json({ message: err.message });
      return res.status(502).json({ message: `Could not tailor the resume right now. ${explainError(err)}` });
    }
    const text = String(out?.tailoredResume || '').trim();
    if (text.length < 100) return res.status(502).json({ message: 'The AI returned an empty resume. Please try again.' });
    used.set(key, (used.get(key) || 0) + 1);

    // Skills the job needs that the resume does not show come from our own matching, not from the AI.
    const gap = explainGap(job, student, resume);
    const notInResume = gap.actions.filter((a) => a.type === 'missing_skill').map((a) => a.skill);

    res.json({
      job: { _id: job._id, title: job.title, company: job.company },
      tailoredText: text,
      keyChanges: Array.isArray(out.keyChanges) ? out.keyChanges.map(String).slice(0, 8) : [],
      notInResume,
      sourceResume: resume.fileName,
    });
  } catch (err) {
    res.status(500).json({ message: 'Tailoring failed', error: err.message });
  }
};

module.exports = { getGap, tailorForJob };
