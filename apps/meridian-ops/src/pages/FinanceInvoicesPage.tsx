import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Plus,
  ReceiptText,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { InvoiceRecord, PaymentSlipRecord } from '@meridian/shared';
import { auth, opsDownload, opsFetch } from '@/lib/opsClient';
import { OpsBadge, OpsButton, OpsCard, formatLkr } from '@/components/OpsPrimitives';

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceLkr: number;
}

export function FinanceInvoicesPage({ tab }: { tab: 'slips' | 'invoices' }) {
  const [slips, setSlips] = useState<PaymentSlipRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewLabel, setPreviewLabel] = useState('');

  // 3-Zone Live Invoice Builder
  const [invNumber, setInvNumber] = useState(`INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`);
  const [recipientName, setRecipientName] = useState('A. Perera');
  const [recipientEmail, setRecipientEmail] = useState('student@meridian.edu.lk');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10));
  const [discountLkr, setDiscountLkr] = useState(0);
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: '2027 A/L Physics Monthly Theory & Paper Pack', quantity: 1, unitPriceLkr: 3500 },
  ]);
  const [previewDark, setPreviewDark] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, iRes] = await Promise.all([
        opsFetch<{ slips: PaymentSlipRecord[] }>('/api/ops/slips'),
        opsFetch<{ invoices: InvoiceRecord[] }>('/api/ops/invoices').catch(() => ({ invoices: [] })),
      ]);
      setSlips(sRes.slips || []);
      setInvoices(iRes.invoices || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load finance records.');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReviewSlip = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await opsFetch(`/api/ops/slips/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, note: status === 'APPROVED' ? 'Verified against bank statement.' : 'Receipt unclear — please re-upload.' }),
      });
      toast.success(status === 'APPROVED' ? 'Slip approved and receipt issued.' : 'Slip rejected.');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const openSlipPreview = async (fileId: string, label: string) => {
    try {
      const headers = new Headers();
      if (auth.currentUser) headers.set('Authorization', `Bearer ${await auth.currentUser.getIdToken()}`);
      const res = await fetch(`/api/ops/files/${fileId}`, { headers });
      if (!res.ok) throw new Error('File unavailable.');
      const blob = await res.blob();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      setPreviewLabel(label);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open receipt.');
    }
  };

  const subtotal = items.reduce((acc, i) => acc + Number(i.quantity || 0) * Number(i.unitPriceLkr || 0), 0);
  const total = Math.max(0, subtotal - Number(discountLkr || 0));

  const handleSaveInvoice = async (downloadPdf: boolean) => {
    try {
      const res = await opsFetch<{ invoice: InvoiceRecord }>('/api/ops/invoices', {
        method: 'POST',
        body: JSON.stringify({
          invoiceNumber: invNumber,
          kind: 'STUDENT_FEE',
          recipientName,
          recipientEmail,
          lineItems: items,
          discountLkr: Number(discountLkr || 0),
          dueDate,
          status: 'SENT',
        }),
      });
      toast.success(`Invoice ${res.invoice.invoiceNumber} saved.`);
      if (downloadPdf) {
        await opsDownload(`/api/ops/invoices/${res.invoice.id}/pdf`, `${res.invoice.invoiceNumber}.pdf`);
      }
      setInvNumber(`INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save invoice.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Finance &amp; Billing</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">
            {tab === 'slips' ? 'Bank Transfer Slip Approvals' : 'Invoice Builder & Ledger'}
          </h1>
        </div>
        <OpsButton variant="outline" size="sm" onClick={loadData}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </OpsButton>
      </div>

      {tab === 'slips' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <OpsCard className="lg:col-span-7 p-5 space-y-3">
            <div className="text-sm font-semibold">Uploaded Bank Slips ({slips.length})</div>
            <div className="space-y-3">
              {slips.length === 0 ? (
                <div className="text-xs text-[var(--ink-muted)] py-8 text-center">No bank slips submitted yet.</div>
              ) : (
                slips.map((s) => (
                  <div key={s.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{s.studentName}</span>
                        <OpsBadge tone={s.status === 'APPROVED' ? 'mint' : s.status === 'REJECTED' ? 'red' : 'amber'}>{s.status}</OpsBadge>
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {s.studentId} · {s.courseTitle} ({s.monthKey}) · <span className="font-mono font-semibold text-[var(--ink)]">{formatLkr(s.amountLkr)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {s.slipFileId && (
                        <OpsButton size="sm" variant="outline" onClick={() => openSlipPreview(s.slipFileId!, s.studentId)}>
                          View Slip
                        </OpsButton>
                      )}
                      {s.status === 'PENDING' && (
                        <>
                          <OpsButton size="sm" onClick={() => handleReviewSlip(s.id, 'APPROVED')}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </OpsButton>
                          <OpsButton size="sm" variant="outline" onClick={() => handleReviewSlip(s.id, 'REJECTED')}>
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </OpsButton>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </OpsCard>

          <OpsCard className="lg:col-span-5 p-5 space-y-3">
            <div className="text-sm font-semibold">Receipt Preview {previewLabel ? `· ${previewLabel}` : ''}</div>
            {previewUrl ? (
              <iframe title="Slip preview" src={previewUrl} className="w-full h-[380px] rounded-xl border border-[var(--border)] bg-white" />
            ) : (
              <div className="h-[300px] rounded-xl border border-dashed border-[var(--border)] flex items-center justify-center text-xs text-[var(--ink-muted)]">
                Select a bank slip to preview its receipt here.
              </div>
            )}
          </OpsCard>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 3-Zone Live Invoice Builder */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <OpsCard className="xl:col-span-5 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ReceiptText className="h-4 w-4" /> Invoice Editor
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewDark((d) => !d)}
                  className="text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] underline"
                >
                  {previewDark ? 'Light A4 Paper' : 'Dark A4 Paper'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs" value={invNumber} onChange={(e) => setInvNumber(e.target.value)} />
                <input type="date" className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Recipient name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
                <input className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="ops-caption">Line Items</span>
                  <OpsButton
                    variant="outline"
                    size="sm"
                    onClick={() => setItems((prev) => [...prev, { id: String(Date.now()), description: 'Additional Item', quantity: 1, unitPriceLkr: 1500 }])}
                  >
                    <Plus className="h-3 w-3" /> Add Line
                  </OpsButton>
                </div>
                {items.map((item, idx) => (
                  <div key={item.id} className="flex gap-2 items-center">
                    <input
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs"
                      value={item.description}
                      onChange={(e) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))}
                    />
                    <input
                      type="number"
                      className="w-14 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1.5 text-xs font-mono text-right"
                      value={item.quantity}
                      onChange={(e) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) } : it)))}
                    />
                    <input
                      type="number"
                      className="w-24 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1.5 text-xs font-mono text-right"
                      value={item.unitPriceLkr}
                      onChange={(e) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, unitPriceLkr: Number(e.target.value) } : it)))}
                    />
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[var(--ink-muted)] hover:text-red-500 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
                <label className="text-xs text-[var(--ink-muted)]">Discount (LKR)</label>
                <input type="number" className="w-28 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs font-mono text-right" value={discountLkr} onChange={(e) => setDiscountLkr(Number(e.target.value))} />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <OpsButton variant="outline" onClick={() => handleSaveInvoice(false)} className="h-10 rounded-xl">
                  Save Draft
                </OpsButton>
                <OpsButton onClick={() => handleSaveInvoice(true)} className="h-10 rounded-xl">
                  <Download className="h-4 w-4" /> Save &amp; Export PDF
                </OpsButton>
              </div>
            </OpsCard>

            {/* Live A4 Preview */}
            <div className="xl:col-span-7">
              <div
                className={`rounded-[18px] border border-[var(--border)] p-8 shadow-lg space-y-6 ${
                  previewDark ? 'bg-[#0B0F1A] text-white' : 'bg-white text-neutral-900'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-current/10 pb-5">
                  <div>
                    <div className="text-xl font-bold tracking-tight">Meridian Academy</div>
                    <div className="text-xs opacity-60 mt-0.5">Island-Wide Learning &amp; Examinations</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs uppercase tracking-widest opacity-60">Invoice</div>
                    <div className="font-mono text-base font-bold mt-0.5">{invNumber}</div>
                    <div className="text-xs opacity-60 mt-0.5">Due {dueDate}</div>
                  </div>
                </div>
                <div className="text-xs">
                  <div className="opacity-60 uppercase tracking-wider font-mono text-[10px]">Bill To</div>
                  <div className="font-semibold text-sm mt-1">{recipientName}</div>
                  <div className="opacity-70">{recipientEmail}</div>
                </div>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-current/15 opacity-60 font-mono text-[10px] uppercase">
                      <th className="py-2">Description</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Unit Price</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it) => (
                      <tr key={it.id} className="border-b border-current/10">
                        <td className="py-3 pr-2">{it.description}</td>
                        <td className="py-3 text-right font-mono">{it.quantity}</td>
                        <td className="py-3 text-right font-mono">{formatLkr(it.unitPriceLkr)}</td>
                        <td className="py-3 text-right font-mono font-semibold">{formatLkr(it.quantity * it.unitPriceLkr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="ml-auto max-w-xs space-y-1.5 text-xs">
                  <div className="flex justify-between opacity-70"><span>Subtotal</span><span className="font-mono">{formatLkr(subtotal)}</span></div>
                  {discountLkr > 0 && (
                    <div className="flex justify-between opacity-70"><span>Discount</span><span className="font-mono">-{formatLkr(discountLkr)}</span></div>
                  )}
                  <div className="flex justify-between text-base font-bold border-t border-current/15 pt-2">
                    <span>Total Due</span><span className="font-mono">{formatLkr(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <OpsCard className="p-5 space-y-3">
            <div className="text-sm font-semibold">Saved Invoices ({invoices.length})</div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] ops-caption">
                    <th className="py-2 pr-4">Number</th>
                    <th className="py-2 pr-4">Recipient</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-[var(--border)]/60">
                      <td className="py-2.5 pr-4 font-mono font-semibold">{inv.invoiceNumber}</td>
                      <td className="py-2.5 pr-4">{inv.recipientName}</td>
                      <td className="py-2.5 pr-4 font-mono">{formatLkr(inv.totalLkr)}</td>
                      <td className="py-2.5 pr-4"><OpsBadge tone={inv.status === 'PAID' ? 'mint' : 'neutral'}>{inv.status}</OpsBadge></td>
                      <td className="py-2.5">
                        <OpsButton size="sm" variant="outline" onClick={() => opsDownload(`/api/ops/invoices/${inv.id}/pdf`, `${inv.invoiceNumber}.pdf`)}>
                          <Download className="h-3 w-3" /> PDF
                        </OpsButton>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr><td colSpan={5} className="py-6 text-center text-[var(--ink-muted)]">No invoices saved yet.</td></tr>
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
