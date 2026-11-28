import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SafeTraceProvider } from './context/SafeTraceContext';
import { AboutPage } from './pages/AboutPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';
import { HomePage } from './pages/HomePage';
import { RecoverySupportPage } from './pages/RecoverySupportPage';
import { ReportActivityPage } from './pages/ReportActivityPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <SafeTraceProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-[#1B1A17]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/home" element={<Navigate to="/" replace />} />
              <Route path="/report" element={<ReportActivityPage />} />
              <Route path="/report-activity" element={<Navigate to="/report" replace />} />
              <Route path="/analytics" element={<AnalyticsDashboardPage />} />
              <Route path="/dashboard" element={<Navigate to="/analytics" replace />} />
              <Route path="/recovery" element={<RecoverySupportPage />} />
              <Route path="/support" element={<Navigate to="/recovery" replace />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/admin" element={<AdminPanelPage />} />
              <Route path="/admin/login" element={<Navigate to="/admin" replace />} />
              <Route path="/login" element={<Navigate to="/admin" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </SafeTraceProvider>
  );
}
