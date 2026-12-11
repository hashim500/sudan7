import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, Send } from 'lucide-react';
import { api } from '../services/api.ts';

interface ContactPageProps {
  siteName: string;
  onBack: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function ContactPage({
  siteName,
  onBack,
  onNotify,
}: ContactPageProps) {
  const [senderName, setSenderName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentDone, setSentDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !body.trim()) return;
    setSubmitting(true);
    try {
      await api.sendContactMessage({
        senderName: senderName.trim(),
        contactInfo: contactInfo.trim(),
        subject: subject.trim() || 'رسالة عامة من زائر',
        body: body.trim(),
      });
      setSentDone(true);
      setSenderName('');
      setContactInfo('');
      setSubject('');
      setBody('');
      onNotify('تم إرسال رسالتك بنجاح إلى إدارة المنصة!');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذر إرسال الرسالة.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-600 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى الرئيسية
      </button>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24] sm:p-8">
        <div className="mb-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#007A3D] dark:text-[#d4a843]">
            <Mail className="h-4 w-4" />
            <span>نظام المراسلة الداخلي</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            تواصل مع إدارة {siteName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            يسعدنا استقبال مقترحاتكم، ملاحظاتكم، أو ترشيحاتكم لمحتوى سوداني هادف
            ومفيد.
          </p>
        </div>

        {sentDone ? (
          <div className="space-y-4 rounded-xl border border-[#007A3D]/40 bg-[#007A3D]/10 p-6 text-center dark:border-[#1e7a52]/40 dark:bg-[#1e7a52]/10">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#007A3D] dark:text-[#1e7a52]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              وصلت رسالتك إلى الإدارة بنجاح
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              شكراً لتواصلك معنا، سيقوم فريق الإشراف بمراجعة رسالتك والرد عليك في
              أقرب وقت.
            </p>
            <button
              type="button"
              onClick={() => setSentDone(false)}
              className="rounded-lg bg-[#007A3D] px-6 py-2.5 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              إرسال رسالة أخرى
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="أدخل اسمك"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  البريد الإلكتروني أو رقم الهاتف
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="example@mail.com أو 0912345678"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                موضوع الرسالة
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="اقتراح محتوى / استفسار / ملاحظة"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                نص الرسالة *
              </label>
              <textarea
                required
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب رسالتك هنا بالتفصيل..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007A3D] py-3.5 text-sm font-extrabold text-white shadow-sm transition-opacity disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'جاري الإرسال...' : 'إرسال الرسالة للإدارة'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
