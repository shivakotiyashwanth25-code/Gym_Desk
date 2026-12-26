import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, UserPlus, Pencil, Trash2, Users, CreditCard } from 'lucide-react';
import api from '../../api/axios';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import Alert from '../../components/common/Alert';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

const MembersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [approvalStatus, setApprovalStatus] = useState(searchParams.get('approvalStatus') || '');
  const [membershipStatus, setMembershipStatus] = useState(
    searchParams.get('membershipStatus') || ''
  );

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (approvalStatus) params.approvalStatus = approvalStatus;
      if (membershipStatus) params.membershipStatus = membershipStatus;

      const { data } = await api.get('/members', { params });
      setMembers(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, approvalStatus, membershipStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = {};
      if (search.trim()) next.search = search.trim();
      if (approvalStatus) next.approvalStatus = approvalStatus;
      if (membershipStatus) next.membershipStatus = membershipStatus;
      setSearchParams(next, { replace: true });
      fetchMembers();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, approvalStatus, membershipStatus, fetchMembers, setSearchParams]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/members/${deleteTarget._id}`);
      setSuccess(`Deleted member "${deleteTarget.name}" and their related records.`);
      setDeleteTarget(null);
      fetchMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setApprovalStatus('');
    setMembershipStatus('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Member Management</h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Search, filter, edit, and manage all registered gym members.
          </p>
        </div>
        <Link to="/admin/members/add" className="gd-btn-primary">
          <UserPlus className="w-4 h-4" />
          Add Member
        </Link>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {/* Search & Filters */}
      <div className="gd-card p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-silver-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="gd-input pl-10"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={approvalStatus}
              onChange={(e) => setApprovalStatus(e.target.value)}
              className="gd-select"
            >
              <option value="">All Approval Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={membershipStatus}
              onChange={(e) => setMembershipStatus(e.target.value)}
              className="gd-select"
            >
              <option value="">All Memberships</option>
              <option value="active">Active Plan</option>
              <option value="inactive">Inactive (No Active Plan)</option>
              <option value="expired">Expired Plan</option>
              <option value="pending">Pending Plan</option>
              <option value="none">No Plan Assigned</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={resetFilters}
              className="gd-btn-secondary w-full px-3 text-xs"
              title="Reset filters"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="gd-card overflow-hidden">
        {loading ? (
          <Loader label="Loading members..." />
        ) : members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No members found"
            description="Try adjusting your search filters or add a new member manually."
            action={
              <Link to="/admin/members/add" className="gd-btn-primary">
                <UserPlus className="w-4 h-4" />
                Add Member
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="gd-table-head">
                <tr>
                  <th className="text-left px-6 py-3.5">Member</th>
                  <th className="text-left px-4 py-3.5">Phone</th>
                  <th className="text-left px-4 py-3.5">Approval</th>
                  <th className="text-left px-4 py-3.5">Membership Plan</th>
                  <th className="text-left px-4 py-3.5">Expires</th>
                  <th className="text-left px-4 py-3.5">Joined</th>
                  <th className="text-right px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const ms = member.currentMembership;
                  return (
                    <tr key={member._id} className="gd-table-row">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-silver-bright">{member.name}</p>
                        <p className="text-xs text-silver-muted">{member.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-silver whitespace-nowrap">{member.phone}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={member.approvalStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        {ms ? (
                          <div className="flex items-center gap-2">
                            <span className="text-silver-bright text-xs font-medium">
                              {ms.planId?.planName || 'Plan'}
                            </span>
                            <StatusBadge status={ms.status} />
                          </div>
                        ) : (
                          <span className="text-xs text-silver-muted">No plan assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-silver-muted whitespace-nowrap">
                        {ms ? formatDate(ms.endDate) : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-silver-muted whitespace-nowrap">
                        {formatDate(member.createdAt)}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {member.approvalStatus === 'approved' && (
                            <Link
                              to={`/admin/memberships?memberId=${member._id}`}
                              className="p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated transition-colors"
                              title="Assign Membership"
                            >
                              <CreditCard className="w-4 h-4" />
                            </Link>
                          )}
                          <Link
                            to={`/admin/members/edit/${member._id}`}
                            className="p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated transition-colors"
                            title="Edit Member"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(member)}
                            className="p-2 rounded-lg text-silver-muted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Delete Member"
                          >
                            <Trash2 className="w-4 h-4" />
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Member Account"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? Their membership history and attendance records will also be removed.`}
        confirmText="Delete Member"
        danger
        loading={deleting}
      />
    </div>
  );
};

export default MembersPage;
