import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ShieldCheck,
  Users,
  ClipboardCheck,
  CreditCard,
  BarChart3,
  Clock,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import api from '../../api/axios';
import { formatCurrency } from '../../utils/formatters';

const FEATURES = [
  {
    icon: Users,
    title: 'Member Directory & Approvals',
    description:
      'Review self-registrations, approve or reject new members, and manage complete profiles from one clean workspace.',
  },
  {
    icon: CreditCard,
    title: 'Flexible Membership Plans',
    description:
      'Create custom plans, assign durations cleanly, track validity dates, and spot memberships expiring soon.',
  },
  {
    icon: ClipboardCheck,
    title: 'Manual Daily Attendance',
    description:
      'Mark eligible active members Present or Absent per date with duplicate-record protection and full audit history.',
  },
  {
    icon: BarChart3,
    title: 'Live Club Overview',
    description:
      'Monitor active members, pending approvals, expiring plans, and daily attendance calculated directly from MongoDB.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Security',
    description:
      'Separate Admin and Member portals backed by JWT authentication, bcrypt hashing, and strict API authorization.',
  },
  {
    icon: Clock,
    title: 'Member Self-Service Portal',
    description:
      'Members view their registration approval status, active plan validity dates, and personal attendance log anytime.',
  },
];

const WORKFLOW = [
  {
    step: '01',
    title: 'Member Registers',
    desc: 'New members create an account online with pending approval status.',
  },
  {
    step: '02',
    title: 'Admin Approves',
    desc: 'Club admin reviews pending requests and activates eligible profiles.',
  },
  {
    step: '03',
    title: 'Assign Membership Plan',
    desc: 'Pick a plan and start date. Expiry dates are computed automatically.',
  },
  {
    step: '04',
    title: 'Track Daily Attendance',
    desc: 'Record daily attendance manually and monitor real-time club metrics.',
  },
];

const HomePage = () => {
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchPlans = async () => {
      try {
        const { data } = await api.get('/plans');
        if (active) setPlans(data.data || []);
      } catch {
        // Keep homepage graceful even before backend is seeded
      } finally {
        if (active) setPlansLoading(false);
      }
    };
    fetchPlans();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-obsidian text-silver-bright">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-graphite">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-elevated border border-graphite text-xs font-medium text-silver mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              GymDesk Club Management Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
              Precision management for modern fitness clubs.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-silver-muted leading-relaxed max-w-2xl">
              Streamline member onboarding, approvals, membership plans, and daily attendance in a
              single secure workspace crafted for clarity and speed.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link to="/register" className="gd-btn-primary px-6 py-3">
                Register as Member
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="gd-btn-secondary px-6 py-3">
                Sign In to Portal
              </Link>
            </div>
          </div>

          {/* Crisp minimal metrics strip */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl">
            {[
              { label: 'Portal Access', value: 'Admin & Member' },
              { label: 'Attendance Mode', value: 'Manual & Audited' },
              { label: 'Data Security', value: 'JWT + bcryptjs' },
            ].map((item) => (
              <div key={item.label} className="gd-card p-4 bg-surface/80">
                <p className="text-[11px] uppercase tracking-wider text-silver-muted">
                  {item.label}
                </p>
                <p className="mt-1 text-sm font-semibold text-silver-bright">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 border-b border-graphite bg-charcoal/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-silver-muted">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Everything your gym needs, nothing it doesn’t.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="gd-card p-6 hover:border-silver/30 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-elevated border border-graphite flex items-center justify-center text-silver-bright mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-silver-bright">{title}</h3>
                <p className="mt-2 text-sm text-silver-muted leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="py-20 border-b border-graphite">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-silver-muted">
              Onboarding Flow
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              From registration to active member in four steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW.map((item) => (
              <div key={item.step} className="gd-card p-6">
                <span className="text-xs font-semibold tracking-widest text-silver-muted">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-silver-bright">{item.title}</h3>
                <p className="mt-2 text-sm text-silver-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Plans from MongoDB */}
      <section id="plans" className="py-20 border-b border-graphite bg-charcoal/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-silver-muted">
                Membership Plans
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                Transparent plans tailored for every schedule.
              </h2>
            </div>
            <Link to="/register" className="text-sm font-medium text-silver hover:text-white inline-flex items-center gap-1.5">
              Apply for membership
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {plansLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="gd-card p-6 h-64 animate-pulse bg-surface/60" />
              ))}
            </div>
          ) : plans.length === 0 ? (
            <div className="gd-card p-10 text-center">
              <p className="text-sm font-medium text-silver-bright">
                Membership plans will appear here once configured by the gym administrator.
              </p>
              <p className="text-xs text-silver-muted mt-1">
                Register now and an admin can assign your preferred plan once approved.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan) => (
                <div
                  key={plan._id}
                  className="gd-card p-7 flex flex-col justify-between hover:border-silver/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold text-white">{plan.planName}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-elevated border border-graphite text-silver">
                        {plan.duration} Days
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-silver-muted leading-relaxed">
                      {plan.description}
                    </p>
                    <div className="mt-6 pb-6 border-b border-graphite">
                      <span className="text-3xl font-bold text-white tabular-nums">
                        {formatCurrency(plan.price)}
                      </span>
                      <span className="text-xs text-silver-muted ml-2">
                        / {plan.duration} days
                      </span>
                    </div>
                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                      <ul className="mt-6 space-y-2.5">
                        {plan.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-silver">
                            <Check className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <Link to="/register" className="gd-btn-secondary w-full mt-8">
                    Get Started
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 bg-obsidian">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-silver-muted">
          <p>© {new Date().getFullYear()} GymDesk. Built for modern gym management.</p>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-silver-bright transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-silver-bright transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
