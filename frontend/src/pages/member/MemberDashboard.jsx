import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  CalendarDays,
  ArrowRight,
  User,
} from 'lucide-react';
import api from '../../api/axios';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import Alert from '../../components/common/Alert';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate, formatDateString } from '../../utils/formatters';

const MemberDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/member');
        setData(res.data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <Loader label="Loading your dashboard..." />;

  const profile = data?.profile;
  const approvalStatus = profile?.approvalStatus || 'pending';
  const membership = data?.currentMembership;
  const attendance = data?.attendanceSummary || { total: 0, present: 0, absent: 0, percentage: 0 };
  const recentAttendance = data?.recentAttendance || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Welcome, {profile?.name?.split(' ')[0] || 'Member'}
          </h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Track your approval status, membership validity, and attendance logs.
          </p>
        </div>
        <StatusBadge
          status={approvalStatus}
          label={`Registration: ${approvalStatus.charAt(0).toUpperCase() + approvalStatus.slice(1)}`}
        />
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {/* Approval Status Gate */}
      {approvalStatus === 'pending' && (
        <div className="gd-card p-6 border-amber-500/30 bg-amber-500/5">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-amber-300">
                Registration Pending Admin Approval
              </h2>
              <p className="text-sm text-silver mt-1.5 leading-relaxed">
                Thank you for registering with GymDesk. Our administrator is reviewing your account.
                Once approved and assigned a membership plan, your full plan details and attendance
                records will appear right here.
              </p>
            </div>
          </div>
        </div>
      )}

      {approvalStatus === 'rejected' && (
        <div className="gd-card p-6 border-red-500/30 bg-red-500/5">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-red-300">Registration Rejected</h2>
              <p className="text-sm text-silver mt-1.5 leading-relaxed">
                Your registration request was not approved. Please contact the gym front desk for
                more information or assistance with your account.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Approved Member Overview */}
      {approvalStatus === 'approved' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Membership Status"
              value={membership ? membership.status : 'None'}
              subtitle={membership ? membership.planId?.planName : 'Awaiting plan assignment'}
              icon={CreditCard}
              tone={
                membership?.status === 'Active'
                  ? 'success'
                  : membership?.status === 'Expired'
                  ? 'danger'
                  : 'warning'
              }
            />
            <StatCard
              title="Days Remaining"
              value={membership?.status === 'Active' ? membership.daysRemaining : 0}
              subtitle={
                membership ? `Expires ${formatDate(membership.endDate)}` : 'No active plan'
              }
              icon={CalendarDays}
            />
            <StatCard
              title="Days Present"
              value={attendance.present}
              subtitle={`Out of ${attendance.total} recorded days`}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              title="Days Absent"
              value={attendance.absent}
              subtitle={`Attendance rate: ${attendance.percentage}%`}
              icon={XCircle}
              tone={attendance.absent > 0 ? 'danger' : 'default'}
            />
          </div>

          {/* Membership Card + Profile Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 gd-card p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-semibold text-white">Current Membership Plan</h2>
                <Link
                  to="/member/membership"
                  className="text-xs font-medium text-silver hover:text-white inline-flex items-center gap-1"
                >
                  Details <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {membership ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-graphite">
                    <div>
                      <p className="text-xl font-semibold text-white">
                        {membership.planId?.planName}
                      </p>
                      <p className="text-xs text-silver-muted mt-1">
                        {membership.planId?.description}
                      </p>
                    </div>
                    <StatusBadge status={membership.status} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-silver-muted">Start Date</p>
                      <p className="font-medium text-silver-bright mt-0.5">
                        {formatDate(membership.startDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-silver-muted">Expiry Date</p>
                      <p className="font-medium text-silver-bright mt-0.5">
                        {formatDate(membership.endDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-silver-muted">Plan Fee</p>
                      <p className="font-medium text-silver-bright mt-0.5">
                        {formatCurrency(membership.planId?.price)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={CreditCard}
                  title="No membership assigned yet"
                  description="Your account is approved! Please visit the front desk so an admin can assign your membership plan."
                />
              )}
            </div>

            <div className="gd-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-elevated border border-graphite text-silver-bright">
                    <User className="w-4 h-4" />
                  </div>
                  <h2 className="text-base font-semibold text-white">My Profile</h2>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div>
                    <p className="text-xs text-silver-muted">Full Name</p>
                    <p className="text-silver-bright font-medium">{profile?.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-silver-muted">Email</p>
                    <p className="text-silver-bright truncate">{profile?.email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-silver-muted">Phone</p>
                    <p className="text-silver-bright">{profile?.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-silver-muted">Member Since</p>
                    <p className="text-silver-bright">{formatDate(profile?.createdAt)}</p>
                  </div>
                </div>
              </div>
              <Link to="/member/profile" className="gd-btn-secondary w-full mt-5 text-xs">
                Manage Profile
              </Link>
            </div>
          </div>

          {/* Recent Attendance */}
          <div className="gd-card overflow-hidden">
            <div className="px-6 py-4 border-b border-graphite flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Recent Attendance</h2>
              <Link
                to="/member/attendance"
                className="text-xs font-medium text-silver hover:text-white inline-flex items-center gap-1"
              >
                Full history <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentAttendance.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No attendance records yet"
                description="Your daily attendance marked by the gym admin will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="gd-table-head">
                    <tr>
                      <th className="text-left px-6 py-3">Date</th>
                      <th className="text-right px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAttendance.map((rec) => (
                      <tr key={rec._id} className="gd-table-row">
                        <td className="px-6 py-3 text-silver-bright font-medium">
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
        </>
      )}

      {/* Show basic profile card for pending/rejected too */}
      {approvalStatus !== 'approved' && (
        <div className="gd-card p-6 max-w-xl">
          <h2 className="text-base font-semibold text-white mb-4">Your Submitted Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-silver-muted">Name</p>
              <p className="text-silver-bright font-medium mt-0.5">{profile?.name}</p>
            </div>
            <div>
              <p className="text-xs text-silver-muted">Email</p>
              <p className="text-silver-bright mt-0.5">{profile?.email}</p>
            </div>
            <div>
              <p className="text-xs text-silver-muted">Phone</p>
              <p className="text-silver-bright mt-0.5">{profile?.phone}</p>
            </div>
            <div>
              <p className="text-xs text-silver-muted">Registered On</p>
              <p className="text-silver-bright mt-0.5">{formatDate(profile?.createdAt)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberDashboard;
