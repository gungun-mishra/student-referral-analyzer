const mongoose = require('mongoose');

// One self-check quiz on one skill. Questions (with the right answers) live only on the server;
// the student's browser gets the questions without answers until the quiz is submitted.
const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctIndex: { type: Number, required: true, min: 0, max: 3 },
    explanation: { type: String },
  },
  { _id: false }
);

const skillAssessmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    skill: { type: String, required: true, trim: true },
    questions: [questionSchema],
    answers: [{ type: Number }],
    score: { type: Number },
    total: { type: Number },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SkillAssessment', skillAssessmentSchema);
