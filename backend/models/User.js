const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ['student', 'employee', 'admin'], required: true },
    college: { type: String, trim: true },
    graduationYear: { type: Number },
    // Student profile (used for job matching + the employee's Candidate Profile)
    headline: { type: String, trim: true },
    degree: { type: String, trim: true },
    branch: { type: String, trim: true },
    cgpa: { type: Number },
    skills: [{ type: String, trim: true }],
    experienceYears: { type: Number, default: 0 },
    projects: [{ title: String, description: String, tech: [String] }],
    certifications: [{ type: String, trim: true }],
    internships: [{ company: String, role: String, duration: String }],
    company: { type: String, trim: true },
    jobTitle: { type: String, trim: true },
    department: { type: String, trim: true },
    isVerifiedEmployee: { type: Boolean, default: false },
    // Shown to the other party only after a referral request is accepted.
    linkedin: { type: String, trim: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
