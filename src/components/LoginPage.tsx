import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, MessageCircle, Phone, ShieldCheck, FileText, Wrench, ClipboardList } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { AppPermissions } from './AppPermissions';
import { BUSINESS_INFO } from '../data/instrumentsData';
import { ErpApp } from './erp/ErpApp';
import { setErpSession, type ErpUser } from './erp/erpApi';
import { ERP_SESSION_EXPIRED } from '../utils/erpSession';
import { getApiBaseUrl } from '../utils/apiBase';

const SESSION_KEY = 'criticare.user';

// Read any saved session so a page refresh keeps the user inside the ERP.
function readSession(): ErpUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as ErpUser;
    if (!saved || typeof saved.id !== 'string' || !saved.id || typeof saved.pushToken !== 'string' || !saved.pushToken) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

// Client login page. The form validates input and authenticates against the separate backend
// API (Express + MongoDB) at `${VITE_API_URL}/api/login`. On success the session is kept in
// localStorage; the "Forgot password?" / "need help" notice points clients to our team for
// anything the portal can't do yet.

const EASE = [0.2, 0.8, 0.25, 1] as const;

// Backend base URL — set VITE_API_URL in .env. Empty value falls back to same-origin "/api".
const API_URL = getApiBaseUrl();

const PERKS = [
  { icon: ClipboardList, title: 'Track your quotations', text: 'See every RFQ and its status in one place.' },
  { icon: Wrench, title: 'Service & AMC history', text: 'Calibration visits, AMC / CMC renewals and service reports.' },
  { icon: FileText, title: 'Documents on demand', text: 'Brochures, invoices and installation certificates.' },
];

