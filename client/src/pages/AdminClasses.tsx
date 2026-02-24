import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Plus, Trash2, Users } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";

export default function AdminClasses() {
  const navigate = useNavigate();
  const { classes, addClass, deleteClass, allUsers } = useApp();
  const [newClassName, setNewClassName] = useState("");

  const handleAdd = async () => {
    const name = newClassName.trim();
    if (!name) return;
    await addClass(name);
    setNewClassName("");
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`"${name}" 반을 삭제하시겠습니까?`)) return;
    await deleteClass(id);
  };

  const getMemberCount = (classId: string) => {
    return allUsers.filter((u) => u.classId === classId).length;
  };

  return (
    <div style={styles.container}>
      <div style={styles.navBar}>
        <button style={styles.backBtn} onClick={() => navigate(-1)}>
          <ChevronLeft size={24} color={Colors.light.text} />
        </button>
        <span style={styles.navTitle}>반 관리</span>
        <div style={{ width: 40 }} />
      </div>

      <div style={styles.content}>
        <div style={styles.addRow}>
          <input
            style={styles.addInput}
            placeholder="새 반 이름"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <button style={styles.addBtn} onClick={handleAdd}>
            <Plus size={20} color="#fff" />
          </button>
        </div>

        {classes.length === 0 ? (
          <div style={styles.emptyState}>
            <Users size={40} color={Colors.light.border} />
            <span style={styles.emptyText}>등록된 반이 없습니다</span>
            <span style={styles.emptySubText}>위에서 새 반을 추가해 주세요</span>
          </div>
        ) : (
          <div style={styles.list}>
            {classes.map((cls) => (
              <div key={cls.id} style={styles.card}>
                <div style={styles.cardLeft}>
                  <div style={styles.iconWrap}>
                    <Users size={18} color={Colors.light.tint} />
                  </div>
                  <div style={styles.cardInfo}>
                    <span style={styles.className}>{cls.name}</span>
                    <span style={styles.memberCount}>{getMemberCount(cls.id)}명</span>
                  </div>
                </div>
                <button style={styles.deleteBtn} onClick={() => handleDelete(cls.id, cls.name)}>
                  <Trash2 size={18} color={Colors.light.danger} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 480,
    margin: "0 auto",
    minHeight: "100vh",
    backgroundColor: Colors.light.background,
    fontFamily: "'Noto Sans KR', sans-serif",
  },
  navBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 12px",
    backgroundColor: Colors.light.card,
    borderBottom: `1px solid ${Colors.light.border}`,
    position: "sticky" as const,
    top: 0,
    zIndex: 100,
  },
  backBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 8,
    display: "flex",
    alignItems: "center",
  },
  navTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: Colors.light.text,
  },
  content: {
    padding: "16px",
  },
  addRow: {
    display: "flex",
    gap: 8,
    marginBottom: 20,
  },
  addInput: {
    flex: 1,
    padding: "12px 14px",
    fontSize: 14,
    border: `1px solid ${Colors.light.border}`,
    borderRadius: 10,
    outline: "none",
    fontFamily: "'Noto Sans KR', sans-serif",
  },
  addBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    backgroundColor: Colors.light.tint,
    border: "none",
    borderRadius: 10,
    cursor: "pointer",
    flexShrink: 0,
  },
  emptyState: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    padding: "60px 20px",
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: 600,
    color: Colors.light.textSecondary,
    marginTop: 8,
  },
  emptySubText: {
    fontSize: 13,
    color: Colors.light.tabIconDefault,
  },
  list: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 10,
  },
  card: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.card,
    borderRadius: 12,
    padding: "14px 16px",
    border: `1px solid ${Colors.light.border}`,
  },
  cardLeft: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.light.tintLight,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 2,
  },
  className: {
    fontSize: 15,
    fontWeight: 600,
    color: Colors.light.text,
  },
  memberCount: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  deleteBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 8,
    display: "flex",
    alignItems: "center",
    borderRadius: 8,
  },
};
