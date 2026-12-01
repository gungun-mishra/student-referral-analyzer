const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { getMyAssessments, startAssessment, submitAssessment } = require('../controllers/assessmentController');

const router = express.Router();
router.get('/mine', protect, authorize('student'), getMyAssessments);
router.post('/start', protect, authorize('student'), startAssessment);
router.post('/:id/submit', protect, authorize('student'), submitAssessment);

module.exports = router;
