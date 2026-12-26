import { useEffect, useState, useCallback } from 'react';
import { CalendarDays, CheckCircle2, XCircle, Activity, Clock } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import Alert from '../../components/common/Alert';
import EmptyState from '../../components/common/EmptyState';
import { formatDateString } from '../../utils/formatters';

const MemberAttendancePage = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendance = useCallback(async () => {
    if (!user?._id || user.approvalStatus !== 'approved') {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get(`/attendance/member/${user._id}`, { params });
      setRecords(data.data.records || []);
      setSummary(data.data.summary || { total: 0, present: 0, absent: 0, percentage: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  if (loading) return <Loader label="Loading your attendance history..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">My Attendance</h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Personal attendance history recorded by your gym administrator.
          </p>
        </div>

        {user?.approvalStatus === 'approved' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="gd-select sm:w-44"
          >
            <option value="">All Records</option>
            <option value="Present">Present Only</option>
            <option value="Absent">Absent Only</option>
          </select>
        )}
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {user?.approvalStatus !== 'approved' ? (
        <div className="gd-card p-6 border-amber-500/30 bg-amber-500/5">
          <div className="flex items-start gap-3.5">
            <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-amber-300">
                Attendance Unlocks After Approval
              </h2>
              <p className="text-sm text-silver mt-1">
                Once your registration is approved and a membership plan is active, your daily
                attendance records will appear here.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Days" value={summary.total} icon={CalendarDays} />
            <StatCard
              title="Present"
              value={summary.present}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              title="Absent"
              value={summary.absent}
              icon={XCircle}
              tone={summary.absent > 0 ? 'danger' : 'default'}
            />
            <StatCard title="Attendance Rate" value={`${summary.percentage}%`} icon={Activity} />
          </div>

          <div className="gd-card overflow-hidden">
            {records.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No attendance records found"
                description="Attendance marked by the gym admin will appear in this log."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="gd-table-head">
                    <tr>
                      <th className="text-left px-6 py-3.5">Date</th>
                      <th className="text-left px-4 py-3.5">Recorded By</th>
                      <th className="text-right px-6 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((rec) => (
                      <tr key={rec._id} className="gd-table-row">
                        <td className="px-6 py-3.5 font-medium text-silver-bright">
                          {formatDateString(rec.date)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-silver-muted">
                          {rec.markedBy?.name || 'Admin'}
                        </td>
                        <td className="px-6 py-3.5 text-right">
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
    </div>
  );
};

export default MemberAttendancePage;
