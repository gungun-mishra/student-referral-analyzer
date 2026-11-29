const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadResume, getMyResumes, getResumeById, downloadResumeFile, tailorResume, deleteResume } = require('../controllers/resumeController');

const router = express.Router();
router.post('/upload', protect, authorize('student'), upload.single('resume'), uploadResume);
router.get('/mine', protect, authorize('student'), getMyResumes);
router.get('/:id', protect, getResumeById);
router.get('/:id/file', protect, downloadResumeFile);
router.post('/:id/tailor', protect, authorize('student'), tailorResume);
router.delete('/:id', protect, authorize('student'), deleteResume);

module.exports = router;
