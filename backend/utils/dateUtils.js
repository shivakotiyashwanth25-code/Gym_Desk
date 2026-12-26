const Membership = require('../models/Membership');

// Format any Date object or ISO string into local YYYY-MM-DD
const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Parse YYYY-MM-DD strictly to UTC midnight Date
const parseDateOnly = (dateStr) => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed;
};

// Convert any Date to UTC end-of-day (23:59:59.999)
const toEndOfDayUTC = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
};

// Return start of today in UTC for consistent membership date comparisons
const getStartOfTodayUTC = () => {
  return parseDateOnly(getTodayString());
};

// Return end of today in UTC
const getEndOfTodayUTC = () => {
  return toEndOfDayUTC(getStartOfTodayUTC());
};

// Compute membership endDate inclusive of startDate (e.g., 30-day plan covers startDate .. startDate + 29 days)
const calculateEndDate = (startDate, durationDays) => {
  const start = new Date(startDate);
  const end = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + (durationDays - 1), 23, 59, 59, 999)
  );
  return end;
};

// Validate YYYY-MM-DD string
const isValidDateString = (dateStr) => parseDateOnly(dateStr) !== null;

// Sync any Active memberships whose endDate has already passed -> Expired
const syncExpiredMemberships = async () => {
  const startOfToday = getStartOfTodayUTC();
  await Membership.updateMany(
    { status: 'Active', endDate: { $lt: startOfToday } },
    { $set: { status: 'Expired' } }
  );
};

// Determine effective status of a single membership document
const getEffectiveMembershipStatus = (membership) => {
  if (!membership) return null;
  if (membership.status === 'Pending') return 'Pending';
  const startOfToday = getStartOfTodayUTC();
  if (membership.status === 'Expired' || new Date(membership.endDate) < startOfToday) {
    return 'Expired';
  }
  return 'Active';
};

module.exports = {
  getTodayString,
  parseDateOnly,
  toEndOfDayUTC,
  getStartOfTodayUTC,
  getEndOfTodayUTC,
  calculateEndDate,
  isValidDateString,
  syncExpiredMemberships,
  getEffectiveMembershipStatus,
};
