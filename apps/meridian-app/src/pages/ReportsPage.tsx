import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { AlertCircle, Download, Send, X } from 'lucide-react';
import { zScoreToPercentile, type SubmissionRecord } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiDownloadBlob, apiFetch } from '@/lib/api';
import { ArcGauge, Badge, Button, Card, Input } from '@/components/ui/primitives';
import { formatDateShort } from '@/lib/utils';
import { toast } from 'sonner';

export function ReportsPage() {
  const { user, login } = useApp();
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [appealTarget, setAppealTarget] = useState<SubmissionRecord | null>(null);
  const [questionRef, setQuestionRef] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!user) return;
    apiFetch<{ submissions: SubmissionRecord[] }>('/api/submissions/mine')
      .then((d) => setSubmissions(d.submissions || []))
      .catch(() => {});
  }, [user]);

  const released = submissions.filter((s) => s.released);
  const latest = released[0];
  const latestZ = Number(latest?.zScore ?? 0);

  const bellData = useMemo(() => {
    const pts = [];
    for (let z = -3; z <= 3.01; z += 0.2) {
      const y = Number(((1 / Math.sqrt(2 * Math.PI)) * Math.exp((-z * z) / 2)).toFixed(4));
      pts.push({ z: Number(z.toFixed(1)), density: y });
    }
    return pts;
  }, []);

  const submitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealTarget) return;
    try {
      await apiFetch('/api/regrades', {
        method: 'POST',
        body: JSON.stringify({
          paperId: appealTarget.paperId,
          submissionId: appealTarget.id,
          questionRef,
          reason,
        }),
      });
      toast.success('Appeal sent to the marking panel.');
      setAppealTarget(null);
      setQuestionRef('');
      setReason('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send appeal.');
    }
  };

  if (!user) {
    return (
      <Card className="p-10 text-center max-w-lg mx-auto my-8">
        <h1 className="font-display text-2xl font-semibold">Your Marks &amp; Z-Score Report</h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">Sign in to inspect your released paper breakdowns, island ranks, and printable PDF report.</p>
        <Button variant="dark" className="mt-5" onClick={login}>Sign in with Google</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Marks Analyze</span>
          <h1 className="mt-1 font-display text-3xl font-semibold">Results, Ranks &amp; Z-Score</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            apiDownloadBlob('/api/reports/pdf', 'Meridian_Marks_Report.pdf').catch((err) => toast.error(err.message))
          }
        >
          <Download className="h-3.5 w-3.5" /> Download PDF Report
        </Button>
      </div>

      {latest && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="p-5">
            <div className="text-xs text-[var(--ink-muted)]">Latest Total</div>
            <div className="mt-2 font-display text-3xl font-semibold tabular-nums">{latest.totalScore ?? latest.mcqScore}</div>
            <Badge tone="mint" className="mt-2">Est. Grade {latest.grade || '-'}</Badge>
          </Card>
          <Card className="p-5">
            <div className="text-xs text-[var(--ink-muted)]">Island Rank</div>
            <div className="mt-2 font-display text-3xl font-semibold tabular-nums">#{latest.islandRank ?? '-'}</div>
            <div className="mt-1 text-xs text-[var(--ink-muted)]">District #{latest.districtRank ?? '-'}</div>
          </Card>
          <Card className="p-5">
            <div className="text-xs text-[var(--ink-muted)]">Z-Score</div>
            <div className="mt-2 font-display text-3xl font-semibold tabular-nums">{latestZ.toFixed(2)}</div>
            <div className="mt-1 text-xs text-[var(--ink-muted)]">{zScoreToPercentile(latestZ)}th percentile</div>
          </Card>
          <Card className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-[var(--ink-muted)]">Center Rank</div>
              <div className="mt-2 font-display text-2xl font-semibold tabular-nums">#{latest.centerRank ?? '-'}</div>
            </div>
            <ArcGauge percent={Number(latest.percentage || 0)} label="Pct" />
          </Card>
        </div>
      )}

      {/* Z-Score Bell Curve */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold">Normal Distribution Curve (Z-Score)</h2>
            <p className="text-xs text-[var(--ink-muted)]">Your latest released standing plotted against the batch curve.</p>
          </div>
          {latest && <Badge tone="blue">Z = {latestZ.toFixed(2)}</Badge>}
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={bellData}>
              <defs>
                <linearGradient id="zGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="z" tick={{ fontSize: 11 }} />
              <YAxis hide />
              <Tooltip />
              <Area type="monotone" dataKey="density" stroke="#2563EB" strokeWidth={2} fill="url(#zGrad)" />
              {latest && <ReferenceLine x={Number(latestZ.toFixed(1))} stroke="#76FB91" strokeWidth={3} />}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Submissions Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">All Paper Submissions</h2>
          <span className="font-mono text-xs text-[var(--ink-muted)]">{submissions.length} total</span>
        </div>
        {submissions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--ink-muted)]">No paper submissions yet. Sit a paper to see marks here.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-muted)] font-mono uppercase text-[10px] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-5 py-3">Paper</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">MCQ</th>
                  <th className="px-4 py-3">Part II</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Island</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {submissions.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--surface-muted)]/40">
                    <td className="px-5 py-3.5 font-medium">{s.paperTitle || s.paperId}</td>
                    <td className="px-4 py-3.5"><Badge tone={s.released ? 'mint' : 'amber'}>{s.status}</Badge></td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">{s.released ? s.mcqScore ?? '-' : 'Hidden'}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">{s.released ? s.partTwoScore ?? '-' : 'Marking'}</td>
                    <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">{s.released ? `${s.totalScore ?? '-'} (${s.grade || '-'})` : '-'}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">{s.released && s.islandRank ? `#${s.islandRank}` : '-'}</td>
                    <td className="px-4 py-3.5 font-mono text-[var(--ink-muted)]">{formatDateShort(s.submittedAt)}</td>
                    <td className="px-4 py-3.5 text-right">
                      {s.released && (
                        <Button variant="ghost" size="sm" onClick={() => setAppealTarget(s)}>
                          <AlertCircle className="h-3.5 w-3.5" /> Appeal
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {appealTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setAppealTarget(null)} />
          <form onSubmit={submitAppeal} className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Mark-Correction Appeal</h3>
              <button type="button" onClick={() => setAppealTarget(null)}><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs text-[var(--ink-muted)]">{appealTarget.paperTitle || appealTarget.paperId}</p>
            <Input placeholder="Question number (e.g. Q3 b)" value={questionRef} onChange={(e) => setQuestionRef(e.target.value)} required />
            <textarea
              className="w-full min-h-[100px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm outline-none"
              placeholder="Explain briefly what needs a second look..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setAppealTarget(null)}>Cancel</Button>
              <Button type="submit" variant="dark" size="sm"><Send className="h-3.5 w-3.5" /> Send Appeal</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