interface LoginPageProps {
  onBackToHome: () => void;
  onRequestAccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBackToHome }) => {
  const still = useReducedMotion();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [welcomeName, setWelcomeName] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<ErpUser | null>(() => readSession());

  useEffect(() => {
    const expired = (event: Event) => {
      const token = (event as CustomEvent<{ token?: string }>).detail?.token;
      // A delayed response from an old login must not clear a newer session.
      if (!authUser?.pushToken || token !== authUser.pushToken) return;
      try {
        const stored = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
        if (stored?.pushToken === token) localStorage.removeItem(SESSION_KEY);
      } catch { /* Storage may be unavailable. In-memory logout still works. */ }
      setErpSession(undefined);
      setAuthUser(null); setWelcomeName(null); setPassword(''); setErrors({});
      setEmail(authUser.email || '');
      setApiError('Your session has expired. Please log in again to load your records and notifications.');
    };
    window.addEventListener(ERP_SESSION_EXPIRED, expired);
    return () => window.removeEventListener(ERP_SESSION_EXPIRED, expired);
  }, [authUser?.pushToken, authUser?.email]);

  const handleLogout = () => {
    setErpSession(undefined);
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    setAuthUser(null);
    setWelcomeName(null);
    setEmail('');
    setPassword('');
  };

  const fadeUp = (delay: number) => ({
    initial: still ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError('');
    const next: typeof errors = {};
    if (!email.trim()) next.email = 'Please enter your User ID or email address';
    if (!password) next.password = 'Please enter your password';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.ok) {
        // Keep a lightweight session; never store the password.
        try {
          localStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
        } catch {
          /* storage may be unavailable (private mode) — login still succeeds */
        }
        setWelcomeName(data.user?.name || data.user?.email || 'there');
        setPassword('');
        setAuthUser(data.user as ErpUser); // enter the ERP
      } else {
        setApiError(data?.error || 'Invalid email or password');
      }
    } catch {
      setApiError('Could not reach the server. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputBase =
    'w-full rounded-full lg:rounded-2xl border bg-white/65 lg:bg-slate-50 py-3 pl-11 pr-4 text-base lg:text-sm text-slate-900 outline-none shadow-sm transition-all placeholder:text-slate-400 focus:bg-white focus:shadow-md focus:ring-4';

  // Once logged in, replace the whole page with the ERP admin app.
  if (authUser) {
    return <><AppPermissions /><ErpApp user={authUser} onLogout={handleLogout} /></>;
  }

  return (
    <section data-lenis-prevent className="mobile-login fixed inset-0 z-[100] isolate overflow-y-auto overscroll-contain bg-[linear-gradient(155deg,#f3f1e7_0%,#f5f3ec_30%,#eeedf9_70%,#e1def7_100%)] lg:relative lg:inset-auto lg:z-auto lg:flex lg:min-h-screen lg:items-center lg:overflow-hidden lg:bg-none lg:bg-[#050b18] lg:pb-16 lg:pt-36">
      <AppPermissions />
      {/* Same drifting smoke as the policy hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden lg:block">
        <div className="privacy-smoke privacy-smoke-a" />
        <div className="privacy-smoke privacy-smoke-b" />
        <div className="privacy-smoke privacy-smoke-c" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/40 to-transparent" />
        <div className="privacy-hero-grain absolute inset-0" />
      </div>

      <div className="login-layout mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] lg:grid lg:min-h-0 lg:max-w-6xl lg:items-center lg:gap-16 lg:px-8 lg:py-0 lg:grid-cols-[1.05fr_1fr]">
        <header className="login-mobile-hero lg:hidden">
          <div className="login-mobile-nav">
            <motion.div
              initial={still ? false : { opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <span className="login-logo-badge"><BrandLogo variant="light" eager className="h-10 w-auto max-w-[165px]" /></span>
            </motion.div>
          </div>
          <div className="login-mobile-welcome">
            <motion.h1
              initial={still ? false : { opacity: 0, x: -28 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}
            >
              Welcome<br />
              <span>back.</span>
            </motion.h1>
            <motion.p
              initial={still ? false : { opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.45 }}
            >Your workspace, all in one place.</motion.p>
          </div>
          <div aria-hidden="true" className="login-hero-orbit" />
          <svg className="login-wave" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 87 C70 80 82 15 155 24 S273 83 331 44 S385 12 400 0 V100 H0Z" fill="#6cabb8" />
            <path d="M0 100 C65 88 85 30 155 35 S270 94 333 57 S382 27 400 16 V100 H0Z" fill="#d9e8e8" />
            <path d="M0 100 C65 99 87 43 157 46 S273 105 337 70 S383 40 400 29 V100 H0Z" fill="#faf9f6" />
          </svg>
        </header>
        {/* ── Left: welcome + what the portal will offer ── */}
        <div className="hidden text-white lg:block">
          <motion.nav {...fadeUp(0.05)} aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-sm">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onBackToHome();
              }}
              className="font-medium text-white transition-colors hover:text-cyan-300"
            >
              Home
            </a>
            <span className="text-white/50">/</span>
            <span aria-current="page" className="text-white/60">
              Login
            </span>
          </motion.nav>

          <motion.span
            {...fadeUp(0.1)}
            className="relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300 shadow-[0_0_20px_-4px_rgba(34,211,238,0.5)]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Client Portal
          </motion.span>

          <motion.h1
            {...fadeUp(0.18)}
            className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            Welcome back to
            <br />
            <span className="bg-gradient-to-r from-amber-400 via-red-400 to-red-500 bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(239,68,68,0.25)]">
              Criti Care
            </span>
          </motion.h1>

          <motion.p {...fadeUp(0.26)} className="mt-4 max-w-md text-base leading-relaxed text-slate-300">
            One login for hospitals and clinicians to manage everything they buy and service with us.
          </motion.p>

          <motion.span
            {...fadeUp(0.3)}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Trusted across Chhattisgarh &amp; Central India
          </motion.span>

          <ul className="mt-8 space-y-3">
            {PERKS.map(({ icon: Icon, title, text }, i) => (
              <motion.li
                key={title}
                {...fadeUp(0.36 + i * 0.08)}
                whileHover={still ? undefined : { y: -3 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm transition-colors hover:border-cyan-400/30 hover:bg-white/[0.07]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-sky-500/10 text-cyan-300 ring-1 ring-cyan-400/20">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">{title}</span>
                  <span className="block text-sm text-slate-400">{text}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>

        {/* ── Right: login card ── */}
        <motion.div
          initial={still ? false : { opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
          className="login-form-panel relative w-full"
        >
          {/* ambient glow behind the card */}
          <div aria-hidden className="pointer-events-none absolute -inset-6 -z-10 hidden rounded-[3rem] bg-gradient-to-br from-cyan-500/20 via-transparent to-amber-500/20 blur-2xl lg:block" />

          {/* gradient ring */}
          <div className="login-card-ring rounded-[2rem] bg-white/80 p-px shadow-[0_20px_50px_-30px_rgba(81,65,135,0.25)] lg:rounded-[2rem] lg:bg-gradient-to-br lg:from-cyan-400/40 lg:via-white/10 lg:to-amber-400/40 lg:shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
            <div className="login-card-inner rounded-[calc(2rem-1px)] bg-white/40 p-4 lg:bg-white lg:p-5 lg:rounded-[calc(2rem-1px)] lg:p-9">
              <div className="login-mobile-form-title lg:hidden">
                <span className="login-form-kicker"><ShieldCheck className="h-3.5 w-3.5" /> YOUR WORKSPACE</span>
                <h2>Sign in to continue</h2>
                <p>Everything you need. Beautifully connected.</p>
              </div>
              <span className="hidden h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg shadow-cyan-500/30 lg:flex">
                <Lock className="h-5 w-5" />
              </span>
              <h2 className="hidden lg:mt-4 lg:block lg:text-2xl lg:font-bold lg:tracking-tight lg:text-slate-900" style={{ fontFamily: 'Inter, sans-serif' }}>
                Log in
              </h2>
              <p className="hidden lg:mt-1 lg:block lg:text-sm lg:text-slate-500">Use your employee User ID or registered email address.</p>

          <form onSubmit={handleSubmit} noValidate className="space-y-5 lg:mt-7 lg:space-y-5">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                User ID / Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@hospital.com"
                  aria-invalid={!!errors.email}
                  className={`${inputBase} ${
                    errors.email ? 'border-red-400 focus:ring-red-100' : 'border-white/80 focus:border-violet-400 focus:ring-violet-100 lg:border-slate-200 lg:focus:border-cyan-500 lg:focus:ring-cyan-100'
                  }`}
                />
              </div>
              {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setSubmitted(true)}
                  className="cursor-pointer text-xs font-medium text-rose-500 hover:text-rose-600 lg:text-cyan-700 lg:hover:text-cyan-600"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-invalid={!!errors.password}
                  className={`${inputBase} pr-11 ${
                    errors.password ? 'border-red-400 focus:ring-red-100' : 'border-white/80 focus:border-violet-400 focus:ring-violet-100 lg:border-slate-200 lg:focus:border-cyan-500 lg:focus:ring-cyan-100'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password}</p>}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-violet-500 lg:accent-cyan-600" />
              Keep me signed in
            </label>

            {apiError && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-600">
                {apiError}
              </p>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={still || loading ? undefined : { scale: 1.015 }}
              whileTap={still || loading ? undefined : { scale: 0.98 }}
              className="login-submit group relative w-full cursor-pointer overflow-hidden rounded-full bg-[#a17af2] py-3.5 text-sm font-semibold text-white shadow-sm shadow-violet-400/15 lg:rounded-2xl lg:bg-gradient-to-r lg:from-amber-400 lg:via-amber-500 lg:to-orange-500 lg:font-bold lg:text-slate-950 lg:shadow-lg lg:shadow-amber-500/30 transition-shadow hover:bg-[#9269e4] lg:hover:shadow-xl lg:hover:shadow-amber-500/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative inline-flex items-center justify-center gap-2">{loading ? 'Logging in…' : 'Log in'}</span>
            </motion.button>
          </form>

          {/* Success: authenticated against MongoDB */}
          {welcomeName && (
            <motion.div
              role="status"
              initial={still ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-700"
            >
              <p className="font-semibold text-slate-900">Welcome back, {welcomeName}.</p>
              <p className="mt-1">You&rsquo;re signed in. The client portal dashboard is being rolled out shortly.</p>
            </motion.div>
          )}

          {/* Password help: self-service reset isn't live yet, so point clients to our team */}
          {submitted && !welcomeName && (
            <motion.div
              role="status"
              initial={still ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="mt-5 rounded-2xl border border-cyan-200 bg-cyan-50 p-4 text-sm text-slate-700"
            >
              <p className="font-semibold text-slate-900">Need help signing in?</p>
              <p className="mt-1">
                Self-service password reset isn&rsquo;t live yet. To reset your password or for quotations, order status or
                service requests, reach our team directly:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={BUSINESS_INFO.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-400"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp us
                </a>
                <a
                  href={`tel:+91${BUSINESS_INFO.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Phone className="h-3.5 w-3.5" /> {BUSINESS_INFO.displayPhone}
                </a>
              </div>
            </motion.div>
          )}


            </div>
          </div>
        </motion.div>
        <div className="login-mobile-footer mt-auto pt-5 text-center lg:hidden">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400"><Lock className="h-3 w-3" /> Your workspace. Securely connected.</p>
          <div className="mt-3 flex items-center justify-center gap-4">
            <a href={`tel:+91${BUSINESS_INFO.phone}`} className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-slate-600"><Phone className="h-3.5 w-3.5" /> Contact support</a>
          </div>
        </div>
      </div>
    </section>
  );
};
