import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import {
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  GraduationCap,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  UploadCloud,
} from 'lucide-react';
import { DISTRICTS, EXAM_CENTERS, PROVINCES, getCenterById } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function ProfileIdPage() {
  const { user, profile, refreshProfile, login } = useApp();
  const [signedToken, setSignedToken] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const [saving, setSaving] = useState(false);

  // Onboarding / Verification Center edit fields
  const [phone, setPhone] = useState(profile?.phone || '');
  const [nic, setNic] = useState(profile?.nic || '');
  const [school, setSchool] = useState(profile?.school || '');
  const [provinceId, setProvinceId] = useState(profile?.provinceId || 'WP');
  const [districtId, setDistrictId] = useState(profile?.districtId || 'colombo');
  const [centerId, setCenterId] = useState(profile?.centerId || 'c001');
  const [batchYear, setBatchYear] = useState(profile?.batchYear || '2027');

  useEffect(() => {
    if (profile) {
      setPhone(profile.phone || '');
      setNic(profile.nic || '');
      setSchool(profile.school || '');
      setProvinceId(profile.provinceId || 'WP');
      setDistrictId(profile.districtId || 'colombo');
      setCenterId(profile.centerId || 'c001');
      setBatchYear(profile.batchYear || '2027');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ token: string; studentId: string }>('/api/me/id-pass')
      .then(async (res) => {
        setSignedToken(res.token);
        const url = await QRCode.toDataURL(res.token, {
          margin: 1,
          width: 320,
          errorCorrectionLevel: 'M',
          color: { dark: '#0A0C12', light: '#FFFFFF' },
        });
        setQrDataUrl(url);
      })
      .catch(() => {});
  }, [user, profile?.studentId, profile?.verificationStatus]);

  useEffect(() => {
    const sid = profile?.studentId || 'MRD-27-PHY-0000';
    if (barcodeRef.current) {
      try {
        JsBarcode(barcodeRef.current, sid.replace(/[^A-Z0-9-]/g, ''), {
          format: 'CODE128',
          height: 36,
          width: 1.6,
          displayValue: false,
          margin: 0,
          lineColor: '#0A0C12',
          background: '#FFFFFF',
        });
      } catch {}
    }
  }, [profile?.studentId]);

  const studentId = profile?.studentId || 'PENDING';
  const center = getCenterById(profile?.centerId || centerId);
  const steps = [
    { done: Boolean(profile?.phone), label: `Mobile : ${profile?.phone || 'Not added'}`, sub: profile?.phone ? 'Added' : 'Add your 07x mobile number', icon: Smartphone, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15' },
    { done: Boolean(user?.email), label: `Email : ${user?.email || 'Not signed in'}`, sub: user?.email ? 'Verified via Google' : 'Sign in to verify', icon: Mail, color: 'text-rose-600 bg-rose-50 dark:bg-rose-500/15' },
    { done: Boolean(profile?.photoFileId || user?.photoURL), label: 'Profile Image', sub: profile?.photoFileId || user?.photoURL ? 'Ready for ID card' : 'Upload a clear portrait', icon: Camera, color: 'text-blue-600 bg-blue-50 dark:bg-blue-500/15' },
    { done: Boolean(profile?.nic), label: `NIC : ${profile?.nic || 'Not added'}`, sub: profile?.verificationStatus === 'APPROVED' ? 'APPROVED' : profile?.verificationStatus === 'PENDING' ? 'Pending 24h staff check' : 'Upload NIC front & back', icon: CreditCard, color: 'text-amber-600 bg-amber-50 dark:bg-amber-500/15' },
    { done: Boolean(profile?.districtId), label: `Location : ${center?.city || 'Not selected'}`, sub: profile?.districtId ? 'Center assigned' : 'Pick district & exam center', icon: MapPin, color: 'text-rose-600 bg-rose-50 dark:bg-rose-500/15' },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / 5) * 100);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await login();
      return;
    }
    try {
      setSaving(true);
      await apiFetch('/api/me/profile', {
        method: 'PUT',
        body: JSON.stringify({ phone, nic, school, provinceId, districtId, centerId, batchYear }),
      });
      await refreshProfile();
      toast.success('Verification details saved.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (file: File | undefined, purpose: 'profile_photo' | 'nic_front' | 'nic_back') => {
    if (!file || !user) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('purpose', purpose);
      const res = await apiFetch<{ file: { fileId: string } }>('/api/me/upload', { method: 'POST', body: fd });
      const fieldMap = { profile_photo: 'photoFileId', nic_front: 'nicFrontFileId', nic_back: 'nicBackFileId' };
      await apiFetch('/api/me/profile', { method: 'PUT', body: JSON.stringify({ [fieldMap[purpose]]: res.file.fileId }) });
      await refreshProfile();
      toast.success('Uploaded securely.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSubmitReview = async () => {
    try {
      await apiFetch('/api/me/submit-verification', { method: 'POST' });
      await refreshProfile();
      toast.success('Sent to staff for verification (usually under 24 hours).');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Please complete required details first.');
    }
  };

  // High-res 300-DPI Vertical Portrait PNG Export (exact Echem layout proportions)
  const downloadPortraitId = async () => {
    const canvas = document.createElement('canvas');
    const W = 720;
    const H = 1120;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White base
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Dark geometric header with crisp wave
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 330);
    ctx.quadraticCurveTo(W / 2, 415, 0, 330);
    ctx.closePath();
    ctx.fill();

    // Accent wave stripe
    ctx.strokeStyle = '#76FB91';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 334);
    ctx.quadraticCurveTo(W / 2, 419, W, 334);
    ctx.stroke();

    // Header brand text
    ctx.fillStyle = '#76FB91';
    ctx.beginPath();
    ctx.arc(W / 2, 108, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0A0C12';
    ctx.font = 'bold 42px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', W / 2, 123);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 44px Outfit, sans-serif';
    ctx.fillText('MERIDIAN', W / 2, 208);
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '600 19px JetBrains Mono, monospace';
    ctx.fillText(`${batchYear} BATCH · STUDENT PASS`, W / 2, 240);

    // Portrait frame
    ctx.fillStyle = '#F3F4F6';
    ctx.fillRect(W / 2 - 135, 290, 270, 310);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.strokeRect(W / 2 - 135, 290, 270, 310);

    // Details
    ctx.textAlign = 'left';
    const rows = [
      ['Name', profile?.displayName || user?.displayName || 'Meridian Student'],
      ['NIC No', profile?.nic || 'Not set'],
      ['Contact', profile?.phone || 'Not set'],
      ['Center', `${center?.id || 'c046'} · ${center?.city || 'Online'}`],
    ];
    let ry = 670;
    for (const [k, v] of rows) {
      ctx.fillStyle = '#6B7280';
      ctx.font = '500 22px Plus Jakarta Sans, sans-serif';
      ctx.fillText(k, 68, ry);
      ctx.fillStyle = '#0A0C12';
      ctx.font = '600 22px Plus Jakarta Sans, sans-serif';
      ctx.fillText(`:  ${v.slice(0, 26)}`, 192, ry);
      ry += 42;
    }

    // QR Code
    if (qrDataUrl) {
      const img = new Image();
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, 64, 835, 208, 208);
    }

    // Student ID number block
    ctx.fillStyle = '#6B7280';
    ctx.font = '500 20px Plus Jakarta Sans, sans-serif';
    ctx.fillText('Student ID Number :', 304, 888);
    ctx.fillStyle = '#0A0C12';
    ctx.font = 'bold 34px JetBrains Mono, monospace';
    ctx.fillText(studentId, 304, 938);
    ctx.fillStyle = profile?.verificationStatus === 'APPROVED' ? '#059669' : '#D97706';
    ctx.font = '600 18px JetBrains Mono, monospace';
    ctx.fillText(profile?.verificationStatus === 'APPROVED' ? 'SIGNED · VERIFIED PASS' : 'PROVISIONAL PASS', 304, 980);

    // Bottom bar
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 1072, W, 48);
    ctx.fillStyle = '#76FB91';
    ctx.font = '600 18px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MERIDIAN ACADEMY · SIGNED ED25519 VERIFICATION CARD', W / 2, 1102);

    const url = canvas.toDataURL('image/png', 1.0);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Meridian_ID_${studentId}.png`;
    a.click();
    toast.success('High-res Student ID card downloaded.');
  };

  if (!user) {
    return (
      <Card className="p-10 text-center max-w-lg mx-auto my-8">
        <ShieldCheck className="h-9 w-9 mx-auto text-[#2563EB]" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Sign in to view your Student ID</h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">Complete your 5-step Verification Center to unlock physical exam halls and your signed QR pass.</p>
        <Button variant="dark" size="lg" className="mt-6" onClick={login}>Sign in with Google</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header matching Echem reference layout */}
      <div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">Student Verification</span>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Your Student ID</h1>
          <Badge tone="mint" className="text-xs px-3 py-1">{batchYear} A/L Batch</Badge>
        </div>
        <div className="mt-3 flex items-center gap-3 max-w-2xl">
          <div className="h-1.5 flex-1 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div className="h-full rounded-full bg-rose-600 dark:bg-[#53F2C4] transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums">{doneCount}/5 · {pct}%</span>
        </div>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          {doneCount === 5
            ? 'All details are in — download your official signed Meridian Student ID Card below.'
            : 'Fill in all 5 details to unlock physical exam halls and downloadable papers.'}
        </p>
      </div>

      {/* Main 2-column layout: Verification Center Left + Vertical Portrait ID Card Right */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-[#143338] dark:text-[#65FFDA]">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold">Verification Center</h2>
                  <p className="text-xs text-[var(--ink-muted)]">Complete all steps to unlock your verified badge</p>
                </div>
              </div>
              <Badge tone={doneCount === 5 ? 'mint' : 'amber'}>{doneCount}/5</Badge>
            </div>

            <div className="mt-4 rounded-xl bg-[var(--surface-muted)] px-4 py-3 text-xs text-[var(--ink-muted)]">
              NIC &amp; portrait photos are checked by our team within 24 hours. Keep your Student ID safe — hall staff scan it to log attendance and release 7-day recordings.
            </div>

            <div className="mt-5 divide-y divide-[var(--border)]">
              {steps.map(({ done, label, sub, icon: Icon, color }) => (
                <div key={label} className="flex items-center gap-4 py-3.5">
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', color)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{label}</div>
                    <div className={cn('mt-0.5 inline-flex items-center gap-1 text-xs font-medium', done ? 'text-emerald-600 dark:text-[#53F2C4]' : 'text-[var(--ink-muted)]')}>
                      {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {sub}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Edit Details Form */}
          <Card className="p-6">
            <h3 className="text-sm font-semibold mb-4">Update Your Details &amp; Documents</h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium">Mobile Number</label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0771234567" className="mt-1" />
                </div>
                <div>
                  <label className="text-xs font-medium">Sri Lankan NIC</label>
                  <Input value={nic} onChange={(e) => setNic(e.target.value)} placeholder="200712345678 or 981234567V" className="mt-1" />
                </div>
                <div>
                  <label className="text-xs font-medium">School</label>
                  <Input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="Royal College, Colombo" className="mt-1" />
                </div>
                <div>
                  <label className="text-xs font-medium">A/L Batch Year</label>
                  <Select value={batchYear} onChange={(e) => setBatchYear(e.target.value)} className="mt-1">
                    <option value="2026">2026 A/L</option>
                    <option value="2027">2027 A/L</option>
                    <option value="2028">2028 A/L</option>
                    <option value="2029">2029 A/L</option>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium">Province</label>
                  <Select value={provinceId} onChange={(e) => setProvinceId(e.target.value)} className="mt-1">
                    {PROVINCES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium">District</label>
                  <Select value={districtId} onChange={(e) => setDistrictId(e.target.value)} className="mt-1">
                    {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium">Preferred Exam Center</label>
                  <Select value={centerId} onChange={(e) => setCenterId(e.target.value)} className="mt-1">
                    {EXAM_CENTERS.map((c) => <option key={c.id} value={c.id}>{c.id} — {c.name}</option>)}
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 pt-2">
                {[
                  { label: 'Portrait Photo', purpose: 'profile_photo' as const },
                  { label: 'NIC Front', purpose: 'nic_front' as const },
                  { label: 'NIC Back', purpose: 'nic_back' as const },
                ].map((u) => (
                  <label key={u.purpose} className="cursor-pointer rounded-xl border border-dashed border-[var(--border)] p-3 text-center text-xs hover:border-[#2563EB] flex flex-col items-center gap-1.5">
                    <UploadCloud className="h-4 w-4 text-[var(--ink-muted)]" />
                    <span className="font-medium">{u.label}</span>
                    <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" className="sr-only" onChange={(e) => handleFileUpload(e.target.files?.[0], u.purpose)} />
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button type="submit" variant="dark" disabled={saving}>{saving ? 'Saving...' : 'Save Details'}</Button>
                {profile?.verificationStatus !== 'APPROVED' && (
                  <Button type="button" variant="outline" onClick={handleSubmitReview}>Send for Staff Verification</Button>
                )}
              </div>
            </form>
          </Card>
        </div>

        {/* Right: Vertical Portrait Echem-Style ID Card */}
        <div className="lg:col-span-5 flex flex-col items-center gap-4">
          <div className="relative w-full max-w-[360px]">
            {/* Floating VERIFIED pill */}
            <div className={cn(
              'absolute -top-3 -right-2 z-20 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-wide shadow-md',
              profile?.verificationStatus === 'APPROVED'
                ? 'bg-emerald-500 text-white'
                : 'bg-amber-400 text-black'
            )}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {profile?.verificationStatus === 'APPROVED' ? 'VERIFIED' : profile?.verificationStatus === 'PENDING' ? 'IN REVIEW' : 'PROVISIONAL'}
            </div>

            <div className="overflow-hidden rounded-[26px] border border-[var(--border)] bg-white text-[#0A0C12] shadow-2xl">
              {/* Dark geometric patterned top with wave */}
              <div className="relative bg-[#14161A] px-6 pt-7 pb-14 text-center text-white overflow-hidden">
                <div className="absolute inset-0 opacity-15" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 1px, transparent 12px)' }} />
                <div className="relative z-10 flex flex-col items-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#76FB91] text-black shadow-lg">
                    <GraduationCap className="h-6 w-6 stroke-[2.2]" />
                  </span>
                  <div className="mt-2 font-display text-2xl font-bold tracking-wider">MERIDIAN</div>
                </div>
                <svg viewBox="0 0 360 44" className="absolute bottom-0 left-0 w-full h-11" preserveAspectRatio="none">
                  <path d="M0,12 Q180,48 360,12 L360,44 L0,44 Z" fill="#FFFFFF" />
                  <path d="M0,12 Q180,48 360,12" fill="none" stroke="#76FB91" strokeWidth="5" />
                </svg>
              </div>

              {/* Framed Portrait */}
              <div className="-mt-12 relative z-10 flex justify-center">
                <div className="h-36 w-32 overflow-hidden rounded-2xl border-4 border-white bg-neutral-100 shadow-lg flex items-center justify-center">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={profile?.displayName || 'Student'} className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-display text-3xl font-bold text-neutral-400">
                      {(profile?.displayName || 'M').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              {/* Metadata rows */}
              <div className="px-6 pt-4 pb-3 space-y-1.5 text-xs">
                <div className="flex"><span className="w-20 text-neutral-500">Name</span><span className="font-semibold truncate">: {profile?.displayName || user.displayName}</span></div>
                <div className="flex"><span className="w-20 text-neutral-500">NIC No</span><span className="font-mono font-medium">: {profile?.nic || 'Pending'}</span></div>
                <div className="flex"><span className="w-20 text-neutral-500">Contact</span><span className="font-mono font-medium">: {profile?.phone || 'Pending'}</span></div>
                <div className="flex"><span className="w-20 text-neutral-500">Center</span><span className="font-medium truncate">: {center?.id || 'c046'} · {center?.city || 'Online'}</span></div>
              </div>

              {/* Signed QR + Student ID + 1D Barcode */}
              <div className="px-6 pb-5 pt-2 flex items-center gap-4">
                <div className="shrink-0 rounded-xl border border-neutral-200 p-1.5 bg-white">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Signed Student QR" className="h-24 w-24 block" />
                  ) : (
                    <div className="h-24 w-24 flex items-center justify-center text-[10px] text-neutral-400 font-mono">QR Loading</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-neutral-500">Student ID Number :</div>
                  <div className="font-mono text-base font-bold tracking-tight truncate">{studentId}</div>
                  <div className="mt-2 bg-white">
                    <svg ref={barcodeRef} className="w-full h-9" />
                  </div>
                  <div className="mt-1 font-mono text-[9px] text-neutral-400">
                    {signedToken ? 'Ed25519 Signed Pass' : 'Syncing signature...'}
                  </div>
                </div>
              </div>

              {/* Footer ribbon */}
              <div className="bg-[#14161A] px-4 py-2.5 text-center font-mono text-[10px] font-semibold tracking-wider text-white">
                MERIDIAN ACADEMY · OFFICIAL HALL PASS
              </div>
            </div>
          </div>

          <Button variant="primary" size="lg" className="w-full max-w-[360px]" onClick={downloadPortraitId}>
            <Download className="h-4 w-4" /> Download ID Card
          </Button>
        </div>
      </div>
    </div>
  );
}
