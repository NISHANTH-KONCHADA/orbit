import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, Eye, EyeOff, ArrowLeft, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import OrbitLogo from '../components/ui/OrbitLogo';

const DEMO_ACCOUNTS = [
  { role: 'Admin',           email: 'admin@orbit.dev', desc: 'Full workspace and settings access', dot: 'bg-[#F97316]' },
  { role: 'Project Manager', email: 'pm@orbit.dev',    desc: 'Sprints, assignments, and reports',  dot: 'bg-violet-500' },
  { role: 'Developer',       email: 'dev@orbit.dev',   desc: 'Board, issues, and comments',        dot: 'bg-emerald-500' },
];

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loginAs = async (role, email) => {
    setDemoLoading(role);
    try {
      await login({ email, password: 'orbit123' });
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Sign-in failed. Confirm the API server is running.');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F7F8] dark:bg-[#0C0C0E]">
      {/* Left obsidian panel matching landing */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] xl:w-[46%] bg-[#0C0C0E] text-white p-12 border-r border-[#1F1F23] relative overflow-hidden">
        {/* Subtle orbital line art */}
        <svg
          className="absolute -right-28 -bottom-28 w-[520px] h-[520px] opacity-25 pointer-events-none"
          viewBox="0 0 400 400"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="200" cy="200" r="150" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <ellipse cx="200" cy="200" rx="180" ry="70" transform="rotate(-28 200 200)" stroke="rgba(249,115,22,0.55)" strokeWidth="1.2" />
          <ellipse cx="200" cy="200" rx="125" ry="44" transform="rotate(24 200 200)" stroke="rgba(255,255,255,0.25)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="312" cy="141" r="5" fill="#F97316" />
        </svg>

        <div className="relative z-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white text-[13px] transition-colors mb-14"
          >
            <ArrowLeft size={14} />
            Back to home
          </Link>

          <div className="flex items-center gap-2.5 mb-8">
            <OrbitLogo size={28} />
            <span className="font-display font-semibold text-lg tracking-[-0.02em]">Orbit</span>
          </div>

          <h1 className="font-display text-4xl xl:text-[44px] font-medium leading-[1.08] tracking-[-0.03em] text-white max-w-md mb-4">
            Keep every sprint in clear motion.
          </h1>
          <p className="text-zinc-400 text-[15px] leading-relaxed max-w-sm">
            Track issues, move work across a shared board, and summarize sprints with Gemini AI inside one calm workspace.
          </p>
        </div>

        <p className="relative z-10 text-xs text-zinc-500">
          Orbit workspace
        </p>
      </div>

      {/* Right form */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 py-10 bg-white dark:bg-[#111114] lg:bg-[#F7F7F8] lg:dark:bg-[#0C0C0E] overflow-y-auto">
        <div className="w-full max-w-[400px] mx-auto">
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <OrbitLogo size={26} />
              <span className="font-display font-semibold text-base text-[#0C0C0E] dark:text-white">Orbit</span>
            </Link>
            <Link to="/" className="text-xs text-zinc-500 hover:text-[#0C0C0E] dark:hover:text-white transition-colors">
              Home
            </Link>
          </div>

          <h2 className="font-display text-2xl font-medium text-[#0C0C0E] dark:text-white mb-1">
            Sign in
          </h2>
          <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mb-7">
            Enter your email and password to open your workspace.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4 mb-7">
            <div>
              <label htmlFor="login-email" className="label">Email</label>
              <input
                id="login-email"
                className="input"
                type="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="label">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  className="input pr-10"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading || !!demoLoading}
              className="btn-primary w-full btn-lg"
            >
              {loading ? (
                <><Loader2 size={16} className="animate-spin" /> Signing in...</>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-[#E4E4E7] dark:bg-[#26262B]" />
            <span className="text-xs text-zinc-400 shrink-0">Demo accounts</span>
            <div className="flex-1 h-px bg-[#E4E4E7] dark:bg-[#26262B]" />
          </div>

          <div className="surface divide-y divide-[#E4E4E7] dark:divide-[#26262B] overflow-hidden">
            {DEMO_ACCOUNTS.map(({ role, email, desc, dot }) => (
              <button
                key={role}
                id={`demo-${role.toLowerCase().replace(' ', '-')}`}
                type="button"
                onClick={() => loginAs(role, email)}
                disabled={!!demoLoading || loading}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-zinc-50 dark:hover:bg-[#1B1B20] transition-colors disabled:opacity-50"
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-[#0C0C0E] dark:text-white leading-tight">
                    {demoLoading === role ? `Opening ${role}...` : role}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{desc}</p>
                </div>
                {demoLoading === role ? (
                  <Loader2 size={14} className="animate-spin text-[#F97316] shrink-0" />
                ) : (
                  <ArrowRight size={14} className="text-zinc-400 shrink-0" />
                )}
              </button>
            ))}
          </div>

          <p className="text-xs text-zinc-500 mt-3">
            Shared password for demo accounts: <span className="text-zinc-700 dark:text-zinc-300 font-medium">orbit123</span>
          </p>

          <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-7">
            Need an account?{' '}
            <Link to="/register" className="text-[#0C0C0E] dark:text-white font-medium underline underline-offset-4 decoration-[#F97316]">
              Create workspace
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
