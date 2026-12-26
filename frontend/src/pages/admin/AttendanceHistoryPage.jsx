import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardCheck, History, Pencil, Search, RefreshCw } from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { formatDateString } from '../../utils/formatters';

const AttendanceHistoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [records, setRecords] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [dateFilter, setDateFilter] = useState(searchParams.get('date') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [memberFilter, setMemberFilter] = useState(searchParams.get('memberId') || '');

  const [editRecord, setEditRecord] = useState(null);
  const [editStatus, setEditStatus] = useState('Present');
  const [saving, setSaving] = useState(false);

  // Sync URL query params if user navigates here with ?date= while mounted
  useEffect(() => {
    const urlDate = searchParams.get('date') || '';
    if (urlDate !== dateFilter) {
      setDateFilter(urlDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fetchMembers = useCallback(async () => {
    try {
      const { data } = await api.get('/members');
      setMembers(data.data || []);
    } catch {
      // Optional dropdown
    }
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (dateFilter) params.date = dateFilter;
      if (statusFilter) params.status = statusFilter;
      if (memberFilter) params.memberId = memberFilter;

      const { data } = await api.get('/attendance', { params });
      setRecords(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, dateFilter, statusFilter, memberFilter]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  useEffect(() => {
    const timer = setTimeout(fetchRecords, 220);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const updateDateFilter = (value) => {
    setDateFilter(value);
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set('date', value);
    } else {
      next.delete('date');
    }
    setSearchParams(next, { replace: true });
  };

  const openEditModal = (rec) => {
    setEditRecord(rec);
    setEditStatus(rec.status);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editRecord) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await api.put(`/attendance/${editRecord._id}`, { status: editStatus });
      setSuccess('Attendance record updated successfully.');
      setEditRecord(null);
      fetchRecords();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setDateFilter('');
    setStatusFilter('');
    setMemberFilter('');
    setSearchParams({}, { replace: true });
  };

  const hasFilters = Boolean(searchQuery.trim() || dateFilter || statusFilter || memberFilter);
  const presentTotal = records.filter((r) => r.status === 'Present').length;
  const absentTotal = records.length - presentTotal;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Attendance History</h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Search and filter past attendance records, or correct an existing entry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchRecords}
            disabled={loading}
            className="gd-btn-secondary py-2 px-3 text-xs"
            title="Refresh attendance history"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/admin/attendance" className="gd-btn-primary">
            <ClipboardCheck className="w-4 h-4" />
            Mark Daily Attendance
          </Link>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {/* Search & Filters */}
      <div className="gd-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-3 relative">
          <Search className="w-4 h-4 text-silver-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search member name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="gd-input pl-10"
            aria-label="Search attendance by member name"
          />
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => updateDateFilter(e.target.value)}
            className="gd-input"
            aria-label="Filter by date"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className="gd-select"
            aria-label="Filter by member"
          >
            <option value="">All Members</option>
            {members.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.email})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="gd-select"
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <button type="button" onClick={clearFilters} className="gd-btn-secondary w-full text-xs">
            Reset Filters
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      {!loading && records.length > 0 && (
        <div className="flex flex-wrap gap-4 text-xs text-silver-muted px-1">
          <span>
            Showing <strong className="text-silver-bright">{records.length}</strong> record(s)
          </span>
          <span>
            Present: <strong className="text-green-400">{presentTotal}</strong>
          </span>
          <span>
            Absent: <strong className="text-red-400">{absentTotal}</strong>
          </span>
        </div>
      )}

      {/* Records Table */}
      <div className="gd-card overflow-hidden">
        {loading ? (
          <Loader label="Loading attendance history..." />
        ) : records.length === 0 ? (
          <EmptyState
            icon={History}
            title="No attendance records found"
            description={
              hasFilters
                ? 'No records match your current filters. Try clearing filters to view all attendance dates.'
                : "No attendance has been saved yet. Record today's attendance to see it here."
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clearFilters} className="gd-btn-secondary">
                  Reset Filters
                </button>
              ) : (
                <Link to="/admin/attendance" className="gd-btn-primary">
                  <ClipboardCheck className="w-4 h-4" />
                  Mark Attendance
                </Link>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="gd-table-head">
                <tr>
                  <th className="text-left px-6 py-3.5">Date</th>
                  <th className="text-left px-4 py-3.5">Member</th>
                  <th className="text-left px-4 py-3.5">Status</th>
                  <th className="text-left px-4 py-3.5">Marked By</th>
                  <th className="text-right px-6 py-3.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id} className="gd-table-row">
                    <td className="px-6 py-3.5 text-silver-bright font-medium whitespace-nowrap">
                      {formatDateString(rec.date)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-silver-bright">{rec.memberId?.name}</p>
                      <p className="text-xs text-silver-muted">{rec.memberId?.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-silver-muted">
                      {rec.markedBy?.name || 'Admin'}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(rec)}
                        className="p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated transition-colors"
                        title="Edit Attendance"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(editRecord)}
        onClose={() => !saving && setEditRecord(null)}
        title="Edit Attendance Record"
        description={`${editRecord?.memberId?.name || ''} — ${formatDateString(editRecord?.date)}`}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label htmlFor="editAttStatus" className="gd-label">
              Attendance Status
            </label>
            <select
              id="editAttStatus"
              className="gd-select"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditRecord(null)}
              className="gd-btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="gd-btn-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AttendanceHistoryPage;
