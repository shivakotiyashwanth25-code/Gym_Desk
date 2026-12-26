const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Member ID is required'],
  },
  date: {
    type: String,
    required: [true, 'Date is required (YYYY-MM-DD)'],
    match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
  },
  status: {
    type: String,
    enum: {
      values: ['Present', 'Absent'],
      message: 'Attendance status must be Present or Absent',
    },
    required: [true, 'Attendance status is required'],
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'markedBy (Admin ID) is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Prevent duplicate attendance records for the same member on the same date
attendanceSchema.index({ memberId: 1, date: 1 }, { unique: true });

// Optimize date-based dashboard and history queries
attendanceSchema.index({ date: 1, status: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
