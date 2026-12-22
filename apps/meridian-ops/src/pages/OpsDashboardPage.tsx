import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpenCheck,
  CheckSquare,
  ClipboardCheck,
  Database,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useOps } from '@/context/OpsContext';
import { opsFetch } from '@/lib/opsClient';
import {
  NeedleHistogram,
  OpsBadge,
  OpsButton,
  OpsCard,
  SyneticaArcGauge,
  SyneticaTickBar,
  formatLkr,
} from '@/components/OpsPrimitives';
import { OpsLiveGeoMap } from '@/components/OpsLiveGeoMap';

const MONTHLY_FLOW = [
  { month: 'Jul', scripts: 140, revenue: 420 },
  { month: 'Aug', scripts: 220, revenue: 590 },
  { month: 'Sep', scripts: 310, revenue: 740 },
  { month: 'Oct', scripts: 290, revenue: 695 },
  { month: 'Nov', scripts: 410, revenue: 910 },
  { month: 'Dec', scripts: 485, revenue: 1120 },
];

const HISTOGRAM_SERIES = [22, 35, 58, 72, 64, 48, 86, 94, 70, 52, 63, 81, 44, 38, 69, 91, 76, 54, 42, 61, 79, 50, 33, 57];

export function OpsDashboardPage({ mode = 'overview' }: { mode?: 'overview' | 'analytics' }) {
  const { overview, refreshOverview, staff, hasMinRank, theme } = useOps();
  const [seeding, setSeeding] = useState(false);
  const kpis = overview?.kpis;

  const handleQuickSeed = async () => {
    setSeeding(true);
    try {
      await opsFetch('/api/ops/sandbox/seed', { method: 'POST' });
      toast.success('Pilot sandbox data loaded.');
      await refreshOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load sandbox data.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="ops-caption">{mode === 'analytics' ? 'Analytics & Trends' : 'Executive Overview'}</div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight mt-1">
            {mode === 'analytics' ? 'Island-Wide Performance & Revenue' : `Welcome back, ${staff?.displayName?.split(' ')[0] || 'Coordinator'}`}
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Monitor exam marking progress, student identity checks, bank slip clearances, and active exam hubs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <OpsButton variant="outline" size="sm" onClick={refreshOverview}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Metrics
          </OpsButton>
          <Link to="/exams">
            <OpsButton size="sm">
              <BookOpenCheck className="h-3.5 w-3.5" /> Exam Studio
            </OpsButton>
          </Link>
        </div>
      </div>

      {/* Hero Aurora Summary + KPI Ticks */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="xl:col-span-5"
        >
          <OpsCard className="synetica-aurora p-6 h-full flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <OpsBadge tone="mint">
                <Sparkles className="h-3 w-3" /> Live Operations Pulse
              </OpsBadge>
              <h2 className="text-xl font-bold tracking-tight">
                {kpis?.scriptsTotal ? `${kpis.scriptsMarked} of ${kpis.scriptsTotal} scripts marked` : 'Ready for your next exam cycle'}
              </h2>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                Double-marking prevention keeps every script locked to one panelist for 45 minutes.
              </p>
              {hasMinRank('SUPER_ADMIN') && (kpis?.activePapers || 0) === 0 && (
                <OpsButton size="sm" onClick={handleQuickSeed} disabled={seeding} className="mt-1">
                  <Database className="h-3.5 w-3.5" /> {seeding ? 'Loading Sample Data...' : 'Load Pilot Sandbox Data'}
                </OpsButton>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ink-muted)]">Marking Completion</span>
                <span className="font-mono font-bold tabular-nums">{kpis?.markedPct ?? 0}%</span>
              </div>
              <SyneticaTickBar percent={kpis?.markedPct ?? 0} />
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] p-3">
                  <div className="ops-caption">Students</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">{kpis?.totalStudents ?? 0}</div>
                </div>
                <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] p-3">
                  <div className="ops-caption">Papers</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">{kpis?.activePapers ?? 0}</div>
                </div>
                <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] p-3">
                  <div className="ops-caption">Gate Scans</div>
                  <div className="text-lg font-bold font-mono tabular-nums mt-0.5">{kpis?.scansCount ?? 0}</div>
                </div>
              </div>
            </div>
          </OpsCard>
        </motion.div>

        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <OpsCard className="p-5 flex flex-col justify-between gap-4 hover:border-[#76FB91]/60 transition">
            <div className="flex items-start justify-between">
              <div>
                <div className="ops-caption">Slip Clearances</div>
                <div className="text-2xl font-bold font-mono tabular-nums mt-1">{kpis?.slipsClearedPct ?? 0}%</div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">{kpis?.slipsPending ?? 0} pending review</div>
              </div>
              <SyneticaArcGauge percent={kpis?.slipsClearedPct ?? 0} />
            </div>
            <Link to="/finance" className="inline-flex items-center gap-1 text-xs font-semibold hover:underline">
              Review bank slips <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </OpsCard>

          <OpsCard className="p-5 flex flex-col justify-between gap-4 hover:border-[#76FB91]/60 transition">
            <div className="flex items-start justify-between">
              <div>
                <div className="ops-caption">Marker Payroll Accrued</div>
                <div className="text-2xl font-bold font-mono tabular-nums mt-1">{formatLkr(kpis?.pendingPayoutLkr ?? 0)}</div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">Paid to date: {formatLkr(kpis?.paidPayoutLkr ?? 0)}</div>
              </div>
              <div className="h-10 w-10 rounded-xl bg-[var(--surface-muted)] flex items-center justify-center">
                <Wallet className="h-5 w-5" />
              </div>
            </div>
            <Link to="/payroll" className="inline-flex items-center gap-1 text-xs font-semibold hover:underline">
              Open payroll ledger <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </OpsCard>

          <OpsCard className="p-5 flex flex-col justify-between gap-3 hover:border-[#76FB91]/60 transition">
            <div className="flex items-center justify-between">
              <div className="ops-caption">Identity Verifications</div>
              <ShieldCheck className="h-4 w-4 text-[var(--ink-muted)]" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums">{kpis?.pendingNic ?? 0}</div>
            <div className="text-xs text-[var(--ink-muted)]">Students awaiting NIC &amp; portrait approval</div>
            <Link to="/contacts" className="inline-flex items-center gap-1 text-xs font-semibold hover:underline">
              Inspect profiles <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </OpsCard>

          <OpsCard className="p-5 flex flex-col justify-between gap-3 hover:border-[#76FB91]/60 transition">
            <div className="flex items-center justify-between">
              <div className="ops-caption">Quick Actions</div>
              <ClipboardCheck className="h-4 w-4 text-[var(--ink-muted)]" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/marking">
                <OpsButton variant="outline" size="sm" className="w-full justify-start">
                  <ClipboardCheck className="h-3.5 w-3.5" /> Claim Script
                </OpsButton>
              </Link>
              <Link to="/scanner">
                <OpsButton variant="outline" size="sm" className="w-full justify-start">
                  <QrCode className="h-3.5 w-3.5" /> Gate Scan
                </OpsButton>
              </Link>
              <Link to="/finance">
                <OpsButton variant="outline" size="sm" className="w-full justify-start">
                  <CheckSquare className="h-3.5 w-3.5" /> Slips
                </OpsButton>
              </Link>
              <Link to="/contacts">
                <OpsButton variant="outline" size="sm" className="w-full justify-start">
                  <Users className="h-3.5 w-3.5" /> Roster
                </OpsButton>
              </Link>
            </div>
          </OpsCard>
        </div>
      </div>

      {/* Live World & Real Sri Lanka 25-District Map */}
      <OpsLiveGeoMap districtCounts={overview?.districtCounts || {}} />

      {/* Bottom Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <OpsCard className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="ops-caption">Monthly Trend</div>
              <h3 className="text-base font-semibold mt-0.5">Scripts Marked &amp; Collections (k LKR)</h3>
            </div>
            <OpsBadge tone="neutral">Illustrative baseline</OpsBadge>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_FLOW}>
                <defs>
                  <linearGradient id="opsMintGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#53F2C4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#53F2C4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: theme === 'dark' ? '#98a6c7' : '#666' }} />
                <YAxis tick={{ fontSize: 11, fill: theme === 'dark' ? '#98a6c7' : '#666' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#121626' : '#ffffff',
                    borderColor: theme === 'dark' ? '#282f45' : '#e5e7eb',
                    borderRadius: '12px',
                    color: theme === 'dark' ? '#f4f6ff' : '#000000',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#opsMintGrad)" />
                <Area type="monotone" dataKey="scripts" stroke="#D98A3C" strokeWidth={2} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </OpsCard>

        <OpsCard className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="ops-caption">Daily Distribution</div>
            <h3 className="text-base font-semibold mt-0.5">Submission &amp; Marking Cadence</h3>
          </div>
          <NeedleHistogram values={HISTOGRAM_SERIES} />
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] border-t border-[var(--border)] pt-3">
            <span>Recent Gate Scans</span>
            <span className="font-mono font-semibold text-[var(--ink)]">{overview?.recentScans?.length ?? 0} logged</span>
          </div>
        </OpsCard>
      </div>
    </div>
  );
}
