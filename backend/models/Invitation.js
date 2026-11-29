const mongoose = require('mongoose');

// An employee reaching out to a student about one of their openings.
// If the student accepts, both sides' contact details are revealed.
const invitationSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    jobTitle: { type: String, required: true },
    company: { type: String, required: true },
    message: { type: String, trim: true, maxlength: 500 },
    matchScore: { type: Number },
    status: { type: String, enum: ['pending', 'accepted', 'declined', 'withdrawn'], default: 'pending' },
    respondedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Invitation', invitationSchema);
