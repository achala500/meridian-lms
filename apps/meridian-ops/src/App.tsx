import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { OpsProvider } from '@/context/OpsContext';
import { OpsShell } from '@/components/OpsShell';
import { OpsDashboardPage } from '@/pages/OpsDashboardPage';
import { ExamsMarkingPage } from '@/pages/ExamsMarkingPage';
import { ScannerCentersPage } from '@/pages/ScannerCentersPage';
import { FinanceInvoicesPage } from '@/pages/FinanceInvoicesPage';
import {
  BoardPage,
  CalendarPage,
  CommunicationsPage,
  ContactsVerificationsPage,
  FormStudioPage,
  GovernancePage,
} from '@/pages/WorkspaceSuitePages';

export function App() {
  return (
    <OpsProvider>
      <BrowserRouter>
        <OpsShell>
          <Routes>
            <Route path="/" element={<OpsDashboardPage mode="overview" />} />
            <Route path="/analytics" element={<OpsDashboardPage mode="analytics" />} />
            <Route path="/exams" element={<ExamsMarkingPage tab="exams" />} />
            <Route path="/marking" element={<ExamsMarkingPage tab="marking" />} />
            <Route path="/regrades" element={<ExamsMarkingPage tab="regrades" />} />
            <Route path="/payroll" element={<ExamsMarkingPage tab="payroll" />} />
            <Route path="/scanner" element={<ScannerCentersPage tab="scanner" />} />
            <Route path="/centers" element={<ScannerCentersPage tab="centers" />} />
            <Route path="/finance" element={<FinanceInvoicesPage tab="slips" />} />
            <Route path="/invoices" element={<FinanceInvoicesPage tab="invoices" />} />
            <Route path="/board" element={<BoardPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/comms" element={<CommunicationsPage />} />
            <Route path="/contacts" element={<ContactsVerificationsPage />} />
            <Route path="/forms" element={<FormStudioPage />} />
            <Route path="/governance" element={<GovernancePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </OpsShell>
        <Toaster position="bottom-right" richColors />
      </BrowserRouter>
    </OpsProvider>
  );
}
export default App;
