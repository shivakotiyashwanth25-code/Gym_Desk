const express = require('express');
const {
  createMember,
  getMembers,
  getMemberById,
  updateMember,
  deleteMember,
  updateApprovalStatus,
} = require('../controllers/memberController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// All member management routes are Admin-only
router.use(protect, authorize('admin'));

router.route('/').post(createMember).get(getMembers);
router.route('/:id').get(getMemberById).put(updateMember).delete(deleteMember);
router.patch('/:id/approval', updateApprovalStatus);

module.exports = router;
