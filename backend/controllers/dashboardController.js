const User = require('../models/User');
const Membership = require('../models/Membership');
const Attendance = require('../models/Attendance');
const {
  getTodayString,
  getStartOfTodayUTC,
  toEndOfDayUTC,
  syncExpiredMemberships,
  getEffectiveMembershipStatus,
} = require('../utils/dateUtils');

// @desc    Get real-time Admin Dashboard statistics & activity (Admin)
// @route   GET /api/dashboard/admin
// @access  Private/Admin
const getAdminDashboard = async (req, res, next) => {
  try {
    await syncExpiredMemberships();

    const today = getTodayString();
    const startOfToday = getStartOfTodayUTC();
    const endOfToday = toEndOfDayUTC(startOfToday);
    const inSevenDays = new Date(startOfToday);
    inSevenDays.setUTCDate(inSevenDays.getUTCDate() + 7);
    const endOfSevenDays = toEndOfDayUTC(inSevenDays);

    const [
      totalMembers,
      pendingApprovals,
      approvedMemberIds,
      todayPresent,
      todayAbsent,
      recentRegistrations,
      recentAttendance,
    ] = await Promise.all([
      User.countDocuments({ role: 'member' }),
      User.countDocuments({ role: 'member', approvalStatus: 'pending' }),
      User.find({ role: 'member', approvalStatus: 'approved' }).distinct('_id'),
      Attendance.countDocuments({ date: today, status: 'Present' }),
      Attendance.countDocuments({ date: today, status: 'Absent' }),
      User.find({ role: 'member' })
        .select('name email phone approvalStatus createdAt')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Attendance.find()
        .populate('memberId', 'name email')
        .sort({ date: -1, createdAt: -1 })
        .limit(8)
        .lean(),
    ]);

    // Active memberships covering today for approved members
    const activeMemberships = await Membership.find({
      memberId: { $in: approvedMemberIds },
      status: 'Active',
      startDate: { $lte: endOfToday },
      endDate: { $gte: startOfToday },
    })
      .populate('memberId', 'name email phone')
      .populate('planId', 'planName duration price')
      .lean();

    const activeMemberIdSet = new Set(
      activeMemberships.filter((m) => m.memberId).map((m) => m.memberId._id.toString())
    );
    const activeMembers = activeMemberIdSet.size;
    const inactiveMembers = Math.max(totalMembers - activeMembers, 0);

    // Memberships expiring within next 7 days
    const expiringSoonList = await Membership.find({
      status: 'Active',
      endDate: { $gte: startOfToday, $lte: endOfSevenDays },
    })
      .populate('memberId', 'name email phone')
      .populate('planId', 'planName duration price')
      .sort({ endDate: 1 })
      .limit(8)
      .lean();

    const expiringMemberships = await Membership.countDocuments({
      status: 'Active',
      endDate: { $gte: startOfToday, $lte: endOfSevenDays },
    });

    const [expiredCount, pendingMembershipCount] = await Promise.all([
      Membership.countDocuments({ status: 'Expired' }),
      Membership.countDocuments({ status: 'Pending' }),
    ]);

    const approvedWithoutActive = Math.max(approvedMemberIds.length - activeMembers, 0);

    res.status(200).json({
      success: true,
      data: {
        todayDate: today,
        stats: {
          totalMembers,
          activeMembers,
          inactiveMembers,
          todayPresent,
          todayAbsent,
          pendingApprovals,
          expiringMemberships,
        },
        membershipOverview: {
          active: activeMembers,
          expired: expiredCount,
          pending: pendingMembershipCount,
          approvedWithoutActive,
        },
        recentRegistrations,
        recentAttendance: recentAttendance.filter((a) => a.memberId),
        expiringSoonList: expiringSoonList.filter((e) => e.memberId && e.planId),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get personal Member Dashboard info (Member)
// @route   GET /api/dashboard/member
// @access  Private/Member
const getMemberDashboard = async (req, res, next) => {
  try {
    await syncExpiredMemberships();

    const member = await User.findById(req.user._id).select('-password').lean();
    if (!member) {
      res.status(404);
      throw new Error('Member account not found');
    }

    const startOfToday = getStartOfTodayUTC();

    let currentMembership = null;
    let attendanceSummary = { total: 0, present: 0, absent: 0, percentage: 0 };
    let recentAttendance = [];

    // Only expose active membership & attendance data after account approval
    if (member.approvalStatus === 'approved') {
      const membershipsRaw = await Membership.find({ memberId: member._id })
        .populate('planId', 'planName description duration price features')
        .sort({ createdAt: -1 })
        .lean();

      const memberships = membershipsRaw.map((ms) => ({
        ...ms,
        status: getEffectiveMembershipStatus(ms),
      }));

      const chosen = memberships.find((ms) => ms.status === 'Active') || memberships[0] || null;
      if (chosen) {
        const diffMs = new Date(chosen.endDate).getTime() - startOfToday.getTime();
        const daysRemaining = chosen.status === 'Active' ? Math.max(Math.ceil(diffMs / 86400000), 0) : 0;
        currentMembership = { ...chosen, daysRemaining };
      }

      const [total, present, recent] = await Promise.all([
        Attendance.countDocuments({ memberId: member._id }),
        Attendance.countDocuments({ memberId: member._id, status: 'Present' }),
        Attendance.find({ memberId: member._id }).sort({ date: -1 }).limit(10).lean(),
      ]);

      attendanceSummary = {
        total,
        present,
        absent: total - present,
        percentage: total > 0 ? Math.round((present / total) * 100) : 0,
      };
      recentAttendance = recent;
    }

    res.status(200).json({
      success: true,
      data: {
        profile: member,
        currentMembership,
        attendanceSummary,
        recentAttendance,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getMemberDashboard,
};
