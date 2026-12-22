import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Send,
  Truck,
  Users,
} from 'lucide-react';
import {
  PROVINCES,
  SUBJECTS,
  TODAY_DAY_CODE,
  getRewardTier,
  type DayCode,
  type InvoiceRecord,
  type MessageRecord,
  type TuteDispatchRecord,
} from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiDownloadBlob, apiFetch } from '@/lib/api';
import { WorldSriLankaMap } from '@/components/WorldSriLankaMap';
import { Badge, Button, Card, Input, TickProgressBar } from '@/components/ui/primitives';
import { cn, formatDateShort, formatLkr } from '@/lib/utils';
import { toast } from 'sonner';

export function CentersPage() {
  const { bootstrap } = useApp();
  const [q, setQ] = useState('');
  const [prov, setProv] = useState('ALL');
  const [day, setDay] = useState<'ALL' | DayCode>('ALL');

  const filtered = bootstrap.centers.filter((c) => {
    if (prov !== 'ALL' && c.provinceId !== prov) return false;
    if (day !== 'ALL' && !c.openDays.includes(day)) return false;
    if (q.trim() && !`${c.id} ${c.name} ${c.city} ${c.districtId}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Physical Halls</span>
        <h1 className="mt-1 font-display text-3xl font-semibold">Exam Centers Directory</h1>
      </div>
      <WorldSriLankaMap centers={bootstrap.centers} />
      <Card className="p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--ink-muted)] absolute left-3 top-3" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search town, hall, or code..." className="pl-9" />
        </div>
        <select value={prov} onChange={(e) => setProv(e.target.value)} className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-xs">
          <option value="ALL">All Provinces</option>
          {PROVINCES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="flex flex-wrap gap-1">
          {(['ALL', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const).map((d) => (
            <button key={d} type="button" onClick={() => setDay(d)} className={cn('rounded-full px-3 py-1 text-xs border', day === d ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'border-[var(--border)] text-[var(--ink-muted)]')}>
              {d === 'ALL' ? 'All' : d}
            </button>
          ))}
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <Card key={c.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">{c.id} · {c.city}</div>
                <div className="text-sm font-semibold mt-0.5">{c.name}</div>
              </div>
              {c.openDays.includes(TODAY_DAY_CODE) && <Badge tone="amber">Today</Badge>}
            </div>
            <div className="mt-2 text-xs text-[var(--ink-muted)] inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {c.address}</div>
            <div className="mt-3 flex flex-wrap gap-1">
              {c.slots.map((s) => <span key={s} className="font-mono text-[10px] rounded bg-[var(--surface-muted)] px-2 py-0.5">{s}</span>)}
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]"><Phone className="h-3 w-3" /> {c.phone}</span>
              <a href={c.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-[#2563EB] dark:text-[#53F2C4] inline-flex items-center gap-1 font-medium">
                Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TeachersPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Faculty</span>
        <h1 className="mt-1 font-display text-3xl font-semibold">Subject Leads &amp; Channels</h1>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SUBJECTS.slice(0, 6).map((s) => (
          <Card key={s.id} className="p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-[var(--surface-muted)] font-semibold">{s.code}</span>
              <Users className="h-4 w-4 text-[var(--ink-muted)]" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold">{s.name}</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">{s.nameSi} · Dedicated marking panel &amp; weekly discussions.</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function MessagesPage() {
  const { user, login } = useApp();
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [body, setBody] = useState('');

  const load = () => {
    if (!user) return;
    apiFetch<{ messages: MessageRecord[] }>('/api/messages')
      .then((d) => setMessages(d.messages || []))
      .catch(() => {});
  };
  useEffect(load, [user]);

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    await apiFetch('/api/messages', { method: 'POST', body: JSON.stringify({ subject: 'Support Message', body }) });
    setBody('');
    toast.success('Message sent.');
    load();
  };

  if (!user) {
    return (
      <Card className="p-10 text-center max-w-lg mx-auto my-8">
        <MessageSquare className="h-8 w-8 mx-auto text-[#2563EB]" />
        <h1 className="mt-3 font-display text-2xl font-semibold">Inbox &amp; Support</h1>
        <Button variant="dark" className="mt-5" onClick={login}>Sign in with Google</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Inbox</span>
        <h1 className="mt-1 font-display text-3xl font-semibold">Messages &amp; Notices</h1>
      </div>
      <Card className="p-5 space-y-4">
        <div className="space-y-3 max-h-[380px] overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-6 text-center">No messages yet. Ask a question below.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{m.senderName}</span>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">{formatDateShort(m.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm">{m.body}</p>
              </div>
            ))
          )}
        </div>
        <form onSubmit={sendMsg} className="flex gap-2 pt-3 border-t border-[var(--border)]">
          <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message to support or your teacher..." />
          <Button type="submit" variant="dark"><Send className="h-4 w-4" /></Button>
        </form>
      </Card>
    </div>
  );
}

export function TutesPage() {
  const { user, login } = useApp();
  const [items, setItems] = useState<TuteDispatchRecord[]>([]);
  const load = () => {
    if (!user) return;
    apiFetch<{ dispatches: TuteDispatchRecord[] }>('/api/tutes').then((d) => setItems(d.dispatches || [])).catch(() => {});
  };
  useEffect(load, [user]);
  if (!user) return <Card className="p-10 text-center max-w-md mx-auto my-8"><h1 className="font-display text-xl font-semibold">Sign in to track tute packs</h1><Button variant="dark" className="mt-4" onClick={login}>Sign in with Google</Button></Card>;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold">Tute Tracking</h1>
      {items.length === 0 ? (
        <Card className="p-10 text-center text-xs text-[var(--ink-muted)]"><Truck className="h-6 w-6 mx-auto mb-2" />No tute dispatches yet.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((t) => (
            <Card key={t.id} className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{t.title}</span>
                <Badge tone={t.status === 'CONFIRMED' ? 'mint' : 'amber'}>{t.status}</Badge>
              </div>
              <div className="font-mono text-xs text-[var(--ink-muted)]">{t.method} · {t.trackingCode}</div>
              {t.status !== 'CONFIRMED' && (
                <Button variant="outline" size="sm" onClick={async () => { await apiFetch(`/api/tutes/${t.id}/confirm`, { method: 'POST' }); toast.success('Delivery confirmed.'); load(); }}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Received
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function InvoicesPage() {
  const { user, login } = useApp();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  useEffect(() => {
    if (!user) return;
    apiFetch<{ invoices: InvoiceRecord[] }>('/api/payments/invoices').then((d) => setInvoices(d.invoices || [])).catch(() => {});
  }, [user]);
  if (!user) return <Card className="p-10 text-center max-w-md mx-auto my-8"><h1 className="font-display text-xl font-semibold">Sign in to view receipts</h1><Button variant="dark" className="mt-4" onClick={login}>Sign in with Google</Button></Card>;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold">My Invoices &amp; Receipts</h1>
      {invoices.length === 0 ? (
        <Card className="p-10 text-center text-xs text-[var(--ink-muted)]">No payment receipts issued yet.</Card>
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => (
            <Card key={inv.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-mono text-xs font-semibold">{inv.invoiceNumber}</div>
                <div className="text-xs text-[var(--ink-muted)]">{formatDateShort(inv.createdAt)} · {inv.kind}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold tabular-nums">{formatLkr(inv.totalLkr)}</span>
                <Badge tone={inv.status === 'PAID' ? 'mint' : 'amber'}>{inv.status}</Badge>
                <Button variant="outline" size="sm" onClick={() => apiDownloadBlob(`/api/invoices/${inv.id}/pdf`, `${inv.invoiceNumber}.pdf`).catch((e) => toast.error(e.message))}>
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function RewardsPage() {
  const { user, profile, bootstrap, refreshProfile, login } = useApp();
  const tier = getRewardTier(profile?.rewardPoints || 0);
  const redeem = async (itemId: string) => {
    if (!user) { await login(); return; }
    try {
      await apiFetch('/api/rewards/redeem', { method: 'POST', body: JSON.stringify({ itemId }) });
      await refreshProfile();
      toast.success('Order placed. Points updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Not enough points.');
    }
  };
  return (
    <div className="space-y-6">
      <Card className="synetica-aurora p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase text-[var(--ink-muted)]">Tier: {tier.tier}</span>
          <h1 className="font-display text-3xl font-semibold tabular-nums">{profile?.rewardPoints || 0} Reward Points</h1>
        </div>
        <div className="w-full sm:w-64">
          <TickProgressBar percent={tier.progressPercent} totalTicks={24} />
          <div className="mt-1 text-[11px] text-[var(--ink-muted)]">{tier.nextTier ? `${tier.progressPercent}% to ${tier.nextTier}` : 'Max tier reached'}</div>
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {bootstrap.rewards.map((item) => (
          <Card key={item.id} className="p-5 flex flex-col justify-between gap-4">
            <div>
              <Award className="h-5 w-5 text-[#D97706]" />
              <h2 className="mt-3 text-sm font-semibold">{item.title}</h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{item.description}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
              <span className="font-mono text-xs font-bold">{item.costPoints} pts</span>
              <Button variant="dark" size="sm" onClick={() => redeem(item.id)}>Redeem</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
