const express = require('express');
const { getAdminDashboard, getMemberDashboard } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/admin', authorize('admin'), getAdminDashboard);
router.get('/member', authorize('member'), getMemberDashboard);

module.exports = router;
