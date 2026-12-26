import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus } from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import PasswordInput from '../../components/common/PasswordInput';
import { formatCurrency, getTodayInputDate } from '../../utils/formatters';

const AddMemberPage = () => {
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    approvalStatus: 'approved',
    planId: '',
    startDate: getTodayInputDate(),
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const { data } = await api.get('/plans');
        setPlans(data.data || []);
      } catch {
        // Optional dropdown
      }
    };
    loadPlans();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'approvalStatus' && value !== 'approved' ? { planId: '' } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Temporary password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        approvalStatus: form.approvalStatus,
      };
      if (form.planId && form.approvalStatus === 'approved') {
        payload.planId = form.planId;
        payload.startDate = form.startDate;
      }

      await api.post('/members', payload);
      navigate('/admin/members', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link
          to="/admin/members"
          className="inline-flex items-center gap-1.5 text-xs text-silver-muted hover:text-silver-bright mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Members
        </Link>
        <h1 className="text-2xl font-semibold text-white tracking-tight">Add New Member</h1>
        <p className="text-sm text-silver-muted mt-0.5">
          Manually register a member account and optionally assign a plan immediately.
        </p>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      <form onSubmit={handleSubmit} className="gd-card p-6 sm:p-7 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="gd-label">
              Full Name
            </label>
            <input
              id="name"
              name="name"
              className="gd-input"
              placeholder="e.g. Ananya Sharma"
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
              placeholder="member@example.com"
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
              type="tel"
              className="gd-input"
              placeholder="e.g. 9876543210"
              value={form.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="gd-label">
              Initial Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="Minimum 6 characters"
              value={form.password}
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
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="pt-5 border-t border-graphite space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-silver-bright">
              Assign Membership Plan <span className="text-silver-muted font-normal">(Optional)</span>
            </h2>
            <p className="text-xs text-silver-muted mt-0.5">
              Only available for approved member accounts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="planId" className="gd-label">
                Membership Plan
              </label>
              <select
                id="planId"
                name="planId"
                className="gd-select"
                value={form.planId}
                onChange={handleChange}
                disabled={form.approvalStatus !== 'approved'}
              >
                <option value="">Skip for now</option>
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.planName} — {plan.duration} Days ({formatCurrency(plan.price)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="startDate" className="gd-label">
                Start Date
              </label>
              <input
                id="startDate"
                name="startDate"
                type="date"
                className="gd-input"
                value={form.startDate}
                onChange={handleChange}
                disabled={!form.planId}
              />
            </div>
          </div>
        </div>

        <div className="pt-4 flex items-center justify-end gap-3">
          <Link to="/admin/members" className="gd-btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="gd-btn-primary">
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating...' : 'Create Member'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddMemberPage;
