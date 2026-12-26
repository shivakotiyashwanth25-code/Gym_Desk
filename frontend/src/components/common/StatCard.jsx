const TONE_MAP = {
  default: 'bg-elevated text-silver-bright border-graphite',
  success: 'bg-green-500/10 text-green-400 border-green-500/20',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  danger: 'bg-red-500/10 text-red-400 border-red-500/20',
};

const StatCard = ({ title, value, subtitle, icon: Icon, tone = 'default', onClick }) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`gd-card p-5 text-left w-full transition-all ${
        onClick ? 'hover:border-silver/35 cursor-pointer hover:bg-elevated/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-silver-muted">{title}</p>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight text-silver-bright tabular-nums">
            {value}
          </p>
          {subtitle && <p className="mt-1.5 text-xs text-silver-muted">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-lg border shrink-0 ${TONE_MAP[tone] || TONE_MAP.default}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Wrapper>
  );
};

export default StatCard;
