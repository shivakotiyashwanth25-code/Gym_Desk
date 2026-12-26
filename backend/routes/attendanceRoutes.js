const express = require('express');
const {
  getEligibleMembers,
  markAttendance,
  getAttendanceRecords,
  getAttendanceByMember,
  updateAttendance,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Admin-only eligible list for a selected date
router.get('/eligible', authorize('admin'), getEligibleMembers);

// Admin-only mark & view all attendance records
router
  .route('/')
  .post(authorize('admin'), markAttendance)
  .get(authorize('admin'), getAttendanceRecords);

// Admin or owning Member
router.get('/member/:memberId', getAttendanceByMember);

// Admin-only update
router.put('/:id', authorize('admin'), updateAttendance);

module.exports = router;
