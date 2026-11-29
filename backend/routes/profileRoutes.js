const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { getProfile, updateProfile, getCandidateProfile } = require('../controllers/profileController');

const router = express.Router();
router.get('/me', protect, getProfile);
router.put('/me', protect, authorize('student', 'employee'), updateProfile);
router.get('/candidate/:id', protect, authorize('employee', 'admin'), getCandidateProfile);

module.exports = router;
