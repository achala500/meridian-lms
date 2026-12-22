import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  EXAM_CENTERS,
  SUBJECTS,
  CURRICULA,
  DEMO_MCQ_QUESTIONS,
  REWARD_CATALOG,
  type CalendarEventRecord,
  type CourseRecord,
  type DemoMcqQuestion,
  type EnrollmentRecord,
  type ExamCenter,
  type Locale,
  type PaperRecord,
  type RewardItem,
  type UserProfile,
} from '@meridian/shared';
import { auth, signInWithGoogle, signOutUser } from '@/lib/firebase';
import { apiFetch } from '@/lib/api';
import { toast } from 'sonner';

interface BootstrapData {
  centers: ExamCenter[];
  courses: CourseRecord[];
  events: CalendarEventRecord[];
  papers: PaperRecord[];
  demoMcqs: DemoMcqQuestion[];
  rewards: RewardItem[];
  opsUrl?: string;
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  enrollments: EnrollmentRecord[];
  isStaff: boolean;
  staffRole: string | null;
  opsAppUrl: string;
  locale: Locale;
  setLocale: (l: Locale) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  bootstrap: BootstrapData;
  refreshProfile: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  authFallbackUrl: string | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [isStaff, setIsStaff] = useState(false);
  const [staffRole, setStaffRole] = useState<string | null>(null);
  const [opsAppUrl, setOpsAppUrl] = useState('');
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(null);
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('meridian_locale');
      return saved === 'si' || saved === 'ta' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('meridian_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [bootstrap, setBootstrap] = useState<BootstrapData>({
    centers: EXAM_CENTERS,
    courses: [],
    events: [],
    papers: [],
    demoMcqs: DEMO_MCQ_QUESTIONS,
    rewards: REWARD_CATALOG,
  });

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    try { localStorage.setItem('meridian_locale', l); } catch {}
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (next === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      try { localStorage.setItem('meridian_theme', next); } catch {}
      return next;
    });
  };

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await fetch('/api/public/bootstrap').then((r) => r.json());
      setBootstrap({
        centers: Array.isArray(data.centers) && data.centers.length ? data.centers : EXAM_CENTERS,
        courses: Array.isArray(data.courses) ? data.courses : [],
        events: Array.isArray(data.events) ? data.events : [],
        papers: Array.isArray(data.papers) ? data.papers : [],
        demoMcqs: Array.isArray(data.demoMcqs) && data.demoMcqs.length ? data.demoMcqs : DEMO_MCQ_QUESTIONS,
        rewards: Array.isArray(data.rewards) && data.rewards.length ? data.rewards : REWARD_CATALOG,
        opsUrl: data.opsUrl,
      });
      if (data.opsUrl) setOpsAppUrl((prev) => prev || String(data.opsUrl));
    } catch {
      // Keep built-in public catalog ready offline
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      setEnrollments([]);
      setIsStaff(false);
      setStaffRole(null);
      return;
    }
    try {
      const data = await apiFetch<{
        profile: UserProfile;
        enrollments: EnrollmentRecord[];
        isStaff: boolean;
        staffRole: string | null;
        opsAppUrl?: string;
      }>('/api/me');
      setProfile(data.profile);
      setEnrollments(data.enrollments || []);
      setIsStaff(Boolean(data.isStaff));
      setStaffRole(data.staffRole);
      if (data.opsAppUrl) setOpsAppUrl(data.opsAppUrl);
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        refreshProfile();
      } else {
        setProfile(null);
        setEnrollments([]);
        setIsStaff(false);
        setStaffRole(null);
      }
    });
    return () => unsub();
  }, [refreshBootstrap, refreshProfile]);

  const login = async () => {
    const res = await signInWithGoogle();
    if (res.openExternalUrl) {
      setAuthFallbackUrl(res.openExternalUrl);
    }
    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.user) {
      setAuthFallbackUrl(null);
      toast.success(`Welcome, ${res.user.displayName || res.user.email}`);
    }
  };

  const logout = async () => {
    await signOutUser();
    toast.success('Signed out.');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        profile,
        enrollments,
        isStaff,
        staffRole,
        opsAppUrl,
        locale,
        setLocale,
        theme,
        toggleTheme,
        bootstrap,
        refreshProfile,
        refreshBootstrap,
        login,
        logout,
        authFallbackUrl,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { SUBJECTS, CURRICULA };
