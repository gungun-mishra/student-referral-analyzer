const User = require('../models/User');
const Resume = require('../models/Resume');
const Referral = require('../models/Referral');

const getStats = async (req, res) => {
  const [studentCount, employeeCount, resumeCount, referralCount, avgScoreAgg, statusBreakdown] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'employee' }),
    Resume.countDocuments(),
    Referral.countDocuments(),
    Resume.aggregate([{ $group: { _id: null, avg: { $avg: '$atsScore' } } }]),
    Referral.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  res.json({
    studentCount,
    employeeCount,
    resumeCount,
    referralCount,
    averageAtsScore: avgScoreAgg[0] ? Math.round(avgScoreAgg[0].avg) : null,
    referralsByStatus: statusBreakdown.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
  });
};

const getAllUsers = async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ users });
};

const deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Cannot delete an admin account' });
  await user.deleteOne();
  res.json({ message: 'User deleted' });
};

const verifyEmployee = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'employee' });
  if (!user) return res.status(404).json({ message: 'Employee not found' });
  user.isVerifiedEmployee = true;
  await user.save();
  res.json({ user: user.toSafeObject() });
};

const getAllReferrals = async (req, res) => {
  const referrals = await Referral.find()
    .populate('student', 'name email college')
    .populate('employee', 'name email company')
    .sort({ createdAt: -1 });
  res.json({ referrals });
};

module.exports = { getStats, getAllUsers, deleteUser, verifyEmployee, getAllReferrals };
