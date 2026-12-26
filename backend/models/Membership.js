const mongoose = require('mongoose');

const membershipSchema = new mongoose.Schema({
  memberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Member ID is required'],
    index: true,
  },
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Plan',
    required: [true, 'Plan ID is required'],
    index: true,
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required'],
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required'],
    validate: {
      validator: function validateEndDate(value) {
        return !this.startDate || value >= this.startDate;
      },
      message: 'End date must be on or after the start date',
    },
  },
  status: {
    type: String,
    enum: {
      values: ['Active', 'Expired', 'Pending'],
      message: 'Status must be Active, Expired, or Pending',
    },
    default: 'Active',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Indexes for active membership lookups and expiring-soon queries
membershipSchema.index({ memberId: 1, status: 1 });
membershipSchema.index({ status: 1, endDate: 1 });

module.exports = mongoose.model('Membership', membershipSchema);
