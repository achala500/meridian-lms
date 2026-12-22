import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  FileText,
  IdCard,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { getRewardTier, t, type SubmissionRecord } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { ArcGauge, Badge, Button, Card, TickProgressBar } from '@/components/ui/primitives';
import { formatDateShort } from '@/lib/utils';

export function DashboardPage() {
  const { user, profile, enrollments, bootstrap, locale, login } = useApp();
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ submissions: SubmissionRecord[] }>('/api/submissions/mine')
      .then((d) => setSubmissions(d.submissions || []))
      .catch(() => {});
  }, [user]);

  const verificationSteps = [
    Boolean(profile?.phone),
    Boolean(user?.email),
    Boolean(profile?.photoFileId || user?.photoURL),
    Boolean(profile?.nic),
    Boolean(profile?.districtId),
  ];
  const completedSteps = verificationSteps.filter(Boolean).length;
  const verPct = Math.round((completedSteps / 5) * 100);
  const released = submissions.filter((s) => s.released);
  const latest = released[0];
  const tier = getRewardTier(profile?.rewardPoints || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
            Student Home · Batch {profile?.batchYear || '2027'}
          </span>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            {user ? `Good to see you, ${(profile?.displayName || user.displayName || 'student').split(' ')[0]}` : 'Welcome to Meridian Academy'}
          </h1>
        </div>
        {!user ? (
          <Button variant="dark" onClick={login}>{t(locale, 'nav_sign_in')}</Button>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/papers"><Button variant="primary" size="sm"><FileText className="h-3.5 w-3.5" /> Start Paper</Button></Link>
            <Link to="/id-card"><Button variant="outline" size="sm"><IdCard className="h-3.5 w-3.5" /> Student ID</Button></Link>
          </div>
        )}
      </div>

      {/* Verification Banner */}
      {user && completedSteps < 5 && (
        <Card className="p-4 sm:p-5 border-amber-300/70 bg-amber-50/70 dark:bg-amber-500/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <div className="text-sm font-semibold">Finish your Verification Center ({completedSteps}/5)</div>
              <p className="text-xs text-[var(--ink-muted)]">Add your mobile, NIC, and district to unlock physical exam halls and your signed QR pass.</p>
            </div>
          </div>
          <Link to="/id-card">
            <Button variant="dark" size="sm">Complete Setup <ArrowRight className="h-3.5 w-3.5" /></Button>
          </Link>
        </Card>
      )}

      {/* Synetica-style Top KPI Trio */}
      <div className="grid gap-4 md:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-muted)]">Verification Center</span>
              <Badge tone={verPct === 100 ? 'mint' : 'amber'}>{completedSteps}/5</Badge>
            </div>
            <div className="mt-3 font-display text-3xl font-semibold tabular-nums">{verPct}%</div>
            <div className="mt-3">
              <TickProgressBar percent={verPct} totalTicks={28} />
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-muted)]">Latest Released Score</span>
              <BarChart3 className="h-4 w-4 text-[#2563EB] dark:text-[#53F2C4]" />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div>
                <div className="font-display text-3xl font-semibold tabular-nums">
                  {latest ? `${latest.totalScore ?? latest.mcqScore ?? 0}` : '--'}
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  {latest ? `Grade ${latest.grade || '-'} · Z ${latest.zScore ?? '-'}` : 'No released marks yet'}
                </div>
              </div>
              <ArcGauge percent={latest ? Number(latest.percentage || latest.mcqScore || 0) : 0} label="Score" />
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-muted)]">Rewards &amp; Tier</span>
              <Award className="h-4 w-4 text-[#D97706]" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-semibold tabular-nums">{profile?.rewardPoints || 0}</span>
              <span className="text-xs font-medium text-[var(--ink-muted)]">pts · {tier.tier}</span>
            </div>
            <div className="mt-3">
              <TickProgressBar percent={tier.progressPercent} totalTicks={28} />
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Main Split: Launch Cards + Agenda */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Link to="/papers">
              <Card className="synetica-aurora p-6 h-full hover:border-slate-400 transition">
                <Badge tone="mint">Exam Hall</Badge>
                <h2 className="mt-3 font-display text-xl font-semibold">Live Course Papers</h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">Download your NIC-stamped paper, answer Part I MCQs, and upload your Part II PDF.</p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold">Open Papers <ArrowRight className="h-3.5 w-3.5" /></div>
              </Card>
            </Link>
            <Link to="/public-papers">
              <Card className="p-6 h-full hover:border-slate-400 transition">
                <Badge tone="blue">Free for Everyone</Badge>
                <h2 className="mt-3 font-display text-xl font-semibold">Public Practice Papers</h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">Sit open MCQ papers, get instant scores, and compare against the Top 50 island list.</p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold">Browse Free <ArrowRight className="h-3.5 w-3.5" /></div>
              </Card>
            </Link>
          </div>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">Quick Links</h3>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">{enrollments.filter((e) => e.status === 'PAID').length} paid months</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              {[
                { to: '/courses', icon: BookOpen, label: 'My Courses' },
                { to: '/reports', icon: BarChart3, label: 'Marks & Z-Score' },
                { to: '/tutes', icon: Truck, label: 'Tute Tracking' },
                { to: '/invoices', icon: FileText, label: 'Receipts' },
              ].map(({ to, icon: Icon, label }) => (
                <Link key={to} to={to} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 hover:bg-[var(--surface-muted)] flex flex-col gap-2 transition">
                  <Icon className="h-4 w-4 text-[var(--ink)]" />
                  <span className="text-xs font-medium">{label}</span>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <Card className="lg:col-span-4 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <CalendarDays className="h-4 w-4" /> Coming Up
            </div>
            <Link to="/schedule" className="text-xs text-[#2563EB] dark:text-[#53F2C4] hover:underline">Full Calendar</Link>
          </div>
          <div className="space-y-3 flex-1">
            {bootstrap.events.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] py-6 text-center">No scheduled sessions published yet. Check back soon.</p>
            ) : (
              bootstrap.events.slice(0, 5).map((ev) => (
                <div key={ev.id} className="rounded-xl border border-[var(--border)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={ev.category === 'PAPER' ? 'amber' : 'blue'}>{ev.category}</Badge>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">{formatDateShort(ev.startsAt)}</span>
                  </div>
                  <div className="mt-1.5 text-xs font-semibold">{ev.title}</div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
