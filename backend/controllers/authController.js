const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { normalizeLinkedin } = require('../utils/contact');

const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES_IN || '7d',
});

const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'name, email, password and role are required' });
    }
    if (!['student', 'employee'].includes(role)) {
      return res.status(400).json({ message: 'role must be student or employee (admins are seeded separately)' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'An account with this email already exists' });

    const userData = { name, email, password, role, linkedin: normalizeLinkedin(req.body.linkedin) };
    if (role === 'student') {
      userData.college = req.body.college;
      userData.graduationYear = req.body.graduationYear;
    } else if (role === 'employee') {
      userData.company = req.body.company;
      userData.jobTitle = req.body.jobTitle;
      userData.department = req.body.department;
    }

    const user = await User.create(userData);
    const token = signToken(user);
    res.status(201).json({ token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

    const token = signToken(user);
    res.json({ token, user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

const getMe = async (req, res) => res.json({ user: req.user });

module.exports = { register, login, getMe };
