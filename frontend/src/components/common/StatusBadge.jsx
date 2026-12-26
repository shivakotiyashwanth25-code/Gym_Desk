const VARIANT_MAP = {
  // Approval statuses
  approved: 'bg-green-500/10 text-green-400 border-green-500/25',
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  rejected: 'bg-red-500/10 text-red-400 border-red-500/25',
  // Membership statuses
  active: 'bg-green-500/10 text-green-400 border-green-500/25',
  expired: 'bg-red-500/10 text-red-400 border-red-500/25',
  none: 'bg-elevated text-silver-muted border-graphite',
  // Attendance statuses
  present: 'bg-green-500/10 text-green-400 border-green-500/25',
  absent: 'bg-red-500/10 text-red-400 border-red-500/25',
  unmarked: 'bg-elevated text-silver-muted border-graphite',
  // Roles
  admin: 'bg-silver/10 text-silver-bright border-silver/30',
  member: 'bg-elevated text-silver border-graphite',
};

const StatusBadge = ({ status, label }) => {
  const key = String(status || 'none').toLowerCase();
  const classes = VARIANT_MAP[key] || VARIANT_MAP.none;
  const display = label || (status ? String(status).charAt(0).toUpperCase() + String(status).slice(1) : 'None');

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${classes}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          ['approved', 'active', 'present'].includes(key)
            ? 'bg-green-400'
            : ['pending'].includes(key)
            ? 'bg-amber-400'
            : ['rejected', 'expired', 'absent'].includes(key)
            ? 'bg-red-400'
            : 'bg-silver-muted'
        }`}
      />
      {display}
    </span>
  );
};

export default StatusBadge;
