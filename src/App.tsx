import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SafeTraceProvider } from './context/SafeTraceContext';
import { AboutPage } from './pages/AboutPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { AnalyticsDashboardPage } from './pages/AnalyticsDashboardPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RecoverySupportPage } from './pages/RecoverySupportPage';
import { ReportActivityPage } from './pages/ReportActivityPage';
import { applyHead } from './seo/head';
import { ROUTE_REDIRECTS, getRouteMeta } from './seo/routes';

/** Scrolls to the top and updates title, description, canonical and JSON-LD on navigation. */
function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    applyHead(getRouteMeta(pathname), '');
  }, [pathname]);
  return null;
}

/** Router-agnostic app shell. Rendered by BrowserRouter in the browser and StaticRouter at build time. */
export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-[#1B1A17]">
      <RouteEffects />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/report" element={<ReportActivityPage />} />
          <Route path="/analytics" element={<AnalyticsDashboardPage />} />
          <Route path="/recovery" element={<RecoverySupportPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/admin" element={<AdminPanelPage />} />
          <Route path="/login" element={<AdminPanelPage initialMode="login" />} />
          <Route path="/signup" element={<AdminPanelPage initialMode="signup" />} />
          {/* Legacy paths. The production server answers these with a 301. */}
          {Object.entries(ROUTE_REDIRECTS).map(([from, to]) => (
            <Route key={from} path={from} element={<Navigate to={to} replace />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <SafeTraceProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </SafeTraceProvider>
  );
}
