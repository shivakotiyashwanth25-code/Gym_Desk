import { useState } from 'react';
import { Save, User } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/common/Alert';
import StatusBadge from '../../components/common/StatusBadge';
import PasswordInput from '../../components/common/PasswordInput';
import { formatDate } from '../../utils/formatters';

const MemberProfilePage = () => {
  const { user, updateUserLocal } = useAuth();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword) {
      if (form.newPassword.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (form.newPassword !== form.confirmPassword) {
        setError('New passwords do not match.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
      };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }

      const { data } = await api.put('/auth/profile', payload);
      updateUserLocal(data.data.user);
      setForm((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
      setSuccess('Your profile has been updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">My Profile</h1>
        <p className="text-sm text-silver-muted mt-0.5">
          View your account status and update your personal contact details.
        </p>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div className="gd-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-elevated border border-graphite flex items-center justify-center text-silver-bright">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-silver-bright">{user?.email}</p>
            <p className="text-xs text-silver-muted">Member since {formatDate(user?.createdAt)}</p>
          </div>
        </div>
        <StatusBadge
          status={user?.approvalStatus}
          label={`Status: ${
            user?.approvalStatus
              ? user.approvalStatus.charAt(0).toUpperCase() + user.approvalStatus.slice(1)
              : 'Pending'
          }`}
        />
      </div>

      <form onSubmit={handleSubmit} className="gd-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="name" className="gd-label">
              Full Name
            </label>
            <input
              id="name"
              className="gd-input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div>
            <label htmlFor="phone" className="gd-label">
              Phone Number
            </label>
            <input
              id="phone"
              className="gd-input"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="pt-4 border-t border-graphite space-y-4">
          <h2 className="text-sm font-semibold text-silver-bright">
            Change Password <span className="text-silver-muted font-normal">(Optional)</span>
          </h2>
          <div>
            <label htmlFor="currentPassword" className="gd-label">
              Current Password
            </label>
            <PasswordInput
              id="currentPassword"
              placeholder="Required if changing password"
              value={form.currentPassword}
              onChange={(e) => setForm((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="newPassword" className="gd-label">
                New Password
              </label>
              <PasswordInput
                id="newPassword"
                placeholder="Minimum 6 characters"
                value={form.newPassword}
                onChange={(e) => setForm((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="gd-label">
                Confirm Password
              </label>
              <PasswordInput
                id="confirmPassword"
                placeholder="Re-enter new password"
                value={form.confirmPassword}
                onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" disabled={saving} className="gd-btn-primary">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MemberProfilePage;
