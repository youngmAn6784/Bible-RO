import { Routes, Route, Navigate } from "react-router-dom";
import { useApp } from "./contexts/AppContext";
import SetupPage from "./pages/Setup";
import HomePage from "./pages/Home";
import DashboardPage from "./pages/Dashboard";
import SettingsPage from "./pages/Settings";
import PlansPage from "./pages/AdminPlans";
import ClassesPage from "./pages/AdminClasses";
import TeacherProgressPage from "./pages/TeacherProgress";
import Layout from "./components/Layout";

export default function App() {
  const { user, isLoading } = useApp();

  if (isLoading) {
    return (
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        height: "100vh", background: "#F7F8FA"
      }}>
        <div style={{
          width: 40, height: 40, border: "3px solid #E5E7EB",
          borderTopColor: "#0D7377", borderRadius: "50%",
          animation: "spin 0.8s linear infinite"
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/setup" element={<SetupPage />} />
        <Route path="*" element={<Navigate to="/setup" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="/admin/plans" element={<PlansPage />} />
      <Route path="/admin/classes" element={<ClassesPage />} />
      <Route path="/teacher/progress" element={<TeacherProgressPage />} />
      <Route path="/setup" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
