import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  DistrictDef,
  ExamCenter,
  ProvinceDef,
  StaffRoleRecord,
  SubjectDef,
} from '@meridian/shared';
import { auth, opsFetch, signInStaffWithGoogle, signOutStaff } from '@/lib/opsClient';

export type OpsTheme = 'light' | 'dark';

export interface OpsOverview {
  kpis: {
    totalStudents: number;
    activePapers: number;
    scriptsTotal: number;
    scriptsMarked: number;
    markedPct: number;
    slipsPending: number;
    slipsCleared: number;
    slipsClearedPct: number;
    scansCount: number;
    pendingPayoutLkr: number;
    paidPayoutLkr: number;
    activeCenters: number;
    pendingNic: number;
  };
  districtCounts: Record<string, number>;
  centers: ExamCenter[];
  recentScans: Array<{
    id: string;
    studentId: string;
    centerId: string;
    result: string;
    scannedAt: string;
  }>;
}

interface OpsContextValue {
  user: User | null;
  authLoading: boolean;
  staff: StaffRoleRecord | null;
  staffError: string;
  openExternalUrl: string;
  publicKeySpkiB64Url: string;
  studentAppUrl: string;
  catalog: {
    provinces: ProvinceDef[];
    districts: DistrictDef[];
    subjects: SubjectDef[];
  };
  overview: OpsOverview | null;
  theme: OpsTheme;
  toggleTheme: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshOverview: () => Promise<void>;
  hasMinRank: (minRole: StaffRoleRecord['role']) => boolean;
}

const ROLE_ORDER: Record<string, number> = {
  SUPER_ADMIN: 100,
  ACADEMY_DIRECTOR: 90,
  PROVINCIAL_COORDINATOR: 80,
  CENTER_HEAD: 70,
  SUBJECT_LEAD: 65,
  MARKING_PANELIST: 50,
  HALL_INVIGILATOR: 40,
};

const OpsContext = createContext<OpsContextValue | null>(null);

export function OpsProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [staff, setStaff] = useState<StaffRoleRecord | null>(null);
  const [staffError, setStaffError] = useState('');
  const [openExternalUrl, setOpenExternalUrl] = useState('');
  const [publicKeySpkiB64Url, setPublicKeySpkiB64Url] = useState('');
  const [studentAppUrl, setStudentAppUrl] = useState('');
  const [catalog, setCatalog] = useState<{
    provinces: ProvinceDef[];
    districts: DistrictDef[];
    subjects: SubjectDef[];
  }>({ provinces: [], districts: [], subjects: [] });
  const [overview, setOverview] = useState<OpsOverview | null>(null);
  const [theme, setTheme] = useState<OpsTheme>(() => {
    try {
      const saved = localStorage.getItem('meridian_ops_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage issues
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('meridian_ops_theme', theme);
    } catch {
      // ignore storage issues
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshOverview = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const data = await opsFetch<OpsOverview>('/api/ops/overview');
      setOverview(data);
    } catch {
      // non-fatal during initial load
    }
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) {
      setStaff(null);
      setOverview(null);
      return;
    }
    try {
      setStaffError('');
      const res = await opsFetch<{
        staff: StaffRoleRecord;
        publicKeySpkiB64Url: string;
        studentAppUrl: string;
        catalog: { provinces: ProvinceDef[]; districts: DistrictDef[]; subjects: SubjectDef[] };
      }>('/api/ops/session');
      setStaff(res.staff);
      setPublicKeySpkiB64Url(res.publicKeySpkiB64Url || '');
      setStudentAppUrl(res.studentAppUrl || '');
      setCatalog({
        provinces: res.catalog?.provinces || [],
        districts: res.catalog?.districts || [],
        subjects: res.catalog?.subjects || [],
      });
      await refreshOverview();
    } catch (err) {
      setStaff(null);
      setStaffError(err instanceof Error ? err.message : 'Your account does not have staff access yet.');
    }
  }, [refreshOverview]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        await refreshSession();
      } else {
        setStaff(null);
        setOverview(null);
        setStaffError('');
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [refreshSession]);

  const signIn = useCallback(async () => {
    setStaffError('');
    setOpenExternalUrl('');
    const result = await signInStaffWithGoogle();
    if (result.error) {
      setStaffError(result.error);
      if (result.openExternalUrl) setOpenExternalUrl(result.openExternalUrl);
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutStaff();
    setStaff(null);
    setOverview(null);
    setStaffError('');
  }, []);

  const hasMinRank = useCallback(
    (minRole: StaffRoleRecord['role']) => {
      if (!staff) return false;
      return (ROLE_ORDER[staff.role] || 0) >= (ROLE_ORDER[minRole] || 999);
    },
    [staff]
  );

  return (
    <OpsContext.Provider
      value={{
        user,
        authLoading,
        staff,
        staffError,
        openExternalUrl,
        publicKeySpkiB64Url,
        studentAppUrl,
        catalog,
        overview,
        theme,
        toggleTheme,
        signIn,
        signOut,
        refreshSession,
        refreshOverview,
        hasMinRank,
      }}
    >
      {children}
    </OpsContext.Provider>
  );
}

export function useOps() {
  const ctx = useContext(OpsContext);
  if (!ctx) throw new Error('useOps must be used inside OpsProvider');
  return ctx;
}
