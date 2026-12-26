import { Link } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';

const BrandLogo = ({ to = '/', size = 'md' }) => {
  const iconBox = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div
        className={`${iconBox} rounded-lg bg-silver-bright text-obsidian flex items-center justify-center shadow-sm transition-transform group-hover:scale-105`}
      >
        <Dumbbell className={`${iconSize} stroke-[2.2]`} />
      </div>
      <div className="leading-none">
        <span className={`${textSize} font-bold tracking-tight text-silver-bright`}>
          Gym<span className="text-silver-muted font-medium">Desk</span>
        </span>
      </div>
    </Link>
  );
};

export default BrandLogo;
