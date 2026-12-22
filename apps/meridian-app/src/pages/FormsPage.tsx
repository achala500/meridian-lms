import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardList, Send, Star, UploadCloud } from 'lucide-react';
import { BUILT_IN_FORM_TEMPLATES, EXAM_CENTERS, type FormDefinition, type FormFieldDef } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function SignatureCanvas({ onChange }: { onChange: (dataUrl: string) => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        width={480}
        height={130}
        onPointerDown={(e) => {
          drawing.current = true;
          const ctx = e.currentTarget.getContext('2d');
          const p = getPos(e);
          ctx?.beginPath();
          ctx?.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = e.currentTarget.getContext('2d');
          if (!ctx) return;
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#111827';
          const p = getPos(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={(e) => {
          drawing.current = false;
          onChange(e.currentTarget.toDataURL('image/png'));
        }}
        className="w-full h-32 rounded-xl border border-[var(--border)] bg-white touch-none cursor-crosshair"
      />
      <button
        type="button"
        onClick={() => {
          const ctx = ref.current?.getContext('2d');
          if (ctx && ref.current) ctx.clearRect(0, 0, ref.current.width, ref.current.height);
          onChange('');
        }}
        className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] underline"
      >
        Clear signature
      </button>
    </div>
  );
}

export function FormsPage() {
  const { slug } = useParams();
  const { user, login } = useApp();
  const [forms, setForms] = useState<FormDefinition[]>(BUILT_IN_FORM_TEMPLATES);
  const [activeForm, setActiveForm] = useState<FormDefinition | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number | boolean | string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (slug) {
      fetch(`/api/public/forms/${slug}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.form) setActiveForm(d.form);
          else setActiveForm(BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug) || null);
        })
        .catch(() => setActiveForm(BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug) || null));
      setPageIndex(0);
      setAnswers({});
      setDone(false);
      return;
    }
    if (user) {
      apiFetch<{ forms: FormDefinition[] }>('/api/forms')
        .then((d) => d.forms && setForms(d.forms))
        .catch(() => {});
    }
  }, [slug, user]);

  const isVisible = (f: FormFieldDef): boolean => {
    if (!f.condition) return true;
    const val = String(answers[f.condition.fieldId] ?? '');
    if (f.condition.operator === 'equals') return val === f.condition.value;
    if (f.condition.operator === 'not_equals') return val !== f.condition.value;
    if (f.condition.operator === 'contains') return val.toLowerCase().includes(f.condition.value.toLowerCase());
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeForm) return;
    if (activeForm.requiresAuth && !user) {
      await login();
      return;
    }
    try {
      setSubmitting(true);
      const endpoint = activeForm.requiresAuth
        ? `/api/forms/${activeForm.slug}/submit`
        : `/api/public/forms/${activeForm.slug}/submit`;
      await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ answers, email: user?.email || '' }),
      });
      setDone(true);
      toast.success('Form sent. Thank you.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Submit failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (slug && activeForm) {
    const page = activeForm.pages[pageIndex] || activeForm.pages[0];
    const isLast = pageIndex >= activeForm.pages.length - 1;

    if (done) {
      return (
        <Card className="max-w-lg mx-auto p-10 text-center space-y-4">
          <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
          <h1 className="font-display text-2xl font-semibold">Response saved</h1>
          <p className="text-sm text-[var(--ink-muted)]">We received your submission for {activeForm.title}.</p>
          <Link to="/forms"><Button variant="dark" size="sm">Back to Forms</Button></Link>
        </Card>
      );
    }

    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <Link to="/forms" className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]">
          <ArrowLeft className="h-3.5 w-3.5" /> All Forms
        </Link>
        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2 mb-2">
            <Badge tone="mint">Step {pageIndex + 1} of {activeForm.pages.length}</Badge>
            <span className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">{activeForm.templateType.replace('_', ' ')}</span>
          </div>
          <h1 className="font-display text-2xl font-semibold">{activeForm.title}</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{activeForm.description}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="border-t border-[var(--border)] pt-5">
              <h2 className="text-sm font-semibold">{page.title}</h2>
              {page.description && <p className="text-xs text-[var(--ink-muted)] mt-0.5">{page.description}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {page.fields.filter(isVisible).map((f) => (
                <div key={f.id} className={f.width === 'half' ? 'sm:col-span-1' : 'sm:col-span-2'}>
                  <label className="text-xs font-medium flex items-center gap-1 mb-1.5">
                    {f.label}
                    {f.required && <span className="text-rose-500">*</span>}
                  </label>
                  {['short_text', 'email', 'sl_phone', 'sl_nic', 'number', 'date', 'time'].includes(f.type) && (
                    <Input
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'time' ? 'time' : f.type === 'email' ? 'email' : 'text'}
                      required={f.required}
                      placeholder={f.placeholder}
                      value={String(answers[f.id] ?? '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    />
                  )}
                  {f.type === 'long_text' && (
                    <textarea
                      required={f.required}
                      placeholder={f.placeholder}
                      className="w-full min-h-[96px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm outline-none"
                      value={String(answers[f.id] ?? '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    />
                  )}
                  {f.type === 'select' && (
                    <Select
                      required={f.required}
                      value={String(answers[f.id] ?? '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    >
                      <option value="">Choose an option</option>
                      {(f.options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                    </Select>
                  )}
                  {f.type === 'radio' && (
                    <div className="flex flex-wrap gap-2">
                      {(f.options || []).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [f.id]: opt }))}
                          className={cn(
                            'rounded-xl border px-3.5 py-2 text-xs font-medium transition',
                            answers[f.id] === opt ? 'border-black bg-black text-white dark:border-[#53F2C4] dark:bg-[#53F2C4] dark:text-[#071916]' : 'border-[var(--border)] bg-[var(--surface-muted)]'
                          )}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                  {f.type === 'rating' && (
                    <div className="flex gap-2">
                      {Array.from({ length: f.maxRating || 5 }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [f.id]: i + 1 }))}
                          className={cn(
                            'h-9 w-9 rounded-xl border flex items-center justify-center',
                            Number(answers[f.id] || 0) >= i + 1 ? 'bg-amber-400 border-amber-400 text-black' : 'border-[var(--border)]'
                          )}
                        >
                          <Star className="h-4 w-4" />
                        </button>
                      ))}
                    </div>
                  )}
                  {f.type === 'center_slot_picker' && (
                    <Select
                      required={f.required}
                      value={String(answers[f.id] ?? '')}
                      onChange={(e) => setAnswers((p) => ({ ...p, [f.id]: e.target.value }))}
                    >
                      <option value="">Choose center &amp; slot</option>
                      {EXAM_CENTERS.map((c) => (
                        <option key={c.id} value={`${c.id} — ${c.name} (${c.slots[0]})`}>
                          {c.id} — {c.name} ({c.slots[0]})
                        </option>
                      ))}
                    </Select>
                  )}
                  {f.type === 'signature_pad' && (
                    <SignatureCanvas onChange={(url) => setAnswers((p) => ({ ...p, [f.id]: url ? 'signed' : '' }))} />
                  )}
                  {f.type === 'file_upload' && (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)]/50 p-4 text-xs hover:border-[#2563EB]">
                      <UploadCloud className="h-4 w-4 text-[var(--ink-muted)]" />
                      <span>{answers[f.id] ? 'File uploaded' : `Upload file (max ${f.maxSizeMb || 10} MB)`}</span>
                      <input
                        type="file"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (!user) {
                            toast.error('Please sign in to upload files.');
                            return;
                          }
                          try {
                            const fd = new FormData();
                            fd.append('file', file);
                            fd.append('purpose', 'form_upload');
                            const res = await apiFetch<{ file: { fileId: string } }>('/api/me/upload', { method: 'POST', body: fd });
                            setAnswers((p) => ({ ...p, [f.id]: res.file.fileId }));
                            toast.success('File attached.');
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : 'Upload failed.');
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-4 border-t border-[var(--border)]">
              <Button variant="outline" size="sm" disabled={pageIndex === 0} onClick={() => setPageIndex((i) => Math.max(0, i - 1))}>
                Previous
              </Button>
              {isLast ? (
                <Button type="submit" variant="dark" disabled={submitting}>
                  <Send className="h-3.5 w-3.5" /> {submitting ? 'Sending...' : 'Submit'}
                </Button>
              ) : (
                <Button type="button" variant="dark" onClick={() => setPageIndex((i) => i + 1)}>
                  Next Step
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Form Studio</span>
        <h1 className="mt-1 font-display text-3xl font-semibold">Forms &amp; Requests</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">Verification, bank slips, mark appeals, hall seat bookings, and feedback — all in one place.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {forms.map((f) => (
          <Link key={f.id} to={`/f/${f.slug}`}>
            <Card className="p-6 h-full flex flex-col justify-between hover:border-[#2563EB] dark:hover:border-[#53F2C4] transition">
              <div>
                <div className="flex items-center justify-between">
                  <ClipboardList className="h-4 w-4 text-[#2563EB] dark:text-[#53F2C4]" />
                  <Badge tone={f.requiresAuth ? 'neutral' : 'mint'}>{f.requiresAuth ? 'Sign-in' : 'Open'}</Badge>
                </div>
                <h2 className="mt-3 font-semibold text-base">{f.title}</h2>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">{f.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                <span className="font-mono text-[var(--ink-muted)]">{f.pages.length} {f.pages.length === 1 ? 'step' : 'steps'}</span>
                <span className="font-medium">Open &rarr;</span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
