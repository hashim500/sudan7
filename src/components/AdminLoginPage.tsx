import React, { useState } from 'react';
import { Lock, Mail, Send } from 'lucide-react';
import { api, AuthActionError } from '../services/api.ts';
import type { AdminProfile } from '../types.ts';

interface AdminLoginPageProps {
  onSuccess: (admin: AdminProfile) => void;
  onCancel: () => void;
}

export function AdminLoginPage({ onSuccess, onCancel }: AdminLoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setErrorCode('');
    setInfo('');
    setLoading(true);
    try {
      const admin = await api.signInWithEmail(email, password);
      onSuccess(admin);
    } catch (err) {
      if (err instanceof AuthActionError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError('بيانات الدخول غير صحيحة. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('أدخل بريدك الإلكتروني أولاً لإرسال رابط استعادة كلمة المرور.');
      return;
    }
    setLoading(true);
    try {
      await api.sendPasswordReset(email);
      setInfo('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذر إرسال رابط استعادة كلمة المرور.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await api.resendVerificationEmail();
      setInfo(
        'تم إرسال رابط تأكيد البريد الإلكتروني. افتح بريدك وأكّد الحساب ثم اضغط دخول مرة أخرى.'
      );
      setErrorCode('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر إرسال رابط التأكيد حالياً.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-[#131a24]">
        <div className="mb-6 text-center">
          <img
            src="/assets/aistudio/______________________________681f4770.png"
            alt="شعار منصة سودان تيوب"
            draggable={false}
            className="mx-auto mb-3 h-20 w-auto select-none object-contain dark:drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"
          />
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            بوابة الإدارة والمشرفين
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            منطقة مخصصة للمشرفين المعتمدين لإدارة المحتوى والإعدادات
          </p>
        </div>

        {info && (
          <div className="mb-4 rounded-xl border border-[#007A3D]/40 bg-[#007A3D]/10 p-3 text-xs font-medium text-[#007A3D] dark:border-[#d4a843]/40 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
            {info}
          </div>
        )}

        {error && (
          <div className="mb-4 space-y-2.5 rounded-xl border border-[#C8102E]/40 bg-[#C8102E]/15 p-3 text-xs font-medium leading-relaxed text-red-700 dark:text-red-300">
            <p>{error}</p>
            {errorCode === 'auth/email-not-verified' && (
              <button
                type="button"
                disabled={loading}
                onClick={handleResendVerification}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#007A3D] px-3 py-1.5 text-[11px] font-bold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
              >
                <Send className="h-3 w-3" />
                إرسال رابط تأكيد البريد الإلكتروني
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleEmailSignIn} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                dir="ltr"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pr-10 pl-4 text-left text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                كلمة المرور
              </label>
              <button
                type="button"
                onClick={handleResetPassword}
                className="text-[11px] font-bold text-[#007A3D] hover:underline dark:text-[#d4a843]"
              >
                نسيت كلمة المرور؟
              </button>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white shadow-sm transition-opacity disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14]"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'جاري التحقق...' : 'دخول لوحة التحكم'}
          </button>
        </form>

        <button
          type="button"
          onClick={onCancel}
          className="mt-4 w-full py-2 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          العودة إلى واجهة المنصة
        </button>
      </div>
    </div>
  );
}
