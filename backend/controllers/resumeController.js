const pdfParse = require('pdf-parse');
const Resume = require('../models/Resume');
const Referral = require('../models/Referral');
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
    res.status(500).json({ message: 'Resume upload/analysis failed', error: err.message });
  }
};

const getMyResumes = async (req, res) => {
  const resumes = await Resume.find({ student: req.user._id }).select('-fileData -extractedText').sort({ createdAt: -1 });
  res.json({ resumes });
};

const getResumeById = async (req, res) => {
  const resume = await Resume.findById(req.params.id).select('-fileData');
  if (!resume) return res.status(404).json({ message: 'Resume not found' });

  const isOwner = resume.student.toString() === req.user._id.toString();
  const isPrivileged = ['employee', 'admin'].includes(req.user.role);
  if (!isOwner && !isPrivileged) return res.status(403).json({ message: 'Not authorized to view this resume' });

  res.json({ resume });
};

const downloadResumeFile = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    const isOwner =
      resume.student.toString() === req.user._id.toString();

    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      if (req.user.role !== 'employee') {
        return res.status(403).json({
          message: 'Not authorized to view this resume',
        });
      }

      const acceptedReferral = await Referral.findOne({
        resume: resume._id,
        employee: req.user._id,
        status: 'accepted',
      });

      if (!acceptedReferral) {
        return res.status(403).json({
          message: 'Resume access is available only after accepting the referral request.',
        });
      }
    }

    res.set('Content-Type', 'application/pdf');
    res.set('Content-Disposition', `inline; filename="${resume.fileName}"`);
    res.send(resume.fileData);

  } catch (err) {
    console.error('Download resume error:', err);

    res.status(500).json({
      message: 'Failed to access resume',
    });
  }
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
