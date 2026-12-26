import { useEffect, useState } from 'react';
import { CreditCard, Check, Clock } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { formatCurrency, formatDate } from '../../utils/formatters';

const MemberMembershipPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?._id) return;
    if (user.approvalStatus !== 'approved') {
      setLoading(false);
      return;
    }

    const fetchMembership = async () => {
      try {
        const res = await api.get(`/memberships/member/${user._id}`);
        setData(res.data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMembership();
  }, [user]);

  if (loading) return <Loader label="Loading membership details..." />;

  const current = data?.currentMembership;
  const history = data?.history || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">My Membership</h1>
        <p className="text-sm text-silver-muted mt-0.5">
          View your assigned gym plan, validity dates, and membership history.
        </p>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {user?.approvalStatus !== 'approved' ? (
        <div className="gd-card p-6 border-amber-500/30 bg-amber-500/5">
          <div className="flex items-start gap-3.5">
            <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-amber-300">
                Account Not Yet Approved
              </h2>
              <p className="text-sm text-silver mt-1">
                Current registration status:{' '}
                <strong className="capitalize text-white">{user?.approvalStatus}</strong>.
                Memberships are assigned once an admin approves your account.
              </p>
            </div>
          </div>
        </div>
      ) : !current ? (
        <div className="gd-card">
          <EmptyState
            icon={CreditCard}
            title="No membership plan assigned"
            description="Your account is approved, but no membership plan has been assigned yet. Contact the gym admin to activate a plan."
          />
        </div>
      ) : (
        <>
          <div className="gd-card p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-graphite">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-silver-muted">
                  Current Plan
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-white">
                  {current.planId?.planName}
                </h2>
                <p className="mt-1.5 text-sm text-silver-muted max-w-xl">
                  {current.planId?.description}
                </p>
              </div>
              <StatusBadge status={current.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 py-6 border-b border-graphite">
              <div>
                <p className="text-xs text-silver-muted">Start Date</p>
                <p className="text-sm font-semibold text-silver-bright mt-1">
                  {formatDate(current.startDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-silver-muted">Expiry Date</p>
                <p className="text-sm font-semibold text-silver-bright mt-1">
                  {formatDate(current.endDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-silver-muted">Duration</p>
                <p className="text-sm font-semibold text-silver-bright mt-1">
                  {current.planId?.duration} Days
                </p>
              </div>
              <div>
                <p className="text-xs text-silver-muted">Plan Price</p>
                <p className="text-sm font-semibold text-silver-bright mt-1 tabular-nums">
                  {formatCurrency(current.planId?.price)}
                </p>
              </div>
            </div>

            {Array.isArray(current.planId?.features) && current.planId.features.length > 0 && (
              <div className="pt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-silver-muted mb-3">
                  Included Features
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {current.planId.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-silver">
                      <Check className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {history.length > 1 && (
            <div className="gd-card overflow-hidden">
              <div className="px-6 py-4 border-b border-graphite">
                <h2 className="text-base font-semibold text-white">Membership History</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="gd-table-head">
                    <tr>
                      <th className="text-left px-6 py-3">Plan</th>
                      <th className="text-left px-4 py-3">Start Date</th>
                      <th className="text-left px-4 py-3">Expiry Date</th>
                      <th className="text-right px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr key={item._id} className="gd-table-row">
                        <td className="px-6 py-3 font-medium text-silver-bright">
                          {item.planId?.planName}
                        </td>
                        <td className="px-4 py-3 text-xs text-silver-muted">
                          {formatDate(item.startDate)}
                        </td>
                        <td className="px-4 py-3 text-xs text-silver-muted">
                          {formatDate(item.endDate)}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MemberMembershipPage;
