const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    matchScore: { type: Number },
    jobTitle: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    jobLink: { type: String, trim: true },
    message: { type: String, trim: true },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'referred', 'in_progress', 'interview', 'selected', 'not_selected'], default: 'pending' },
    employeeNote: { type: String, trim: true },
    respondedAt: { type: Date },
    // Every stage the request has been through, so both sides can see the journey.
    statusHistory: [{ status: String, at: { type: Date, default: Date.now }, _id: false }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Referral', referralSchema);
