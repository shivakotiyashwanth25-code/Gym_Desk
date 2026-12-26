import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, CreditCard, Search } from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import {
  formatCurrency,
  formatDate,
  getTodayInputDate,
  toInputDate,
} from '../../utils/formatters';

const MembershipsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [memberships, setMemberships] = useState([]);
  const [approvedMembers, setApprovedMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [expiringOnly, setExpiringOnly] = useState(searchParams.get('expiringSoon') === 'true');
  const [search, setSearch] = useState('');

  // Assign Modal
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    memberId: '',
    planId: '',
    startDate: getTodayInputDate(),
  });
  const [saving, setSaving] = useState(false);

  // Edit Modal
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    planId: '',
    startDate: '',
    endDate: '',
    status: 'Active',
  });

  const fetchReferenceData = useCallback(async () => {
    try {
      const [membersRes, plansRes] = await Promise.all([
        api.get('/members', { params: { approvalStatus: 'approved' } }),
        api.get('/plans'),
      ]);
      setApprovedMembers(membersRes.data.data || []);
      setPlans(plansRes.data.data || []);
    } catch {
      // Handled gracefully
    }
  }, []);

  const fetchMemberships = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (expiringOnly) params.expiringSoon = 'true';
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/memberships', { params });
      setMemberships(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, expiringOnly, search]);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  useEffect(() => {
    const timer = setTimeout(fetchMemberships, 220);
    return () => clearTimeout(timer);
  }, [fetchMemberships]);

  // Auto-open Assign modal if redirected with ?memberId=...
  useEffect(() => {
    const preselectedMember = searchParams.get('memberId');
    if (preselectedMember) {
      setAssignForm({
        memberId: preselectedMember,
        planId: '',
        startDate: getTodayInputDate(),
      });
      setAssignOpen(true);
    }
  }, [searchParams]);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await api.post('/memberships', assignForm);
      setSuccess(data.message || 'Membership assigned successfully.');
      setAssignOpen(false);
      // Clear query param so modal doesn't re-open
      if (searchParams.get('memberId')) {
        searchParams.delete('memberId');
        setSearchParams(searchParams, { replace: true });
      }
      fetchMemberships();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (ms) => {
    setEditTarget(ms);
    setEditForm({
      planId: ms.planId?._id || '',
      startDate: toInputDate(ms.startDate),
      endDate: toInputDate(ms.endDate),
      status: ms.status,
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await api.put(`/memberships/${editTarget._id}`, editForm);
      setSuccess('Membership updated successfully.');
      setEditTarget(null);
      fetchMemberships();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">
            Membership Management
          </h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Assign plans to approved members, track validity dates, and manage renewals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAssignForm({
              memberId: '',
              planId: plans[0]?._id || '',
              startDate: getTodayInputDate(),
            });
            setAssignOpen(true);
          }}
          className="gd-btn-primary"
        >
          <Plus className="w-4 h-4" />
          Assign Membership
        </button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {/* Filters */}
      <div className="gd-card p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-silver-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by member or plan name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="gd-input pl-10"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            if (e.target.value) setExpiringOnly(false);
          }}
          className="gd-select md:w-48"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Expired">Expired</option>
          <option value="Pending">Pending</option>
        </select>

        <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-charcoal border border-graphite text-xs font-medium text-silver cursor-pointer select-none whitespace-nowrap">
          <input
            type="checkbox"
            checked={expiringOnly}
            onChange={(e) => {
              setExpiringOnly(e.target.checked);
              if (e.target.checked) setStatusFilter('');
            }}
            className="accent-amber-400"
          />
          Expiring in 7 days
        </label>
      </div>

      {/* Table */}
      <div className="gd-card overflow-hidden">
        {loading ? (
          <Loader label="Loading memberships..." />
        ) : memberships.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No memberships found"
            description="Assign a membership plan to an approved member to get started."
            action={
              <button type="button" onClick={() => setAssignOpen(true)} className="gd-btn-primary">
                <Plus className="w-4 h-4" />
                Assign Membership
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="gd-table-head">
                <tr>
                  <th className="text-left px-6 py-3.5">Member</th>
                  <th className="text-left px-4 py-3.5">Plan</th>
                  <th className="text-left px-4 py-3.5">Start Date</th>
                  <th className="text-left px-4 py-3.5">Expiry Date</th>
                  <th className="text-left px-4 py-3.5">Status</th>
                  <th className="text-right px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {memberships.map((ms) => (
                  <tr key={ms._id} className="gd-table-row">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-silver-bright">{ms.memberId?.name}</p>
                      <p className="text-xs text-silver-muted">{ms.memberId?.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-silver-bright font-medium">{ms.planId?.planName}</p>
                      <p className="text-xs text-silver-muted">
                        {ms.planId?.duration} days • {formatCurrency(ms.planId?.price)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-silver whitespace-nowrap">
                      {formatDate(ms.startDate)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-silver whitespace-nowrap">
                      {formatDate(ms.endDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={ms.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(ms)}
                        className="p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated transition-colors"
                        title="Edit Membership"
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

      {/* Assign Membership Modal */}
      <Modal
        open={assignOpen}
        onClose={() => !saving && setAssignOpen(false)}
        title="Assign Membership Plan"
        description="Assigning a new active plan automatically marks any previous active plan as Expired."
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label htmlFor="assignMember" className="gd-label">
              Approved Member
            </label>
            <select
              id="assignMember"
              className="gd-select"
              value={assignForm.memberId}
              onChange={(e) => setAssignForm((p) => ({ ...p, memberId: e.target.value }))}
              required
            >
              <option value="">Select member...</option>
              {approvedMembers.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assignPlan" className="gd-label">
              Membership Plan
            </label>
            <select
              id="assignPlan"
              className="gd-select"
              value={assignForm.planId}
              onChange={(e) => setAssignForm((p) => ({ ...p, planId: e.target.value }))}
              required
            >
              <option value="">Select plan...</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.planName} — {p.duration} Days ({formatCurrency(p.price)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assignStartDate" className="gd-label">
              Start Date
            </label>
            <input
              id="assignStartDate"
              type="date"
              className="gd-input"
              value={assignForm.startDate}
              onChange={(e) => setAssignForm((p) => ({ ...p, startDate: e.target.value }))}
              required
            />
            <p className="mt-1.5 text-xs text-silver-muted">
              Expiry date is calculated automatically from the selected plan duration.
            </p>
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAssignOpen(false)}
              className="gd-btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="gd-btn-primary" disabled={saving}>
              {saving ? 'Assigning...' : 'Assign Plan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Membership Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => !saving && setEditTarget(null)}
        title="Edit Membership"
        description={`Updating membership for ${editTarget?.memberId?.name || ''}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label htmlFor="editPlan" className="gd-label">
              Plan
            </label>
            <select
              id="editPlan"
              className="gd-select"
              value={editForm.planId}
              onChange={(e) => setEditForm((p) => ({ ...p, planId: e.target.value }))}
              required
            >
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.planName} — {p.duration} Days
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="editStart" className="gd-label">
                Start Date
              </label>
              <input
                id="editStart"
                type="date"
                className="gd-input"
                value={editForm.startDate}
                onChange={(e) => setEditForm((p) => ({ ...p, startDate: e.target.value }))}
                required
              />
            </div>

            <div>
              <label htmlFor="editEnd" className="gd-label">
                Expiry Date
              </label>
              <input
                id="editEnd"
                type="date"
                className="gd-input"
                value={editForm.endDate}
                onChange={(e) => setEditForm((p) => ({ ...p, endDate: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="editStatus" className="gd-label">
              Status
            </label>
            <select
              id="editStatus"
              className="gd-select"
              value={editForm.status}
              onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="gd-btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="gd-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MembershipsPage;
