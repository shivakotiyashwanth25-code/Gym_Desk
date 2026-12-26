const express = require('express');
const {
  createPlan,
  getPlans,
  getPlanById,
  updatePlan,
  deletePlan,
} = require('../controllers/planController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Public read-only list so the Home Page displays real plans from MongoDB
router.get('/', getPlans);

// Admin-only create
router.post('/', protect, authorize('admin'), createPlan);

// Authenticated read by ID; Admin-only update and delete
router
  .route('/:id')
  .get(protect, getPlanById)
  .put(protect, authorize('admin'), updatePlan)
  .delete(protect, authorize('admin'), deletePlan);

module.exports = router;
