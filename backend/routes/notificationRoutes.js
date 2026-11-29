const express = require('express');
const { protect } = require('../middleware/auth');
const { list, markRead, markAllRead } = require('../controllers/notificationController');

const router = express.Router();
router.use(protect);
router.get('/', list);
router.patch('/read-all', markAllRead); // must come before '/:id/read'
router.patch('/:id/read', markRead);

module.exports = router;
