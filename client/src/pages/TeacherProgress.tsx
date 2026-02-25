import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, BarChart3, Users, User, Trash2 } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS, type Difficulty, getYearMonth, progressKey } from "../lib/bible-data";

const difficulties: Difficulty[] = ["high", "medium", "low"];

function getStudentProgress(
  studentId: string,
  plans: { date: string; difficulty: Difficulty; yearMonth: string }[],
  progressLogs: Record<string, { completed: boolean }>,
  yearMonth: string,
  difficulty: Difficulty,
) {
  const monthPlans = plans.filter((p) => p.yearMonth === yearMonth && p.difficulty === difficulty);
  const total = monthPlans.length;
  const completed = monthPlans.filter((p) => {
    const key = progressKey(p.date, difficulty);
    return progressLogs[key]?.completed;
  }).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
}

export default function TeacherProgress() {
  const navigate = useNavigate();
  const { user, allUsers, classes, plans, progressLogs, deleteUser } = useApp();
  const [selectedClassId, setSelectedClassId] = useState(user?.classId || "");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const currentMonth = new Date().getMonth() + 1;
  const yearMonth = getYearMonth(new Date());

  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const studentsInClass = allUsers.filter(
    (u) => u.classId === selectedClassId && u.role === "student",
  );

  const overviewStats = difficulties.map((diff) => {
    const monthPlans = plans.filter((p) => p.yearMonth === yearMonth && p.difficulty === diff);
    const total = monthPlans.length;
    let completed = 0;
    studentsInClass.forEach((student) => {
      monthPlans.forEach((p) => {
        const key = progressKey(p.date, diff);
        if (progressLogs[key]?.completed) {
          completed++;
        }
      });
    });
    const maxCompleted = total * (studentsInClass.length || 1);
    const percent = maxCompleted > 0 ? Math.round((completed / maxCompleted) * 100) : 0;
    return { difficulty: diff, total, completed, percent };
  });

  return (
    <div style={styles.container}>
      <div style={styles.navBar}>
        <button style={styles.backButton} onClick={() => navigate(-1)}>
          <ChevronLeft size={24} color={Colors.light.text} />
        </button>
        <h1 style={styles.navTitle}>학생 현황 관리</h1>
        <div style={{ width: 40 }} />
      </div>

      <div style={styles.content}>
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

        {selectedClass && (
          <div style={styles.overviewCard}>
            <div style={styles.overviewHeader}>
              <BarChart3 size={20} color={Colors.light.tint} />
              <span style={styles.overviewTitle}>
                {selectedClass.name} - {currentMonth}월 현황
              </span>
            </div>
            <div style={styles.overviewBody}>
              {overviewStats.map(({ difficulty, total, completed, percent }) => (
                <div key={difficulty} style={styles.overviewRow}>
                  <span
                    style={{
                      ...styles.diffBadge,
                      backgroundColor: DIFFICULTY_COLORS[difficulty].bg,
                      color: DIFFICULTY_COLORS[difficulty].text,
                    }}
                  >
                    {DIFFICULTY_LABELS[difficulty]}
                  </span>
                  <div style={styles.progressBarContainer}>
                    <div
                      style={{
                        ...styles.progressBarFill,
                        width: `${percent}%`,
                        backgroundColor: DIFFICULTY_COLORS[difficulty].accent,
                      }}
                    />
                  </div>
                  <span style={styles.overviewStat}>
                    {completed}/{total}
                  </span>
                  <span style={styles.overviewPercent}>{percent}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={styles.sectionHeader}>
          <Users size={18} color={Colors.light.tint} />
          <span style={styles.sectionTitle}>{studentsInClass.length}명</span>
        </div>

        {studentsInClass.length === 0 ? (
          <div style={styles.emptyState}>
            <Users size={48} color={Colors.light.border} />
            <p style={styles.emptyText}>이 반에 등록된 학생이 없습니다.</p>
          </div>
        ) : (
          <div style={styles.studentList}>
            {studentsInClass.map((student) => (
              <div key={student.id} style={styles.studentCard}>
                <div style={styles.studentHeader}>
                  <div style={styles.avatarCircle}>
                    <User size={20} color={Colors.light.tint} />
                  </div>
                  <span style={styles.studentName}>{student.name}</span>
                  <span style={styles.personalIdBadge}>#{student.personalId}</span>
                  {user?.role === "admin" && (
                    <button
                      onClick={() => setDeleteTargetId(student.id)}
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 4 }}
                    >
                      <Trash2 size={16} color={Colors.light.danger} />
                    </button>
                  )}
                </div>
                <div style={styles.studentBody}>
                  {difficulties.map((diff) => {
                    const progress = getStudentProgress(
                      student.id,
                      plans,
                      progressLogs,
                      yearMonth,
                      diff,
                    );
                    return (
                      <div key={diff} style={styles.studentRow}>
                        <span
                          style={{
                            ...styles.diffBadgeSmall,
                            backgroundColor: DIFFICULTY_COLORS[diff].bg,
                            color: DIFFICULTY_COLORS[diff].text,
                          }}
                        >
                          {DIFFICULTY_LABELS[diff]}
                        </span>
                        <span style={styles.studentStat}>
                          {progress.completed}/{progress.total}
                        </span>
                        <div style={styles.studentProgressBarContainer}>
                          <div
                            style={{
                              ...styles.progressBarFill,
                              width: `${progress.percent}%`,
                              backgroundColor: DIFFICULTY_COLORS[diff].accent,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {user?.role === "admin" && (() => {
          const teachersInClass = allUsers.filter(
            (u) => u.classId === selectedClassId && u.role === "teacher",
          );
          if (teachersInClass.length === 0) return null;
          return (
            <>
              <div style={{ ...styles.sectionHeader, marginTop: 20 }}>
                <Users size={18} color={Colors.light.accent} />
                <span style={styles.sectionTitle}>교사 {teachersInClass.length}명</span>
              </div>
              <div style={styles.studentList}>
                {teachersInClass.map((teacher) => (
                  <div key={teacher.id} style={styles.studentCard}>
                    <div style={styles.studentHeader}>
                      <div style={{ ...styles.avatarCircle, backgroundColor: Colors.light.accentLight }}>
                        <User size={20} color={Colors.light.accent} />
                      </div>
                      <span style={styles.studentName}>{teacher.name}</span>
                      <span style={styles.personalIdBadge}>#{teacher.personalId}</span>
                      <button
                        onClick={() => setDeleteTargetId(teacher.id)}
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", marginLeft: 4 }}
                      >
                        <Trash2 size={16} color={Colors.light.danger} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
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
  overviewCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
    border: `1px solid ${Colors.light.border}`,
  },
  overviewHeader: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  overviewTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: Colors.light.text,
  },
  overviewBody: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 12,
  },
  overviewRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  diffBadge: {
    padding: "4px 10px",
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    minWidth: 32,
    textAlign: "center" as const,
  },
  progressBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.light.border,
    borderRadius: 4,
    overflow: "hidden" as const,
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
    transition: "width 0.3s ease",
  },
  overviewStat: {
    fontSize: 13,
    fontWeight: 600,
    color: Colors.light.text,
    minWidth: 40,
    textAlign: "right" as const,
  },
  overviewPercent: {
    fontSize: 13,
    fontWeight: 600,
    color: Colors.light.tint,
    minWidth: 36,
    textAlign: "right" as const,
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
    marginBottom: 14,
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
  studentBody: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 8,
  },
  studentRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  diffBadgeSmall: {
    padding: "2px 8px",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 600,
    minWidth: 28,
    textAlign: "center" as const,
  },
  studentStat: {
    fontSize: 12,
    fontWeight: 500,
    color: Colors.light.textSecondary,
    minWidth: 36,
    textAlign: "right" as const,
  },
  studentProgressBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.light.border,
    borderRadius: 3,
    overflow: "hidden" as const,
  },
};
