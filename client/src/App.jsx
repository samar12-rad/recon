import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './auth/ProtectedRoute.jsx';
import { Layout } from './components/Layout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { InvoicesPage } from './pages/InvoicesPage.jsx';
import { InvoiceDetailPage } from './pages/InvoiceDetailPage.jsx';
import { MismatchesPage } from './pages/MismatchesPage.jsx';
import { MismatchDetailPage } from './pages/MismatchDetailPage.jsx';
import { ClaimsPage } from './pages/ClaimsPage.jsx';
import { ClaimDetailPage } from './pages/ClaimDetailPage.jsx';
import { CustomersPage } from './pages/CustomersPage.jsx';
import { CustomerDetailPage } from './pages/CustomerDetailPage.jsx';
import { DataJobsPage } from './pages/DataJobsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { AuditLogPage } from './pages/AuditLogPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="invoices/:invoiceNumber" element={<InvoiceDetailPage />} />
          <Route path="mismatches" element={<MismatchesPage />} />
          <Route path="mismatches/:id" element={<MismatchDetailPage />} />
          <Route path="claims" element={<ClaimsPage />} />
          <Route path="claims/:claimNumber" element={<ClaimDetailPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:code" element={<CustomerDetailPage />} />
          <Route path="data" element={<DataJobsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="audit-log" element={<AuditLogPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
