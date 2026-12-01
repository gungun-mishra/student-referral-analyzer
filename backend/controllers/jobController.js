const Job = require('../models/Job');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Invitation = require('../models/Invitation');
const { computeMatch } = require('../utils/matching');
const { cleanText } = require('../utils/text');

const cleanSkills = (skills) =>
  (Array.isArray(skills) ? skills : String(skills || '').split(','))
    .map((s) => String(s).trim())
    .filter(Boolean);

// A deadline of "30 Nov" should stay open for all of 30 Nov, not close at midnight when it begins.
const endOfDay = (d) => {
  if (!d) return undefined;
  const day = String(d).slice(0, 10);
  const parsed = new Date(`${day}T23:59:59.999Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

// Latest resume per student, as a map { studentId: resume }
async function latestResumeMap(studentIds) {
  const resumes = await Resume.find({ student: { $in: studentIds } })
    .select('student extractedText atsScore readinessScore createdAt fileName')
    .sort({ createdAt: -1 });
  const map = {};
  resumes.forEach((r) => {
    const key = r.student.toString();
    if (!map[key]) map[key] = r;
  });
  return map;
}

// POST /api/jobs  (employee)
const createJob = async (req, res) => {
  try {
    const { company, title, skills, minExperience, description, location, deadline, applyLink } = req.body;
    if (!cleanText(title)) return res.status(400).json({ message: 'title is required' });

    const job = await Job.create({
      employee: req.user._id,
      company: cleanText(company || req.user.company),
      title: cleanText(title),
      skills: cleanSkills(skills),
      minExperience: Number(minExperience) || 0,
      description,
      location: cleanText(location),
      deadline: endOfDay(deadline),
      applyLink,
    });
    res.status(201).json({ job });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create job', error: err.message });
  }
};

// GET /api/jobs/mine  (employee)
const getMyJobs = async (req, res) => {
  const jobs = await Job.find({ employee: req.user._id }).sort({ createdAt: -1 });
  res.json({ jobs });
};

// PATCH /api/jobs/:id  (employee, owner)  — edit fields or toggle isActive
const updateJob = async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, employee: req.user._id });
  if (!job) return res.status(404).json({ message: 'Job not found' });

  ['company', 'title', 'description', 'location', 'applyLink', 'isActive'].forEach((k) => {
    if (req.body[k] !== undefined) job[k] = ['company', 'title', 'location'].includes(k) ? cleanText(req.body[k]) : req.body[k];
  });
  if (req.body.deadline !== undefined) job.deadline = endOfDay(req.body.deadline);
  if (req.body.skills !== undefined) job.skills = cleanSkills(req.body.skills);
  if (req.body.minExperience !== undefined) job.minExperience = Number(req.body.minExperience) || 0;

  await job.save();
  res.json({ job });
};

// DELETE /api/jobs/:id  (employee, owner)
const deleteJob = async (req, res) => {
  const job = await Job.findOneAndDelete({ _id: req.params.id, employee: req.user._id });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.json({ message: 'Job deleted' });
};

// GET /api/jobs  (student) — open jobs, each with this student's match score, best first
const browseJobs = async (req, res) => {
  const now = new Date();
  const jobs = await Job.find({
    isActive: true,
    $or: [{ deadline: { $exists: false } }, { deadline: null }, { deadline: { $gte: now } }],
  })
    .populate('employee', 'name company jobTitle')
    .sort({ createdAt: -1 });

  const student = await User.findById(req.user._id);
  const resumeMap = await latestResumeMap([student._id]);
  const resume = resumeMap[student._id.toString()];

  const results = jobs
    .map((job) => ({ job, match: computeMatch(job, student, resume) }))
    .sort((a, b) => b.match.score - a.match.score);

  res.json({ jobs: results, hasResume: !!resume });
};

// GET /api/jobs/:id/candidates  (employee, owner) — ranked students with match scores
const getCandidates = async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, employee: req.user._id });
  if (!job) return res.status(404).json({ message: 'Job not found' });

  const students = await User.find({ role: 'student' }).select('-password');
  const resumeMap = await latestResumeMap(students.map((s) => s._id));

  // Latest invitation this employee sent for this job, per student.
  const sent = await Invitation.find({ employee: req.user._id, job: job._id }).sort({ createdAt: 1 }).select('student status');
  const inviteMap = {};
  sent.forEach((i) => { inviteMap[i.student.toString()] = i.status; });

  const candidates = students
    .map((s) => {
      const resume = resumeMap[s._id.toString()];
      return {
        student: {
          _id: s._id,
          name: s.name,
          college: s.college,
          degree: s.degree,
          branch: s.branch,
          graduationYear: s.graduationYear,
          skills: s.skills,
          experienceYears: s.experienceYears,
          projectCount: (s.projects || []).length,
          certificationCount: (s.certifications || []).length,
          internshipCount: (s.internships || []).length,
        },
        resume: resume
          ? { _id: resume._id, fileName: resume.fileName, atsScore: resume.atsScore, readinessScore: resume.readinessScore }
          : null,
        match: computeMatch(job, s, resume),
        invitation: inviteMap[s._id.toString()] || null,
      };
    })
    .sort((a, b) => b.match.score - a.match.score);

  res.json({ job, candidates });
};

module.exports = { createJob, getMyJobs, updateJob, deleteJob, browseJobs, getCandidates };
