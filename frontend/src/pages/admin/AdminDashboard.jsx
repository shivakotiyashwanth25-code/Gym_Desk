import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Search,
  UserPlus,
  ClipboardCheck,
  Layers,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import api from '../../api/axios';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import Alert from '../../components/common/Alert';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatDateString } from '../../utils/formatters';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/admin');
        setData(res.data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/admin/members?search=${encodeURIComponent(q)}` : '/admin/members');
  };

  if (loading) return <Loader label="Loading dashboard metrics..." />;

  const stats = data?.stats || {
    totalMembers: 0,
    activeMembers: 0,
    inactiveMembers: 0,
    todayPresent: 0,
    todayAbsent: 0,
    pendingApprovals: 0,
    expiringMemberships: 0,
  };

  const overview = data?.membershipOverview || {
    active: 0,
    expired: 0,
    pending: 0,
    approvedWithoutActive: 0,
  };

  const overviewTotal =
    overview.active + overview.expired + overview.pending + overview.approvedWithoutActive || 1;

  return (
    <div className="space-y-6">
      {/* Header + Quick Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Live club overview for {formatDateString(data?.todayDate)}
          </p>
        </div>

        <form onSubmit={handleQuickSearch} className="flex items-center gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-silver-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search members..."
              className="gd-input pl-9 py-2"
            />
          </div>
          <button type="submit" className="gd-btn-secondary py-2 px-3">
            Go
          </button>
        </form>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2.5">
        <Link to="/admin/members/add" className="gd-btn-primary">
          <UserPlus className="w-4 h-4" />
          Add Member
        </Link>
        <Link to="/admin/attendance" className="gd-btn-secondary">
          <ClipboardCheck className="w-4 h-4" />
          Mark Attendance
        </Link>
        <Link to="/admin/approvals" className="gd-btn-secondary">
          <Clock className="w-4 h-4" />
          Pending Approvals ({stats.pendingApprovals})
        </Link>
        <Link to="/admin/memberships" className="gd-btn-secondary">
          <CreditCard className="w-4 h-4" />
          Assign Membership
        </Link>
        <Link to="/admin/plans" className="gd-btn-secondary">
          <Layers className="w-4 h-4" />
          Manage Plans
        </Link>
      </div>

      {/* 7 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Members"
          value={stats.totalMembers}
          subtitle="Registered member accounts"
          icon={Users}
          onClick={() => navigate('/admin/members')}
        />
        <StatCard
          title="Active Members"
          value={stats.activeMembers}
          subtitle="Approved with active plan"
          icon={UserCheck}
          tone="success"
          onClick={() => navigate('/admin/members?membershipStatus=active')}
        />
        <StatCard
          title="Inactive Members"
          value={stats.inactiveMembers}
          subtitle="No currently active plan"
          icon={UserX}
          onClick={() => navigate('/admin/members?membershipStatus=inactive')}
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingApprovals}
          subtitle="Awaiting admin review"
          icon={Clock}
          tone={stats.pendingApprovals > 0 ? 'warning' : 'default'}
          onClick={() => navigate('/admin/approvals')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Today's Present"
          value={stats.todayPresent}
          subtitle="Marked present today"
          icon={CheckCircle2}
          tone="success"
          onClick={() => navigate(`/admin/attendance/history?date=${data?.todayDate || ''}`)}
        />
        <StatCard
          title="Today's Absent"
          value={stats.todayAbsent}
          subtitle="Marked absent today"
          icon={XCircle}
          tone={stats.todayAbsent > 0 ? 'danger' : 'default'}
          onClick={() => navigate(`/admin/attendance/history?date=${data?.todayDate || ''}`)}
        />
        <StatCard
          title="Expiring Soon"
          value={stats.expiringMemberships}
          subtitle="Expiring within next 7 days"
          icon={AlertTriangle}
          tone={stats.expiringMemberships > 0 ? 'warning' : 'default'}
          onClick={() => navigate('/admin/memberships?expiringSoon=true')}
        />
      </div>

      {/* Membership Status Overview + Expiring Soon */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="gd-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-white">Membership Status Overview</h2>
              <p className="text-xs text-silver-muted mt-0.5">Live breakdown across MongoDB</p>
            </div>
            <Link
              to="/admin/memberships"
              className="text-xs font-medium text-silver hover:text-white inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {[
              { label: 'Active Memberships', count: overview.active, bar: 'bg-green-500' },
              {
                label: 'Approved Without Active Plan',
                count: overview.approvedWithoutActive,
                bar: 'bg-silver-muted',
              },
              { label: 'Expired Memberships', count: overview.expired, bar: 'bg-red-500' },
              { label: 'Pending Memberships', count: overview.pending, bar: 'bg-amber-500' },
            ].map((row) => {
              const pct = Math.round((row.count / overviewTotal) * 100);
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-silver">{row.label}</span>
                    <span className="text-silver-bright font-semibold tabular-nums">
                      {row.count}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.bar} transition-all duration-500`}
                      style={{ width: `${row.count === 0 ? 0 : Math.max(pct, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Expiring Soon List */}
        <div className="gd-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Expiring Within 7 Days</h2>
              <p className="text-xs text-silver-muted mt-0.5">Follow up for timely renewals</p>
            </div>
            <Link
              to="/admin/memberships?expiringSoon=true"
              className="text-xs font-medium text-silver hover:text-white inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!data?.expiringSoonList || data.expiringSoonList.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No memberships expiring soon"
              description="All active plans have more than 7 days remaining."
            />
          ) : (
            <div className="divide-y divide-graphite/70">
              {data.expiringSoonList.map((ms) => (
                <div key={ms._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-silver-bright truncate">
                      {ms.memberId?.name}
                    </p>
                    <p className="text-xs text-silver-muted truncate">
                      {ms.planId?.planName} • Ends {formatDate(ms.endDate)}
                    </p>
                  </div>
                  <StatusBadge status="pending" label="Expiring" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Registrations + Recent Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="gd-card overflow-hidden">
          <div className="px-6 py-4 border-b border-graphite flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent Registrations</h2>
            <Link
              to="/admin/members"
              className="text-xs font-medium text-silver hover:text-white inline-flex items-center gap-1"
            >
              All members <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!data?.recentRegistrations || data.recentRegistrations.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No members yet"
              description="Registered or manually added members will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="gd-table-head">
                  <tr>
                    <th className="text-left px-6 py-3">Member</th>
                    <th className="text-left px-4 py-3">Joined</th>
                    <th className="text-right px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentRegistrations.map((m) => (
                    <tr key={m._id} className="gd-table-row">
                      <td className="px-6 py-3">
                        <p className="font-medium text-silver-bright">{m.name}</p>
                        <p className="text-xs text-silver-muted">{m.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-silver-muted whitespace-nowrap">
                        {formatDate(m.createdAt)}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <StatusBadge status={m.approvalStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="gd-card overflow-hidden">
          <div className="px-6 py-4 border-b border-graphite flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent Attendance</h2>
            <Link
              to="/admin/attendance/history"
              className="text-xs font-medium text-silver hover:text-white inline-flex items-center gap-1"
            >
              History <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!data?.recentAttendance || data.recentAttendance.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No attendance recorded"
              description="Mark daily attendance to see recent logs here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="gd-table-head">
                  <tr>
                    <th className="text-left px-6 py-3">Member</th>
                    <th className="text-left px-4 py-3">Date</th>
                    <th className="text-right px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentAttendance.map((rec) => (
                    <tr key={rec._id} className="gd-table-row">
                      <td className="px-6 py-3">
                        <p className="font-medium text-silver-bright">{rec.memberId?.name}</p>
                        <p className="text-xs text-silver-muted">{rec.memberId?.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-silver-muted whitespace-nowrap">
                        {formatDateString(rec.date)}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <StatusBadge status={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
