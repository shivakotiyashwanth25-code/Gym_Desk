import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, CreditCard, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PasswordInput from '../../components/common/PasswordInput';
import { formatCurrency, formatDate, formatDateString } from '../../utils/formatters';

const EditMemberPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [details, setDetails] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    approvalStatus: 'approved',
    password: '',
  });

  useEffect(() => {
    const fetchMember = async () => {
      try {
        const { data } = await api.get(`/members/${id}`);
        setDetails(data.data);
        setForm({
          name: data.data.member.name,
          email: data.data.member.email,
          phone: data.data.member.phone,
          approvalStatus: data.data.member.approvalStatus,
          password: '',
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMember();
  }, [id]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password && form.password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        approvalStatus: form.approvalStatus,
      };
      if (form.password) payload.password = form.password;

      await api.put(`/members/${id}`, payload);
      setSuccess('Member details updated successfully.');
      setForm((prev) => ({ ...prev, password: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/members/${id}`);
      navigate('/admin/members', { replace: true });
    } catch (err) {
      setError(err.message);
      setDeleting(false);
      setShowDelete(false);
    }
  };

  if (loading) return <Loader label="Loading member details..." />;

  if (!details) {
    return (
      <div className="space-y-4">
        <Alert type="error" message={error || 'Member not found'} />
        <Link to="/admin/members" className="gd-btn-secondary">
          Back to Members
        </Link>
      </div>
    );
  }

  const { currentMembership, attendanceSummary, recentAttendance } = details;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/members"
            className="inline-flex items-center gap-1.5 text-xs text-silver-muted hover:text-silver-bright mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Members
          </Link>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Edit Member</h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Joined on {formatDate(details.member.createdAt)}
          </p>
        </div>

        <button type="button" onClick={() => setShowDelete(true)} className="gd-btn-danger">
          <Trash2 className="w-4 h-4" />
          Delete Member
        </button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 gd-card p-6 space-y-5">
          <h2 className="text-base font-semibold text-white border-b border-graphite pb-3">
            Account Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="name" className="gd-label">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                className="gd-input"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="gd-label">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="gd-input"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="phone" className="gd-label">
                Phone Number
              </label>
              <input
                id="phone"
                name="phone"
                className="gd-input"
                value={form.phone}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="approvalStatus" className="gd-label">
                Approval Status
              </label>
              <select
                id="approvalStatus"
                name="approvalStatus"
                className="gd-select"
                value={form.approvalStatus}
                onChange={handleChange}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label htmlFor="password" className="gd-label">
                Reset Password (Optional)
              </label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="Leave blank to keep unchanged"
                value={form.password}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Link to="/admin/members" className="gd-btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="gd-btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Sidebar summary */}
        <div className="space-y-5">
          <div className="gd-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Membership Summary</h2>
              {currentMembership && <StatusBadge status={currentMembership.status} />}
            </div>

            {currentMembership ? (
              <div className="space-y-2 text-sm">
                <p className="text-base font-semibold text-silver-bright">
                  {currentMembership.planId?.planName}
                </p>
                <p className="text-xs text-silver-muted">
                  {formatCurrency(currentMembership.planId?.price)} •{' '}
                  {currentMembership.planId?.duration} Days
                </p>
                <div className="pt-3 border-t border-graphite space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-silver-muted">Start Date</span>
                    <span className="text-silver-bright">{formatDate(currentMembership.startDate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-silver-muted">Expiry Date</span>
                    <span className="text-silver-bright">{formatDate(currentMembership.endDate)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-silver-muted">No membership plan assigned yet.</p>
            )}

            {form.approvalStatus === 'approved' && (
              <Link
                to={`/admin/memberships?memberId=${id}`}
                className="gd-btn-secondary w-full text-xs"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Assign / Renew Plan
              </Link>
            )}
          </div>

          <div className="gd-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Attendance Summary</h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-charcoal border border-graphite rounded-lg py-2.5">
                <p className="text-lg font-semibold text-green-400 tabular-nums">
                  {attendanceSummary.present}
                </p>
                <p className="text-[11px] text-silver-muted">Present</p>
              </div>
              <div className="bg-charcoal border border-graphite rounded-lg py-2.5">
                <p className="text-lg font-semibold text-red-400 tabular-nums">
                  {attendanceSummary.absent}
                </p>
                <p className="text-[11px] text-silver-muted">Absent</p>
              </div>
              <div className="bg-charcoal border border-graphite rounded-lg py-2.5">
                <p className="text-lg font-semibold text-silver-bright tabular-nums">
                  {attendanceSummary.percentage}%
                </p>
                <p className="text-[11px] text-silver-muted">Rate</p>
              </div>
            </div>

            {recentAttendance.length > 0 && (
              <div className="pt-2 border-t border-graphite space-y-2 max-h-48 overflow-y-auto">
                {recentAttendance.slice(0, 6).map((rec) => (
                  <div key={rec._id} className="flex items-center justify-between text-xs">
                    <span className="text-silver-muted">{formatDateString(rec.date)}</span>
                    <StatusBadge status={rec.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Delete Member Account"
        message={`Permanently delete "${details.member.name}" along with all memberships and attendance records?`}
        confirmText="Delete Member"
        danger
        loading={deleting}
      />
    </div>
  );
};

export default EditMemberPage;
