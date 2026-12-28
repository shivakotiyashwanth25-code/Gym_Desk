import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  History,
  Calendar,
  RefreshCw,
  Loader2,
  Check,
  Search,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatDateString, getTodayInputDate } from '../../utils/formatters';

const AttendancePage = () => {
  const [date, setDate] = useState(getTodayInputDate());
  const [eligible, setEligible] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [savingMemberIds, setSavingMemberIds] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchEligible = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/attendance/eligible', { params: { date } });
      setEligible(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    fetchEligible();
  }, [fetchEligible]);

  // Immediately persist a single member's Present / Absent choice to MongoDB
  const handleMarkSingle = async (row, nextStatus) => {
    const memberId = row.member._id;
    if (savingMemberIds[memberId]) return;
    if (row.status === nextStatus && row.attendanceId) return;

    setError('');
    setSuccess('');
    setSavingMemberIds((prev) => ({ ...prev, [memberId]: true }));

    try {
      let savedRecord;
      if (row.attendanceId) {
        const { data } = await api.put(`/attendance/${row.attendanceId}`, { status: nextStatus });
        savedRecord = data.data;
      } else {
        const { data } = await api.post('/attendance', {
          memberId,
          date,
          status: nextStatus,
        });
        savedRecord = data.data;
      }

      setEligible((prev) =>
        prev.map((item) =>
          item.member._id === memberId
            ? {
                ...item,
                attendanceId: savedRecord._id,
                status: savedRecord.status,
              }
            : item
        )
      );
      setSuccess(
        `Saved ${row.member.name} as ${nextStatus} for ${formatDateString(date)}.`
      );
    } catch (err) {
      // If a record already existed (e.g. from another tab), resync fresh state
      setError(err.message);
      fetchEligible();
    } finally {
      setSavingMemberIds((prev) => {
        const copy = { ...prev };
        delete copy[memberId];
        return copy;
      });
    }
  };

  // Mark and immediately save all eligible members for the selected date
  const handleMarkAll = async (nextStatus) => {
    if (eligible.length === 0 || bulkSaving) return;

    const toCreate = eligible
      .filter((row) => !row.attendanceId)
      .map((row) => ({ memberId: row.member._id, status: nextStatus }));
    const toUpdate = eligible
      .filter((row) => row.attendanceId && row.status !== nextStatus)
      .map((row) => ({ attendanceId: row.attendanceId, status: nextStatus }));

    if (toCreate.length === 0 && toUpdate.length === 0) {
      setSuccess(`All eligible members are already marked ${nextStatus}.`);
      return;
    }

    setBulkSaving(true);
    setError('');
    setSuccess('');

    try {
      if (toCreate.length > 0) {
        await api.post('/attendance', { date, records: toCreate });
      }
      if (toUpdate.length > 0) {
        await Promise.all(
          toUpdate.map((item) =>
            api.put(`/attendance/${item.attendanceId}`, { status: item.status })
          )
        );
      }

      setSuccess(
        `Saved all as ${nextStatus} for ${formatDateString(date)} (${toCreate.length} created, ${
          toUpdate.length
        } updated).`
      );
      await fetchEligible();
    } catch (err) {
      setError(err.message);
      await fetchEligible();
    } finally {
      setBulkSaving(false);
    }
  };

  const presentCount = eligible.filter((r) => r.status === 'Present').length;
  const absentCount = eligible.filter((r) => r.status === 'Absent').length;
  const unmarkedCount = eligible.length - presentCount - absentCount;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const filteredEligible = trimmedQuery
    ? eligible.filter((row) => {
        const name = row.member?.name?.toLowerCase() || '';
        const email = row.member?.email?.toLowerCase() || '';
        const phone = row.member?.phone?.toLowerCase() || '';
        const planName = row.plan?.planName?.toLowerCase() || '';
        return (
          name.includes(trimmedQuery) ||
          email.includes(trimmedQuery) ||
          phone.includes(trimmedQuery) ||
          planName.includes(trimmedQuery)
        );
      })
    : eligible;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Attendance Management
          </h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Manually mark daily attendance. Clicking Present or Absent saves immediately to MongoDB.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchEligible}
            disabled={loading || bulkSaving}
            className="gd-btn-secondary py-2 px-3 text-xs"
            title="Refresh from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/admin/attendance/history" className="gd-btn-secondary">
            <History className="w-4 h-4" />
            View History
          </Link>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {/* Date Picker & Bulk Controls */}
      <div className="gd-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Calendar className="w-4 h-4 text-silver-muted shrink-0" />
          <label
            htmlFor="attDate"
            className="text-xs font-medium uppercase tracking-wider text-silver-muted whitespace-nowrap"
          >
            Select Date
          </label>
          <input
            id="attDate"
            type="date"
            value={date}
            onChange={(e) => {
              setSuccess('');
              setError('');
              setDate(e.target.value);
            }}
            className="gd-input w-auto"
          />
        </div>

        {eligible.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-silver-muted mr-1">
              <span className="text-green-400 font-semibold">{presentCount}</span> Present •{' '}
              <span className="text-red-400 font-semibold">{absentCount}</span> Absent •{' '}
              <span className="text-silver font-semibold">{unmarkedCount}</span> Unmarked
            </span>
            <button
              type="button"
              onClick={() => handleMarkAll('Present')}
              disabled={bulkSaving}
              className="gd-btn-secondary py-1.5 px-3 text-xs"
            >
              {bulkSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 text-green-400" />
              )}
              Mark All Present
            </button>
            <button
              type="button"
              onClick={() => handleMarkAll('Absent')}
              disabled={bulkSaving}
              className="gd-btn-secondary py-1.5 px-3 text-xs"
            >
              {bulkSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-400" />
              )}
              Mark All Absent
            </button>
          </div>
        )}
      </div>

      {/* Search Bar */}
      {!loading && eligible.length > 0 && (
        <div className="gd-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-silver-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member by name, email, phone, or plan..."
              className="gd-input pl-10 pr-9"
              aria-label="Search eligible members"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-silver-muted hover:text-silver-bright transition-colors"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-xs text-silver-muted px-1 whitespace-nowrap">
            Showing <strong className="text-silver-bright">{filteredEligible.length}</strong> of{' '}
            <strong className="text-silver-bright">{eligible.length}</strong> eligible member(s)
          </p>
        </div>
      )}

      {/* Member Attendance Sheet */}
      <div className="gd-card overflow-hidden">
        {loading ? (
          <Loader label="Loading eligible members..." />
        ) : eligible.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No eligible members for this date"
            description="Only approved members with an active membership covering the selected date appear here."
            action={
              <Link to="/admin/memberships" className="gd-btn-secondary">
                Manage Memberships
              </Link>
            }
          />
        ) : filteredEligible.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching members found"
            description={`No eligible member matches "${searchQuery.trim()}". Try a different name, email, phone, or plan.`}
            action={
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="gd-btn-secondary"
              >
                Clear Search
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="gd-table-head">
                <tr>
                  <th className="text-left px-6 py-3.5">Member</th>
                  <th className="text-left px-4 py-3.5">Active Plan</th>
                  <th className="text-left px-4 py-3.5">Saved Status</th>
                  <th className="text-right px-6 py-3.5">Mark Attendance</th>
                </tr>
              </thead>
              <tbody>
                {filteredEligible.map((row) => {
                  const id = row.member._id;
                  const isSaving = Boolean(savingMemberIds[id]) || bulkSaving;
                  return (
                    <tr key={id} className="gd-table-row">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-silver-bright">{row.member.name}</p>
                        <p className="text-xs text-silver-muted">{row.member.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-silver-bright">
                          {row.plan?.planName || 'Plan'}
                        </p>
                        <p className="text-[11px] text-silver-muted">
                          Valid till {formatDate(row.membershipEndDate)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        {isSaving ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-silver-muted">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Saving...
                          </span>
                        ) : row.status ? (
                          <StatusBadge status={row.status} />
                        ) : (
                          <StatusBadge status="unmarked" label="Not Marked" />
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleMarkSingle(row, 'Present')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                              row.status === 'Present'
                                ? 'bg-green-500/20 border-green-500/50 text-green-300'
                                : 'bg-charcoal border-graphite text-silver-muted hover:text-silver-bright'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Present
                          </button>
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleMarkSingle(row, 'Absent')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                              row.status === 'Absent'
                                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                                : 'bg-charcoal border-graphite text-silver-muted hover:text-silver-bright'
                            }`}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendancePage;
