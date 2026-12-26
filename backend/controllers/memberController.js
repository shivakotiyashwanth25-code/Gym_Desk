const User = require('../models/User');
const Plan = require('../models/Plan');
const Membership = require('../models/Membership');
const Attendance = require('../models/Attendance');
const {
  getTodayString,
  parseDateOnly,
  calculateEndDate,
  syncExpiredMemberships,
  getEffectiveMembershipStatus,
} = require('../utils/dateUtils');

const formatSafeMember = (member) => ({
  _id: member._id,
  name: member.name,
  email: member.email,
  phone: member.phone,
  role: member.role,
  approvalStatus: member.approvalStatus,
  createdAt: member.createdAt,
});

// @desc    Manually add a member (Admin)
// @route   POST /api/members
// @access  Private/Admin
const createMember = async (req, res, next) => {
  try {
    const { name, email, password, phone, approvalStatus, planId, startDate } = req.body;

    if (!name || !email || !password || !phone) {
      res.status(400);
      throw new Error('Name, email, password, and phone number are required');
    }

    if (String(password).length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters long');
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }

    const validApproval = ['pending', 'approved', 'rejected'].includes(approvalStatus)
      ? approvalStatus
      : 'approved';

    let selectedPlan = null;
    let parsedStartDate = null;

    if (planId) {
      selectedPlan = await Plan.findById(planId);
      if (!selectedPlan) {
        res.status(404);
        throw new Error('Selected membership plan not found');
      }
      if (validApproval !== 'approved') {
        res.status(400);
        throw new Error('Cannot assign a membership plan to an unapproved member');
      }
      parsedStartDate = startDate ? parseDateOnly(startDate) : parseDateOnly(getTodayString());
      if (!parsedStartDate) {
        res.status(400);
        throw new Error('Start date must be in YYYY-MM-DD format');
      }
    }

    const member = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      phone: String(phone).trim(),
      role: 'member',
      approvalStatus: validApproval,
    });

    let membership = null;
    if (selectedPlan) {
      const endDate = calculateEndDate(parsedStartDate, selectedPlan.duration);
      const created = await Membership.create({
        memberId: member._id,
        planId: selectedPlan._id,
        startDate: parsedStartDate,
        endDate,
        status: endDate < parseDateOnly(getTodayString()) ? 'Expired' : 'Active',
      });
      membership = await Membership.findById(created._id).populate('planId', 'planName duration price');
    }

    res.status(201).json({
      success: true,
      message: 'Member created successfully',
      data: {
        member: formatSafeMember(member),
        membership,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all members with search & filters (Admin)
// @route   GET /api/members
// @access  Private/Admin
const getMembers = async (req, res, next) => {
  try {
    await syncExpiredMemberships();

    const { search, approvalStatus, membershipStatus } = req.query;
    const query = { role: 'member' };

    if (approvalStatus && ['pending', 'approved', 'rejected'].includes(approvalStatus)) {
      query.approvalStatus = approvalStatus;
    }

    if (search && String(search).trim().length > 0) {
      const safeTerm = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safeTerm, 'i');
      query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const members = await User.find(query).select('-password').sort({ createdAt: -1 }).lean();
    const memberIds = members.map((m) => m._id);

    // Fetch latest memberships for all returned members in one query
    const memberships = await Membership.find({ memberId: { $in: memberIds } })
      .populate('planId', 'planName duration price')
      .sort({ createdAt: -1 })
      .lean();

    const membershipMap = new Map();
    for (const ms of memberships) {
      const key = ms.memberId.toString();
      const effectiveStatus = getEffectiveMembershipStatus(ms);
      const existing = membershipMap.get(key);
      // Prioritize Active membership over latest historical one
      if (!existing || (effectiveStatus === 'Active' && existing.status !== 'Active')) {
        membershipMap.set(key, { ...ms, status: effectiveStatus });
      }
    }

    let results = members.map((member) => ({
      ...member,
      currentMembership: membershipMap.get(member._id.toString()) || null,
    }));

    if (membershipStatus) {
      const filterValue = String(membershipStatus).toLowerCase();
      results = results.filter((m) => {
        if (filterValue === 'none') return !m.currentMembership;
        if (filterValue === 'active') {
          return m.approvalStatus === 'approved' && m.currentMembership?.status === 'Active';
        }
        if (filterValue === 'inactive') {
          return !(m.approvalStatus === 'approved' && m.currentMembership?.status === 'Active');
        }
        if (filterValue === 'expired') return m.currentMembership?.status === 'Expired';
        if (filterValue === 'pending') return m.currentMembership?.status === 'Pending';
        return true;
      });
    }

    res.status(200).json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single member by ID with memberships & attendance summary (Admin)
// @route   GET /api/members/:id
// @access  Private/Admin
const getMemberById = async (req, res, next) => {
  try {
    await syncExpiredMemberships();

    const member = await User.findOne({ _id: req.params.id, role: 'member' }).select('-password').lean();
    if (!member) {
      res.status(404);
      throw new Error('Member not found');
    }

    const membershipsRaw = await Membership.find({ memberId: member._id })
      .populate('planId', 'planName description duration price features')
      .sort({ createdAt: -1 })
      .lean();

    const memberships = membershipsRaw.map((ms) => ({
      ...ms,
      status: getEffectiveMembershipStatus(ms),
    }));

    const currentMembership =
      memberships.find((ms) => ms.status === 'Active') || memberships[0] || null;

    const attendanceRecords = await Attendance.find({ memberId: member._id })
      .sort({ date: -1 })
      .limit(20)
      .lean();

    const totalAttendance = await Attendance.countDocuments({ memberId: member._id });
    const presentCount = await Attendance.countDocuments({ memberId: member._id, status: 'Present' });
    const absentCount = totalAttendance - presentCount;

    res.status(200).json({
      success: true,
      data: {
        member,
        currentMembership,
        memberships,
        attendanceSummary: {
          total: totalAttendance,
          present: presentCount,
          absent: absentCount,
          percentage: totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0,
        },
        recentAttendance: attendanceRecords,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update member details (Admin)
// @route   PUT /api/members/:id
// @access  Private/Admin
const updateMember = async (req, res, next) => {
  try {
    const { name, email, phone, approvalStatus, password } = req.body;

    const member = await User.findOne({ _id: req.params.id, role: 'member' }).select('+password');
    if (!member) {
      res.status(404);
      throw new Error('Member not found');
    }

    if (name !== undefined) {
      member.name = String(name).trim();
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).toLowerCase().trim();
      if (normalizedEmail !== member.email) {
        const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: member._id } });
        if (duplicate) {
          res.status(409);
          throw new Error('Another account with this email already exists');
        }
        member.email = normalizedEmail;
      }
    }

    if (phone !== undefined) {
      member.phone = String(phone).trim();
    }

    if (approvalStatus !== undefined) {
      if (!['pending', 'approved', 'rejected'].includes(approvalStatus)) {
        res.status(400);
        throw new Error('Approval status must be pending, approved, or rejected');
      }
      member.approvalStatus = approvalStatus;
    }

    if (password !== undefined && String(password).length > 0) {
      if (String(password).length < 6) {
        res.status(400);
        throw new Error('Password must be at least 6 characters long');
      }
      member.password = String(password);
    }

    await member.save();

    res.status(200).json({
      success: true,
      message: 'Member updated successfully',
      data: { member: formatSafeMember(member) },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a member account and clean up related records (Admin)
// @route   DELETE /api/members/:id
// @access  Private/Admin
const deleteMember = async (req, res, next) => {
  try {
    const member = await User.findOne({ _id: req.params.id, role: 'member' });
    if (!member) {
      res.status(404);
      throw new Error('Member not found');
    }

    await Promise.all([
      Membership.deleteMany({ memberId: member._id }),
      Attendance.deleteMany({ memberId: member._id }),
      User.deleteOne({ _id: member._id }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Member and associated records deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject a member registration (Admin)
// @route   PATCH /api/members/:id/approval
// @access  Private/Admin
const updateApprovalStatus = async (req, res, next) => {
  try {
    const { approvalStatus } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      res.status(400);
      throw new Error('approvalStatus must be either "approved" or "rejected"');
    }

    const member = await User.findOne({ _id: req.params.id, role: 'member' }).select('-password');
    if (!member) {
      res.status(404);
      throw new Error('Member not found');
    }

    member.approvalStatus = approvalStatus;
    await member.save();

    res.status(200).json({
      success: true,
      message: `Member registration ${approvalStatus} successfully`,
      data: { member: formatSafeMember(member) },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMember,
  getMembers,
  getMemberById,
  updateMember,
  deleteMember,
  updateApprovalStatus,
};
