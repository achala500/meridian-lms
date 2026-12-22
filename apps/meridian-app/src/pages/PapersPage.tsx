import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import type { PaperRecord } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiDownloadBlob, apiFetch } from '@/lib/api';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { cn, formatDateShort } from '@/lib/utils';
import { toast } from 'sonner';

interface PaperWithSub extends PaperRecord {
  mySubmission?: {
    id: string;
    status: string;
    released: boolean;
    mcqScore?: number;
    partTwoScore?: number;
    totalScore?: number;
    grade?: string;
    islandRank?: number;
  } | null;
}

export function PapersPage({ publicOnly = false }: { publicOnly?: boolean }) {
  const { user, login, bootstrap } = useApp();
  const [papers, setPapers] = useState<PaperWithSub[]>([]);
  const [activePaper, setActivePaper] = useState<PaperWithSub | null>(null);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [essayFile, setEssayFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!user) {
      setPapers((bootstrap.papers || []).filter((p) => (publicOnly ? p.isPublicPaper : true)));
      return;
    }
    try {
      const data = await apiFetch<{ papers: PaperWithSub[] }>('/api/papers');
      const list = data.papers || [];
      setPapers(publicOnly ? list.filter((p) => p.isPublicPaper) : list);
    } catch {
      setPapers((bootstrap.papers || []).filter((p) => (publicOnly ? p.isPublicPaper : true)));
    }
  };

  useEffect(() => {
    load();
  }, [user, publicOnly, bootstrap.papers]);

  // Restore local draft answers for resilience on refresh
  useEffect(() => {
    if (!activePaper) return;
    try {
      const saved = localStorage.getItem(`mrd_draft_${activePaper.id}`);
      if (saved) setMcqAnswers(JSON.parse(saved));
      else setMcqAnswers({});
    } catch {
      setMcqAnswers({});
    }
  }, [activePaper]);

  const pickAnswer = (qId: string, idx: number) => {
    if (!activePaper) return;
    setMcqAnswers((prev) => {
      const next = { ...prev, [qId]: idx };
      try { localStorage.setItem(`mrd_draft_${activePaper.id}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const downloadPaper = async (paper: PaperWithSub, medium: 'en' | 'si') => {
    if (!user) {
      await login();
      return;
    }
    try {
      await apiDownloadBlob(`/api/papers/${paper.id}/pdf?medium=${medium}`, `${paper.id}-${medium}.pdf`);
      toast.success(paper.isPublicPaper ? 'Paper PDF downloaded.' : 'NIC-stamped paper PDF downloaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const submitPaper = async () => {
    if (!activePaper) return;
    if (!user) {
      await login();
      return;
    }
    try {
      setSubmitting(true);
      let partTwoPdfFileId: string | undefined;
      if (!activePaper.isPublicPaper && essayFile) {
        const fd = new FormData();
        fd.append('file', essayFile);
        fd.append('purpose', 'essay_script');
        const up = await apiFetch<{ file: { fileId: string } }>('/api/me/upload', { method: 'POST', body: fd });
        partTwoPdfFileId = up.file.fileId;
      }
      const res = await apiFetch<{ submission: { blindCode: string; released: boolean; mcqScore?: number } }>(
        `/api/papers/${activePaper.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ mcqAnswers, partTwoPdfFileId }),
        }
      );
      try { localStorage.removeItem(`mrd_draft_${activePaper.id}`); } catch {}
      if (res.submission.released) {
        toast.success(`Paper graded! Score: ${res.submission.mcqScore ?? 0}`);
      } else {
        toast.success(`Submitted under blind code ${res.submission.blindCode}. Human markers will check Part II.`);
      }
      setActivePaper(null);
      setEssayFile(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit paper.');
    } finally {
      setSubmitting(false);
    }
  };

  if (activePaper) {
    const questions = activePaper.mcqQuestions || [];
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button type="button" onClick={() => setActivePaper(null)} className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]">
              &larr; Back to Papers
            </button>
            <h1 className="mt-1 font-display text-2xl font-semibold">{activePaper.title}</h1>
            <p className="text-xs text-[var(--ink-muted)]">
              Mode: {activePaper.mode} · Answers auto-save on this device while the window is open.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activePaper.masterPdfFileId && (
              <Button variant="outline" size="sm" onClick={() => downloadPaper(activePaper, 'en')}>
                <Download className="h-3.5 w-3.5" /> Paper PDF
              </Button>
            )}
            <Badge tone="mint"><Clock className="h-3 w-3" /> {activePaper.durationMinutes} min</Badge>
          </div>
        </div>

        {/* Part I: 5-Choice MCQ Sheet */}
        {questions.length > 0 && (
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="text-sm font-semibold">Part I — 5-Choice MCQ Sheet</h2>
              <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {Object.keys(mcqAnswers).length} / {questions.length} answered
              </span>
            </div>
            <div className="space-y-5">
              {questions.map((q) => (
                <div key={q.id} className="rounded-xl border border-[var(--border)] p-4">
                  <div className="text-sm font-medium mb-3">
                    <span className="font-mono text-xs text-[var(--ink-muted)] mr-2">Q{q.number}.</span>
                    {q.prompt}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-5">
                    {q.options.map((opt, idx) => {
                      const picked = mcqAnswers[q.id] === idx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => pickAnswer(q.id, idx)}
                          className={cn(
                            'rounded-xl border px-3 py-2 text-xs text-left transition flex items-center gap-2',
                            picked
                              ? 'border-black bg-black text-white dark:border-[#53F2C4] dark:bg-[#53F2C4] dark:text-[#071916]'
                              : 'border-[var(--border)] bg-[var(--surface-muted)]/50 hover:border-slate-400'
                          )}
                        >
                          <span className="font-mono font-semibold">{idx + 1}</span>
                          <span className="truncate">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Part II: Essay PDF Upload */}
        {!activePaper.isPublicPaper && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">Part II — Handwritten Answer Script (PDF)</h2>
                <p className="text-xs text-[var(--ink-muted)]">Upload one clear PDF scan of your Structured &amp; Essay pages. Marked by real instructors.</p>
              </div>
              <Badge tone="neutral">Max 14 MB</Badge>
            </div>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-muted)]/40 py-8 px-4 text-center hover:border-[#2563EB] dark:hover:border-[#53F2C4] transition">
              <UploadCloud className="h-6 w-6 text-[var(--ink-muted)]" />
              <div className="text-sm font-medium">{essayFile ? essayFile.name : 'Drop your Part II PDF here, or click to pick'}</div>
              <div className="text-xs text-[var(--ink-muted)]">
                {essayFile ? `${(essayFile.size / 1024 / 1024).toFixed(2)} MB ready` : 'Only verified PDF files are accepted.'}
              </div>
              <input type="file" accept=".pdf,application/pdf" className="sr-only" onChange={(e) => setEssayFile(e.target.files?.[0] || null)} />
            </label>
          </Card>
        )}

        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Graded strictly on the server. One submission per student.
          </div>
          <Button variant="dark" size="lg" disabled={submitting} onClick={submitPaper}>
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit Answer Script'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
          {publicOnly ? 'Open Practice' : 'Exam Hall'}
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold">
          {publicOnly ? 'Free Public Papers' : 'Live Papers & Submissions'}
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Course papers include diagonal NIC stamping, timed Part I MCQs, and Part II PDF uploads sent straight to our marking panel.
        </p>
      </div>

      {papers.length === 0 ? (
        <Card className="p-10 text-center">
          <FileText className="h-7 w-7 mx-auto text-[var(--ink-muted)]" />
          <h2 className="mt-3 text-base font-semibold">No papers live right now</h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">Publish a paper in Meridian Ops (or click Seed Pilot Sandbox) to sit a live exam here.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {papers.map((p) => {
            const sub = p.mySubmission;
            return (
              <Card key={p.id} className="p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={p.status === 'LIVE' ? 'mint' : p.status === 'RELEASED' ? 'blue' : 'amber'}>
                        {p.status}
                      </Badge>
                      <Badge tone="neutral">{p.mode}</Badge>
                      {p.isPublicPaper && <Badge tone="emerald">FREE</Badge>}
                    </div>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">{p.batchYear}</span>
                  </div>
                  <h2 className="mt-3 font-display text-lg font-semibold">{p.title}</h2>
                  <div className="mt-1 text-xs text-[var(--ink-muted)]">
                    Closes {formatDateShort(p.closesAt)} · {p.durationMinutes} min · {p.mcqCount} MCQs
                    {!p.isPublicPaper && ` + Part II (${p.partTwoMaxMarks} marks)`}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
                  {sub ? (
                    <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-[#53F2C4]">
                      <CheckCircle2 className="h-4 w-4" />
                      {sub.released ? `Released: ${sub.totalScore ?? sub.mcqScore} (${sub.grade || '-'})` : `Submitted (${sub.status})`}
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      {p.status === 'OPENING_SOON' ? <Lock className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                      Ready to sit
                    </span>
                  )}
                  <div className="flex gap-2">
                    {p.masterPdfFileId && (
                      <Button variant="outline" size="sm" onClick={() => downloadPaper(p, 'en')}>
                        <Download className="h-3.5 w-3.5" /> PDF
                      </Button>
                    )}
                    {!sub && (
                      <Button variant="dark" size="sm" onClick={() => setActivePaper(p)}>
                        Start Paper
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
