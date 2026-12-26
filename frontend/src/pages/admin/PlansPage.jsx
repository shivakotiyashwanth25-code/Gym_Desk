import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Layers, Check } from 'lucide-react';
import api from '../../api/axios';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatCurrency } from '../../utils/formatters';

const EMPTY_FORM = {
  planName: '',
  description: '',
  duration: '',
  price: '',
  features: '',
};

const PlansPage = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/plans');
      setPlans(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setForm({
      planName: plan.planName,
      description: plan.description,
      duration: String(plan.duration),
      price: String(plan.price),
      features: (plan.features || []).join('\n'),
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        planName: form.planName.trim(),
        description: form.description.trim(),
        duration: Number(form.duration),
        price: Number(form.price),
        features: form.features
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean),
      };

      if (editingPlan) {
        await api.put(`/plans/${editingPlan._id}`, payload);
        setSuccess(`Updated "${payload.planName}" successfully.`);
      } else {
        await api.post('/plans', payload);
        setSuccess(`Created "${payload.planName}" successfully.`);
      }

      setModalOpen(false);
      fetchPlans();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/plans/${deleteTarget._id}`);
      setSuccess(`Deleted "${deleteTarget.planName}" successfully.`);
      setDeleteTarget(null);
      fetchPlans();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">Membership Plans</h1>
          <p className="text-sm text-silver-muted mt-0.5">
            Create, edit, and manage reusable plans. Assigned plans are protected from deletion.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="gd-btn-primary">
          <Plus className="w-4 h-4" />
          Create Plan
        </button>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <Loader label="Loading membership plans..." />
      ) : plans.length === 0 ? (
        <div className="gd-card">
          <EmptyState
            icon={Layers}
            title="No membership plans yet"
            description="Create your first plan (e.g., Monthly, Quarterly, or Yearly) to assign memberships."
            action={
              <button type="button" onClick={openCreateModal} className="gd-btn-primary">
                <Plus className="w-4 h-4" />
                Create First Plan
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div key={plan._id} className="gd-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">{plan.planName}</h2>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-elevated border border-graphite text-silver">
                      {plan.duration} Days
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(plan)}
                      className="p-2 rounded-lg text-silver-muted hover:text-silver-bright hover:bg-elevated transition-colors"
                      title="Edit Plan"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(plan)}
                      className="p-2 rounded-lg text-silver-muted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Delete Plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm text-silver-muted leading-relaxed">{plan.description}</p>

                <div className="mt-5 pb-5 border-b border-graphite">
                  <span className="text-3xl font-bold text-white tabular-nums">
                    {formatCurrency(plan.price)}
                  </span>
                  <span className="text-xs text-silver-muted ml-2">/ {plan.duration} days</span>
                </div>

                {Array.isArray(plan.features) && plan.features.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-silver">
                        <Check className="w-3.5 h-3.5 text-green-400 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingPlan ? 'Edit Membership Plan' : 'Create Membership Plan'}
        description="Define pricing, validity duration in days, and included benefits."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="planName" className="gd-label">
              Plan Name
            </label>
            <input
              id="planName"
              className="gd-input"
              placeholder="e.g. Quarterly Plan"
              value={form.planName}
              onChange={(e) => setForm((p) => ({ ...p, planName: e.target.value }))}
              required
            />
          </div>

          <div>
            <label htmlFor="description" className="gd-label">
              Description
            </label>
            <textarea
              id="description"
              rows={2}
              className="gd-input resize-none"
              placeholder="Brief summary of who this plan suits best..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="duration" className="gd-label">
                Duration (Days)
              </label>
              <input
                id="duration"
                type="number"
                min="1"
                className="gd-input"
                placeholder="30"
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                required
              />
            </div>

            <div>
              <label htmlFor="price" className="gd-label">
                Price (INR)
              </label>
              <input
                id="price"
                type="number"
                min="0"
                className="gd-input"
                placeholder="1500"
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="features" className="gd-label">
              Features (one per line)
            </label>
            <textarea
              id="features"
              rows={4}
              className="gd-input resize-none"
              placeholder={'Full gym floor access\nCardio zone\nLocker facilities'}
              value={form.features}
              onChange={(e) => setForm((p) => ({ ...p, features: e.target.value }))}
            />
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="gd-btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="gd-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Membership Plan"
        message={`Delete "${deleteTarget?.planName}"? If any member currently references this plan, deletion will be safely blocked.`}
        confirmText="Delete Plan"
        danger
        loading={deleting}
      />
    </div>
  );
};

export default PlansPage;
