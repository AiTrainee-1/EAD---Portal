import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoadingScreen from './components/common/LoadingScreen';
import HomePage from './pages/HomePage';
import AdminPage from './pages/AdminPage';
import RemindersPage from './pages/RemindersPage';
import NotificationsPage from './pages/NotificationsPage';
import SolvedPage from './pages/SolvedPage';
import PurchasesPage from './pages/PurchasesPage';

// ── Protected route wrapper ──
// Returns null (blank) until JWT verification is done, then routes correctly.
function ProtectedRoute({ children }) {
  const { isAdmin, appReady } = useAuth();
  if (!appReady) return null;          // wait for token check — do NOT redirect yet
  return isAdmin ? children : <Navigate to="/" replace />;
}

// ── Inner app (has access to auth context) ──
function AppInner() {
  const { appReady } = useAuth();
  const [minTime,     setMinTime]     = useState(false);
  const [showLoading, setShowLoading] = useState(true);

  // Branded loading — minimum 2.4 s
  useEffect(() => {
    const t = setTimeout(() => setMinTime(true), 2400);
    return () => clearTimeout(t);
  }, []);

  // Dismiss only when BOTH: minimum time elapsed AND JWT check done
  useEffect(() => {
    if (minTime && appReady) setShowLoading(false);
  }, [minTime, appReady]);

  return (
    <>
      {/* ── Always render the Routes so the router can parse the URL on refresh ── */}
      <div style={{ visibility: showLoading ? 'hidden' : 'visible' }}>
        <Routes>
          {/* Employee */}
          <Route path="/" element={<HomePage />} />

          {/* Admin pages */}
          <Route path="/admin"                element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
          <Route path="/admin/reminders"      element={<ProtectedRoute><RemindersPage /></ProtectedRoute>} />
          <Route path="/admin/notifications"  element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/admin/solved"         element={<ProtectedRoute><SolvedPage /></ProtectedRoute>} />
          <Route path="/admin/purchases"      element={<ProtectedRoute><PurchasesPage /></ProtectedRoute>} />

          {/* Catch-all → Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {/* ── Loading screen sits on top as an overlay until ready ── */}
      {showLoading && <LoadingScreen />}
    </>
  );
}

// ── Root ──
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppInner />
      </Router>
    </AuthProvider>
  );
}
