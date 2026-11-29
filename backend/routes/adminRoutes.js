const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { getStats, getAllUsers, deleteUser, verifyEmployee, getAllReferrals } = require('../controllers/adminController');

const router = express.Router();
router.use(protect, authorize('admin'));
router.get('/stats', getStats);
router.get('/users', getAllUsers);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/verify-employee', verifyEmployee);
router.get('/referrals', getAllReferrals);

module.exports = router;
