const pdfParse = require('pdf-parse');
const Resume = require('../models/Resume');
const Referral = require('../models/Referral');
const Invitation = require('../models/Invitation');
const { REVEAL_STATUSES } = require('../utils/contact');
const { analyzeResumeWithGemini, tailorResumeWithGemini, analyzeReadinessWithGemini } = require('../utils/geminiService');

const uploadResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No PDF file uploaded (field name must be "resume")' });

    const parsed = await pdfParse(req.file.buffer);
    const extractedText = parsed.text || '';

    if (extractedText.trim().length < 20) {
      return res.status(422).json({ message: 'Could not extract readable text from this PDF. Try a different file.' });
    }

    // Sequential on purpose: two simultaneous requests can trip free-tier rate limits.
    const analysis = await analyzeResumeWithGemini(extractedText);
    const readiness = await analyzeReadinessWithGemini(extractedText);

    const resume = await Resume.create({
      student: req.user._id,
      fileName: req.file.originalname,
      fileData: req.file.buffer,
      fileSize: req.file.size,
      extractedText,
      atsScore: analysis.atsScore,
      strengths: analysis.strengths,
      weaknesses: analysis.weaknesses,
      suggestions: analysis.suggestions,
      missingKeywords: analysis.missingKeywords,
      summary: analysis.summary,
      analyzedAt: new Date(),
      readinessScore: readiness.readinessScore,
      readinessSummary: readiness.summary,
      readinessPositives: readiness.positives,
      readinessConcerns: readiness.concerns,
    });

    const { fileData, extractedText: _omit, ...safeResume } = resume.toObject();
    res.status(201).json({ resume: safeResume });
  } catch (err) {
    console.error('[resume upload] failed:', err);
    // Show the real reason on the page (trimmed), so a failure can be diagnosed without digging through logs.
    const reason = String(err?.message || 'unknown error').replace(/\s+/g, ' ').slice(0, 200);
    res.status(500).json({ message: `Resume upload/analysis failed: ${reason}`, error: err.message });
  }
};

const getMyResumes = async (req, res) => {
  const resumes = await Resume.find({ student: req.user._id }).select('-fileData -extractedText').sort({ createdAt: -1 });
  res.json({ resumes });
};

// A resume holds the student's email, phone and LinkedIn, so it follows the same rule as contact details:
// the student themselves, an admin, or an employee who has accepted a request/invitation with that student.
// Checked on the server for every resume route; hiding a button is not enough.
async function canAccessResume(user, resume) {
  if (resume.student.toString() === user._id.toString()) return true;
  if (user.role === 'admin') return true;
  if (user.role !== 'employee') return false;
  const viaReferral = await Referral.exists({ student: resume.student, employee: user._id, status: { $in: REVEAL_STATUSES } });
  if (viaReferral) return true;
  return !!(await Invitation.exists({ student: resume.student, employee: user._id, status: 'accepted' }));
}

const NOT_YET = 'This resume unlocks once the student\'s referral request or your invitation is accepted.';

const getResumeById = async (req, res) => {
  const resume = await Resume.findById(req.params.id).select('-fileData');
  if (!resume) return res.status(404).json({ message: 'Resume not found' });

  if (!(await canAccessResume(req.user, resume))) return res.status(403).json({ message: NOT_YET });

  res.json({ resume });
};

const downloadResumeFile = async (req, res) => {
  const resume = await Resume.findById(req.params.id);
  if (!resume) return res.status(404).json({ message: 'Resume not found' });

  if (!(await canAccessResume(req.user, resume))) return res.status(403).json({ message: NOT_YET });

  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(resume.fileName)}`);
  res.set('X-Content-Type-Options', 'nosniff');
  res.send(resume.fileData);
};

const tailorResume = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ message: 'Resume not found' });
    if (resume.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to modify this resume' });
    }

    const tailoredText = await tailorResumeWithGemini(resume.extractedText, {
      weaknesses: resume.weaknesses,
      suggestions: resume.suggestions,
      missingKeywords: resume.missingKeywords,
    });

    resume.tailoredText = tailoredText;
    resume.tailoredAt = new Date();
    await resume.save();

    res.json({ tailoredText, tailoredAt: resume.tailoredAt });
  } catch (err) {
    if (err.code === 'NO_API_KEY') return res.status(503).json({ message: err.message });
    res.status(500).json({ message: 'Tailoring failed', error: err.message });
  }
};

// @route DELETE /api/resumes/:id  (owner student only)
const deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ message: 'Resume not found' });
    if (resume.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this resume' });
    }

    const referralCount = await Referral.countDocuments({ resume: resume._id });
    if (referralCount > 0) {
      return res.status(409).json({
        message: 'This resume was used in a referral request and can\'t be deleted. Remove the referral first if you really need to.',
      });
    }

    await resume.deleteOne();
    res.json({ message: 'Resume deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete resume', error: err.message });
  }
};

module.exports = { uploadResume, getMyResumes, getResumeById, downloadResumeFile, tailorResume, deleteResume };
