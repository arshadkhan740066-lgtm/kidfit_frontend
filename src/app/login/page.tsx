'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  LogIn,
  Mail,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { DEMO_MODE_ENV } from '@/lib/demo/config';

export default function LoginPage() {
  const { login, loginAsDemo } = useAuth();
  const [mode, setMode] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleEnterDemo = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await loginAsDemo();
    } catch (err: any) {
      setError(err?.message || 'Unable to start demo mode.');
      setDemoLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'phone') {
      setError('Phone OTP login is not enabled yet. Please switch to Email Login.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-[#FAF6F0]">
      {/* Full-Height Left Burgundy Hero Panel (zero text-over-face overlap) */}
      <div className="relative lg:col-span-6 xl:col-span-7 bg-gradient-to-br from-[#6F0F2F] via-[#5A0A24] to-[#42061A] text-white overflow-hidden min-h-[380px] lg:min-h-screen flex flex-col justify-between">
        {/* Soft portrait anchored to bottom-right so it never sits behind text */}
        <div className="pointer-events-none hidden md:block absolute right-0 bottom-0 w-[52%] xl:w-[54%] h-[92%]">
          <img
            src="/images/kidfit-login-hero.jpg"
            alt="KidFit apparel showcase"
            className="w-full h-full object-cover object-[center_20%]"
            style={{
              maskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 18%, rgba(0,0,0,1) 42%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 18%, rgba(0,0,0,1) 100%)',
              maskComposite: 'intersect',
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 18%, rgba(0,0,0,1) 42%), linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 18%, rgba(0,0,0,1) 100%)',
              WebkitMaskComposite: 'source-in',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#42061A]/65 via-transparent to-[#5A0A24]/30" />
        </div>

        {/* Subtle Gold Divider Accent */}
        <div className="pointer-events-none hidden lg:block absolute right-0 inset-y-0 w-[2px] bg-gradient-to-b from-transparent via-[#E6C37A]/80 to-transparent z-10" />

        {/* Content cleanly constrained to left side */}
        <div className="relative z-10 p-8 sm:p-10 lg:p-12 xl:p-14 flex flex-col h-full justify-between md:max-w-[56%] xl:max-w-[54%]">
          <div>
            <div className="inline-flex items-center gap-3 mb-8 lg:mb-10">
              <div className="w-10 h-10 rounded-2xl bg-white text-burgundy font-heading font-extrabold text-sm flex items-center justify-center shadow-md ring-1 ring-[#C9A45C]/50">
                KF
              </div>
              <div className="leading-none">
                <p className="font-heading font-extrabold text-xl tracking-tight text-white">
                  KidFit
                </p>
                <p className="text-[9px] tracking-[0.22em] uppercase text-white/80 mt-1">
                  Business Suite
                </p>
              </div>
            </div>

            <div>
              <h1 className="text-3xl xl:text-[40px] font-extrabold text-white leading-[1.12] tracking-tight">
                Little Legend Looks,
                <br />
                <span className="text-[#F2D59B]">Smart Operations.</span>
              </h1>
              <div className="w-36 h-[2px] rounded-full bg-gradient-to-r from-[#F0D194] via-[#C9A45C] to-transparent mt-3.5 mb-4" />
              <p className="text-white/85 text-sm leading-relaxed">
                Manage customers, suppliers, size-colour SKU variants, purchase
                receiving, stock movements, orders, invoices, returns and
                finance in one unified workspace.
              </p>

              <div className="mt-7 space-y-3">
                <FeatureRow icon={BarChart3} label="Real-Time Insights" />
                <FeatureRow icon={ShieldCheck} label="Complete Business Control" />
                <FeatureRow icon={Rocket} label="Grow Your Business" />
              </div>
            </div>
          </div>

          <div className="pt-6">
            <p className="text-xs italic font-medium text-[#F2D59B]/95 tracking-wide">
              Building a smarter business together…
            </p>
          </div>
        </div>
      </div>

      {/* Full-Height Right Off-White Sign-In Panel */}
      <div className="relative lg:col-span-6 xl:col-span-5 bg-gradient-to-br from-[#FFFEFC] via-[#FAF6F0] to-[#F1EAE0] flex flex-col justify-between px-6 py-5 sm:px-10 lg:py-6 overflow-y-auto">
        {/* Top Motto */}
        <div className="flex justify-end">
          <div className="text-right">
            <p className="text-[11px] font-semibold italic text-forest/80">
              Smart Business. Brighter Future.
            </p>
            <div className="h-[1.5px] w-24 ml-auto mt-0.5 bg-gradient-to-r from-transparent to-[#C9A45C]" />
          </div>
        </div>

        {/* Centered Form */}
        <div className="w-full max-w-[390px] mx-auto my-3">
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#EAE2D7] shadow-[0_14px_40px_rgba(18,61,53,0.07)]">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-burgundy text-white font-heading font-extrabold text-xs flex items-center justify-center shadow-sm">
                KF
              </div>
              {DEMO_MODE_ENV && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft border border-[#C9A45C]/50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
                  <Sparkles className="w-3 h-3 text-[#C9A45C]" /> Demo Mode
                </span>
              )}
            </div>

            <h2 className="text-[26px] font-extrabold text-forest tracking-tight leading-tight">
              Welcome back
            </h2>
            <p className="text-xs sm:text-sm text-charcoal-muted mt-0.5">
              Sign in to your KidFit business dashboard.
            </p>

            {/* Email / Phone Segmented Toggle */}
            <div className="mt-5 grid grid-cols-2 bg-[#F4EFE8] rounded-full p-1 border border-[#EAE2D7]/80">
              <button
                type="button"
                onClick={() => {
                  setMode('email');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 py-2 rounded-full text-xs font-semibold transition ${
                  mode === 'email'
                    ? 'bg-burgundy text-white shadow-sm'
                    : 'text-charcoal-muted hover:text-forest'
                }`}
              >
                <Mail className="w-3.5 h-3.5" /> Email Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('phone');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 py-2 rounded-full text-xs font-semibold transition ${
                  mode === 'phone'
                    ? 'bg-burgundy text-white shadow-sm'
                    : 'text-charcoal-muted hover:text-forest'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Phone Login
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-blush-50 border border-blush-200 px-3.5 py-2.5 text-xs text-burgundy">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-burgundy" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'email' ? (
                <div>
                  <label className="block text-forest text-xs font-bold mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#DFD6C9] bg-[#FCFBF8] focus:bg-white focus:border-forest focus:ring-4 focus:ring-forest/10 pl-10 pr-4 text-sm text-charcoal outline-none transition"
                      placeholder="you@company.com"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-forest text-xs font-bold mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 rounded-xl border border-[#DFD6C9] bg-[#FCFBF8] focus:bg-white focus:border-forest focus:ring-4 focus:ring-forest/10 pl-10 pr-4 text-sm text-charcoal outline-none transition"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-forest text-xs font-bold mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 rounded-xl border border-[#DFD6C9] bg-[#FCFBF8] focus:bg-white focus:border-forest focus:ring-4 focus:ring-forest/10 pl-10 pr-11 text-sm text-charcoal outline-none transition"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-charcoal-muted hover:text-forest transition"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || demoLoading}
                className="w-full h-11 mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7B1234] to-[#630C29] hover:from-[#6A0F2C] hover:to-[#4F0920] text-white text-sm font-semibold shadow-[0_8px_20px_rgba(123,18,52,0.28)] active:scale-[0.99] transition disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            {/* Interactive Client Demo Entry */}
            <div className="mt-4">
              <div className="flex items-center gap-3 my-3">
                <div className="h-px flex-1 bg-[#EFE8DE]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">
                  or preview instantly
                </span>
                <div className="h-px flex-1 bg-[#EFE8DE]" />
              </div>
              <button
                type="button"
                onClick={handleEnterDemo}
                disabled={demoLoading || submitting}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-full border border-forest/25 bg-forest-50/70 hover:bg-forest hover:text-white text-forest text-xs font-bold transition disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {demoLoading ? 'Launching Demo...' : 'Explore Interactive Demo'}
              </button>
            </div>

            {/* Trust Badges */}
            <div className="mt-5 pt-4 border-t border-[#EFE8DE] flex flex-wrap items-center justify-between gap-2 text-[10px] font-medium text-charcoal-muted">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-forest" /> Secure &amp; Encrypted
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#C9A45C]" /> Trusted
              </span>
              <span className="inline-flex items-center gap-1">
                <Headphones className="w-3.5 h-3.5 text-burgundy" /> 24/7 Support
              </span>
            </div>
          </div>

          <p className="text-[11px] text-charcoal-muted/80 mt-4 text-center">
            {DEMO_MODE_ENV
              ? 'Client preview uses fictional sample data stored only in your browser.'
              : 'Use your assigned account credentials or launch the interactive demo.'}
          </p>
        </div>

        {/* Footer */}
        <p className="text-[11px] text-charcoal-muted/70 text-center">
          © {new Date().getFullYear()} KidFit Business Suite. All rights reserved.
        </p>
      </div>
    </div>
  );
}

function FeatureRow({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-full border border-[#E6C37A]/80 bg-[#5A0A24]/45 backdrop-blur-xs flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-[#F2D59B]" />
      </div>
      <span className="text-sm font-medium text-white/95 drop-shadow-sm">{label}</span>
    </div>
  );
}
