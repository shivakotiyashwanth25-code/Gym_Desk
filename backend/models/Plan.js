const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  planName: {
    type: String,
    required: [true, 'Plan name is required'],
    unique: true,
    trim: true,
    minlength: [2, 'Plan name must be at least 2 characters'],
    maxlength: [80, 'Plan name cannot exceed 80 characters'],
  },
  description: {
    type: String,
    required: [true, 'Plan description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  duration: {
    type: Number,
    required: [true, 'Duration in days is required'],
    min: [1, 'Duration must be at least 1 day'],
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  features: {
    type: [String],
    default: [],
    set: (list) => {
      if (!Array.isArray(list)) return [];
      return list
        .map((item) => String(item).trim())
        .filter((item) => item.length > 0);
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Plan', planSchema);
