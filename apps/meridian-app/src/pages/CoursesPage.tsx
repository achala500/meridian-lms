import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { CURRICULA, MONTHS_SHORT, SUBJECTS, getSubjectById, type CurriculumId } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import { cn, formatLkr } from '@/lib/utils';
import { toast } from 'sonner';

export function CoursesPage() {
  const { courseId } = useParams();
  const [searchParams] = useSearchParams();
  const { bootstrap, enrollments, user, login, refreshProfile } = useApp();
  const [curriculum, setCurriculum] = useState<'ALL' | CurriculumId>('ALL');
  const [subjectFilter, setSubjectFilter] = useState(searchParams.get('subject') || 'ALL');
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [slipModalMonth, setSlipModalMonth] = useState<string | null>(null);
  const [slipBank, setSlipBank] = useState("People's Bank");
  const [slipRef, setSlipRef] = useState('');
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return bootstrap.courses.filter((c) => {
      if (curriculum !== 'ALL' && c.curriculum !== curriculum) return false;
      if (subjectFilter !== 'ALL' && c.subjectId !== subjectFilter) return false;
      return true;
    });
  }, [bootstrap.courses, curriculum, subjectFilter]);

  const activeCourse = courseId ? bootstrap.courses.find((c) => c.id === courseId) : null;

  const submitBankSlip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !slipModalMonth) return;
    if (!user) {
      await login();
      return;
    }
    try {
      setSubmitting(true);
      let slipFileId: string | undefined;
      if (slipFile) {
        const fd = new FormData();
        fd.append('file', slipFile);
        fd.append('purpose', 'bank_slip');
        const up = await apiFetch<{ file: { fileId: string } }>('/api/me/upload', { method: 'POST', body: fd });
        slipFileId = up.file.fileId;
      }
      await apiFetch('/api/payments/slip', {
        method: 'POST',
        body: JSON.stringify({
          courseId: activeCourse.id,
          courseTitle: activeCourse.title,
          monthKey: slipModalMonth,
          amountLkr: activeCourse.monthlyFeeLkr,
          bankName: slipBank,
          reference: slipRef,
          slipFileId,
        }),
      });
      toast.success('Bank slip uploaded. Finance will review and unlock within 24 hours.');
      setSlipModalMonth(null);
      setSlipFile(null);
      setSlipRef('');
      refreshProfile();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (courseId && activeCourse) {
    return (
      <div className="space-y-6">
        <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Courses
        </Link>

        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge tone={activeCourse.isFree ? 'mint' : 'blue'}>{activeCourse.classType}</Badge>
                <Badge tone="neutral">{activeCourse.deliveryMode}</Badge>
                <Badge tone="neutral">{activeCourse.batchYear} Batch</Badge>
              </div>
              <h1 className="font-display text-3xl font-semibold">{activeCourse.title}</h1>
              <p className="mt-2 max-w-2xl text-sm text-[var(--ink-muted)]">{activeCourse.summary}</p>
              <div className="mt-3 text-xs font-medium">Lead: {activeCourse.teacherName}</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-bold tabular-nums">
                {activeCourse.isFree ? 'Free' : formatLkr(activeCourse.monthlyFeeLkr)}
              </div>
              {!activeCourse.isFree && activeCourse.bundleFeeLkr > 0 && (
                <div className="text-xs text-emerald-600 dark:text-[#53F2C4] mt-0.5">
                  Bundle rate: {formatLkr(activeCourse.bundleFeeLkr)}/mo
                </div>
              )}
            </div>
          </div>

          {/* Jan-Dec Monthly Unlock Strip (eWings-style) */}
          <div className="mt-8 pt-6 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-semibold">Monthly Access ({selectedYear})</h2>
              <div className="flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Paid</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-amber-500" /> Pending</span>
                <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Unpaid</span>
                <Select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="h-8 w-24 text-xs">
                  {['2026', '2027', '2028'].map((y) => <option key={y} value={y}>{y}</option>)}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {MONTHS_SHORT.map((m, idx) => {
                const monthKey = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
                const enr = enrollments.find((e) => e.courseId === activeCourse.id && e.monthKey === monthKey);
                const status = activeCourse.isFree ? 'FREE' : enr?.status || 'UNPAID';
                return (
                  <button
                    key={monthKey}
                    type="button"
                    onClick={() => {
                      if (status === 'UNPAID') setSlipModalMonth(monthKey);
                    }}
                    className={cn(
                      'rounded-xl border p-3 text-left transition',
                      status === 'PAID' || status === 'FREE'
                        ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-500/10'
                        : status === 'PENDING'
                        ? 'border-amber-300 bg-amber-50 dark:bg-amber-500/10'
                        : 'border-[var(--border)] bg-[var(--surface-muted)]/60 hover:border-black dark:hover:border-[#53F2C4]'
                    )}
                  >
                    <div className="text-sm font-semibold">{m}</div>
                    <div className="mt-1 font-mono text-[10px] uppercase">{status}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <Card className="p-4 bg-[var(--surface-muted)]/50 shadow-none">
              <Video className="h-4 w-4 text-[#2563EB]" />
              <div className="mt-2 text-sm font-semibold">Live Classes &amp; Recordings</div>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">Zoom links unlock for paid months and checked-in hall students.</p>
            </Card>
            <Card className="p-4 bg-[var(--surface-muted)]/50 shadow-none">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              <div className="mt-2 text-sm font-semibold">Tute Packs &amp; Past Papers</div>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">Delivered via Speed Post, courier, or pickup at your hall.</p>
            </Card>
            <Link to="/papers">
              <Card className="p-4 h-full bg-[var(--surface-muted)]/50 shadow-none hover:border-slate-400">
                <CheckCircle2 className="h-4 w-4 text-amber-600" />
                <div className="mt-2 text-sm font-semibold">Weekly Paper Class</div>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">Go to Papers to sit your active MCQ &amp; Part II script.</p>
              </Card>
            </Link>
          </div>
        </Card>

        {slipModalMonth && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSlipModalMonth(null)} />
            <form onSubmit={submitBankSlip} className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold">Unlock {slipModalMonth}</h3>
                  <p className="text-xs text-[var(--ink-muted)]">Amount: {formatLkr(activeCourse.monthlyFeeLkr)}</p>
                </div>
                <button type="button" onClick={() => setSlipModalMonth(null)} className="h-8 w-8 rounded-full border border-[var(--border)] flex items-center justify-center">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="rounded-xl bg-[var(--surface-muted)] p-3 text-xs space-y-1">
                <div className="font-semibold">Bank Deposit Reference</div>
                <div className="text-[var(--ink-muted)]">Write your Student ID on the slip before uploading.</div>
              </div>
              <div>
                <label className="text-xs font-medium">Bank</label>
                <Select value={slipBank} onChange={(e) => setSlipBank(e.target.value)} className="mt-1">
                  <option>People's Bank</option>
                  <option>Bank of Ceylon</option>
                  <option>Commercial Bank</option>
                  <option>Sampath Bank</option>
                  <option>HNB</option>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Reference / Receipt Number</label>
                <Input value={slipRef} onChange={(e) => setSlipRef(e.target.value)} placeholder="MRD-27-PHY-XXXX" className="mt-1" required />
              </div>
              <div>
                <label className="text-xs font-medium">Slip Photo or PDF</label>
                <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] p-4 text-xs text-[var(--ink-muted)] hover:border-black">
                  <UploadCloud className="h-4 w-4" />
                  <span>{slipFile ? slipFile.name : 'Choose bank slip (JPG/PNG/PDF)'}</span>
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={(e) => setSlipFile(e.target.files?.[0] || null)} />
                </label>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <Button variant="outline" size="sm" onClick={() => setSlipModalMonth(null)}>Cancel</Button>
                <Button type="submit" variant="dark" size="sm" disabled={submitting}>
                  {submitting ? 'Uploading...' : 'Submit Bank Slip'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Course Catalog</span>
          <h1 className="mt-1 font-display text-3xl font-semibold">Courses &amp; Monthly Classes</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={curriculum} onChange={(e) => setCurriculum(e.target.value as 'ALL' | CurriculumId)} className="w-36 h-9 text-xs">
            <option value="ALL">All Curricula</option>
            {CURRICULA.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
          </Select>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="w-44 h-9 text-xs">
            <option value="ALL">All Subjects</option>
            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <BookOpen className="h-7 w-7 mx-auto text-[var(--ink-muted)]" />
          <h2 className="mt-3 text-base font-semibold">No courses published yet</h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-md mx-auto">
            Your academy staff can publish courses (or run Seed Pilot Sandbox) inside Meridian Ops and they will show up here immediately.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((crs) => {
            const sub = getSubjectById(crs.subjectId);
            return (
              <Link key={crs.id} to={`/courses/${crs.id}`}>
                <Card className="p-6 h-full flex flex-col justify-between hover:border-[#2563EB] dark:hover:border-[#53F2C4] transition">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge tone={crs.isFree ? 'mint' : 'blue'}>{crs.classType}</Badge>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">{crs.batchYear}</span>
                    </div>
                    <h2 className="mt-3 font-display text-lg font-semibold leading-snug">{crs.title}</h2>
                    <div className="mt-1 text-xs text-[var(--ink-muted)]">{sub?.name || crs.subjectId} · {crs.teacherName}</div>
                    <p className="mt-3 text-xs text-[var(--ink-muted)] line-clamp-2">{crs.summary}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold">{crs.isFree ? 'Free' : `${formatLkr(crs.monthlyFeeLkr)} / mo`}</span>
                    <span className="font-medium text-[#2563EB] dark:text-[#53F2C4]">Open &rarr;</span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
