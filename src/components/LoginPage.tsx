import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, MessageCircle, Phone, ShieldCheck, FileText, Wrench, ClipboardList } from 'lucide-react';
import { BUSINESS_INFO } from '../data/instrumentsData';
import { ErpApp } from './erp/ErpApp';
import type { ErpUser } from './erp/erpApi';

const SESSION_KEY = 'criticare.user';

// Read any saved session so a page refresh keeps the user inside the ERP.
function readSession(): ErpUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as ErpUser) : null;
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
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

const PERKS = [
  { icon: ClipboardList, title: 'Track your quotations', text: 'See every RFQ and its status in one place.' },
  { icon: Wrench, title: 'Service & AMC history', text: 'Calibration visits, AMC / CMC renewals and service reports.' },
  { icon: FileText, title: 'Documents on demand', text: 'Brochures, invoices and installation certificates.' },
];

interface LoginPageProps {
  onBackToHome: () => void;
  onRequestAccess: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBackToHome, onRequestAccess }) => {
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

  const handleLogout = () => {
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Please enter a valid email address';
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
    'w-full rounded-2xl border bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none shadow-sm transition-all placeholder:text-slate-400 focus:bg-white focus:shadow-md focus:ring-4';

  // Once logged in, replace the whole page with the ERP admin app.
  if (authUser) {
    return <ErpApp user={authUser} onLogout={handleLogout} />;
  }

  return (
    <section className="relative isolate flex min-h-screen items-center overflow-hidden bg-[#050b18] pb-16 pt-32 sm:pt-36">
      {/* Same drifting smoke as the policy hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="privacy-smoke privacy-smoke-a" />
        <div className="privacy-smoke privacy-smoke-b" />
        <div className="privacy-smoke privacy-smoke-c" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050b18] via-[#050b18]/40 to-transparent" />
        <div className="privacy-hero-grain absolute inset-0" />
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        {/* ── Left: welcome + what the portal will offer ── */}
        <div className="text-white">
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
          className="relative"
        >
          {/* ambient glow behind the card */}
          <div aria-hidden className="pointer-events-none absolute -inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-cyan-500/20 via-transparent to-amber-500/20 blur-2xl" />

          {/* gradient ring */}
          <div className="rounded-[2rem] bg-gradient-to-br from-cyan-400/40 via-white/10 to-amber-400/40 p-px shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
            <div className="rounded-[calc(2rem-1px)] bg-white p-7 sm:p-9">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg shadow-cyan-500/30">
                <Lock className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Inter, sans-serif' }}>
                Log in
              </h2>
              <p className="mt-1 text-sm text-slate-500">Use the email address registered with Criti Care.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@hospital.com"
                  aria-invalid={!!errors.email}
                  className={`${inputBase} ${
                    errors.email ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-cyan-500 focus:ring-cyan-100'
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
                  className="cursor-pointer text-xs font-medium text-cyan-700 hover:text-cyan-600"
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
                    errors.password ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:border-cyan-500 focus:ring-cyan-100'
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
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-cyan-600" />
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
              className="group relative w-full cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/30 transition-shadow hover:shadow-xl hover:shadow-amber-500/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative">{loading ? 'Logging in…' : 'Log in'}</span>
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

              <p className="mt-6 text-center text-sm text-slate-500">
                Don&rsquo;t have an account?{' '}
                <button type="button" onClick={onRequestAccess} className="cursor-pointer font-semibold text-cyan-700 hover:text-cyan-600">
                  Request access
                </button>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
