const Plan = require('../models/Plan');
const Membership = require('../models/Membership');

const normalizeFeatures = (features) => {
  if (Array.isArray(features)) {
    return features.map((f) => String(f).trim()).filter(Boolean);
  }
  if (typeof features === 'string') {
    return features
      .split(/\r?\n|,/)
      .map((f) => f.trim())
      .filter(Boolean);
  }
  return [];
};

// @desc    Create a membership plan (Admin)
// @route   POST /api/plans
// @access  Private/Admin
const createPlan = async (req, res, next) => {
  try {
    const { planName, description, duration, price, features } = req.body;

    if (!planName || !description || duration === undefined || price === undefined) {
      res.status(400);
      throw new Error('planName, description, duration, and price are required');
    }

    const numericDuration = Number(duration);
    const numericPrice = Number(price);

    if (Number.isNaN(numericDuration) || numericDuration < 1) {
      res.status(400);
      throw new Error('Duration must be a number of at least 1 day');
    }

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      res.status(400);
      throw new Error('Price must be a non-negative number');
    }

    const plan = await Plan.create({
      planName: String(planName).trim(),
      description: String(description).trim(),
      duration: Math.floor(numericDuration),
      price: numericPrice,
      features: normalizeFeatures(features),
    });

    res.status(201).json({
      success: true,
      message: 'Membership plan created successfully',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all membership plans (Public read-only for Home Page + Admin/Member)
// @route   GET /api/plans
// @access  Public
const getPlans = async (req, res, next) => {
  try {
    const plans = await Plan.find().sort({ duration: 1, price: 1 }).lean();

    res.status(200).json({
      success: true,
      count: plans.length,
      data: plans,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single plan by ID
// @route   GET /api/plans/:id
// @access  Private (Admin / Member)
const getPlanById = async (req, res, next) => {
  try {
    const plan = await Plan.findById(req.params.id).lean();
    if (!plan) {
      res.status(404);
      throw new Error('Membership plan not found');
    }

    const assignedCount =
      req.user?.role === 'admin' ? await Membership.countDocuments({ planId: plan._id }) : undefined;

    res.status(200).json({
      success: true,
      data: assignedCount !== undefined ? { ...plan, assignedCount } : plan,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a membership plan (Admin)
// @route   PUT /api/plans/:id
// @access  Private/Admin
const updatePlan = async (req, res, next) => {
  try {
    const { planName, description, duration, price, features } = req.body;

    const plan = await Plan.findById(req.params.id);
    if (!plan) {
      res.status(404);
      throw new Error('Membership plan not found');
    }

    if (planName !== undefined) plan.planName = String(planName).trim();
    if (description !== undefined) plan.description = String(description).trim();

    if (duration !== undefined) {
      const numericDuration = Number(duration);
      if (Number.isNaN(numericDuration) || numericDuration < 1) {
        res.status(400);
        throw new Error('Duration must be a number of at least 1 day');
      }
      plan.duration = Math.floor(numericDuration);
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice < 0) {
        res.status(400);
        throw new Error('Price must be a non-negative number');
      }
      plan.price = numericPrice;
    }

    if (features !== undefined) {
      plan.features = normalizeFeatures(features);
    }

    await plan.save();

    res.status(200).json({
      success: true,
      message: 'Membership plan updated successfully',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an unused membership plan (Admin)
// @route   DELETE /api/plans/:id
// @access  Private/Admin
const deletePlan = async (req, res, next) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) {
      res.status(404);
      throw new Error('Membership plan not found');
    }

    const assignedCount = await Membership.countDocuments({ planId: plan._id });
    if (assignedCount > 0) {
      res.status(409);
      throw new Error(
        `Cannot delete "${plan.planName}" because it is referenced by ${assignedCount} membership record(s)`
      );
    }

    await Plan.deleteOne({ _id: plan._id });

    res.status(200).json({
      success: true,
      message: 'Membership plan deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPlan,
  getPlans,
  getPlanById,
  updatePlan,
  deletePlan,
};
