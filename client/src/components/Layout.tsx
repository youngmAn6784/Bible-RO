import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Home, BarChart3, Settings } from "lucide-react";
import Colors from "../lib/colors";

const tabs = [
  { path: "/", label: "홈", icon: Home },
  { path: "/dashboard", label: "대시보드", icon: BarChart3 },
  { path: "/settings", label: "설정", icon: Settings },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", maxWidth: 480, margin: "0 auto", background: Colors.light.background }}>
      <div style={{ flex: 1, overflowY: "auto" }}>
        <Outlet />
      </div>
      <div style={{
        display: "flex", borderTop: `1px solid ${Colors.light.border}`,
        background: Colors.light.card, padding: "8px 0 20px",
      }}>
        {tabs.map((tab) => {
          const active = location.pathname === tab.path;
          const Icon = tab.icon;
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              style={{
                flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                padding: "8px 0", color: active ? Colors.light.tint : Colors.light.tabIconDefault,
                transition: "color 0.2s",
              }}
            >
              <Icon size={22} />
              <span style={{ fontSize: 11, fontWeight: active ? 600 : 400 }}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
