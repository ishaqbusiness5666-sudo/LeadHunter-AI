import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FindBusinesses from './pages/FindBusinesses.jsx';
import MyLeads from './pages/MyLeads.jsx';
import LeadDetail from './pages/LeadDetail.jsx';
import WebsiteAnalyzer from './pages/WebsiteAnalyzer.jsx';
import AIOutreach from './pages/AIOutreach.jsx';
import Analytics from './pages/Analytics.jsx';
import ExportCenter from './pages/ExportCenter.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

const App = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/verify-email" element={<VerifyEmail />} />

    <Route
      element={
        <ProtectedRoute>
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<Dashboard />} />
      <Route path="find" element={<FindBusinesses />} />
      <Route path="leads" element={<MyLeads />} />
      <Route path="leads/:id" element={<LeadDetail />} />
      <Route path="analyzer" element={<WebsiteAnalyzer />} />
      <Route path="outreach" element={<AIOutreach />} />
      <Route path="analytics" element={<Analytics />} />
      <Route path="export" element={<ExportCenter />} />
      <Route path="settings" element={<Settings />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default App;
