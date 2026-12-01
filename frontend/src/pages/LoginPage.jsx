import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

const PORTALS = [
  { key: 'CITIZEN', label: 'Citizen Login' },
  { key: 'OFFICER', label: 'Department Officer' },
  { key: 'ADMIN', label: 'Administrator' },
];

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialPortal = ['CITIZEN', 'OFFICER', 'ADMIN'].includes(searchParams.get('portal')?.toUpperCase())
    ? searchParams.get('portal').toUpperCase()
    : 'CITIZEN';

  const [portal, setPortal] = useState(initialPortal);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const { login, isAuthenticated, user, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate, getDashboardPath]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
        rememberMe,
        expectedRole: portal,
      });
      navigate(getDashboardPath(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e) {
    e.preventDefault();
    setForgotMsg('');
    try {
      const res = await authApi.forgotPassword({ email: forgotEmail.trim() });
      setForgotMsg(res.data.message);
    } catch (err) {
      setForgotMsg(err.response?.data?.message || 'Please enter a valid email address.');
    }
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      <PublicNavbar />

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-5">
          <div className="portal-card p-6 sm:p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1E3A8A] flex items-center justify-center mx-auto mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-[#1F2937]">Sign In to Portal</h1>
              <p className="text-sm text-gray-500 mt-1">Select your account type to continue</p>
            </div>

            {/* Separate Login Access Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFF6FF] rounded-lg mb-6 border border-blue-100">
              {PORTALS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setPortal(p.key);
                    setError('');
                  }}
                  className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors ${
                    portal === p.key
                      ? 'bg-[#1E3A8A] text-white shadow-sm'
                      : 'text-[#1E3A8A] hover:bg-white/70'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-3 text-gray-500 hover:text-[#1E3A8A]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-gray-300 text-[#1E3A8A] focus:ring-[#1E3A8A]"
                  />
                  <span className="text-gray-600">Remember Me</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setForgotEmail(email);
                    setForgotMsg('');
                  }}
                  className="text-[#1E3A8A] font-medium hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting ? 'Signing In...' : `Login as ${PORTALS.find((p) => p.key === portal)?.label}`}
              </button>
            </form>

            {portal === 'CITIZEN' && (
              <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center text-sm text-gray-600">
                New to the portal?{' '}
                <Link to="/register" className="text-[#1E3A8A] font-semibold hover:underline">
                  Create New Account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/30 flex items-center justify-center p-4">
          <div className="portal-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold">Forgot Password</h2>
              <button type="button" onClick={() => setForgotOpen(false)} className="p-1 text-gray-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Enter your registered email address for account recovery guidance.
            </p>
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter registered email"
                className="input-field"
              />
              {forgotMsg && (
                <div className="p-3 rounded-lg bg-[#EFF6FF] border border-blue-200 text-xs text-[#1E3A8A]">
                  {forgotMsg}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setForgotOpen(false)} className="btn-outline text-sm">
                  Close
                </button>
                <button type="submit" className="btn-primary text-sm">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
