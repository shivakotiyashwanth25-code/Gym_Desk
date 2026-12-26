const Membership = require('../models/Membership');
const User = require('../models/User');
const Plan = require('../models/Plan');
const {
  getTodayString,
  parseDateOnly,
  toEndOfDayUTC,
  getStartOfTodayUTC,
  calculateEndDate,
  syncExpiredMemberships,
  getEffectiveMembershipStatus,
} = require('../utils/dateUtils');

// @desc    Assign a membership plan to an approved member (Admin)
// @route   POST /api/memberships
// @access  Private/Admin
const assignMembership = async (req, res, next) => {
  try {
    const { memberId, planId, startDate, status } = req.body;

    if (!memberId || !planId) {
      res.status(400);
      throw new Error('memberId and planId are required');
    }

    const member = await User.findOne({ _id: memberId, role: 'member' });
    if (!member) {
      res.status(404);
      throw new Error('Member not found');
    }

    if (member.approvalStatus !== 'approved') {
      res.status(400);
      throw new Error('Member must be approved before assigning a membership plan');
    }

    const plan = await Plan.findById(planId);
    if (!plan) {
      res.status(404);
      throw new Error('Membership plan not found');
    }

    const parsedStart = startDate ? parseDateOnly(startDate) : parseDateOnly(getTodayString());
    if (!parsedStart) {
      res.status(400);
      throw new Error('Start date must be in YYYY-MM-DD format');
    }

    const endDate = calculateEndDate(parsedStart, plan.duration);
    const startOfToday = getStartOfTodayUTC();

    let requestedStatus = status || 'Active';
    if (!['Active', 'Expired', 'Pending'].includes(requestedStatus)) {
      res.status(400);
      throw new Error('Status must be Active, Expired, or Pending');
    }

    if (requestedStatus === 'Active' && endDate < startOfToday) {
      requestedStatus = 'Expired';
    }

    // Keep only one Active membership per member by expiring any previous Active one
    if (requestedStatus === 'Active') {
      await Membership.updateMany(
        { memberId: member._id, status: 'Active' },
        { $set: { status: 'Expired' } }
      );
    }

    const created = await Membership.create({
      memberId: member._id,
      planId: plan._id,
      startDate: parsedStart,
      endDate,
      status: requestedStatus,
    });

    const populated = await Membership.findById(created._id)
      .populate('memberId', 'name email phone approvalStatus')
      .populate('planId', 'planName description duration price features');

    res.status(201).json({
      success: true,
      message: `Assigned "${plan.planName}" to ${member.name}`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all memberships with optional filters (Admin)
// @route   GET /api/memberships
// @access  Private/Admin
const getMemberships = async (req, res, next) => {
  try {
    await syncExpiredMemberships();

    const { status, expiringSoon, search } = req.query;
    const filter = {};

    if (status && ['Active', 'Expired', 'Pending'].includes(status)) {
      filter.status = status;
    }

    if (expiringSoon === 'true') {
      const startOfToday = getStartOfTodayUTC();
      const inSevenDays = new Date(startOfToday);
      inSevenDays.setUTCDate(inSevenDays.getUTCDate() + 7);
      filter.status = 'Active';
      filter.endDate = { $gte: startOfToday, $lte: toEndOfDayUTC(inSevenDays) };
    }

    let memberships = await Membership.find(filter)
      .populate('memberId', 'name email phone approvalStatus')
      .populate('planId', 'planName description duration price')
      .sort({ createdAt: -1 })
      .lean();

    memberships = memberships
      .filter((ms) => ms.memberId && ms.planId)
      .map((ms) => ({
        ...ms,
        status: getEffectiveMembershipStatus(ms),
      }));

    if (search && String(search).trim().length > 0) {
      const q = String(search).trim().toLowerCase();
      memberships = memberships.filter(
        (ms) =>
          ms.memberId.name.toLowerCase().includes(q) ||
          ms.memberId.email.toLowerCase().includes(q) ||
          ms.planId.planName.toLowerCase().includes(q)
      );
    }

    res.status(200).json({
      success: true,
      count: memberships.length,
      data: memberships,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get membership details for a specific member (Admin or owning Member)
// @route   GET /api/memberships/member/:memberId
// @access  Private (Admin or Owner)
const getMemberMembership = async (req, res, next) => {
  try {
    const { memberId } = req.params;

    // Members can only view their own membership
    if (req.user.role === 'member' && req.user._id.toString() !== memberId) {
      res.status(403);
      throw new Error('Access denied. You can only view your own membership');
    }

    await syncExpiredMemberships();

    const member = await User.findOne({ _id: memberId, role: 'member' }).select('-password').lean();
    if (!member) {
      res.status(404);
      throw new Error('Member not found');
    }

    const rawHistory = await Membership.find({ memberId })
      .populate('planId', 'planName description duration price features')
      .sort({ createdAt: -1 })
      .lean();

    const history = rawHistory.map((ms) => ({
      ...ms,
      status: getEffectiveMembershipStatus(ms),
    }));

    const currentMembership = history.find((ms) => ms.status === 'Active') || history[0] || null;

    res.status(200).json({
      success: true,
      data: {
        currentMembership,
        history,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a membership (Admin)
// @route   PUT /api/memberships/:id
// @access  Private/Admin
const updateMembership = async (req, res, next) => {
  try {
    const { planId, startDate, endDate, status } = req.body;

    const membership = await Membership.findById(req.params.id);
    if (!membership) {
      res.status(404);
      throw new Error('Membership record not found');
    }

    let planChanged = false;
    let startChanged = false;
    let activePlan = await Plan.findById(membership.planId);

    if (planId && planId !== membership.planId.toString()) {
      const nextPlan = await Plan.findById(planId);
      if (!nextPlan) {
        res.status(404);
        throw new Error('Membership plan not found');
      }
      membership.planId = nextPlan._id;
      activePlan = nextPlan;
      planChanged = true;
    }

    if (startDate !== undefined) {
      const parsedStart = parseDateOnly(startDate);
      if (!parsedStart) {
        res.status(400);
        throw new Error('Start date must be in YYYY-MM-DD format');
      }
      membership.startDate = parsedStart;
      startChanged = true;
    }

    if (endDate !== undefined) {
      const parsedEnd = parseDateOnly(endDate);
      if (!parsedEnd) {
        res.status(400);
        throw new Error('End date must be in YYYY-MM-DD format');
      }
      membership.endDate = toEndOfDayUTC(parsedEnd);
    } else if ((planChanged || startChanged) && activePlan) {
      membership.endDate = calculateEndDate(membership.startDate, activePlan.duration);
    }

    if (status !== undefined) {
      if (!['Active', 'Expired', 'Pending'].includes(status)) {
        res.status(400);
        throw new Error('Status must be Active, Expired, or Pending');
      }
      membership.status = status;
    }

    // Enforce validity: cannot stay Active if endDate is already in the past
    const startOfToday = getStartOfTodayUTC();
    if (membership.status === 'Active' && membership.endDate < startOfToday) {
      membership.status = 'Expired';
    }

    if (membership.status === 'Active') {
      await Membership.updateMany(
        { memberId: membership.memberId, _id: { $ne: membership._id }, status: 'Active' },
        { $set: { status: 'Expired' } }
      );
    }

    await membership.save();

    const populated = await Membership.findById(membership._id)
      .populate('memberId', 'name email phone approvalStatus')
      .populate('planId', 'planName description duration price features');

    res.status(200).json({
      success: true,
      message: 'Membership updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  assignMembership,
  getMemberships,
  getMemberMembership,
  updateMembership,
};
