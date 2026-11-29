const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { createReferral, getMyReferrals, updateReferralStatus, listEmployees } = require('../controllers/referralController');

const router = express.Router();
router.get('/employees', protect, authorize('student'), listEmployees);
router.post('/', protect, authorize('student'), createReferral);
router.get('/mine', protect, authorize('student', 'employee'), getMyReferrals);
router.patch('/:id/status', protect, authorize('employee'), updateReferralStatus);

module.exports = router;
