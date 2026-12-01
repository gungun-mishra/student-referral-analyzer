const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { getGap, tailorForJob } = require('../controllers/tailorController');
const { createJob, getMyJobs, updateJob, deleteJob, browseJobs, getCandidates } = require('../controllers/jobController');

const router = express.Router();
router.get('/', protect, authorize('student'), browseJobs);
router.post('/', protect, authorize('employee'), createJob);
router.get('/mine', protect, authorize('employee'), getMyJobs);
router.get('/:id/gap', protect, authorize('student'), getGap);
router.post('/:id/tailor', protect, authorize('student'), tailorForJob);
router.get('/:id/candidates', protect, authorize('employee'), getCandidates);
router.patch('/:id', protect, authorize('employee'), updateJob);
router.delete('/:id', protect, authorize('employee'), deleteJob);

module.exports = router;
