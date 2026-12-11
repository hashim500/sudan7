import React, { useState } from 'react';
import { Check, Copy, Lock, Mail, Send } from 'lucide-react';
import { api, AuthActionError } from '../services/api.ts';
import type { AdminProfile } from '../types.ts';

interface AdminLoginPageProps {
  onSuccess: (admin: AdminProfile) => void;
  onCancel: () => void;
}

export function AdminLoginPage({ onSuccess, onCancel }: AdminLoginPageProps) {
  const [authTab, setAuthTab] = useState<'google' | 'password'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setErrorCode('');
    setInfo('');
    setLoading(true);
    try {
      const admin = await api.signInWithGoogle();
      onSuccess(admin);
    } catch (err) {
      if (err instanceof AuthActionError) {
        setError(err.message);
        setErrorCode(err.code);
      } else {
        setError('تعذر إتمام تسجيل الدخول بحساب Google. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  };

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

  const handleCopyHostname = () => {
    const host = window.location.hostname;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(host).catch(() => {});
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2500);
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
            متصلة بقاعدة البيانات السحابية لحفظ جميع الفيديوهات والصور والإعدادات
            بشكل دائم
          </p>
        </div>

        {/* تبديل طريقة الدخول */}
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold dark:border-slate-800 dark:bg-[#0b0f14]">
          <button
            type="button"
            onClick={() => {
              setAuthTab('google');
              setError('');
              setErrorCode('');
              setInfo('');
            }}
            className={`rounded-lg py-2 transition-colors ${
              authTab === 'google'
                ? 'bg-[#007A3D] text-white shadow-sm dark:bg-[#d4a843] dark:text-[#0b0f14]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            حساب Google (موصى به)
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('password');
              setError('');
              setErrorCode('');
              setInfo('');
            }}
            className={`rounded-lg py-2 transition-colors ${
              authTab === 'password'
                ? 'bg-[#007A3D] text-white shadow-sm dark:bg-[#d4a843] dark:text-[#0b0f14]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            البريد وكلمة المرور
          </button>
        </div>

        {info && (
          <div className="mb-4 rounded-xl border border-[#007A3D]/40 bg-[#007A3D]/10 p-3 text-xs font-medium text-[#007A3D] dark:border-[#d4a843]/40 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
            {info}
          </div>
        )}

        {error && (
          <div className="mb-4 space-y-2.5 rounded-xl border border-[#C8102E]/40 bg-[#C8102E]/15 p-3 text-xs font-medium leading-relaxed text-red-700 dark:text-red-300">
            <p>{error}</p>
            {errorCode === 'auth/unauthorized-domain' && (
              <div className="space-y-2 rounded-lg bg-white/80 p-2.5 text-[11px] text-slate-800 dark:bg-[#0b0f14]/80 dark:text-slate-200">
                <p className="font-bold">
                  أضف هذا النطاق في Firebase Console ← Authentication ← Settings
                  ← Authorized domains:
                </p>
                <div className="flex items-center justify-between gap-2 rounded border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] dark:border-slate-700 dark:bg-[#131a24]">
                  <span dir="ltr" className="select-all truncate">
                    {window.location.hostname}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyHostname}
                    className="inline-flex shrink-0 items-center gap-1 rounded bg-[#007A3D] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                  >
                    {copiedHost ? (
                      <>
                        <Check className="h-3 w-3" />
                        تم النسخ
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        نسخ
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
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

        {authTab === 'google' ? (
          <div className="space-y-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#007A3D] px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.26-.95 2.33-2.02 3.04v2.52h3.27c1.91-1.76 3.01-4.35 3.01-7.44 0-.37-.03-.74-.1-1.1h-.25z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 22c2.73 0 5.02-.9 6.69-2.44l-3.27-2.52c-.9.61-2.06.97-3.42.97-2.63 0-4.86-1.78-5.65-4.17H3.14v2.6C4.81 19.74 8.23 22 12.17 22z"
                />
                <path
                  fill="currentColor"
                  d="M6.52 13.84a5.97 5.97 0 0 1 0-3.68v-2.6H3.14a9.99 9.99 0 0 0 0 8.88l3.38-2.6z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 5.99c1.48 0 2.81.51 3.86 1.51l2.89-2.89C17.18 2.99 14.9 2 12.17 2 8.23 2 4.81 4.26 3.14 7.56l3.38 2.6c.79-2.39 3.02-4.17 5.65-4.17z"
                />
              </svg>
              <span>
                {loading ? 'جاري التحقق...' : 'الدخول السريع بحساب Google'}
              </span>
            </button>
            <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              مخصص لبريد مدير المنصة المعتمد أو المشرفين المضافين من داخل لوحة
              التحكم.
            </p>
          </div>
        ) : (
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
        )}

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
