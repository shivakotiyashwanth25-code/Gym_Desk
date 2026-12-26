const Attendance = require('../models/Attendance');
const Membership = require('../models/Membership');
const User = require('../models/User');
const {
  getTodayString,
  parseDateOnly,
  toEndOfDayUTC,
  isValidDateString,
  syncExpiredMemberships,
} = require('../utils/dateUtils');

// Check whether a specific member is eligible for attendance on a given YYYY-MM-DD date
const isMemberEligibleForDate = async (memberId, dateStr) => {
  const member = await User.findOne({
    _id: memberId,
    role: 'member',
    approvalStatus: 'approved',
  });

  if (!member) {
    return { eligible: false, reason: 'Member is not found or not approved' };
  }

  const startOfDate = parseDateOnly(dateStr);
  const endOfDate = toEndOfDayUTC(startOfDate);

  const validMembership = await Membership.findOne({
    memberId: member._id,
    status: { $ne: 'Pending' },
    startDate: { $lte: endOfDate },
    endDate: { $gte: startOfDate },
  });

  if (!validMembership) {
    return {
      eligible: false,
      reason: 'Member does not have an active membership covering this date',
    };
  }

  return { eligible: true, member, membership: validMembership };
};

// @desc    Get eligible approved members with active memberships for a date + existing attendance mark
// @route   GET /api/attendance/eligible?date=YYYY-MM-DD
// @access  Private/Admin
const getEligibleMembers = async (req, res, next) => {
  try {
    await syncExpiredMemberships();

    const date = req.query.date || getTodayString();
    if (!isValidDateString(date)) {
      res.status(400);
      throw new Error('Date must be in YYYY-MM-DD format');
    }

    const startOfDate = parseDateOnly(date);
    const endOfDate = toEndOfDayUTC(startOfDate);

    // Find memberships valid on the selected date
    const validMemberships = await Membership.find({
      status: { $ne: 'Pending' },
      startDate: { $lte: endOfDate },
      endDate: { $gte: startOfDate },
    })
      .populate({
        path: 'memberId',
        match: { role: 'member', approvalStatus: 'approved' },
        select: 'name email phone approvalStatus',
      })
      .populate('planId', 'planName duration')
      .lean();

    const existingRecords = await Attendance.find({ date }).lean();
    const recordMap = new Map(existingRecords.map((r) => [r.memberId.toString(), r]));

    // Deduplicate in case a member had overlapping historical memberships
    const seen = new Set();
    const eligibleList = [];

    for (const ms of validMemberships) {
      if (!ms.memberId) continue;
      const memberIdStr = ms.memberId._id.toString();
      if (seen.has(memberIdStr)) continue;
      seen.add(memberIdStr);

      const existing = recordMap.get(memberIdStr) || null;
      eligibleList.push({
        member: ms.memberId,
        plan: ms.planId,
        membershipEndDate: ms.endDate,
        attendanceId: existing ? existing._id : null,
        status: existing ? existing.status : null,
      });
    }

    eligibleList.sort((a, b) => a.member.name.localeCompare(b.member.name));

    res.status(200).json({
      success: true,
      date,
      count: eligibleList.length,
      data: eligibleList,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark manual attendance (single record OR batch records array)
// @route   POST /api/attendance
// @access  Private/Admin
const markAttendance = async (req, res, next) => {
  try {
    const { date, memberId, status, records } = req.body;
    const attendanceDate = date || getTodayString();

    if (!isValidDateString(attendanceDate)) {
      res.status(400);
      throw new Error('Date must be in YYYY-MM-DD format');
    }

    // Batch mode: { date, records: [{ memberId, status }] }
    if (Array.isArray(records)) {
      if (records.length === 0) {
        res.status(400);
        throw new Error('Attendance records array cannot be empty');
      }

      const saved = [];
      const skipped = [];

      for (const item of records) {
        if (!item.memberId || !['Present', 'Absent'].includes(item.status)) {
          skipped.push({
            memberId: item.memberId || null,
            reason: 'memberId and valid status (Present/Absent) are required',
          });
          continue;
        }

        const eligibility = await isMemberEligibleForDate(item.memberId, attendanceDate);
        if (!eligibility.eligible) {
          skipped.push({ memberId: item.memberId, reason: eligibility.reason });
          continue;
        }

        const existing = await Attendance.findOne({
          memberId: item.memberId,
          date: attendanceDate,
        });

        if (existing) {
          skipped.push({
            memberId: item.memberId,
            reason: 'Attendance already recorded for this date',
          });
          continue;
        }

        const created = await Attendance.create({
          memberId: item.memberId,
          date: attendanceDate,
          status: item.status,
          markedBy: req.user._id,
        });
        saved.push(created);
      }

      const allDuplicates = skipped.every((item) =>
        item.reason.toLowerCase().includes('already recorded')
      );
      const statusCode = saved.length > 0 ? 201 : allDuplicates ? 409 : 400;
      return res.status(statusCode).json({
        success: saved.length > 0,
        message: `Saved ${saved.length} attendance record(s)${
          skipped.length > 0 ? `, skipped ${skipped.length}` : ''
        }`,
        data: { saved, skipped },
      });
    }

    // Single mode: { memberId, date, status }
    if (!memberId || !status) {
      res.status(400);
      throw new Error('memberId and status (Present or Absent) are required');
    }

    if (!['Present', 'Absent'].includes(status)) {
      res.status(400);
      throw new Error('Status must be either Present or Absent');
    }

    const eligibility = await isMemberEligibleForDate(memberId, attendanceDate);
    if (!eligibility.eligible) {
      res.status(400);
      throw new Error(eligibility.reason);
    }

    const duplicate = await Attendance.findOne({ memberId, date: attendanceDate });
    if (duplicate) {
      res.status(409);
      throw new Error('Attendance has already been recorded for this member on this date');
    }

    const record = await Attendance.create({
      memberId,
      date: attendanceDate,
      status,
      markedBy: req.user._id,
    });

    const populated = await Attendance.findById(record._id)
      .populate('memberId', 'name email phone')
      .populate('markedBy', 'name email');

    res.status(201).json({
      success: true,
      message: `Marked ${eligibility.member.name} as ${status} for ${attendanceDate}`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance history with filters (Admin)
// @route   GET /api/attendance
// @access  Private/Admin
const getAttendanceRecords = async (req, res, next) => {
  try {
    const { date, from, to, status, memberId, search } = req.query;
    const filter = {};

    if (date) {
      if (!isValidDateString(date)) {
        res.status(400);
        throw new Error('date filter must be in YYYY-MM-DD format');
      }
      filter.date = date;
    } else if (from || to) {
      filter.date = {};
      if (from) {
        if (!isValidDateString(from)) {
          res.status(400);
          throw new Error('from filter must be in YYYY-MM-DD format');
        }
        filter.date.$gte = from;
      }
      if (to) {
        if (!isValidDateString(to)) {
          res.status(400);
          throw new Error('to filter must be in YYYY-MM-DD format');
        }
        filter.date.$lte = to;
      }
    }

    if (status && ['Present', 'Absent'].includes(status)) {
      filter.status = status;
    }

    if (memberId) {
      filter.memberId = memberId;
    }

    let records = await Attendance.find(filter)
      .populate('memberId', 'name email phone')
      .populate('markedBy', 'name email')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    // Remove records whose member account no longer exists
    records = records.filter((r) => r.memberId);

    // Search attendance records by member name or email (case-insensitive)
    if (search && String(search).trim().length > 0) {
      const q = String(search).trim().toLowerCase();
      records = records.filter(
        (r) =>
          r.memberId.name.toLowerCase().includes(q) ||
          r.memberId.email.toLowerCase().includes(q)
      );
    }

    res.status(200).json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance history for a specific member (Admin or owning Member)
// @route   GET /api/attendance/member/:memberId
// @access  Private (Admin or Owner)
const getAttendanceByMember = async (req, res, next) => {
  try {
    const { memberId } = req.params;

    if (req.user.role === 'member' && req.user._id.toString() !== memberId) {
      res.status(403);
      throw new Error('Access denied. You can only view your own attendance history');
    }

    const { from, to, status } = req.query;
    const baseFilter = { memberId };

    if (from || to) {
      baseFilter.date = {};
      if (from) {
        if (!isValidDateString(from)) {
          res.status(400);
          throw new Error('from filter must be in YYYY-MM-DD format');
        }
        baseFilter.date.$gte = from;
      }
      if (to) {
        if (!isValidDateString(to)) {
          res.status(400);
          throw new Error('to filter must be in YYYY-MM-DD format');
        }
        baseFilter.date.$lte = to;
      }
    }

    const listFilter = { ...baseFilter };
    if (status && ['Present', 'Absent'].includes(status)) {
      listFilter.status = status;
    }

    // Compute summary from all records in date range so status filtering never distorts percentage
    const [allForSummary, records] = await Promise.all([
      Attendance.find(baseFilter).select('status').lean(),
      Attendance.find(listFilter)
        .populate('markedBy', 'name')
        .sort({ date: -1 })
        .lean(),
    ]);

    const present = allForSummary.filter((r) => r.status === 'Present').length;
    const absent = allForSummary.filter((r) => r.status === 'Absent').length;
    const total = allForSummary.length;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total,
          present,
          absent,
          percentage: total > 0 ? Math.round((present / total) * 100) : 0,
        },
        records,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an attendance record's status (Admin)
// @route   PUT /api/attendance/:id
// @access  Private/Admin
const updateAttendance = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['Present', 'Absent'].includes(status)) {
      res.status(400);
      throw new Error('Status must be either Present or Absent');
    }

    const record = await Attendance.findById(req.params.id);
    if (!record) {
      res.status(404);
      throw new Error('Attendance record not found');
    }

    record.status = status;
    record.markedBy = req.user._id;
    await record.save();

    const populated = await Attendance.findById(record._id)
      .populate('memberId', 'name email phone')
      .populate('markedBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Attendance updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEligibleMembers,
  markAttendance,
  getAttendanceRecords,
  getAttendanceByMember,
  updateAttendance,
};
