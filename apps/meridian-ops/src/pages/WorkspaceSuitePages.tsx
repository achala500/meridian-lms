import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  GripVertical,
  KanbanSquare,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  AuditLogRecord,
  BoardCardRecord,
  CalendarEventRecord,
  FormDefinition,
  FormFieldDef,
  FormFieldType,
  FormResponseRecord,
  MessageRecord,
  RoleTier,
  StaffRoleRecord,
  TuteDispatchRecord,
  UserProfile,
} from '@meridian/shared';
import { opsDownload, opsFetch } from '@/lib/opsClient';
import { useOps } from '@/context/OpsContext';
import { HoldToConfirmButton, OpsBadge, OpsButton, OpsCard } from '@/components/OpsPrimitives';

/* -------------------- BOARD (08_Board + 10_Detail) -------------------- */
const BOARD_COLS: Array<{ id: BoardCardRecord['column']; label: string }> = [
  { id: 'TO_DO', label: 'To Do' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'IN_REVIEW', label: 'QA Review' },
  { id: 'DONE', label: 'Done' },
];

function SortableBoardCard({ card, onSelect }: { card: BoardCardRecord; onSelect: (c: BoardCardRecord) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: card.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2 cursor-pointer hover:border-[#76FB91]/70 transition"
      onClick={() => onSelect(card)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold leading-snug">{card.title}</div>
        <button type="button" {...attributes} {...listeners} className="text-[var(--ink-muted)] hover:text-[var(--ink)] p-0.5 cursor-grab" onClick={(e) => e.stopPropagation()}>
          <GripVertical className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <OpsBadge tone={card.priority === 'URGENT' ? 'red' : card.priority === 'HIGH' ? 'amber' : 'neutral'}>{card.priority}</OpsBadge>
        <OpsBadge tone="blue">{card.category}</OpsBadge>
      </div>
    </div>
  );
}

export function BoardPage() {
  const [cards, setCards] = useState<BoardCardRecord[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [selected, setSelected] = useState<BoardCardRecord | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const load = useCallback(async () => {
    try {
      const res = await opsFetch<{ cards: BoardCardRecord[] }>('/api/ops/board');
      setCards(res.cards || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const card: BoardCardRecord = {
      id: `brd_${Date.now()}`,
      title: newTitle.trim(),
      column: 'TO_DO',
      category: 'OPS',
      priority: 'MEDIUM',
      tags: ['academy'],
      order: cards.length,
      updatedAt: new Date().toISOString(),
    };
    await opsFetch('/api/ops/board', { method: 'POST', body: JSON.stringify(card) });
    setNewTitle('');
    toast.success('Task added.');
    await load();
  };

  const moveCard = async (card: BoardCardRecord, column: BoardCardRecord['column']) => {
    const updated = { ...card, column, updatedAt: new Date().toISOString() };
    setCards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
    await opsFetch('/api/ops/board', { method: 'POST', body: JSON.stringify(updated) });
    if (selected?.id === card.id) setSelected(updated);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeCard = cards.find((c) => c.id === active.id);
    const overCard = cards.find((c) => c.id === over.id);
    if (activeCard && overCard && activeCard.column !== overCard.column) {
      await moveCard(activeCard, overCard.column);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Operations Workflow</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1 flex items-center gap-2">
            <KanbanSquare className="h-5 w-5" /> Task Board
          </h1>
        </div>
        <form onSubmit={addCard} className="flex gap-2">
          <input
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 h-9 text-xs w-56 outline-none"
            placeholder="New task title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <OpsButton type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Add Task</OpsButton>
        </form>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {BOARD_COLS.map((col) => {
            const colCards = cards.filter((c) => c.column === col.id);
            return (
              <div key={col.id} className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 space-y-3 min-h-[260px]">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold">{col.label}</span>
                  <OpsBadge tone="neutral">{colCards.length}</OpsBadge>
                </div>
                <SortableContext items={colCards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2.5">
                    {colCards.map((c) => <SortableBoardCard key={c.id} card={c} onSelect={setSelected} />)}
                  </div>
                </SortableContext>
              </div>
            );
          })}
        </div>
      </DndContext>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-[var(--surface)] h-full p-6 border-l border-[var(--border)] space-y-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-lg font-bold">{selected.title}</h2>
              <button type="button" onClick={() => setSelected(null)}><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs text-[var(--ink-muted)]">{selected.description || 'No description added yet.'}</p>
            <div className="space-y-2">
              <div className="ops-caption">Move Column</div>
              <div className="flex flex-wrap gap-2">
                {BOARD_COLS.map((col) => (
                  <OpsButton key={col.id} size="sm" variant={selected.column === col.id ? 'primary' : 'outline'} onClick={() => moveCard(selected, col.id)}>
                    {col.label}
                  </OpsButton>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- CALENDAR (15/19-24_Calendar) -------------------- */
export function CalendarPage() {
  const [events, setEvents] = useState<CalendarEventRecord[]>([]);
  const [view, setView] = useState<'DAY' | 'WEEK' | 'MONTH' | 'YEAR'>('MONTH');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<CalendarEventRecord['category']>('PAPER');

  const load = useCallback(async () => {
    try {
      const res = await opsFetch<{ events: CalendarEventRecord[] }>('/api/ops/calendar');
      setEvents(res.events || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await opsFetch('/api/ops/calendar', {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim(),
        category,
        startsAt: `${date}T08:00:00+05:30`,
        endsAt: `${date}T11:00:00+05:30`,
        scope: 'public',
        isPublic: true,
      }),
    });
    setTitle('');
    toast.success('Event scheduled.');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Master Timetable</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1 flex items-center gap-2">
            <CalendarDays className="h-5 w-5" /> Exam &amp; Class Calendar
          </h1>
        </div>
        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          {(['DAY', 'WEEK', 'MONTH', 'YEAR'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-full px-3 py-1 font-medium ${view === v ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]'}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <OpsCard className="p-4">
        <form onSubmit={addEvent} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <input className="md:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Event title (e.g. 2027 Physics Paper 05)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex gap-2">
            <input type="date" className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={date} onChange={(e) => setDate(e.target.value)} />
            <select className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-2 text-xs" value={category} onChange={(e) => setCategory(e.target.value as CalendarEventRecord['category'])}>
              <option value="PAPER">Paper</option>
              <option value="CLASS">Class</option>
              <option value="SEMINAR">Seminar</option>
              <option value="DEADLINE">Deadline</option>
              <option value="OPS">Ops</option>
            </select>
          </div>
          <OpsButton type="submit" className="h-9 rounded-xl"><Plus className="h-3.5 w-3.5" /> Add Event</OpsButton>
        </form>
      </OpsCard>

      <div className={`grid gap-4 ${view === 'YEAR' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
        {events.map((ev) => (
          <OpsCard key={ev.id} className="p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <OpsBadge tone={ev.category === 'PAPER' ? 'amber' : 'mint'}>{ev.category}</OpsBadge>
              <span className="font-mono text-[10px] text-[var(--ink-muted)]">{String(ev.startsAt).slice(0, 10)}</span>
            </div>
            <div className="text-sm font-semibold">{ev.title}</div>
            {ev.description && <div className="text-xs text-[var(--ink-muted)]">{ev.description}</div>}
          </OpsCard>
        ))}
        {events.length === 0 && (
          <OpsCard className="col-span-full p-8 text-center text-xs text-[var(--ink-muted)]">No calendar events scheduled yet.</OpsCard>
        )}
      </div>
    </div>
  );
}

/* -------------------- COMMUNICATIONS (02/04/05_Email + 11/25_Chat) -------------------- */
export function CommunicationsPage() {
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [channel, setChannel] = useState<'EMAIL' | 'CHAT' | 'ANNOUNCEMENT'>('EMAIL');
  const [subject, setSubject] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('all-2027-students@meridian.edu.lk');
  const [body, setBody] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await opsFetch<{ messages: MessageRecord[] }>('/api/ops/messages');
      setMessages(res.messages || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    await opsFetch('/api/ops/messages', {
      method: 'POST',
      body: JSON.stringify({ channel, subject, recipientEmail, body }),
    });
    setSubject('');
    setBody('');
    toast.success(`${channel} logged and dispatched.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Unified Inbox</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1">Email, Announcements &amp; Chat</h1>
        </div>
        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          {(['EMAIL', 'ANNOUNCEMENT', 'CHAT'] as const).map((c) => (
            <button key={c} type="button" onClick={() => setChannel(c)} className={`rounded-full px-3 py-1 font-medium ${channel === c ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <OpsCard className="lg:col-span-5 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            {channel === 'CHAT' ? <MessageSquare className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
            Compose {channel}
          </div>
          <form onSubmit={sendMsg} className="space-y-3">
            {channel !== 'CHAT' && (
              <>
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Recipient or batch group" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Subject line" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </>
            )}
            <textarea rows={5} className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs outline-none" placeholder="Write a clear, helpful message..." value={body} onChange={(e) => setBody(e.target.value)} />
            <OpsButton type="submit" className="w-full h-10 rounded-xl"><Send className="h-4 w-4" /> Send Message</OpsButton>
          </form>
        </OpsCard>

        <OpsCard className="lg:col-span-7 p-5 space-y-3">
          <div className="text-sm font-semibold">Recent Threads ({messages.length})</div>
          <div className="space-y-2.5 max-h-[440px] overflow-y-auto">
            {messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <OpsBadge tone={m.channel === 'ANNOUNCEMENT' ? 'mint' : 'neutral'}>{m.channel}</OpsBadge>
                    <span className="text-xs font-semibold">{m.subject || m.senderName}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">{String(m.createdAt).slice(0, 16).replace('T', ' ')}</span>
                </div>
                <p className="text-xs text-[var(--ink-muted)]">{m.body}</p>
              </div>
            ))}
            {messages.length === 0 && <div className="text-xs text-[var(--ink-muted)] py-8 text-center">No messages yet.</div>}
          </div>
        </OpsCard>
      </div>
    </div>
  );
}

/* -------------------- CONTACTS / STUDENTS / NIC / TUTES (03/06/09) -------------------- */
export function ContactsVerificationsPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [tutes, setTutes] = useState<TuteDispatchRecord[]>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [subTab, setSubTab] = useState<'ROSTER' | 'VERIFY' | 'TUTES'>('ROSTER');
  const [tuteTitle, setTuteTitle] = useState('');
  const [tuteTracking, setTuteTracking] = useState('');

  const load = useCallback(async () => {
    try {
      const [uRes, tRes] = await Promise.all([
        opsFetch<{ users: UserProfile[] }>('/api/ops/users'),
        opsFetch<{ dispatches: TuteDispatchRecord[] }>('/api/ops/tutes'),
      ]);
      setUsers(uRes.users || []);
      setTutes(tRes.dispatches || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const verifyUser = async (uid: string, status: 'APPROVED' | 'REJECTED') => {
    await opsFetch(`/api/ops/users/${uid}/verify`, {
      method: 'POST',
      body: JSON.stringify({ status, note: status === 'APPROVED' ? 'NIC and photo verified.' : 'Please upload a clearer photo.' }),
    });
    toast.success(`Profile marked ${status}.`);
    await load();
  };

  const addTute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tuteTitle.trim()) return;
    await opsFetch('/api/ops/tutes', {
      method: 'POST',
      body: JSON.stringify({
        ownerId: users[0]?.uid || 'student',
        studentId: users[0]?.studentId || 'MRD-27-PHY-0001',
        studentName: users[0]?.displayName || 'Student',
        title: tuteTitle.trim(),
        monthKey: new Date().toISOString().slice(0, 7),
        method: 'SPEED_POST',
        trackingCode: tuteTracking.trim() || `SL-${String(Date.now()).slice(-6)}`,
        destination: 'Colombo Hub',
        status: 'IN_TRANSIT',
      }),
    });
    setTuteTitle('');
    setTuteTracking('');
    toast.success('Dispatch logged.');
    await load();
  };

  const columns = useMemo<ColumnDef<UserProfile>[]>(
    () => [
      { header: 'Student ID', accessorKey: 'studentId', cell: (i) => <span className="font-mono font-semibold">{String(i.getValue() || '-')}</span> },
      { header: 'Name', accessorKey: 'displayName' },
      { header: 'District', accessorKey: 'districtId' },
      { header: 'Batch', accessorKey: 'batchYear' },
      {
        header: 'Verification',
        accessorKey: 'verificationStatus',
        cell: (i) => {
          const val = String(i.getValue() || 'UNSUBMITTED');
          return <OpsBadge tone={val === 'APPROVED' ? 'mint' : val === 'PENDING' ? 'amber' : 'neutral'}>{val}</OpsBadge>;
        },
      },
      { header: 'Points', accessorKey: 'rewardPoints', cell: (i) => <span className="font-mono">{String(i.getValue() || 0)}</span> },
    ],
    []
  );

  const table = useReactTable({
    data: users,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const pendingUsers = users.filter((u) => u.verificationStatus === 'PENDING');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Student Directory</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1 flex items-center gap-2">
            <Users className="h-5 w-5" /> Students, IDs &amp; Tute Dispatches
          </h1>
        </div>
        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
          {(['ROSTER', 'VERIFY', 'TUTES'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setSubTab(t)} className={`rounded-full px-3 py-1 font-medium ${subTab === t ? 'bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'text-[var(--ink-muted)]'}`}>
              {t === 'VERIFY' ? `Verify (${pendingUsers.length})` : t === 'TUTES' ? `Tutes (${tutes.length})` : 'Roster'}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'ROSTER' && (
        <OpsCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-4 h-9 text-xs w-64 outline-none"
              placeholder="Search name, ID, district..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {table.getAllLeafColumns().map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={col.getToggleVisibilityHandler()}
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono ${col.getIsVisible() ? 'border-[var(--cta-bg)] bg-[var(--cta-bg)] text-[var(--cta-ink)]' : 'border-[var(--border)] text-[var(--ink-muted)]'}`}
                >
                  {String(col.columnDef.header)}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-[var(--border)] ops-caption">
                    {hg.headers.map((h) => <th key={h.id} className="py-2 pr-4">{flexRender(h.column.columnDef.header, h.getContext())}</th>)}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--border)]/60">
                    {row.getVisibleCells().map((cell) => <td key={cell.id} className="py-2.5 pr-4">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={6} className="py-8 text-center text-[var(--ink-muted)]">No student profiles registered yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </OpsCard>
      )}

      {subTab === 'VERIFY' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingUsers.map((u) => (
            <OpsCard key={u.uid} className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-semibold">{u.displayName}</div>
                  <div className="font-mono text-xs text-[var(--ink-muted)]">{u.studentId || 'Pending ID'} · NIC: {u.nic || 'Missing'}</div>
                </div>
                <OpsBadge tone="amber">PENDING</OpsBadge>
              </div>
              <div className="text-xs text-[var(--ink-muted)]">{u.school || 'School not set'} · {u.districtId || 'District not set'} · {u.phone || 'Phone not set'}</div>
              <div className="flex gap-2">
                <OpsButton size="sm" onClick={() => verifyUser(u.uid, 'APPROVED')}><CheckCircle2 className="h-3.5 w-3.5" /> Approve ID Card</OpsButton>
                <OpsButton size="sm" variant="outline" onClick={() => verifyUser(u.uid, 'REJECTED')}>Request Re-upload</OpsButton>
              </div>
            </OpsCard>
          ))}
          {pendingUsers.length === 0 && (
            <OpsCard className="col-span-full p-8 text-center text-xs text-[var(--ink-muted)]">All student verification requests are cleared.</OpsCard>
          )}
        </div>
      )}

      {subTab === 'TUTES' && (
        <div className="space-y-4">
          <OpsCard className="p-4">
            <form onSubmit={addTute} className="flex flex-wrap gap-3">
              <input className="flex-1 min-w-[180px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Tute pack title" value={tuteTitle} onChange={(e) => setTuteTitle(e.target.value)} />
              <input className="w-44 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs" placeholder="Tracking code" value={tuteTracking} onChange={(e) => setTuteTracking(e.target.value)} />
              <OpsButton type="submit" size="sm"><Truck className="h-3.5 w-3.5" /> Log Dispatch</OpsButton>
            </form>
          </OpsCard>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tutes.map((t) => (
              <OpsCard key={t.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold">{t.trackingCode}</span>
                  <OpsBadge tone={t.status === 'CONFIRMED' ? 'mint' : 'blue'}>{t.status}</OpsBadge>
                </div>
                <div className="font-semibold text-sm">{t.title}</div>
                <div className="text-[var(--ink-muted)]">{t.studentName} · {t.method}</div>
              </OpsCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- FORM STUDIO (29_Forms) -------------------- */
const FIELD_TYPES: Array<{ type: FormFieldType; label: string }> = [
  { type: 'short_text', label: 'Short Text' },
  { type: 'long_text', label: 'Long Text' },
  { type: 'sl_nic', label: 'Sri Lankan NIC' },
  { type: 'sl_phone', label: 'SL Phone (+94)' },
  { type: 'email', label: 'Email' },
  { type: 'select', label: 'Dropdown' },
  { type: 'radio', label: 'Single Choice' },
  { type: 'file_upload', label: 'File Upload' },
  { type: 'center_slot_picker', label: 'Center Slot Picker' },
  { type: 'signature_pad', label: 'Signature Pad' },
  { type: 'rating', label: 'Rating Scale' },
];

export function FormStudioPage() {
  const [forms, setForms] = useState<FormDefinition[]>([]);
  const [active, setActive] = useState<FormDefinition | null>(null);
  const [responses, setResponses] = useState<FormResponseRecord[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await opsFetch<{ forms: FormDefinition[] }>('/api/ops/forms');
      setForms(res.forms || []);
      if (!active && res.forms?.length) setActive(res.forms[0]);
    } catch {
      // ignore
    }
  }, [active]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!active) return;
    opsFetch<{ responses: FormResponseRecord[] }>(`/api/ops/forms/${active.id}/responses`)
      .then((r) => setResponses(r.responses || []))
      .catch(() => setResponses([]));
  }, [active]);

  const addField = (type: FormFieldType, label: string) => {
    if (!active) return;
    const field: FormFieldDef = { id: `fld_${Date.now()}`, type, label, required: false };
    const pages = active.pages?.length ? active.pages.map((p, i) => (i === 0 ? { ...p, fields: [...p.fields, field] } : p)) : [{ id: 'p1', title: 'Page 1', fields: [field] }];
    setActive({ ...active, pages });
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    if (!active?.pages?.[0]) return;
    const fields = [...active.pages[0].fields];
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    [fields[idx], fields[target]] = [fields[target], fields[idx]];
    setActive({ ...active, pages: [{ ...active.pages[0], fields }, ...active.pages.slice(1)] });
  };

  const removeField = (id: string) => {
    if (!active?.pages?.[0]) return;
    const fields = active.pages[0].fields.filter((f) => f.id !== id);
    setActive({ ...active, pages: [{ ...active.pages[0], fields }, ...active.pages.slice(1)] });
  };

  const saveForm = async () => {
    if (!active) return;
    await opsFetch('/api/ops/forms', { method: 'POST', body: JSON.stringify(active) });
    toast.success('Form saved and published.');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Form Studio</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" /> Multi-Page Form Builder
          </h1>
        </div>
        {active && (
          <div className="flex gap-2">
            <OpsButton variant="outline" size="sm" onClick={() => opsDownload(`/api/ops/forms/${active.id}/export.csv`, `${active.slug}-responses.csv`)}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </OpsButton>
            <OpsButton size="sm" onClick={saveForm}>Save &amp; Publish</OpsButton>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <OpsCard className="xl:col-span-3 p-4 space-y-4">
          <div className="space-y-1.5">
            <div className="ops-caption">Templates &amp; Forms</div>
            {forms.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActive(f)}
                className={`w-full text-left rounded-xl px-3 py-2 text-xs font-medium transition ${active?.id === f.id ? 'bg-[var(--mint-active-bg)] text-[var(--mint-active-ink)]' : 'hover:bg-[var(--surface-muted)]'}`}
              >
                {f.title}
              </button>
            ))}
          </div>
          <div className="border-t border-[var(--border)] pt-3 space-y-1.5">
            <div className="ops-caption">Add Field Block</div>
            <div className="flex flex-wrap gap-1.5">
              {FIELD_TYPES.map((ft) => (
                <button key={ft.type} type="button" onClick={() => addField(ft.type, ft.label)} className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] hover:border-[#76FB91]">
                  + {ft.label}
                </button>
              ))}
            </div>
          </div>
        </OpsCard>

        <OpsCard className="xl:col-span-5 p-5 space-y-3">
          {active ? (
            <>
              <input className="w-full text-lg font-bold bg-transparent outline-none border-b border-[var(--border)] pb-2" value={active.title} onChange={(e) => setActive({ ...active, title: e.target.value })} />
              <div className="space-y-2.5">
                {(active.pages?.[0]?.fields || []).map((f, idx) => (
                  <div key={f.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <input
                        className="w-full bg-transparent text-xs font-semibold outline-none"
                        value={f.label}
                        onChange={(e) => {
                          const fields = active.pages[0].fields.map((it) => (it.id === f.id ? { ...it, label: e.target.value } : it));
                          setActive({ ...active, pages: [{ ...active.pages[0], fields }, ...active.pages.slice(1)] });
                        }}
                      />
                      <div className="ops-caption mt-0.5">{f.type} {f.required ? '· required' : ''}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveField(idx, -1)} className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => moveField(idx, 1)} className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)]"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => removeField(f.id)} className="p-1 text-[var(--ink-muted)] hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-xs text-[var(--ink-muted)] py-8 text-center">Select a form template to edit.</div>
          )}
        </OpsCard>

        <OpsCard className="xl:col-span-4 p-5 space-y-3">
          <div className="text-sm font-semibold">Recent Responses ({responses.length})</div>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {responses.map((r) => (
              <div key={r.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold">{r.respondentEmail || 'Guest'}</span>
                  <OpsBadge tone="mint">{r.status}</OpsBadge>
                </div>
                <div className="text-[var(--ink-muted)] truncate">{Object.values(r.answers || {}).join(' · ')}</div>
              </div>
            ))}
            {responses.length === 0 && <div className="text-xs text-[var(--ink-muted)] py-6 text-center">No submissions yet.</div>}
          </div>
        </OpsCard>
      </div>
    </div>
  );
}

/* -------------------- GOVERNANCE, RBAC, AUDIT & SANDBOX (12/18/26/27) -------------------- */
export function GovernancePage() {
  const { hasMinRank, refreshOverview } = useOps();
  const [roles, setRoles] = useState<StaffRoleRecord[]>([]);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<RoleTier>('MARKING_PANELIST');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [rRes, aRes] = await Promise.all([
      opsFetch<{ roles: StaffRoleRecord[] }>('/api/ops/roles').catch(() => ({ roles: [] })),
      opsFetch<{ logs: AuditLogRecord[] }>('/api/ops/audit').catch(() => ({ logs: [] })),
    ]);
    setRoles(rRes.roles || []);
    setLogs(aRes.logs || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const assignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid.trim() || !email.trim()) return;
    await opsFetch('/api/ops/roles', { method: 'POST', body: JSON.stringify({ uid: uid.trim(), email: email.trim(), role }) });
    setUid('');
    setEmail('');
    toast.success('Staff role assigned.');
    await load();
  };

  const handleSeedSandbox = async () => {
    setBusy(true);
    try {
      await opsFetch('/api/ops/sandbox/seed', { method: 'POST' });
      toast.success('Pilot sandbox seeded with sample courses, exams, and unmarked scripts.');
      await refreshOverview();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleWipeSandbox = async () => {
    setBusy(true);
    try {
      const res = await opsFetch<{ deleted: number }>('/api/ops/sandbox/wipe', { method: 'POST' });
      toast.success(`Removed ${res.deleted} pilot sample records.`);
      await refreshOverview();
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Wipe failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="ops-caption">Governance &amp; Security</div>
          <h1 className="text-2xl font-bold tracking-tight mt-1 flex items-center gap-2">
            <Shield className="h-5 w-5" /> Roles, Audit Logs &amp; Sandbox
          </h1>
        </div>
        <a href="/docs/Meridian_Academy_Documentation.pdf" target="_blank" rel="noreferrer">
          <OpsButton variant="outline" size="sm"><FileText className="h-3.5 w-3.5" /> Academy Handbook (PDF)</OpsButton>
        </a>
      </div>

      {hasMinRank('SUPER_ADMIN') && (
        <OpsCard className="synetica-aurora p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold"><Database className="h-4 w-4" /> Pilot Sandbox Controls</div>
            <p className="text-xs text-[var(--ink-muted)] max-w-xl">
              Load realistic sample papers, students, unmarked scripts, and bank slips to test every workflow end to end, then wipe them cleanly when launching.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OpsButton onClick={handleSeedSandbox} disabled={busy}>
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} /> Seed Pilot Sandbox
            </OpsButton>
            <HoldToConfirmButton label="Hold to Wipe Sandbox" onConfirm={handleWipeSandbox} disabled={busy} className="h-9 rounded-full" />
          </div>
        </OpsCard>
      )}

      {hasMinRank('SUPER_ADMIN') && (
        <OpsCard className="p-5 space-y-4">
          <div className="text-sm font-semibold">8-Tier Staff Role Assignments ({roles.length})</div>
          <form onSubmit={assignRole} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs" placeholder="User UID" value={uid} onChange={(e) => setUid(e.target.value)} />
            <input className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Google Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <select className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={role} onChange={(e) => setRole(e.target.value as RoleTier)}>
              <option value="ACADEMY_DIRECTOR">Academy Director</option>
              <option value="PROVINCIAL_COORDINATOR">Provincial Coordinator</option>
              <option value="CENTER_HEAD">Center Head</option>
              <option value="SUBJECT_LEAD">Subject Lead</option>
              <option value="MARKING_PANELIST">Marking Panelist</option>
              <option value="HALL_INVIGILATOR">Hall Invigilator</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            <OpsButton type="submit" className="h-9 rounded-xl">Assign Role</OpsButton>
          </form>
          <div className="space-y-2">
            {roles.map((r) => (
              <div key={r.uid} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold">{r.email}</div>
                  <div className="font-mono text-[10px] text-[var(--ink-muted)]">{r.uid}</div>
                </div>
                <OpsBadge tone="mint">{r.role}</OpsBadge>
              </div>
            ))}
          </div>
        </OpsCard>
      )}

      <OpsCard className="p-5 space-y-3">
        <div className="text-sm font-semibold">Recent Audit Trail ({logs.length})</div>
        <div className="space-y-2 max-h-[360px] overflow-y-auto">
          {logs.map((l) => (
            <div key={l.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <OpsBadge tone="neutral">{l.action}</OpsBadge>
                  <span className="font-medium">{l.summary}</span>
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{l.actorEmail} · {l.targetPath}</div>
              </div>
              <span className="font-mono text-[10px] text-[var(--ink-muted)]">{String(l.createdAt).slice(0, 19).replace('T', ' ')}</span>
            </div>
          ))}
          {logs.length === 0 && <div className="text-xs text-[var(--ink-muted)] py-6 text-center">No audit events recorded yet.</div>}
        </div>
      </OpsCard>
    </div>
  );
}
