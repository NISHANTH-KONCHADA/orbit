import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import OrbitLogo from '../components/ui/OrbitLogo';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Developer' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F7F8] dark:bg-[#0C0C0E]">
      {/* Left obsidian panel matching landing & login */}
      <div className="hidden lg:flex flex-col justify-between w-[44%] xl:w-[46%] bg-[#0C0C0E] text-white p-12 border-r border-[#1F1F23] relative overflow-hidden">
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
            Start a focused workspace for your team.
          </h1>
          <p className="text-zinc-400 text-[15px] leading-relaxed max-w-sm">
            Create an account, organize sprints on a shared board, and keep every release clear from backlog to done.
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
            Create account
          </h2>
          <p className="text-[13.5px] text-zinc-500 dark:text-zinc-400 mb-7">
            Set up your profile and role to begin.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="label">Full name</label>
              <input
                id="reg-name"
                className="input"
                placeholder="Alex Johnson"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="label">Email</label>
              <input
                id="reg-email"
                className="input"
                type="email"
                placeholder="alex@company.com"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="label">Password</label>
              <div className="relative">
                <input
                  id="reg-password"
                  className="input pr-10"
                  type={showPw ? 'text' : 'password'}
                  placeholder="At least 6 characters"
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

            <div>
              <label htmlFor="reg-role" className="label">Role</label>
              <select
                id="reg-role"
                className="select"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              >
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full btn-lg mt-2">
              {loading ? (
                <><Loader2 size={16} className="animate-spin" /> Creating account...</>
              ) : (
                'Create account'
              )}
            </button>
          </form>

          <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-7">
            Already have an account?{' '}
            <Link to="/login" className="text-[#0C0C0E] dark:text-white font-medium underline underline-offset-4 decoration-[#F97316]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
