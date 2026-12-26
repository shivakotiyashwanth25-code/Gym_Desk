import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const STYLES = {
  error: {
    wrap: 'bg-red-500/10 border-red-500/30 text-red-300',
    Icon: AlertCircle,
  },
  success: {
    wrap: 'bg-green-500/10 border-green-500/30 text-green-300',
    Icon: CheckCircle2,
  },
  warning: {
    wrap: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    Icon: AlertCircle,
  },
  info: {
    wrap: 'bg-elevated border-graphite text-silver-bright',
    Icon: Info,
  },
};

const Alert = ({ type = 'error', message, onClose }) => {
  if (!message) return null;
  const { wrap, Icon } = STYLES[type] || STYLES.info;

  return (
    <div className={`flex items-start gap-2.5 px-4 py-3 rounded-lg border text-sm ${wrap}`}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="opacity-70 hover:opacity-100 transition-opacity"
          aria-label="Dismiss alert"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default Alert;
