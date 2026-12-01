const User = require('../models/User');
const Resume = require('../models/Resume');
const Job = require('../models/Job');
const Referral = require('../models/Referral');
const Invitation = require('../models/Invitation');
const { REVEAL_STATUSES, normalizeLinkedin, stripContact } = require('../utils/contact');
const { computeMatch } = require('../utils/matching');
const SkillAssessment = require('../models/SkillAssessment');

const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean);

// GET /api/profile/me
const getProfile = async (req, res) => res.json({ user: req.user });

// PUT /api/profile/me  (student)
const updateProfile = async (req, res) => {
  const user = await User.findById(req.user._id);
  const b = req.body;

  // Employees can edit their own contact/company details.
  if (user.role === 'employee') {
    ['name', 'company', 'jobTitle', 'department'].forEach((k) => {
      if (b[k] !== undefined) user[k] = b[k];
    });
    if (b.linkedin !== undefined) user.linkedin = normalizeLinkedin(b.linkedin);
    await user.save();
    return res.json({ user: user.toSafeObject() });
  }

  ['name', 'college', 'headline', 'degree', 'branch'].forEach((k) => {
    if (b[k] !== undefined) user[k] = b[k];
  });
  if (b.linkedin !== undefined) user.linkedin = normalizeLinkedin(b.linkedin);
  ['graduationYear', 'cgpa', 'experienceYears'].forEach((k) => {
    if (b[k] !== undefined && b[k] !== '') user[k] = Number(b[k]);
  });
  if (b.skills !== undefined) user.skills = list(b.skills);
  if (b.certifications !== undefined) user.certifications = list(b.certifications);
  if (Array.isArray(b.projects)) {
    user.projects = b.projects
      .filter((p) => p.title)
      .map((p) => ({ title: p.title, description: p.description, tech: list(p.tech) }));
  }
  if (Array.isArray(b.internships)) {
    user.internships = b.internships.filter((i) => i.company || i.role);
  }

  await user.save();
  res.json({ user: user.toSafeObject() });
};

// GET /api/profile/candidate/:id?jobId=...  (employee/admin)
// Everything an employee needs to judge a student: profile, latest resume + both scores,
// and (if a job is given) the match against that job.
const getCandidateProfile = async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: 'student' }).select('-password');
  if (!student) return res.status(404).json({ message: 'Candidate not found' });

  const resumes = await Resume.find({ student: student._id }).select('-fileData').sort({ createdAt: -1 });
  const latest = resumes[0] || null;

  let match = null;
  let job = null;
  if (req.query.jobId) {
    const filter = req.user.role === 'admin' ? { _id: req.query.jobId } : { _id: req.query.jobId, employee: req.user._id };
    job = await Job.findOne(filter).select('title company skills minExperience');
    if (job) match = computeMatch(job, student, latest);
  }

  let resume = null;
  if (latest) {
    resume = latest.toObject();
    delete resume.extractedText; // large, and only needed for matching
  }

  // Email and LinkedIn stay hidden until this employee has accepted a request from the student.
  const revealed =
    req.user.role === 'admin' ||
    !!(await Referral.exists({ student: student._id, employee: req.user._id, status: { $in: REVEAL_STATUSES } })) ||
    !!(await Invitation.exists({ student: student._id, employee: req.user._id, status: 'accepted' }));
  const studentOut = student.toObject();
  if (!revealed) stripContact(studentOut);

  // Best finished quiz result per skill (self-check quizzes, not proctored).
  const finished = await SkillAssessment.find({ student: student._id, status: 'completed' }).select('skill score total completedAt').sort({ completedAt: -1 });
  const bySkill = new Map();
  finished.forEach((a) => {
    const k = a.skill.toLowerCase();
    const cur = bySkill.get(k);
    if (!cur || a.score > cur.score) bySkill.set(k, { skill: a.skill, score: a.score, total: a.total, completedAt: a.completedAt });
  });
  const assessments = [...bySkill.values()];

  res.json({ student: studentOut, resume, resumeCount: resumes.length, job, match, contactRevealed: revealed, assessments });
};

module.exports = { getProfile, updateProfile, getCandidateProfile };
