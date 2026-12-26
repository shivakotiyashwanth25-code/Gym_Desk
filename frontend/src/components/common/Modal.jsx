import { useEffect } from 'react';
import { X } from 'lucide-react';

const Modal = ({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative w-full ${maxWidth} gd-card shadow-panel bg-surface max-h-[90vh] flex flex-col animate-fade-in`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-graphite">
          <div>
            <h2 className="text-base font-semibold text-silver-bright">{title}</h2>
            {description && <p className="text-xs text-silver-muted mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
