import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api.ts';
import type { GuestbookEntry } from '../types.ts';
import { formatDateArabic } from '../utils/youtube.ts';

interface GuestbookSectionProps {
  isAdmin?: boolean;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onCountChange?: (count: number) => void;
}

function getRemainingLabel(expiresAtIso: string): string {
  const diffMs = Date.parse(expiresAtIso) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'قيد الحذف التلقائي';
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (daysLeft <= 1) return 'يتبقى أقل من يوم';
  if (daysLeft === 2) return 'يتبقى يومان';
  return `يتبقى ${daysLeft} أيام`;
}

export function GuestbookSection({
  isAdmin = false,
  onNotify,
  onCountChange,
}: GuestbookSectionProps) {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [visitorName, setVisitorName] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .listGuestbook()
      .then((list) => {
        if (!active) return;
        setEntries(list);
        onCountChange?.(list.length);
      })
      .catch(() => {
        if (active) {
          setEntries([]);
          onCountChange?.(0);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = visitorName.trim();
    const cleanComment = comment.trim();

    if (!cleanName) {
      onNotify('يرجى كتابة اسمك أولاً', 'error');
      return;
    }
    if (cleanComment.length < 2) {
      onNotify('يرجى كتابة رأيك أو تعليقك حول المنصة', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.addGuestbookEntry({
        visitorName: cleanName,
        comment: cleanComment,
      });
      setEntries((prev) => {
        const next = [created, ...prev];
        onCountChange?.(next.length);
        return next;
      });
      setComment('');
      onNotify('شكراً لك! تم حفظ رأيك في سجل الزوار لمدة أسبوع.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذر حفظ تعليقك حالياً.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await api.deleteGuestbookEntry(id);
      setEntries((prev) => {
        const next = prev.filter((item) => item.id !== id);
        onCountChange?.(next.length);
        return next;
      });
      onNotify('تم حذف التعليق من سجل الزوار');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'تعذر حذف التعليق.',
        'error'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      id="guestbook-section"
      aria-labelledby="guestbook-heading"
      className="mx-auto mt-12 max-w-7xl px-4 sm:px-6"
    >
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800/90 dark:bg-[#131a24]">
        {/* ترويسة سجل الزوار بأيقونة واضحة */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-gradient-to-l from-[#007A3D]/10 via-transparent to-[#d4a843]/10 px-5 py-4 dark:border-slate-800 sm:px-7">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#007A3D] text-white shadow-md dark:bg-[#d4a843] dark:text-[#0b0f14]">
              <BookOpen className="h-6 w-6" />
            </div>
            <div className="space-y-0.5">
              <h2
                id="guestbook-heading"
                className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl"
              >
                <span>سجل الزوار</span>
                {entries.length > 0 && (
                  <span className="rounded-md bg-[#007A3D]/15 px-2 py-0.5 text-xs font-extrabold tabular-nums text-[#007A3D] dark:bg-[#d4a843]/15 dark:text-[#d4a843]">
                    {entries.length}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                شاركنا رأيك ومقترحاتك حول المنصة في سجل الزوار العام
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900 dark:border-[#d4a843]/30 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>يُحفظ كل تعليق لمدة أسبوع واحد ثم يُحذف تلقائياً</span>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
          {/* نموذج كتابة رأي الزائر */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0b0f14]/80 sm:p-5"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-100">
              <MessageSquarePlus className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
              <span>اكتب رأيك في المنصة</span>
            </div>

            <div>
              <label
                htmlFor="guestbook-name"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                اسم الزائر *
              </label>
              <input
                id="guestbook-name"
                type="text"
                maxLength={80}
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="مثال: محمد أحمد"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[#007A3D] focus:outline-none dark:border-slate-700 dark:bg-[#131a24] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#d4a843]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <label htmlFor="guestbook-comment">رأيك أو تعليقك *</label>
                <span className="tabular-nums text-[11px] font-medium text-slate-400">
                  {comment.length}/1000
                </span>
              </div>
              <textarea
                id="guestbook-comment"
                rows={4}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="اكتب انطباعك عن المنصة أو اقتراحاتك..."
                className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[#007A3D] focus:outline-none dark:border-slate-700 dark:bg-[#131a24] dark:text-white dark:placeholder-slate-500 dark:focus:border-[#d4a843]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#007A3D] px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-[#006332] disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14] dark:hover:bg-[#c59a36]"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'جاري النشر...' : 'نشر في سجل الزوار'}
            </button>
          </form>

          {/* قائمة تعليقات الزوار النشطة خلال آخر 7 أيام */}
          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-[#0b0f14]/80"
                  />
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="flex h-full min-h-[210px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center dark:border-slate-800 dark:bg-[#0b0f14]/50">
                <Sparkles className="mb-2.5 h-9 w-9 text-[#007A3D] dark:text-[#d4a843]" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  سجل الزوار بانتظار أول مشاركة لهذا الأسبوع
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  اكتب رأيك في المنصة ليظهر هنا للجميع لمدة 7 أيام ثم يُحذف
                  تلقائياً.
                </p>
              </div>
            ) : (
              <div className="max-h-[340px] space-y-3 overflow-y-auto pl-1">
                {entries.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-[#007A3D]/40 dark:border-slate-800 dark:bg-[#0b0f14]/80 dark:hover:border-[#d4a843]/40"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#007A3D]/15 text-xs font-extrabold text-[#007A3D] dark:bg-[#d4a843]/15 dark:text-[#d4a843]">
                          {item.visitorName.trim().charAt(0) || 'ز'}
                        </span>
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                            {item.visitorName}
                          </h3>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDateArabic(item.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Clock className="h-3 w-3 text-[#007A3D] dark:text-[#d4a843]" />
                          {getRemainingLabel(item.expiresAt)}
                        </span>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleAdminDelete(item.id)}
                            disabled={deletingId === item.id}
                            aria-label="حذف التعليق"
                            title="حذف التعليق"
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {item.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
