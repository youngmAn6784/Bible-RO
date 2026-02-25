import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Users, User, Trash2 } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS, type Difficulty, getYearMonth } from "../lib/bible-data";

const INCOMPLETE_COLOR = "#CBD5E1";

function StackedBar({ segments, height = 16 }: { segments: { percent: number; color: string }[]; height?: number }) {
  return (
    <div style={{ display: "flex", height, borderRadius: height / 2, overflow: "hidden", background: Colors.light.border }}>
      {segments.map((seg, i) =>
        seg.percent > 0 ? (
          <div
            key={i}
            style={{
              width: `${seg.percent}%`,
              background: seg.color,
              transition: "width 0.6s ease",
              minWidth: seg.percent > 0 ? 2 : 0,
            }}
          />
        ) : null,
      )}
    </div>
  );
}

export default function TeacherProgress() {
  const navigate = useNavigate();
  const { user, allUsers, classes, plans, allProgressLogs, deleteUser } = useApp();

  const isAdmin = user?.role === "admin";
  const firstClassId = classes.length > 0 ? classes[0].id : "";
  const [selectedClassId, setSelectedClassId] = useState(isAdmin ? firstClassId : (user?.classId || ""));
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"student" | "teacher">("student");

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const yearMonth = getYearMonth(now);

  const effectiveClassId = isAdmin ? selectedClassId : (user?.classId || "");
  const selectedClass = classes.find((c) => c.id === effectiveClassId);
  const studentsInClass = allUsers.filter(
    (u) => u.classId === effectiveClassId && u.role === "student",
  );
  const teachersInClass = allUsers.filter(
    (u) => u.classId === effectiveClassId && u.role === "teacher",
  );

  const monthPlans = plans.filter((p) => p.yearMonth === yearMonth);
  const uniquePlanDates = new Set(monthPlans.map((p) => p.date));
  const totalDays = uniquePlanDates.size;

  function getStudentStackedStats(studentId: string) {
    if (totalDays === 0) return { high: 0, medium: 0, low: 0, incomplete: 100, highCount: 0, mediumCount: 0, lowCount: 0, incompleteCount: 0, completedDays: 0, totalDays: 0 };

    let highCount = 0, mediumCount = 0, lowCount = 0;
    for (const date of uniquePlanDates) {
      let completedDiff: string | null = null;
      for (const log of allProgressLogs) {
        if (log.userId === studentId && log.date === date && log.completed) {
          completedDiff = log.difficulty;
          break;
        }
      }
      if (completedDiff === "high") highCount++;
      else if (completedDiff === "medium") mediumCount++;
      else if (completedDiff === "low") lowCount++;
    }

    const completedDays = highCount + mediumCount + lowCount;
    const incompleteCount = totalDays - completedDays;
    return {
      high: totalDays > 0 ? Math.round((highCount / totalDays) * 100) : 0,
      medium: totalDays > 0 ? Math.round((mediumCount / totalDays) * 100) : 0,
      low: totalDays > 0 ? Math.round((lowCount / totalDays) * 100) : 0,
      incomplete: totalDays > 0 ? Math.round((incompleteCount / totalDays) * 100) : 0,
      highCount,
      mediumCount,
      lowCount,
      incompleteCount,
      completedDays,
      totalDays,
    };
  }

  return (
    <div style={styles.container}>
      <div style={styles.navBar}>
        <button style={styles.backButton} onClick={() => navigate(-1)}>
          <ChevronLeft size={24} color={Colors.light.text} />
        </button>
        <h1 style={styles.navTitle}>이용자 관리</h1>
        <div style={{ width: 40 }} />
      </div>

      <div style={styles.content}>
        {isAdmin && (
          <div style={styles.classSelector}>
            {classes.map((cls) => (
              <button
                key={cls.id}
                style={{
                  ...styles.classChip,
                  ...(selectedClassId === cls.id ? styles.classChipSelected : {}),
                }}
                onClick={() => setSelectedClassId(cls.id)}
              >
                {cls.name}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: "flex", gap: 0, marginBottom: 16, background: Colors.light.border, borderRadius: 12, padding: 3 }}>
          {[
            { key: "student" as const, label: `학생 ${studentsInClass.length}` },
            { key: "teacher" as const, label: `교사 ${teachersInClass.length}` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                flex: 1,
                padding: "10px 0",
                borderRadius: 10,
                border: "none",
                fontSize: 14,
                fontWeight: 600,
                fontFamily: "'Noto Sans KR', sans-serif",
                cursor: "pointer",
                background: activeTab === tab.key ? Colors.light.card : "transparent",
                color: activeTab === tab.key ? Colors.light.tint : Colors.light.textSecondary,
                boxShadow: activeTab === tab.key ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.2s",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "student" && (
          <>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
              {[
                { label: DIFFICULTY_LABELS.high, color: DIFFICULTY_COLORS.high.accent },
                { label: DIFFICULTY_LABELS.medium, color: DIFFICULTY_COLORS.medium.accent },
                { label: DIFFICULTY_LABELS.low, color: DIFFICULTY_COLORS.low.accent },
                { label: "미완료", color: INCOMPLETE_COLOR },
              ].map((item) => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 4, background: item.color, display: "inline-block" }} />
                  <span style={{ fontSize: 12, color: Colors.light.textSecondary }}>{item.label}</span>
                </div>
              ))}
            </div>

            {studentsInClass.length === 0 ? (
              <div style={styles.emptyState}>
                <Users size={48} color={Colors.light.border} />
                <p style={styles.emptyText}>이 반에 등록된 학생이 없습니다.</p>
              </div>
            ) : (
              <div style={styles.studentList}>
                {studentsInClass.map((student) => {
                  const stats = getStudentStackedStats(student.id);
                  const segments = [
                    { percent: stats.high, color: DIFFICULTY_COLORS.high.accent, label: DIFFICULTY_LABELS.high, count: stats.highCount },
                    { percent: stats.medium, color: DIFFICULTY_COLORS.medium.accent, label: DIFFICULTY_LABELS.medium, count: stats.mediumCount },
                    { percent: stats.low, color: DIFFICULTY_COLORS.low.accent, label: DIFFICULTY_LABELS.low, count: stats.lowCount },
                    { percent: stats.incomplete, color: INCOMPLETE_COLOR, label: "미완료", count: stats.incompleteCount },
                  ];
                  return (
                    <div key={student.id} style={styles.studentCard}>
                      <div style={styles.studentHeader}>
                        <div style={styles.avatarCircle}>
                          <User size={20} color={Colors.light.tint} />
                        </div>
                        <span style={styles.studentName}>{student.name}</span>
                        <span style={styles.personalIdBadge}>#{student.personalId}</span>
                        {isAdmin && (
                          <button
                            onClick={() => setDeleteTargetId(student.id)}
                            style={{ background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 4 }}
                          >
                            <Trash2 size={16} color={Colors.light.danger} />
                          </button>
                        )}
                      </div>
                      <StackedBar segments={segments} height={18} />
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
                        {segments.map((seg, i) => (
                          <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <span style={{ width: 7, height: 7, borderRadius: 4, background: seg.color, display: "inline-block" }} />
                            <span style={{ fontSize: 11, color: Colors.light.textSecondary }}>{seg.label} {seg.count}개 ({seg.percent}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "teacher" && (
          <>
            {teachersInClass.length === 0 ? (
              <div style={styles.emptyState}>
                <Users size={48} color={Colors.light.border} />
                <p style={styles.emptyText}>이 반에 등록된 교사가 없습니다.</p>
              </div>
            ) : (
              <div style={styles.studentList}>
                {teachersInClass.map((teacher) => (
                  <div key={teacher.id} style={styles.studentCard}>
                    <div style={{ ...styles.studentHeader, marginBottom: 0 }}>
                      <div style={{ ...styles.avatarCircle, backgroundColor: Colors.light.accentLight }}>
                        <User size={20} color={Colors.light.accent} />
                      </div>
                      <span style={styles.studentName}>{teacher.name}</span>
                      <span style={styles.personalIdBadge}>#{teacher.personalId}</span>
                      {isAdmin && (
                        <button
                          onClick={() => setDeleteTargetId(teacher.id)}
                          style={{ background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 4 }}
                        >
                          <Trash2 size={16} color={Colors.light.danger} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {deleteTargetId && (() => {
        const target = allUsers.find((u) => u.id === deleteTargetId);
        if (!target) return null;
        return (
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
            onClick={() => setDeleteTargetId(null)}
          >
            <div
              style={{ background: Colors.light.card, borderRadius: 20, padding: 28, width: "min(90vw, 340px)", fontFamily: "'Noto Sans KR', sans-serif" }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, color: Colors.light.danger, margin: "0 0 12px 0" }}>계정 삭제</h3>
              <p style={{ fontSize: 14, color: Colors.light.textSecondary, margin: "0 0 24px 0", lineHeight: 1.6 }}>
                '{target.name}' ({target.personalId}) 계정을 삭제하시겠습니까? 이 사용자의 모든 읽기 기록도 함께 삭제됩니다.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setDeleteTargetId(null)}
                  style={{ flex: 1, padding: "12px", borderRadius: 12, border: `1px solid ${Colors.light.border}`, background: Colors.light.card, color: Colors.light.text, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
                >
                  취소
                </button>
                <button
                  onClick={async () => {
                    await deleteUser(deleteTargetId);
                    setDeleteTargetId(null);
                  }}
                  style={{ flex: 1, padding: "12px", borderRadius: 12, border: "none", background: Colors.light.danger, color: Colors.light.card, fontSize: 15, fontWeight: 600, fontFamily: "'Noto Sans KR', sans-serif", cursor: "pointer" }}
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily: "'Noto Sans KR', sans-serif",
    maxWidth: 480,
    margin: "0 auto",
    minHeight: "100vh",
    backgroundColor: Colors.light.background,
  },
  navBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 16px",
    backgroundColor: Colors.light.card,
    borderBottom: `1px solid ${Colors.light.border}`,
  },
  backButton: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: Colors.light.text,
    margin: 0,
  },
  content: {
    padding: 16,
  },
  classSelector: {
    display: "flex",
    gap: 8,
    overflowX: "auto" as const,
    paddingBottom: 4,
    marginBottom: 16,
    scrollbarWidth: "none" as const,
  },
  classChip: {
    flexShrink: 0,
    padding: "8px 16px",
    borderRadius: 20,
    border: `1px solid ${Colors.light.border}`,
    backgroundColor: Colors.light.card,
    color: Colors.light.textSecondary,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    fontFamily: "'Noto Sans KR', sans-serif",
    transition: "all 0.2s",
  },
  classChipSelected: {
    backgroundColor: Colors.light.tintLight,
    borderColor: Colors.light.tint,
    color: Colors.light.tint,
    fontWeight: 600,
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: Colors.light.text,
  },
  emptyState: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    padding: "48px 16px",
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    margin: 0,
  },
  studentList: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 12,
  },
  studentCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
    border: `1px solid ${Colors.light.border}`,
  },
  studentHeader: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: "50%",
    backgroundColor: Colors.light.tintLight,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  studentName: {
    fontSize: 15,
    fontWeight: 600,
    color: Colors.light.text,
    flex: 1,
  },
  personalIdBadge: {
    fontSize: 12,
    fontWeight: 500,
    color: Colors.palette.gold,
    backgroundColor: Colors.light.accentLight,
    padding: "3px 8px",
    borderRadius: 6,
  },
};
