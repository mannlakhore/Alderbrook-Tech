'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { KeyRound, Lock, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useCampus } from '@/lib/campus-store';
import { DEMO_ACCOUNTS } from '@/lib/campus-seed';
import type { DepartmentName, UserRole } from '@/lib/campus-types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const DEPARTMENTS: DepartmentName[] = [
  'Computer Science',
  'Robotics & Mechatronics',
  'Electrical Engineering',
  'Civil & Systems',
  'Campus Operations',
];

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const { signIn, registerAccount } = useCampus();
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [department, setDepartment] = useState<DepartmentName>('Computer Science');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (!res.ok) {
          setError(res.error ?? 'Authentication failed.');
          return;
        }
        onSuccess();
      } else {
        const res = await registerAccount({ name, email, password, role, department });
        if (!res.ok) {
          setError(res.error ?? 'Registration failed.');
          return;
        }
        onSuccess();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (demoEmail: string, demoPassword: string) => {
    setError(null);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setSubmitting(true);
    try {
      const res = await signIn(demoEmail, demoPassword);
      if (res.ok) {
        onSuccess();
      } else {
        setError(res.error ?? 'Unable to sign in with demo account.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="px-6 pt-6 pb-4 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="auth-modal-title"
                  className="text-xl font-semibold tracking-tight text-slate-900"
                >
                  {mode === 'signin' ? 'Campus Portal Sign In' : 'Create Campus Account'}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {mode === 'signin'
                    ? 'Verified access for students, faculty, and department staff.'
                    : 'Register with your institutional details to enter the portal.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  New Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Ananya Verma"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Campus Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@alderbrook.edu"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                  </div>
                </div>

                {mode === 'register' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-role"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Role
                      </label>
                      <select
                        id="auth-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      >
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                        <option value="staff">Staff</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="auth-dept"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Department
                      </label>
                      <select
                        id="auth-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value as DepartmentName)}
                        className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {error && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {mode === 'signin' ? (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      {submitting ? 'Verifying...' : 'Sign In to Workspace'}
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      {submitting ? 'Creating Account...' : 'Create Account'}
                    </>
                  )}
                </button>
              </form>

              {mode === 'signin' && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-3">
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Quick Role Access (Pre-registered Accounts)</span>
                  </div>
                  <div className="space-y-2">
                    {DEMO_ACCOUNTS.map((acct) => (
                      <button
                        key={acct.email}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDemoSignIn(acct.email, acct.password)}
                        className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-emerald-600/50 hover:bg-emerald-50/40 transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {acct.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {acct.label} · {acct.department}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                          Sign in
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
