import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight, LogOut, User, GraduationCap, Shield, Users, BarChart3, Calendar, Trash2 } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import { ROLE_LABELS } from "../lib/bible-data";

const c = Colors.light;

const cardStyle: React.CSSProperties = {
  background: c.card,
  borderRadius: 16,
  padding: 20,
  marginBottom: 16,
};

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.4)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
};

const modalCardStyle: React.CSSProperties = {
  background: c.card,
  borderRadius: 20,
  padding: 28,
  width: "min(90vw, 340px)",
  fontFamily: "'Noto Sans KR', sans-serif",
};

export default function Settings() {
  const navigate = useNavigate();
  const { user, classes, updateUser, logout, deleteAccount } = useApp();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pendingClassId, setPendingClassId] = useState<string | null>(null);

  if (!user) return null;

  const AvatarIcon = user.role === "admin" ? Shield : user.role === "teacher" ? GraduationCap : User;
  const currentClass = classes.find((cl) => cl.id === user.classId);
  const pendingClass = pendingClassId ? classes.find((cl) => cl.id === pendingClassId) : null;

  const handleClassChange = async () => {
    if (!pendingClassId) return;
    await updateUser({ classId: pendingClassId });
    setPendingClassId(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/setup");
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    navigate("/setup");
  };

  return (
    <div style={{ fontFamily: "'Noto Sans KR', sans-serif", background: c.background, minHeight: "100vh", padding: "24px 16px" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: c.text, margin: "0 0 20px 0" }}>설정</h1>

      <div style={cardStyle}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 26, background: c.tintLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <AvatarIcon size={26} color={c.tint} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: c.text }}>{user.name}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: c.tint, background: c.tintLight, borderRadius: 8, padding: "2px 8px" }}>#{user.personalId}</span>
            </div>
            <div style={{ fontSize: 14, color: c.textSecondary, marginTop: 4 }}>
              {ROLE_LABELS[user.role]}{currentClass ? ` · ${currentClass.name}` : ""}
            </div>
          </div>
        </div>
      </div>

      {user.role === "teacher" && (
        <div style={cardStyle}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: c.text, margin: "0 0 12px 0" }}>반 선택</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {classes.map((cl) => {
              const isActive = cl.id === user.classId;
              return (
                <div
                  key={cl.id}
                  onClick={() => {
                    if (!isActive) setPendingClassId(cl.id);
                  }}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 12,
                    border: `1.5px solid ${isActive ? c.tint : c.border}`,
                    background: isActive ? c.tintLight : c.card,
                    cursor: isActive ? "default" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transition: "all 0.15s ease",
                  }}
                >
                  <span style={{ fontSize: 15, fontWeight: isActive ? 600 : 400, color: isActive ? c.tint : c.text }}>{cl.name}</span>
                  {isActive && <span style={{ fontSize: 12, color: c.tint, fontWeight: 600 }}>현재</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {user.role === "admin" && (
        <div style={cardStyle}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: c.text, margin: "0 0 12px 0" }}>관리 메뉴</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {[
              { label: "학생 현황 관리", path: "/teacher/progress", icon: BarChart3 },
              { label: "읽기 계획 관리", path: "/admin/plans", icon: Calendar },
              { label: "반 관리", path: "/admin/classes", icon: Users },
            ].map((item) => (
              <div
                key={item.path}
                onClick={() => navigate(item.path)}
                style={{ display: "flex", alignItems: "center", padding: "14px 4px", cursor: "pointer", borderBottom: `1px solid ${c.border}` }}
              >
                <item.icon size={20} color={c.tint} style={{ marginRight: 12 }} />
                <span style={{ flex: 1, fontSize: 15, color: c.text }}>{item.label}</span>
                <ChevronRight size={18} color={c.textSecondary} />
              </div>
            ))}
          </div>
        </div>
      )}

      {user.role === "teacher" && (
        <div style={cardStyle}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: c.text, margin: "0 0 12px 0" }}>관리 메뉴</h2>
          <div
            onClick={() => navigate("/teacher/progress")}
            style={{ display: "flex", alignItems: "center", padding: "14px 4px", cursor: "pointer" }}
          >
            <BarChart3 size={20} color={c.tint} style={{ marginRight: 12 }} />
            <span style={{ flex: 1, fontSize: 15, color: c.text }}>학생 현황 관리</span>
            <ChevronRight size={18} color={c.textSecondary} />
          </div>
        </div>
      )}

      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
        <button
          onClick={() => setShowLogoutModal(true)}
          style={{
            width: "100%",
            padding: "16px",
            borderRadius: 16,
            border: "none",
            background: c.dangerLight,
            color: c.danger,
            fontSize: 16,
            fontWeight: 700,
            fontFamily: "'Noto Sans KR', sans-serif",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <LogOut size={20} />
          로그아웃
        </button>

        {user.role !== "admin" && (
          <button
            onClick={() => setShowDeleteModal(true)}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 16,
              border: `1px solid ${c.border}`,
              background: c.card,
              color: c.textSecondary,
              fontSize: 14,
              fontWeight: 600,
              fontFamily: "'Noto Sans KR', sans-serif",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Trash2 size={16} />
            회원 탈퇴
          </button>
        )}
      </div>

      {showLogoutModal && (
        <div style={overlayStyle} onClick={() => setShowLogoutModal(false)}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: c.text, margin: "0 0 12px 0" }}>로그아웃</h3>
            <p style={{ fontSize: 14, color: c.textSecondary, margin: "0 0 24px 0", lineHeight: 1.6 }}>
              로그아웃 하시겠습니까?
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setShowLogoutModal(false)}
                style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1px solid ${c.border}`, background: c.card, color: c.text, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
              >
                취소
              </button>
              <button
                onClick={handleLogout}
                style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: c.danger, color: c.card, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
              >
                로그아웃
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div style={overlayStyle} onClick={() => setShowDeleteModal(false)}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: c.danger, margin: "0 0 12px 0" }}>회원 탈퇴</h3>
            <p style={{ fontSize: 14, color: c.textSecondary, margin: "0 0 24px 0", lineHeight: 1.6 }}>
              계정과 모든 읽기 기록이 삭제됩니다. 이 작업은 되돌릴 수 없습니다. 정말 탈퇴하시겠습니까?
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setShowDeleteModal(false)}
                style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1px solid ${c.border}`, background: c.card, color: c.text, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
              >
                취소
              </button>
              <button
                onClick={handleDeleteAccount}
                style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: c.danger, color: c.card, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
              >
                탈퇴
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingClassId && pendingClass && (
        <div style={overlayStyle} onClick={() => setPendingClassId(null)}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: c.text, margin: "0 0 12px 0" }}>반 변경</h3>
            <p style={{ fontSize: 14, color: c.textSecondary, margin: "0 0 24px 0", lineHeight: 1.6 }}>
              '{pendingClass.name}'(으)로 변경하시겠습니까?
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setPendingClassId(null)}
                style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1px solid ${c.border}`, background: c.card, color: c.text, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
              >
                취소
              </button>
              <button
                onClick={handleClassChange}
                style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: c.tint, color: c.card, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
              >
                변경
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
