import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileUp,
  Lock,
  Plus,
  RefreshCw,
  Scale,
  Unlock,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import type { PaperRecord, SubmissionRecord, RegradeTicketRecord, MarkerPayoutEntry } from '@meridian/shared';
import { opsDownload, opsFetch } from '@/lib/opsClient';
import { useOps } from '@/context/OpsContext';
import { HoldToConfirmButton, OpsBadge, OpsButton, OpsCard, formatLkr } from '@/components/OpsPrimitives';

export function ExamsMarkingPage({ tab }: { tab: 'exams' | 'marking' | 'regrades' | 'payroll' }) {
  const { catalog, hasMinRank } = useOps();
  const [papers, setPapers] = useState<PaperRecord[]>([]);
  const [queue, setQueue] = useState<SubmissionRecord[]>([]);
  const [regrades, setRegrades] = useState<RegradeTicketRecord[]>([]);
  const [payroll, setPayroll] = useState<{ entries: MarkerPayoutEntry[]; totals: { pendingQaLkr: number; approvedLkr: number; paidLkr: number } }>({
    entries: [],
    totals: { pendingQaLkr: 0, approvedLkr: 0, paidLkr: 0 },
  });
  const [selectedPaperId, setSelectedPaperId] = useState('');
  const [activeClaim, setActiveClaim] = useState<{ submission: SubmissionRecord; paper: { id: string; title: string; rubric: Array<{ id: string; label: string; maxMarks: number; criteria: string }>; markerRateLkr: number } | null } | null>(null);
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({});
  const [markerFeedback, setMarkerFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  // Paper Studio form
  const [formTitle, setFormTitle] = useState('');
  const [formSubject, setFormSubject] = useState('physics');
  const [formMode, setFormMode] = useState<'NORMAL' | 'SPLIT' | 'ALT_SESSION' | 'COMBINED_SPLIT'>('NORMAL');
  const [formBatch, setFormBatch] = useState('2027');
  const [formDuration, setFormDuration] = useState(180);
  const [formRate, setFormRate] = useState(150);
  const [formKeyJson, setFormKeyJson] = useState('{"1":2,"2":0,"3":4,"4":1,"5":3}');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, qRes, rRes, payRes] = await Promise.all([
        opsFetch<{ papers: PaperRecord[] }>('/api/ops/papers'),
        opsFetch<{ queue: SubmissionRecord[] }>(`/api/ops/marking/queue${selectedPaperId ? `?paperId=${selectedPaperId}` : ''}`),
        opsFetch<{ tickets: RegradeTicketRecord[] }>('/api/ops/regrades'),
        opsFetch<{ entries: MarkerPayoutEntry[]; totals: { pendingQaLkr: number; approvedLkr: number; paidLkr: number } }>('/api/ops/payroll'),
      ]);
      setPapers(pRes.papers || []);
      setQueue(qRes.queue || []);
      setRegrades(rRes.tickets || []);
      setPayroll(payRes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not refresh exam data.');
    } finally {
      setLoading(false);
    }
  }, [selectedPaperId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreatePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      toast.error('Please enter a paper title.');
      return;
    }
    try {
      let answerKeys: Record<string, number> | undefined;
      if (formKeyJson.trim()) {
        answerKeys = JSON.parse(formKeyJson);
      }
      await opsFetch('/api/ops/papers', {
        method: 'POST',
        body: JSON.stringify({
          title: formTitle.trim(),
          subjectId: formSubject,
          mode: formMode,
          batchYear: formBatch,
          durationMinutes: Number(formDuration),
          markerRateLkr: Number(formRate),
          status: 'LIVE',
          answerKeys,
        }),
      });
      toast.success('Exam paper saved with protected answer key.');
      setFormTitle('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create paper.');
    }
  };

  const handleUploadMasterPdf = async (paperId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    try {
      await opsFetch(`/api/ops/papers/${paperId}/pdf`, { method: 'POST', body: fd });
      toast.success('Master PDF uploaded.');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'PDF upload failed.');
    }
  };

  const handleReleasePaper = async (paperId: string) => {
    try {
      const res = await opsFetch<{ releasedCount: number }>(`/api/ops/papers/${paperId}/release`, {
        method: 'POST',
        headers: { 'X-Confirm-Hold': 'true' },
      });
      toast.success(`Marks and island rankings released for ${res.releasedCount} students.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not release marks.');
    }
  };

  const handleClaimNext = async () => {
    try {
      const res = await opsFetch<{
        submission: SubmissionRecord;
        paper: { id: string; title: string; rubric: Array<{ id: string; label: string; maxMarks: number; criteria: string }>; markerRateLkr: number } | null;
      }>('/api/ops/marking/claim-next', {
        method: 'POST',
        body: JSON.stringify({ paperId: selectedPaperId || undefined }),
      });
      setActiveClaim({ submission: res.submission, paper: res.paper });
      const initScores: Record<string, number> = {};
      (res.paper?.rubric || []).forEach((r) => {
        initScores[r.id] = 0;
      });
      setRubricScores(initScores);
      setMarkerFeedback('');
      toast.success(`Locked ${res.submission.blindCode} for 45 minutes.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No unclaimed scripts available.');
    }
  };

  const handleSubmitGrade = async () => {
    if (!activeClaim) return;
    const total = Object.values(rubricScores).reduce((a, b) => a + Number(b || 0), 0);
    try {
      const res = await opsFetch<{ rateLkr: number }>(`/api/ops/marking/${activeClaim.submission.id}/grade`, {
        method: 'POST',
        body: JSON.stringify({ rubricScores, partTwoScore: total, markerFeedback }),
      });
      toast.success(`Marks saved. Accrued ${formatLkr(res.rateLkr)} to payroll ledger.`);
      setActiveClaim(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save marks.');
    }
  };

  const handleReleaseLock = async () => {
    if (!activeClaim) return;
    try {
      await opsFetch(`/api/ops/marking/${activeClaim.submission.id}/release-lock`, { method: 'POST' });
      toast.success('Script returned to the unassigned queue.');
      setActiveClaim(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not release lock.');
    }
  };

  const handleResolveRegrade = async (id: string, status: 'UPDATED' | 'DISMISSED') => {
    try {
      await opsFetch(`/api/ops/regrades/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ status, resolutionNote: status === 'UPDATED' ? 'Reviewed by subject lead.' : 'Original marks confirmed.' }),
      });
      toast.success(`Regrade ticket marked ${status}.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update ticket.');
    }
  };

  const handleApproveAllPayroll = async () => {
    const ids = payroll.entries.filter((e) => e.status === 'PENDING_QA').map((e) => e.id);
    if (!ids.length) return;
    try {
      await opsFetch('/api/ops/payroll/approve', { method: 'POST', body: JSON.stringify({ ids }) });
      toast.success(`Approved ${ids.length} payroll entries.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleSettlePayroll = async () => {
    const ids = payroll.entries.filter((e) => e.status === 'APPROVED').map((e) => e.id);
    if (!ids.length) {
      toast.error('Approve pending entries first.');
      return;
    }
    try {
      await opsFetch('/api/ops/payroll/settle', {
        method: 'POST',
        headers: { 'X-Confirm-Hold': 'true' },
        body: JSON.stringify({ ids }),
      });
      toast.success(`Settled ${ids.length} marker payouts.`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Settlement failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Exams &amp; Human Marking</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">
            {tab === 'exams' && 'Exam Studio & Staged Release'}
            {tab === 'marking' && 'Blind Marking Queue'}
            {tab === 'regrades' && 'Regrade & QA Tickets'}
            {tab === 'payroll' && 'Marker Payroll Ledger'}
          </h1>
        </div>
        <OpsButton variant="outline" size="sm" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </OpsButton>
      </div>

      {tab === 'exams' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {hasMinRank('SUBJECT_LEAD') && (
            <OpsCard className="xl:col-span-5 p-5">
              <form onSubmit={handleCreatePaper} className="space-y-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Plus className="h-4 w-4" /> Create Exam Paper
                </div>
                <input
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none"
                  placeholder="Paper title (e.g. 2027 Physics Model Paper 04)"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                  >
                    {(catalog.subjects.length ? catalog.subjects : [{ id: 'physics', name: 'Physics' }, { id: 'combined_maths', name: 'Combined Maths' }, { id: 'chemistry', name: 'Chemistry' }]).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <select
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm"
                    value={formMode}
                    onChange={(e) => setFormMode(e.target.value as typeof formMode)}
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="SPLIT">Split Part I / II</option>
                    <option value="ALT_SESSION">Alternate Session</option>
                    <option value="COMBINED_SPLIT">Combined Split</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={formBatch} onChange={(e) => setFormBatch(e.target.value)} placeholder="Batch" />
                  <input type="number" className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={formDuration} onChange={(e) => setFormDuration(Number(e.target.value))} placeholder="Mins" />
                  <input type="number" className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={formRate} onChange={(e) => setFormRate(Number(e.target.value))} placeholder="LKR/script" />
                </div>
                <div>
                  <label className="ops-caption block mb-1">Server-Only MCQ Answer Key (JSON: question -&gt; 0..4)</label>
                  <textarea
                    rows={2}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs outline-none"
                    value={formKeyJson}
                    onChange={(e) => setFormKeyJson(e.target.value)}
                  />
                </div>
                <OpsButton type="submit" className="w-full h-10 rounded-xl">Save Paper</OpsButton>
              </form>
            </OpsCard>
          )}

          <OpsCard className={`${hasMinRank('SUBJECT_LEAD') ? 'xl:col-span-7' : 'xl:col-span-12'} p-5 space-y-3`}>
            <div className="text-sm font-semibold">Published &amp; Draft Papers ({papers.length})</div>
            <div className="space-y-3">
              {papers.length === 0 ? (
                <div className="text-xs text-[var(--ink-muted)] py-8 text-center">No papers created yet.</div>
              ) : (
                papers.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{p.title}</span>
                        <OpsBadge tone={p.status === 'RELEASED' ? 'mint' : 'amber'}>{p.status}</OpsBadge>
                        <OpsBadge tone="neutral">{p.mode}</OpsBadge>
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        Batch {p.batchYear} · {p.durationMinutes} mins · Marker fee {formatLkr(p.markerRateLkr)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {hasMinRank('SUBJECT_LEAD') && (
                        <>
                          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium hover:opacity-80">
                            <FileUp className="h-3.5 w-3.5" /> PDF
                            <input
                              type="file"
                              accept="application/pdf"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadMasterPdf(p.id, f);
                              }}
                            />
                          </label>
                          {p.status !== 'RELEASED' && (
                            <HoldToConfirmButton label="Hold to Release Marks" onConfirm={() => handleReleasePaper(p.id)} className="h-8 text-[11px] rounded-full" />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </OpsCard>
        </div>
      )}

      {tab === 'marking' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <OpsCard className="xl:col-span-5 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4" /> Queue ({queue.length})
              </div>
              <select
                className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs"
                value={selectedPaperId}
                onChange={(e) => setSelectedPaperId(e.target.value)}
              >
                <option value="">All Papers</option>
                {papers.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
            <OpsButton onClick={handleClaimNext} className="w-full h-10 rounded-xl">
              <Lock className="h-4 w-4" /> Claim Next Unmarked Script (45m Lock)
            </OpsButton>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {queue.length === 0 ? (
                <div className="text-xs text-[var(--ink-muted)] py-8 text-center">No scripts in queue yet.</div>
              ) : (
                queue.map((s) => (
                  <div key={s.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-mono font-semibold">{s.blindCode}</div>
                      <div className="text-[var(--ink-muted)] mt-0.5">{s.paperTitle || s.paperId}</div>
                    </div>
                    <OpsBadge tone={s.claimStatus === 'CLAIMED' ? 'amber' : s.status === 'MARKED' || s.status === 'RELEASED' ? 'mint' : 'neutral'}>
                      {s.status}
                    </OpsBadge>
                  </div>
                ))
              )}
            </div>
          </OpsCard>

          <OpsCard className="xl:col-span-7 p-5 space-y-4">
            {!activeClaim ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center space-y-2 text-[var(--ink-muted)]">
                <ClipboardCheck className="h-8 w-8 opacity-40" />
                <div className="text-sm font-medium text-[var(--ink)]">Claim a script to start blind grading</div>
                <p className="text-xs max-w-sm">Student names and IDs remain hidden during marking so every script is evaluated fairly against the official rubric.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <div className="ops-caption">Active Lease · 45 Mins</div>
                    <div className="text-lg font-bold font-mono">{activeClaim.submission.blindCode}</div>
                    <div className="text-xs text-[var(--ink-muted)]">{activeClaim.paper?.title}</div>
                  </div>
                  <OpsButton variant="outline" size="sm" onClick={handleReleaseLock}>
                    <Unlock className="h-3.5 w-3.5" /> Return to Queue
                  </OpsButton>
                </div>

                <div className="space-y-3">
                  {(activeClaim.paper?.rubric || []).map((item) => (
                    <div key={item.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold">{item.label}</div>
                        <div className="text-xs text-[var(--ink-muted)]">{item.criteria}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={item.maxMarks}
                          value={rubricScores[item.id] ?? 0}
                          onChange={(e) => setRubricScores((prev) => ({ ...prev, [item.id]: Math.min(item.maxMarks, Math.max(0, Number(e.target.value))) }))}
                          className="w-20 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-sm font-mono font-bold text-right"
                        />
                        <span className="text-xs text-[var(--ink-muted)]">/ {item.maxMarks}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <textarea
                  rows={3}
                  placeholder="Constructive marker remarks for the student..."
                  value={markerFeedback}
                  onChange={(e) => setMarkerFeedback(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm outline-none"
                />

                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-[var(--ink-muted)]">
                    Total Part II:{' '}
                    <span className="font-mono text-base font-bold text-[var(--ink)]">
                      {Object.values(rubricScores).reduce((a, b) => a + Number(b || 0), 0)}
                    </span>
                  </div>
                  <OpsButton onClick={handleSubmitGrade} className="h-10 rounded-xl px-5">
                    <CheckCircle2 className="h-4 w-4" /> Submit Marks &amp; Accrue Payout
                  </OpsButton>
                </div>
              </div>
            )}
          </OpsCard>
        </div>
      )}

      {tab === 'regrades' && (
        <OpsCard className="p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Scale className="h-4 w-4" /> Regrade Requests ({regrades.length})
          </div>
          {regrades.length === 0 ? (
            <div className="text-xs text-[var(--ink-muted)] py-8 text-center">No regrade requests open right now.</div>
          ) : (
            <div className="space-y-3">
              {regrades.map((t) => (
                <div key={t.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold">{t.studentId}</span>
                      <OpsBadge tone={t.status === 'UPDATED' ? 'mint' : t.status === 'DISMISSED' ? 'neutral' : 'amber'}>{t.status}</OpsBadge>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] mt-1">{t.reason}</p>
                  </div>
                  {hasMinRank('SUBJECT_LEAD') && t.status !== 'UPDATED' && (
                    <div className="flex gap-2">
                      <OpsButton size="sm" onClick={() => handleResolveRegrade(t.id, 'UPDATED')}>Mark Updated</OpsButton>
                      <OpsButton size="sm" variant="outline" onClick={() => handleResolveRegrade(t.id, 'DISMISSED')}>Dismiss</OpsButton>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </OpsCard>
      )}

      {tab === 'payroll' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <OpsCard className="p-5">
              <div className="ops-caption">Pending QA</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-1">{formatLkr(payroll.totals.pendingQaLkr)}</div>
            </OpsCard>
            <OpsCard className="p-5">
              <div className="ops-caption">Approved (Unpaid)</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-1">{formatLkr(payroll.totals.approvedLkr)}</div>
            </OpsCard>
            <OpsCard className="p-5">
              <div className="ops-caption">Paid Out</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-1">{formatLkr(payroll.totals.paidLkr)}</div>
            </OpsCard>
          </div>

          <OpsCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Wallet className="h-4 w-4" /> Immutable Payout Entries ({payroll.entries.length})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hasMinRank('ACADEMY_DIRECTOR') && (
                  <>
                    <OpsButton variant="outline" size="sm" onClick={() => opsDownload('/api/ops/payroll/export.csv', 'meridian-marker-payroll.csv')}>
                      <Download className="h-3.5 w-3.5" /> Export CSV
                    </OpsButton>
                    <OpsButton variant="outline" size="sm" onClick={handleApproveAllPayroll}>
                      Approve Pending QA
                    </OpsButton>
                  </>
                )}
                {hasMinRank('SUPER_ADMIN') && (
                  <HoldToConfirmButton label="Hold to Settle Approved" onConfirm={handleSettlePayroll} className="h-8 text-[11px] rounded-full" />
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] ops-caption">
                    <th className="py-2 pr-4">Blind Code</th>
                    <th className="py-2 pr-4">Paper</th>
                    <th className="py-2 pr-4">Panelist</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payroll.entries.map((e) => (
                    <tr key={e.id} className="border-b border-[var(--border)]/60">
                      <td className="py-2.5 pr-4 font-mono">{e.blindCode}</td>
                      <td className="py-2.5 pr-4">{e.paperTitle}</td>
                      <td className="py-2.5 pr-4 text-[var(--ink-muted)]">{e.markerEmail}</td>
                      <td className="py-2.5 pr-4 font-mono font-semibold">{formatLkr(e.rateLkr)}</td>
                      <td className="py-2.5">
                        <OpsBadge tone={e.status === 'PAID' ? 'mint' : e.status === 'APPROVED' ? 'blue' : 'amber'}>{e.status}</OpsBadge>
                      </td>
                    </tr>
                  ))}
                  {payroll.entries.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-[var(--ink-muted)]">No marker payout entries yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </OpsCard>
        </div>
      )}
    </div>
  );
}
