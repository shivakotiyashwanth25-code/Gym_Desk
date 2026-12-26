import { Loader2 } from 'lucide-react';

const Loader = ({ fullScreen = false, label = 'Loading...' }) => {
  if (fullScreen) {
    return (
      <div className="min-h-screen bg-obsidian flex flex-col items-center justify-center gap-3 text-silver-muted">
        <Loader2 className="w-7 h-7 animate-spin text-silver-bright" />
        <p className="text-sm tracking-wide">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2.5 py-14 text-silver-muted">
      <Loader2 className="w-5 h-5 animate-spin text-silver" />
      <span className="text-sm">{label}</span>
    </div>
  );
};

export default Loader;
