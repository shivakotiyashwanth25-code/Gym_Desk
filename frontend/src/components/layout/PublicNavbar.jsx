import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const PublicNavbar = () => {
  const { isAuthenticated, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/member/dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-graphite/80 bg-obsidian/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <BrandLogo to="/" />

        <nav className="hidden md:flex items-center gap-7 text-sm text-silver-muted">
          <a href="#features" className="hover:text-silver-bright transition-colors">
            Features
          </a>
          <a href="#plans" className="hover:text-silver-bright transition-colors">
            Plans
          </a>
          <a href="#workflow" className="hover:text-silver-bright transition-colors">
            How It Works
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <Link to={dashboardPath} className="gd-btn-primary">
              Go to Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="gd-btn-secondary">
                Sign In
              </Link>
              <Link to="/register" className="gd-btn-primary">
                Join GymDesk
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-graphite bg-charcoal px-4 py-4 space-y-3 animate-fade-in">
          <a
            href="#features"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-silver hover:text-white"
          >
            Features
          </a>
          <a
            href="#plans"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-silver hover:text-white"
          >
            Plans
          </a>
          <a
            href="#workflow"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-silver hover:text-white"
          >
            How It Works
          </a>
          <div className="pt-2 border-t border-graphite flex flex-col gap-2">
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="gd-btn-primary w-full"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="gd-btn-secondary w-full"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="gd-btn-primary w-full"
                >
                  Join GymDesk
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default PublicNavbar;
