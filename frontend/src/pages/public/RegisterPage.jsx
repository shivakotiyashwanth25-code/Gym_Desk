import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { UserPlus, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import Alert from '../../components/common/Alert';
import { useAuth } from '../../context/AuthContext';

const RegisterPage = () => {
  const { register, isAuthenticated, user } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/member/dashboard'}
        replace
      />
    );
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (form.phone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto animate-fade-in">
        <div className="flex items-center justify-between mb-8">
          <BrandLogo to="/" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-silver-muted hover:text-silver-bright transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        <div className="gd-card p-7 sm:p-8">
          {submitted ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/30 text-green-400 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-semibold text-white">Registration Submitted</h1>
              <p className="mt-2 text-sm text-silver-muted leading-relaxed">
                Your account has been created with status{' '}
                <span className="text-amber-400 font-medium">Pending Approval</span>. You can sign
                in anytime to check your approval status. Full member features unlock once an admin
                approves your registration and assigns a plan.
              </p>
              <Link to="/login" className="gd-btn-primary w-full mt-6">
                Proceed to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-xl font-semibold text-white">Member Registration</h1>
                <p className="text-sm text-silver-muted mt-1">
                  Apply for a GymDesk member account. Accounts are activated by an admin.
                </p>
              </div>

              <Alert type="error" message={error} onClose={() => setError('')} />

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="name" className="gd-label">
                    Full Name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    className="gd-input"
                    placeholder="e.g. Rohan Verma"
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
                    placeholder="you@example.com"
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
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      className="gd-input pr-10"
                      placeholder="Minimum 6 characters"
                      value={form.password}
                      onChange={handleChange}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-silver-muted hover:text-silver-bright"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="gd-label">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="gd-input"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                </div>

                <button type="submit" disabled={submitting} className="gd-btn-primary w-full mt-2">
                  <UserPlus className="w-4 h-4" />
                  {submitting ? 'Creating account...' : 'Submit Registration'}
                </button>
              </form>

              <p className="mt-6 pt-5 border-t border-graphite text-center text-sm text-silver-muted">
                Already have an account?{' '}
                <Link to="/login" className="text-silver-bright font-medium hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-silver-muted">
          © {new Date().getFullYear()} GymDesk. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
