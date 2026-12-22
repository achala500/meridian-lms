import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AppProvider } from '@/context/AppContext';
import { AppShell } from '@/components/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CoursesPage } from '@/pages/CoursesPage';
import { PapersPage } from '@/pages/PapersPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SchedulePage } from '@/pages/SchedulePage';
import { ProfileIdPage } from '@/pages/ProfileIdPage';
import { FormsPage } from '@/pages/FormsPage';
import {
  CentersPage,
  InvoicesPage,
  MessagesPage,
  RewardsPage,
  TeachersPage,
  TutesPage,
} from '@/pages/ExtraPages';

function ShellRoute({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<ShellRoute><DashboardPage /></ShellRoute>} />
            <Route path="/courses" element={<ShellRoute><CoursesPage /></ShellRoute>} />
            <Route path="/courses/:courseId" element={<ShellRoute><CoursesPage /></ShellRoute>} />
            <Route path="/papers" element={<ShellRoute><PapersPage /></ShellRoute>} />
            <Route path="/public-papers" element={<ShellRoute><PapersPage publicOnly /></ShellRoute>} />
            <Route path="/reports" element={<ShellRoute><ReportsPage /></ShellRoute>} />
            <Route path="/schedule" element={<ShellRoute><SchedulePage /></ShellRoute>} />
            <Route path="/centers" element={<ShellRoute><CentersPage /></ShellRoute>} />
            <Route path="/teachers" element={<ShellRoute><TeachersPage /></ShellRoute>} />
            <Route path="/messages" element={<ShellRoute><MessagesPage /></ShellRoute>} />
            <Route path="/forms" element={<ShellRoute><FormsPage /></ShellRoute>} />
            <Route path="/f/:slug" element={<ShellRoute><FormsPage /></ShellRoute>} />
            <Route path="/id-card" element={<ShellRoute><ProfileIdPage /></ShellRoute>} />
            <Route path="/profile" element={<ShellRoute><ProfileIdPage /></ShellRoute>} />
            <Route path="/tutes" element={<ShellRoute><TutesPage /></ShellRoute>} />
            <Route path="/invoices" element={<ShellRoute><InvoicesPage /></ShellRoute>} />
            <Route path="/rewards" element={<ShellRoute><RewardsPage /></ShellRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="bottom-right" />
      </AppProvider>
    </MotionConfig>
  );
}

export default App;
