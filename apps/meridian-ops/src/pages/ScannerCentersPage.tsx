import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Building2,
  Camera,
  CheckCircle2,
  CloudUpload,
  Download,
  ImagePlus,
  QrCode,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { verifySignedQrInBrowser, type ExamCenter } from '@meridian/shared';
import { opsFetch } from '@/lib/opsClient';
import { useOps } from '@/context/OpsContext';
import { OpsBadge, OpsButton, OpsCard } from '@/components/OpsPrimitives';

interface CachedRosterItem {
  uid: string;
  studentId?: string;
  displayName: string;
  batchYear?: string;
  centerId?: string;
  verificationStatus?: string;
  hasPaidActive: boolean;
}

interface PendingScan {
  id: string;
  token?: string;
  studentId: string;
  centerId: string;
  scriptBarcode?: string;
  result: string;
  scannedAt: string;
}

const CACHE_KEY = 'meridian_scanner_cache_v1';
const QUEUE_KEY = 'meridian_scanner_queue_v1';

export function ScannerCentersPage({ tab }: { tab: 'scanner' | 'centers' }) {
  const { publicKeySpkiB64Url, overview } = useOps();
  const [roster, setRoster] = useState<CachedRosterItem[]>([]);
  const [pubKey, setPubKey] = useState(publicKeySpkiB64Url);
  const [queue, setQueue] = useState<PendingScan[]>([]);
  const [tokenInput, setTokenInput] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedCenter, setSelectedCenter] = useState('c001');
  const [scanResult, setScanResult] = useState<{ status: 'OK' | 'WARN' | 'ERR'; title: string; detail: string } | null>(null);
  const [centers, setCenters] = useState<ExamCenter[]>(overview?.centers || []);
  const [newCenterName, setNewCenterName] = useState('');
  const [newCenterCity, setNewCenterCity] = useState('');
  const [newCenterDistrict, setNewCenterDistrict] = useState('colombo');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CACHE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.pubKey) setPubKey(parsed.pubKey);
        if (Array.isArray(parsed.roster)) setRoster(parsed.roster);
      }
      const q = localStorage.getItem(QUEUE_KEY);
      if (q) setQueue(JSON.parse(q));
    } catch {
      // ignore storage issues
    }
  }, []);

  const loadCenters = useCallback(async () => {
    try {
      const res = await opsFetch<{ centers: ExamCenter[] }>('/api/ops/centers');
      setCenters(res.centers || []);
    } catch {
      // fallback to overview centers
    }
  }, []);

  useEffect(() => {
    if (tab === 'centers') loadCenters();
  }, [tab, loadCenters]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const persistQueue = (items: PendingScan[]) => {
    setQueue(items);
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  };

  const verifyToken = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      if (trimmed.startsWith('MRD1.')) {
        if (!pubKey) {
          setScanResult({ status: 'WARN', title: 'Sync Roster First', detail: 'Click Sync Offline Roster to fetch the academy verification key.' });
          return;
        }
        const check = await verifySignedQrInBrowser(trimmed, pubKey);
        if (!check.valid || !check.payload) {
          setScanResult({ status: 'ERR', title: 'Invalid Signature', detail: check.reason || 'This pass could not be verified.' });
          return;
        }
        const match = roster.find((r) => r.studentId === check.payload!.sid || r.uid === check.payload!.uid);
        const resultLabel = match?.hasPaidActive ? 'VERIFIED_PAID' : 'VERIFIED_UNPAID';
        setScanResult({
          status: match?.hasPaidActive ? 'OK' : 'WARN',
          title: `${check.payload.sid} · ${match?.hasPaidActive ? 'Cleared for Entry' : 'Fee Check Needed'}`,
          detail: `${match?.displayName || 'Registered Student'} · Batch ${check.payload.batch} · Verified offline with signed pass.`,
        });
        const scan: PendingScan = {
          id: `scn_${Date.now()}`,
          token: trimmed,
          studentId: check.payload.sid,
          centerId: selectedCenter,
          scriptBarcode: barcodeInput.trim() || undefined,
          result: resultLabel,
          scannedAt: new Date().toISOString(),
        };
        persistQueue([scan, ...queue]);
        toast.success(`Logged ${check.payload.sid}`);
      } else {
        const match = roster.find((r) => (r.studentId || '').toUpperCase() === trimmed.toUpperCase());
        setScanResult({
          status: match ? (match.hasPaidActive ? 'OK' : 'WARN') : 'ERR',
          title: match ? `${match.studentId} · ${match.displayName}` : 'ID Not Found in Cache',
          detail: match
            ? match.hasPaidActive ? 'Paid enrollment found in offline cache.' : 'Found in roster, pending monthly payment.'
            : 'Sync offline roster or verify the printed Student ID.',
        });
      }
    },
    [pubKey, roster, selectedCenter, barcodeInput, queue]
  );

  const handleSyncRoster = async () => {
    try {
      const res = await opsFetch<{ publicKeySpkiB64Url: string; roster: CachedRosterItem[] }>('/api/ops/scanner/sync');
      setPubKey(res.publicKeySpkiB64Url);
      setRoster(res.roster || []);
      localStorage.setItem(CACHE_KEY, JSON.stringify({ pubKey: res.publicKeySpkiB64Url, roster: res.roster }));
      toast.success(`Cached ${res.roster.length} student passes for offline gate scanning.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sync failed.');
    }
  };

  const handleUploadScans = async () => {
    if (!queue.length) return;
    try {
      const res = await opsFetch<{ results: unknown[] }>('/api/ops/scanner/sync-scans', {
        method: 'POST',
        body: JSON.stringify({ scans: queue }),
      });
      toast.success(`Synced ${res.results.length} attendance records.`);
      persistQueue([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed — scans remain safely queued.');
    }
  };

  const handleStartCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const scanFrame = () => {
          if (!videoRef.current || !ctx || videoRef.current.readyState !== 4) {
            rafRef.current = requestAnimationFrame(scanFrame);
            return;
          }
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          ctx.drawImage(videoRef.current, 0, 0);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(img.data, img.width, img.height);
          if (code?.data) {
            verifyToken(code.data);
            stopCamera();
            return;
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };
        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      toast.error('Camera unavailable. Upload a QR screenshot or paste the pass code below.');
    }
  };

  const handleImageScan = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(data.data, data.width, data.height);
        if (code?.data) {
          setTokenInput(code.data);
          verifyToken(code.data);
        } else {
          toast.error('No readable QR code found in that image.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCenterName.trim()) return;
    try {
      await opsFetch('/api/ops/centers', {
        method: 'POST',
        body: JSON.stringify({
          name: newCenterName.trim(),
          city: newCenterCity.trim() || 'Colombo',
          districtId: newCenterDistrict,
          provinceId: 'western',
          address: `${newCenterCity.trim() || 'Colombo'}, Sri Lanka`,
          phone: '011-0000000',
          telegramHandle: '@meridian_hub',
          mapsUrl: 'https://maps.google.com',
          openDays: ['Sa', 'Su'],
          slots: ['08:00 - 11:00'],
          capacity: 250,
          active: true,
        }),
      });
      toast.success('Exam center added.');
      setNewCenterName('');
      setNewCenterCity('');
      await loadCenters();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save center.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="ops-caption">Field Operations</div>
        <h1 className="text-2xl font-bold tracking-tight mt-1">
          {tab === 'scanner' ? 'Offline Gate Pass Scanner' : 'Exam Centers Directory'}
        </h1>
      </div>

      {tab === 'scanner' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <OpsCard className="lg:col-span-7 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <QrCode className="h-4 w-4" /> Verify Student ID Pass
              </div>
              <OpsBadge tone={navigator.onLine ? 'mint' : 'amber'}>
                {navigator.onLine ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {navigator.onLine ? 'Online Ready' : 'Offline Mode'}
              </OpsBadge>
            </div>

            <div className="flex flex-wrap gap-2">
              <OpsButton variant="outline" size="sm" onClick={handleSyncRoster}>
                <Download className="h-3.5 w-3.5" /> Sync Offline Roster ({roster.length})
              </OpsButton>
              <OpsButton variant="outline" size="sm" onClick={cameraActive ? stopCamera : handleStartCamera}>
                <Camera className="h-3.5 w-3.5" /> {cameraActive ? 'Stop Camera' : 'Open Camera'}
              </OpsButton>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium hover:bg-[var(--surface-muted)]">
                <ImagePlus className="h-3.5 w-3.5" /> Scan QR Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImageScan(e.target.files[0])} />
              </label>
            </div>

            {cameraActive && (
              <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-black aspect-video">
                <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="ops-caption block mb-1">Exam Center</label>
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={selectedCenter} onChange={(e) => setSelectedCenter(e.target.value)} />
              </div>
              <div>
                <label className="ops-caption block mb-1">Paper Script Barcode (Optional)</label>
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 font-mono text-xs" placeholder="SCR-2027-001" value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="ops-caption block">Signed QR Token (MRD1...) or Printed Student ID</label>
              <textarea
                rows={2}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="MRD1.eyJzaWQiOiJNUkQtMjctUEhZLTAwMDEi..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 font-mono text-xs outline-none"
              />
              <OpsButton onClick={() => verifyToken(tokenInput)} className="w-full h-10 rounded-xl">
                Verify Pass
              </OpsButton>
            </div>

            {scanResult && (
              <div
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  scanResult.status === 'OK'
                    ? 'border-emerald-400/50 bg-emerald-500/10'
                    : scanResult.status === 'WARN'
                    ? 'border-amber-400/50 bg-amber-500/10'
                    : 'border-red-400/50 bg-red-500/10'
                }`}
              >
                {scanResult.status === 'OK' ? <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" /> : <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0" />}
                <div>
                  <div className="text-sm font-bold">{scanResult.title}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">{scanResult.detail}</div>
                </div>
              </div>
            )}
          </OpsCard>

          <OpsCard className="lg:col-span-5 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Pending Offline Scans ({queue.length})</div>
              <OpsButton size="sm" onClick={handleUploadScans} disabled={!queue.length}>
                <CloudUpload className="h-3.5 w-3.5" /> Upload Queue
              </OpsButton>
            </div>
            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              {queue.length === 0 ? (
                <div className="text-xs text-[var(--ink-muted)] py-8 text-center">No unsynced scans waiting.</div>
              ) : (
                queue.map((q) => (
                  <div key={q.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-semibold">{q.studentId}</div>
                      <div className="text-[var(--ink-muted)]">{q.centerId} · {new Date(q.scannedAt).toLocaleTimeString()}</div>
                    </div>
                    <OpsBadge tone={q.result === 'VERIFIED_PAID' ? 'mint' : 'amber'}>{q.result}</OpsBadge>
                  </div>
                ))
              )}
            </div>
          </OpsCard>
        </div>
      ) : (
        <div className="space-y-5">
          <OpsCard className="p-5">
            <form onSubmit={handleAddCenter} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="ops-caption block mb-1">Center Name</label>
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="e.g. Nugegoda Main Hall" value={newCenterName} onChange={(e) => setNewCenterName(e.target.value)} />
              </div>
              <div>
                <label className="ops-caption block mb-1">City</label>
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" placeholder="Nugegoda" value={newCenterCity} onChange={(e) => setNewCenterCity(e.target.value)} />
              </div>
              <div>
                <label className="ops-caption block mb-1">District</label>
                <input className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs" value={newCenterDistrict} onChange={(e) => setNewCenterDistrict(e.target.value)} />
              </div>
              <OpsButton type="submit" className="h-9 rounded-xl">Add / Update Center</OpsButton>
            </form>
          </OpsCard>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {centers.map((c) => (
              <OpsCard key={c.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
                    <div className="text-sm font-semibold">{c.name}</div>
                  </div>
                  <OpsBadge tone="mint">{c.id.toUpperCase()}</OpsBadge>
                </div>
                <div className="text-xs text-[var(--ink-muted)]">{c.city} · {c.address}</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(c.openDays || []).map((d) => (
                    <span key={d} className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px]">
                      {d}
                    </span>
                  ))}
                  <span className="ml-auto font-mono text-[10px] text-[var(--ink-muted)]">Cap {c.capacity}</span>
                </div>
              </OpsCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
