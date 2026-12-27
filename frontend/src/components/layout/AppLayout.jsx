import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  UserCheck,
  Layers,
  CreditCard,
  ClipboardCheck,
  History,
  Settings,
  User,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Members', to: '/admin/members', icon: Users },
  { label: 'Add Member', to: '/admin/members/add', icon: UserPlus },
  { label: 'Pending Approvals', to: '/admin/approvals', icon: UserCheck },
  { label: 'Membership Plans', to: '/admin/plans', icon: Layers },
  { label: 'Memberships', to: '/admin/memberships', icon: CreditCard },
  { label: 'Mark Attendance', to: '/admin/attendance', icon: ClipboardCheck },
  { label: 'Attendance History', to: '/admin/attendance/history', icon: History },
  { label: 'Profile & Settings', to: '/admin/profile', icon: Settings },
];

const MEMBER_NAV = [
  { label: 'Dashboard', to: '/member/dashboard', icon: LayoutDashboard },
  { label: 'My Membership', to: '/member/membership', icon: CreditCard },
  { label: 'My Attendance', to: '/member/attendance', icon: History },
  { label: 'My Profile', to: '/member/profile', icon: User },
];

const AppLayout = ({ role }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = role === 'admin' ? ADMIN_NAV : MEMBER_NAV;
  const homeRoute = role === 'admin' ? '/admin/dashboard' : '/member/dashboard';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 border-b border-graphite flex items-center justify-between shrink-0">
        <BrandLogo to={homeRoute} size="sm" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-widest text-silver-muted/80">
          {role === 'admin' ? 'Admin Console' : 'Member Portal'}
        </p>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto pb-4">
        {navItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin/members' || to === '/admin/attendance'}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-elevated text-silver-bright border border-graphite shadow-sm'
                  : 'text-silver-muted hover:text-silver-bright hover:bg-elevated/50 border border-transparent'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-graphite shrink-0">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-charcoal border border-graphite/70 mb-2">
          <div className="w-9 h-9 rounded-full bg-elevated border border-graphite flex items-center justify-center text-xs font-semibold text-silver-bright shrink-0">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-silver-bright truncate">{user?.name}</p>
            <p className="text-[11px] text-silver-muted truncate capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-silver-muted hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-obsidian flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-charcoal border-r border-graphite">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] bg-charcoal border-r border-graphite z-10 animate-fade-in">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-obsidian/90 backdrop-blur-md border-b border-graphite px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium uppercase tracking-wider text-silver-muted">
                {role === 'admin' ? 'GymDesk Administration' : 'GymDesk Member Space'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-silver-bright leading-tight">{user?.name}</p>
              <p className="text-[11px] text-silver-muted leading-tight">{user?.email}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-elevated border border-graphite flex items-center justify-center text-xs font-semibold text-silver-bright">
              {getInitials(user?.name)}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>

        <footer className="border-t border-graphite/60 py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-silver-muted">
          © {new Date().getFullYear()} GymDesk. All rights reserved.
        </footer>
      </div>
    </div>
  );
};

export default AppLayout;
