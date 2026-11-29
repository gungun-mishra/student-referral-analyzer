const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true },
    fileData: { type: Buffer, required: true },
    fileSize: { type: Number },
    extractedText: { type: String },
    atsScore: { type: Number, min: 0, max: 100 },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    suggestions: [{ type: String }],
    missingKeywords: [{ type: String }],
    summary: { type: String },
    analyzedAt: { type: Date },
    tailoredText: { type: String },
    tailoredAt: { type: Date },
    // "Referral-readiness": separate from atsScore, written for the employee
    // deciding whether to vouch for this person, not for an ATS algorithm.
    readinessScore: { type: Number, min: 0, max: 100 },
    readinessSummary: { type: String },
    readinessPositives: [{ type: String }],
    readinessConcerns: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resume', resumeSchema);
