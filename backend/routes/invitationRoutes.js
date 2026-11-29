const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { createInvitation, getMyInvitations, respondToInvitation, withdrawInvitation } = require('../controllers/invitationController');

const router = express.Router();
router.post('/', protect, authorize('employee'), createInvitation);
router.get('/mine', protect, authorize('student', 'employee'), getMyInvitations);
router.patch('/:id/respond', protect, authorize('student'), respondToInvitation);
router.patch('/:id/withdraw', protect, authorize('employee'), withdrawInvitation);

module.exports = router;
