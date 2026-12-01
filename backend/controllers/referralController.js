const Referral = require('../models/Referral');
const Resume = require('../models/Resume');
const User = require('../models/User');
const Job = require('../models/Job');
const { computeMatch } = require('../utils/matching');
const { isRevealed, stripContact } = require('../utils/contact');
const { STATUSES, NEXT, studentMessage } = require('../utils/status');
const { notify } = require('../utils/notify');
const { cleanText } = require('../utils/text');

const createReferral = async (req, res) => {
  try {
    const { jobId, resumeId, jobLink, message } = req.body;
    let { employeeId, jobTitle, company } = req.body;

    // Requesting from a posted job: the job decides the employee, title and company.
    let job = null;
    if (jobId) {
      job = await Job.findOne({ _id: jobId, isActive: true });
      if (!job) return res.status(404).json({ message: 'Job not found or no longer open' });
      employeeId = job.employee;
      jobTitle = job.title;
      company = job.company;
    }

    jobTitle = cleanText(jobTitle);
    company = cleanText(company);

    if (!employeeId || !resumeId || !jobTitle || !company) {
      return res.status(400).json({ message: 'employeeId, resumeId, jobTitle and company are required' });
    }

    const employee = await User.findOne({ _id: employeeId, role: 'employee' });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const resume = await Resume.findOne({ _id: resumeId, student: req.user._id });
    if (!resume) return res.status(404).json({ message: 'Resume not found for this student' });

    let matchScore;
    if (job) {
      const student = await User.findById(req.user._id);
      matchScore = computeMatch(job, student, resume).score;
    }

    const referral = await Referral.create({
      student: req.user._id, employee: employeeId, resume: resumeId,
      job: job?._id, matchScore, jobTitle, company, jobLink, message,
      statusHistory: [{ status: 'pending', at: new Date() }],
    });

    await notify(employeeId, {
      type: 'referral_request',
      message: `${req.user.name} requested a referral for ${jobTitle}.`,
      link: '/referrals',
      referral: referral._id,
    });
    res.status(201).json({ referral });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create referral request', error: err.message });
  }
};

const getMyReferrals = async (req, res) => {
  const isEmployee = req.user.role === 'employee';
  const filter = isEmployee ? { employee: req.user._id } : { student: req.user._id };

  let query = Referral.find(filter)
    .populate('employee', 'name email linkedin company jobTitle')
    .sort({ createdAt: -1 });

  if (isEmployee) {
    // The inbox needs the full student profile + resume text to score each request against its job.
    query = query
      .populate('student', '-password')
      .populate('job', 'title company skills minExperience')
      .populate('resume', 'fileName atsScore readinessScore readinessSummary readinessPositives readinessConcerns extractedText');
  } else {
    query = query
      .populate('student', 'name email college')
      .populate('resume', 'fileName atsScore');
  }

  const referrals = await query;

  const out = referrals.map((r) => {
    const o = r.toObject();

    // The other person's email + LinkedIn are only released once the request is accepted.
    const revealed = isRevealed(r.status);
    o.contactRevealed = revealed;
    if (!revealed) stripContact(isEmployee ? o.student : o.employee);

    if (isEmployee) {
      if (r.job && r.student) {
        const m = computeMatch(r.job, r.student, r.resume);
        o.match = { score: m.score, category: m.category, matchedSkills: m.matchedSkills, missingSkills: m.missingSkills };
      } else {
        // A general request with no job attached cannot be scored against anything.
        o.match = { score: null, category: 'nojob', matchedSkills: [], missingSkills: [], reason: 'No job attached to this request, so there is no match score. Check their readiness and profile instead.' };
      }
      if (o.resume) delete o.resume.extractedText;
    }
    return o;
  });

  res.json({ referrals: out });
};

const updateReferralStatus = async (req, res) => {
  try {
    const { status, employeeNote } = req.body;
    if (!STATUSES.includes(status) || status === 'pending') {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const referral = await Referral.findOne({ _id: req.params.id, employee: req.user._id });
    if (!referral) return res.status(404).json({ message: 'Referral request not found' });

    // Only forward moves are allowed (e.g. you cannot go from Interview back to Accepted).
    if (!(NEXT[referral.status] || []).includes(status)) {
      return res.status(400).json({ message: `Cannot move a request from "${referral.status}" to "${status}".` });
    }

    referral.status = status;
    if (!referral.respondedAt) referral.respondedAt = new Date();
    referral.statusHistory.push({ status, at: new Date() });
    if (employeeNote !== undefined) referral.employeeNote = employeeNote;
    await referral.save();

    await notify(referral.student, {
      type: 'status_change',
      message: studentMessage(status, req.user.name, referral.jobTitle),
      link: '/referrals',
      referral: referral._id,
    });

    res.json({ referral });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update referral', error: err.message });
  }
};

const listEmployees = async (req, res) => {
  const employees = await User.find({ role: 'employee' }).select('name company jobTitle department');
  res.json({ employees });
};

module.exports = { createReferral, getMyReferrals, updateReferralStatus, listEmployees };
