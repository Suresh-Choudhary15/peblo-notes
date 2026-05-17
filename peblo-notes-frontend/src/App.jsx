// src/App.jsx

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";

import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";

const WorkspacePage = lazy(() => import("./pages/WorkspacePage"));
const InsightsDashboard = lazy(() => import("./pages/InsightsDashboard"));
const PublicNote = lazy(() => import("./pages/PublicNote"));

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RequireGuest({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function FullPageLoader() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg,#111110)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: 26,
          height: 26,
          borderRadius: "50%",
          border: "2px solid #2e2e2b",
          borderTopColor: "#e8a838",
          animation: "spin 0.7s linear infinite",
        }}
      />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function PageLoader() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg,#111110)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#6b6964",
        fontFamily: "DM Mono,monospace",
        fontSize: "0.78rem",
      }}
    >
      loading…
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/login"
          element={
            <RequireGuest>
              <LoginPage />
            </RequireGuest>
          }
        />
        <Route
          path="/signup"
          element={
            <RequireGuest>
              <SignupPage />
            </RequireGuest>
          }
        />

        {/* Public — no auth required */}
        <Route path="/shared/:shareId" element={<PublicNote />} />

        {/* Protected */}
        <Route
          path="/"
          element={
            <RequireAuth>
              <WorkspacePage />
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <InsightsDashboard />
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
