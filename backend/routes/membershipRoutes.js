const express = require('express');
const {
  assignMembership,
  getMemberships,
  getMemberMembership,
  updateMembership,
} = require('../controllers/membershipController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Admin-only list & assign
router.route('/').post(authorize('admin'), assignMembership).get(authorize('admin'), getMemberships);

// Admin or owning Member
router.get('/member/:memberId', getMemberMembership);

// Admin-only update
router.put('/:id', authorize('admin'), updateMembership);

module.exports = router;
