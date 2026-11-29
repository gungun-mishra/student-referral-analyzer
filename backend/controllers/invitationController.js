const Invitation = require('../models/Invitation');
const Job = require('../models/Job');
const User = require('../models/User');
const Resume = require('../models/Resume');
const Referral = require('../models/Referral');
const { computeMatch } = require('../utils/matching');
const { stripContact } = require('../utils/contact');
const { notify } = require('../utils/notify');

// POST /api/invitations  (employee)  body: studentId, jobId, message
const createInvitation = async (req, res) => {
  try {
    const { studentId, jobId, message } = req.body;
    if (!studentId || !jobId) return res.status(400).json({ message: 'studentId and jobId are required' });

    const job = await Job.findOne({ _id: jobId, employee: req.user._id, isActive: true });
    if (!job) return res.status(404).json({ message: 'Job not found, or it is closed' });
    if (job.deadline && job.deadline < new Date()) return res.status(400).json({ message: 'This opening has expired' });

    const student = await User.findOne({ _id: studentId, role: 'student' });
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const open = await Invitation.findOne({ employee: req.user._id, student: studentId, job: jobId, status: { $in: ['pending', 'accepted'] } });
    if (open) return res.status(409).json({ message: 'You have already invited this student for this job.' });

    const hasRequest = await Referral.exists({ employee: req.user._id, student: studentId, job: jobId });
    if (hasRequest) return res.status(409).json({ message: 'This student has already sent you a referral request for this job.' });

    const resume = await Resume.findOne({ student: studentId }).sort({ createdAt: -1 }).select('extractedText');
    const match = computeMatch(job, student, resume);

    const invitation = await Invitation.create({
      employee: req.user._id,
      student: studentId,
      job: jobId,
      jobTitle: job.title,
      company: job.company,
      message: String(message || '').trim().slice(0, 500),
      matchScore: match.score,
    });

    await notify(studentId, {
      type: 'invitation',
      message: `${req.user.name} from ${job.company} invited you to connect about ${job.title}.`,
      link: '/invitations',
    });

    res.status(201).json({ invitation });
  } catch (err) {
    res.status(500).json({ message: 'Failed to send invitation', error: err.message });
  }
};

// GET /api/invitations/mine  (student: received, employee: sent)
// The other person's email + LinkedIn are only included once the student has accepted.
const getMyInvitations = async (req, res) => {
  const isEmployee = req.user.role === 'employee';
  const filter = isEmployee ? { employee: req.user._id } : { student: req.user._id };

  const items = await Invitation.find(filter)
    .sort({ createdAt: -1 })
    .populate('employee', 'name email linkedin company jobTitle')
    .populate('student', 'name email linkedin college degree branch skills');

  const invitations = items.map((i) => {
    const o = i.toObject();
    o.contactRevealed = i.status === 'accepted';
    if (!o.contactRevealed) stripContact(isEmployee ? o.student : o.employee);
    return o;
  });
  res.json({ invitations });
};

// PATCH /api/invitations/:id/respond  (student)  body: status = accepted | declined
const respondToInvitation = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'declined'].includes(status)) return res.status(400).json({ message: 'status must be accepted or declined' });

    const invitation = await Invitation.findOne({ _id: req.params.id, student: req.user._id });
    if (!invitation) return res.status(404).json({ message: 'Invitation not found' });
    if (invitation.status !== 'pending') return res.status(400).json({ message: `This invitation was already ${invitation.status}.` });

    invitation.status = status;
    invitation.respondedAt = new Date();
    await invitation.save();

    await notify(invitation.employee, {
      type: 'invitation_response',
      message:
        status === 'accepted'
          ? `${req.user.name} accepted your invitation for ${invitation.jobTitle}. Their contact details are now visible.`
          : `${req.user.name} declined your invitation for ${invitation.jobTitle}.`,
      link: '/employee/invitations',
    });

    res.json({ invitation });
  } catch (err) {
    res.status(500).json({ message: 'Failed to respond', error: err.message });
  }
};

// PATCH /api/invitations/:id/withdraw  (employee, only while pending)
const withdrawInvitation = async (req, res) => {
  const invitation = await Invitation.findOne({ _id: req.params.id, employee: req.user._id });
  if (!invitation) return res.status(404).json({ message: 'Invitation not found' });
  if (invitation.status !== 'pending') return res.status(400).json({ message: 'Only pending invitations can be withdrawn.' });

  invitation.status = 'withdrawn';
  invitation.respondedAt = new Date();
  await invitation.save();
  res.json({ invitation });
};

module.exports = { createInvitation, getMyInvitations, respondToInvitation, withdrawInvitation };
