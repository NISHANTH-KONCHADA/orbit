import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import './LandingPage.css';

const VIDEO_SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260808_064556_051587f1-74a1-4336-8c05-4dde3594ed05.mp4';

const DEMO_ROLES = [
  { role: 'Admin', email: 'admin@orbit.dev', desc: 'Full workspace, members & settings' },
  { role: 'Project Manager', email: 'pm@orbit.dev', desc: 'Sprints, assignments & analytics' },
  { role: 'Developer', email: 'dev@orbit.dev', desc: 'Kanban board, issues & comments' },
];

const MINI_COLUMNS = [
  {
    label: 'To Do',
    dot: '#94a3b8',
    items: ['Write API docs', 'Auth refresh flow'],
  },
  {
    label: 'In Progress',
    dot: '#f97316',
    items: ['Sprint dashboard', 'AI task generator'],
  },
  {
    label: 'Done',
    dot: '#10b981',
    items: ['Kanban sync', 'Role permissions'],
  },
];

function formatClock(date) {
  const time = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const day = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${time}\u00A0 • \u00A0${day}`;
}

function OrbitMark() {
  return (
    <svg className="orbit-brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14.5" fill="#0E0E10" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <ellipse
        cx="16"
        cy="16"
        rx="11.2"
        ry="4.8"
        transform="rotate(-32 16 16)"
        stroke="#F5F5F4"
        strokeWidth="1.8"
      />
      <circle cx="16" cy="16" r="2.8" fill="#FFFFFF" />
      <circle cx="24.2" cy="10.9" r="2.3" fill="#F97316" />
    </svg>
  );
}

function DemoCardArtwork() {
  return (
    <svg className="orbit-demo-art" viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="orbitGlowA" cx="28%" cy="74%" r="62%">
          <stop offset="0%" stopColor="#F97316" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#EA580C" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0C0D10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="orbitGlowB" cx="76%" cy="24%" r="58%">
          <stop offset="0%" stopColor="#CBD5E1" stopOpacity="0.22" />
          <stop offset="60%" stopColor="#334155" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0C0D10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="orbitRingGrad" x1="20" y1="150" x2="180" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F97316" stopOpacity="0.8" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      <rect width="200" height="200" fill="#0B0C0F" />
      <rect width="200" height="200" fill="url(#orbitGlowA)" />
      <rect width="200" height="200" fill="url(#orbitGlowB)" />

      {/* Minimal orbital geometry */}
      <circle cx="100" cy="100" r="66" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <ellipse
        cx="100"
        cy="100"
        rx="74"
        ry="29"
        transform="rotate(-28 100 100)"
        stroke="url(#orbitRingGrad)"
        strokeWidth="1.6"
      />
      <ellipse
        cx="100"
        cy="100"
        rx="54"
        ry="19"
        transform="rotate(22 100 100)"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1"
        strokeDasharray="4 5"
      />

      {/* Orbital spark nodes */}
      <circle cx="154" cy="71" r="4.5" fill="#F97316" />
      <circle cx="154" cy="71" r="11" fill="#F97316" fillOpacity="0.18" />
      <circle cx="46" cy="128" r="2.5" fill="rgba(255,255,255,0.72)" />

      {/* Subtle mini Kanban indicators */}
      <rect x="20" y="164" width="46" height="4" rx="2" fill="rgba(255,255,255,0.14)" />
      <rect x="20" y="174" width="32" height="4" rx="2" fill="rgba(249,115,22,0.58)" />
      <rect x="140" y="22" width="40" height="4" rx="2" fill="rgba(255,255,255,0.14)" />
    </svg>
  );
}

const LandingPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [motionPending, setMotionPending] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null);
  const [clockText, setClockText] = useState(() => formatClock(new Date()));

  const headerRef = useRef(null);
  const firstNavRef = useRef(null);
  const fallbackTimerRef = useRef(null);

  // Live clock (updates every 30s)
  useEffect(() => {
    const id = setInterval(() => setClockText(formatClock(new Date())), 30_000);
    return () => clearInterval(id);
  }, []);

  // One-shot entrance animation fallback cleanup
  useEffect(() => {
    if (!motionPending) return;
    fallbackTimerRef.current = setTimeout(() => setMotionPending(false), 3500);
    return () => clearTimeout(fallbackTimerRef.current);
  }, [motionPending]);

  // Close mobile menu on Escape or outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onPointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  // Close demo modal on Escape
  useEffect(() => {
    if (!demoOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setDemoOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [demoOpen]);

  const handleToggleMenu = () => {
    setMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        requestAnimationFrame(() => firstNavRef.current?.focus());
      }
      return next;
    });
  };

  const handleDemoCardAnimationEnd = () => {
    clearTimeout(fallbackTimerRef.current);
    setMotionPending(false);
  };

  const handleDemoLogin = async (role, email) => {
    setDemoLoading(role);
    try {
      await login({ email, password: 'orbit123' });
      setDemoOpen(false);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Login failed — check that the server is running.');
    } finally {
      setDemoLoading(null);
    }
  };

  const primaryHref = user ? '/dashboard' : '/login';
  const authLabel = user ? 'Open App' : 'Sign In';

  return (
    <main className={`orbit-landing${motionPending ? ' motion-pending' : ''}`}>
      <section className="orbit-screen" id="screen">
        <video
          className="orbit-bg-video"
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          aria-hidden="true"
        >
          <source src={VIDEO_SRC} type="video/mp4" />
        </video>

        {/* Top Bar */}
        <header ref={headerRef} className={`orbit-header${menuOpen ? ' menu-open' : ''}`}>
          <Link className="orbit-brand" to="/" aria-label="Orbit home">
            <OrbitMark />
            <span className="orbit-brand-name">Orbit</span>
          </Link>

          <div className="orbit-header-actions" id="orbit-navigation">
            <nav className="orbit-nav" aria-label="Primary navigation">
              <Link
                ref={firstNavRef}
                className="orbit-nav-link is-active"
                to="/"
                onClick={() => setMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                className="orbit-nav-link"
                to={user ? '/board' : '/login'}
                onClick={() => setMenuOpen(false)}
              >
                Board
              </Link>
              <Link
                className="orbit-nav-link"
                to={user ? '/issues' : '/login'}
                onClick={() => setMenuOpen(false)}
              >
                Issues
              </Link>
              <button
                type="button"
                className="orbit-nav-link"
                onClick={() => {
                  setMenuOpen(false);
                  setDemoOpen(true);
                }}
              >
                Demo
              </button>
            </nav>

            <div className="orbit-time-panel" aria-label="Local time">
              <span className="orbit-time-label">Local time</span>
              <span className="orbit-time-value">{clockText}</span>
            </div>

            <Link
              className="orbit-signin-btn"
              to={primaryHref}
              onClick={() => setMenuOpen(false)}
            >
              {authLabel}
            </Link>
          </div>

          <button
            type="button"
            className="orbit-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="orbit-navigation"
            onClick={handleToggleMenu}
          >
            <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden="true">
              <line className="line-top" x1="1" y1="3.5" x2="17" y2="3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              <line className="line-bottom" x1="1" y1="10.5" x2="17" y2="10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        {/* Hero Composition */}
        <section className="orbit-hero">
          <div className="orbit-hero-content">
            <h1 className="orbit-hero-title">
              <span className="orbit-title-line line-one">
                <span className="orbit-line-reveal">Keep Every Sprint</span>
              </span>
              <span className="orbit-title-line line-two">
                <span className="orbit-line-reveal">In Clear Motion.</span>
              </span>
            </h1>

            <p className="orbit-hero-copy">
              Your work is scattered across endless threads and tools.
              <br />
              Orbit brings sprints, issues, and Gemini AI into one calm
              <br />
              workspace — so every release ships with clarity.
            </p>

            <Link className="orbit-primary-cta" to={primaryHref}>
              <span className="orbit-cta-label">{user ? 'Dashboard' : 'Get Started'}</span>
              <span className="orbit-arrow-box" aria-hidden="true">
                <ArrowRight size={14} strokeWidth={2.2} />
              </span>
            </Link>
          </div>

          {/* Bottom-Right Glass Demo Card */}
          <article
            className="orbit-demo-card"
            onAnimationEnd={handleDemoCardAnimationEnd}
          >
            <div className="orbit-demo-visual">
              <DemoCardArtwork />
              <button
                type="button"
                className="orbit-play-btn"
                aria-label="Open interactive demo"
                onClick={() => setDemoOpen(true)}
              >
                <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M4 2.5L13.5 8L4 13.5V2.5Z" />
                </svg>
              </button>
            </div>

            <button
              type="button"
              className="orbit-watch-btn"
              onClick={() => setDemoOpen(true)}
            >
              <span className="orbit-watch-dot" aria-hidden="true" />
              Watch Demo
            </button>
          </article>
        </section>
      </section>

      {/* Interactive Glass Demo Modal */}
      {demoOpen && (
        <div
          className="orbit-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="orbit-demo-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDemoOpen(false);
          }}
        >
          <div className="orbit-modal-panel">
            <div className="orbit-modal-head">
              <div>
                <p className="orbit-modal-eyebrow">Orbit Preview</p>
                <h2 className="orbit-modal-title" id="orbit-demo-title">
                  Launch a live demo workspace
                </h2>
              </div>
              <button
                type="button"
                className="orbit-modal-close"
                aria-label="Close demo preview"
                onClick={() => setDemoOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="orbit-mini-board" aria-hidden="true">
              {MINI_COLUMNS.map((col) => (
                <div className="orbit-mini-col" key={col.label}>
                  <div className="orbit-mini-col-label">
                    <span className="orbit-mini-dot" style={{ backgroundColor: col.dot }} />
                    {col.label}
                  </div>
                  {col.items.map((item) => (
                    <div className="orbit-mini-card" key={item}>
                      {item}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="orbit-demo-roles">
              {DEMO_ROLES.map(({ role, email, desc }) => (
                <button
                  key={role}
                  type="button"
                  className="orbit-role-btn"
                  disabled={!!demoLoading}
                  onClick={() => handleDemoLogin(role, email)}
                >
                  <span className="orbit-role-meta">
                    <span className="orbit-role-name">{role}</span>
                    <span className="orbit-role-desc">{desc}</span>
                  </span>
                  {demoLoading === role ? (
                    <Loader2 size={16} className="animate-spin" style={{ color: '#f97316' }} />
                  ) : (
                    <ArrowRight size={15} style={{ color: 'rgba(255,255,255,0.65)' }} />
                  )}
                </button>
              ))}
            </div>

            <div className="orbit-modal-foot">
              <span>
                Demo password: <code>orbit123</code>
              </span>
              <Link className="orbit-modal-link" to="/register" onClick={() => setDemoOpen(false)}>
                Create account instead
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default LandingPage;
