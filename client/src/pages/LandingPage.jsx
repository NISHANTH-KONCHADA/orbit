import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OrbitLogo from '../components/ui/OrbitLogo';
import './LandingPage.css';

const VIDEO_SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260808_064556_051587f1-74a1-4336-8c05-4dde3594ed05.mp4';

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
  return `${day}, ${time}`;
}

const LandingPage = () => {
  const { user } = useAuth();

  const [motionPending, setMotionPending] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [clockText, setClockText] = useState(() => formatClock(new Date()));

  const headerRef = useRef(null);
  const firstNavRef = useRef(null);
  const fallbackTimerRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setClockText(formatClock(new Date())), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!motionPending) return;
    fallbackTimerRef.current = setTimeout(() => setMotionPending(false), 3500);
    return () => clearTimeout(fallbackTimerRef.current);
  }, [motionPending]);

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

  const handleToggleMenu = () => {
    setMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        requestAnimationFrame(() => firstNavRef.current?.focus());
      }
      return next;
    });
  };

  const handleEntranceEnd = () => {
    clearTimeout(fallbackTimerRef.current);
    setMotionPending(false);
  };

  const primaryHref = user ? '/dashboard' : '/login';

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

        {/* Top header */}
        <header ref={headerRef} className={`orbit-header${menuOpen ? ' menu-open' : ''}`}>
          <Link className="orbit-brand" to="/" aria-label="Orbit home">
            <OrbitLogo size={26} />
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
                to={user ? '/dashboard' : '/login'}
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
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
              {user ? 'Open app' : 'Sign in'}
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

        {/* Minimal hero stack */}
        <section className="orbit-hero">
          <div className="orbit-hero-content">
            <h1 className="orbit-hero-title">
              <span className="orbit-title-line line-one">
                <span className="orbit-line-reveal">Keep every sprint</span>
              </span>
              <span className="orbit-title-line line-two">
                <span className="orbit-line-reveal">in clear motion.</span>
              </span>
            </h1>

            <p className="orbit-hero-copy">
              Sprints, issues, and real-time board updates in one calm
              <br />
              workspace — powered by Cloudflare D1 and Gemini AI so
              <br />
              every release stays focused from backlog to done.
            </p>

            <div className="orbit-hero-actions" onAnimationEnd={handleEntranceEnd}>
              <Link className="orbit-primary-cta" to={primaryHref}>
                <span>{user ? 'Open workspace' : 'Get started'}</span>
                <span className="orbit-arrow-box" aria-hidden="true">
                  <ArrowRight size={14} strokeWidth={2.2} />
                </span>
              </Link>

              {!user && (
                <Link className="orbit-secondary-link" to="/register">
                  Create account
                </Link>
              )}
            </div>
          </div>
        </section>
      </section>
    </main>
  );
};

export default LandingPage;
