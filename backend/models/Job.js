const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    skills: [{ type: String, trim: true }],
    minExperience: { type: Number, default: 0 },
    description: { type: String, trim: true },
    location: { type: String, trim: true },
    deadline: { type: Date },
    applyLink: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Job', jobSchema);
