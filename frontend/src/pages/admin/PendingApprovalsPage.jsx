import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, UserCheck, CreditCard } from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';

const PendingApprovalsPage = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lastApproved, setLastApproved] = useState(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/members', { params: { approvalStatus: 'pending' } });
      setMembers(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleDecision = async (member, approvalStatus) => {
    setActionId(member._id);
    setError('');
    setSuccess('');
    setLastApproved(null);

    try {
      await api.patch(`/members/${member._id}/approval`, { approvalStatus });
      setSuccess(
        `${member.name}'s registration has been ${
          approvalStatus === 'approved' ? 'approved' : 'rejected'
        }.`
      );
      if (approvalStatus === 'approved') {
        setLastApproved(member);
      }
      setMembers((prev) => prev.filter((item) => item._id !== member._id));
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">Pending Approvals</h1>
        <p className="text-sm text-silver-muted mt-0.5">
          Review self-registered member requests before assigning membership plans.
        </p>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {success && (
        <div className="gd-card p-4 border-green-500/30 bg-green-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-green-300">{success}</p>
          {lastApproved && (
            <Link
              to={`/admin/memberships?memberId=${lastApproved._id}`}
              className="gd-btn-primary text-xs py-2 shrink-0"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Assign Plan to {lastApproved.name}
            </Link>
          )}
        </div>
      )}

      <div className="gd-card overflow-hidden">
        {loading ? (
          <Loader label="Loading pending registrations..." />
        ) : members.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="All caught up!"
            description="There are no pending member registrations waiting for approval right now."
            action={
              <Link to="/admin/members" className="gd-btn-secondary">
                View All Members
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="gd-table-head">
                <tr>
                  <th className="text-left px-6 py-3.5">Applicant</th>
                  <th className="text-left px-4 py-3.5">Phone</th>
                  <th className="text-left px-4 py-3.5">Registered On</th>
                  <th className="text-left px-4 py-3.5">Status</th>
                  <th className="text-right px-6 py-3.5">Decision</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member._id} className="gd-table-row">
                    <td className="px-6 py-4">
                      <p className="font-medium text-silver-bright">{member.name}</p>
                      <p className="text-xs text-silver-muted">{member.email}</p>
                    </td>
                    <td className="px-4 py-4 text-silver whitespace-nowrap">{member.phone}</td>
                    <td className="px-4 py-4 text-xs text-silver-muted whitespace-nowrap">
                      {formatDate(member.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status="pending" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={actionId === member._id}
                          onClick={() => handleDecision(member, 'approved')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-green-500/10 border border-green-500/30 text-green-400 hover:bg-green-500/20 disabled:opacity-50 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={actionId === member._id}
                          onClick={() => handleDecision(member, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingApprovalsPage;
