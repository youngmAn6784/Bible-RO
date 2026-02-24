import { useNavigate } from "react-router-dom";
import { BarChart3, Calendar, Users, User, ChevronRight } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS, type Difficulty, getYearMonth, progressKey } from "../lib/bible-data";

const CARD_STYLE: React.CSSProperties = {
  background: "white",
  borderRadius: 20,
  padding: 20,
  marginBottom: 16,
  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
};

const FONT = "'Noto Sans KR', sans-serif";

function AnimatedBar({ percent, color, delay }: { percent: number; color: string; delay: number }) {
  return (
    <div style={{ height: 8, background: Colors.light.border, borderRadius: 4, overflow: "hidden", flex: 1 }}>
      <div style={{
        height: "100%", borderRadius: 4, backgroundColor: color,
        width: `${percent}%`, transition: `width 0.6s ease ${delay}ms`,
      }} />
    </div>
  );
}

function StudentDashboard() {
  const { user, classes, plans, progressLogs, allUsers, getMonthlyProgress } = useApp();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const ym = getYearMonth(now);

  const monthPlans = plans.filter((p) => p.yearMonth === ym);
  const daysInMonthTotal = new Date(year, now.getMonth() + 1, 0).getDate();

  const completedDates = new Set<string>();
  monthPlans.forEach((p) => {
    const key = progressKey(p.date, p.difficulty);
    if (progressLogs[key]?.completed) {
      completedDates.add(p.date);
    }
  });
  const completedCount = completedDates.size;
  const overallPercent = daysInMonthTotal > 0 ? Math.round((completedCount / daysInMonthTotal) * 100) : 0;

  const difficulties: Difficulty[] = ["high", "medium", "low"];
  const diffStats = difficulties.map((d) => getMonthlyProgress(d));

  const totalByDiff = difficulties.map((d) => monthPlans.filter((p) => p.difficulty === d).length);
  const totalAll = totalByDiff.reduce((a, b) => a + b, 0);

  const userClass = classes.find((c) => c.id === user?.classId);
  const classMemberCount = allUsers.filter((u) => u.classId === user?.classId && u.role === "student").length;

  const daysInMonth = new Date(year, now.getMonth() + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, now.getMonth(), 1).getDay();

  const dayHeaders = ["일", "월", "화", "수", "목", "금", "토"];

  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  function getDayStatus(day: number) {
    const dateStr = `${year}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayPlans = monthPlans.filter((p) => p.date === dateStr);
    if (dayPlans.length === 0) return null;

    const completedPlan = dayPlans.find((p) => {
      const key = progressKey(p.date, p.difficulty);
      return progressLogs[key]?.completed;
    });

    if (completedPlan) {
      return { type: "completed" as const, difficulty: completedPlan.difficulty };
    }
    return { type: "pending" as const };
  }

  return (
    <div style={{ fontFamily: FONT, padding: 16, maxWidth: 480, margin: "0 auto" }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text, marginBottom: 20 }}>
        {month}월 대시보드
      </h2>

      <div style={CARD_STYLE}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 12, background: Colors.light.tintLight,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <BarChart3 size={18} color={Colors.light.tint} />
          </div>
          <span style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text }}>이달의 성취</span>
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 6 }}>
          <span style={{ fontSize: 32, fontWeight: 800, color: Colors.light.tint }}>{overallPercent}%</span>
          <span style={{ fontSize: 13, color: Colors.light.textSecondary }}>
            {completedCount}완료 / {daysInMonthTotal}전체
          </span>
        </div>
        <AnimatedBar percent={overallPercent} color={Colors.light.tint} delay={100} />
      </div>

      <div style={CARD_STYLE}>
        <div style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text, marginBottom: 14 }}>난이도별 진행</div>
        {difficulties.map((d, i) => (
          <div key={d} style={{ marginBottom: i < 2 ? 14 : 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  display: "inline-block", width: 10, height: 10, borderRadius: 5,
                  background: DIFFICULTY_COLORS[d].accent,
                }} />
                <span style={{ fontSize: 14, fontWeight: 500, color: Colors.light.text }}>
                  {DIFFICULTY_LABELS[d]}
                </span>
              </div>
              <span style={{ fontSize: 13, color: Colors.light.textSecondary }}>
                {diffStats[i].completed}/{diffStats[i].total} ({diffStats[i].percent}%)
              </span>
            </div>
            <AnimatedBar percent={diffStats[i].percent} color={DIFFICULTY_COLORS[d].accent} delay={200 + i * 150} />
          </div>
        ))}

        <div style={{
          display: "flex", justifyContent: "center", gap: 20, marginTop: 18, paddingTop: 14,
          borderTop: `1px solid ${Colors.light.border}`,
        }}>
          {difficulties.map((d, i) => {
            const ratio = totalAll > 0 ? Math.round((totalByDiff[i] / totalAll) * 100) : 0;
            return (
              <div key={d} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{
                  width: 10, height: 10, borderRadius: 5, display: "inline-block",
                  background: DIFFICULTY_COLORS[d].accent,
                }} />
                <span style={{ fontSize: 12, color: Colors.light.textSecondary }}>
                  {DIFFICULTY_LABELS[d]} {ratio}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {userClass && (
        <div style={CARD_STYLE}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 12, background: Colors.light.accentLight,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Users size={18} color={Colors.light.accent} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text }}>{userClass.name}</div>
              <div style={{ fontSize: 13, color: Colors.light.textSecondary }}>{classMemberCount}명</div>
            </div>
          </div>
        </div>
      )}

      <div style={CARD_STYLE}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 12, background: Colors.light.tintLight,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Calendar size={18} color={Colors.light.tint} />
          </div>
          <span style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text }}>읽기 달력</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, textAlign: "center" }}>
          {dayHeaders.map((dh) => (
            <div key={dh} style={{ fontSize: 11, color: Colors.light.textSecondary, fontWeight: 600, padding: "4px 0" }}>
              {dh}
            </div>
          ))}
          {calendarCells.map((day, idx) => {
            if (day === null) {
              return <div key={`e-${idx}`} style={{ padding: "6px 0" }} />;
            }
            const status = getDayStatus(day);
            const isToday = day === now.getDate();
            return (
              <div key={day} style={{
                padding: "6px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
              }}>
                <span style={{
                  fontSize: 12, fontWeight: isToday ? 700 : 400,
                  color: isToday ? Colors.light.tint : Colors.light.text,
                }}>
                  {day}
                </span>
                {status && status.type === "completed" && (
                  <span style={{
                    width: 6, height: 6, borderRadius: 3,
                    background: DIFFICULTY_COLORS[status.difficulty].accent,
                    display: "inline-block",
                  }} />
                )}
                {status && status.type === "pending" && (
                  <span style={{
                    width: 6, height: 6, borderRadius: 3,
                    background: Colors.light.danger,
                    display: "inline-block",
                  }} />
                )}
              </div>
            );
          })}
        </div>

        <div style={{
          display: "flex", justifyContent: "center", gap: 14, marginTop: 12, paddingTop: 10,
          borderTop: `1px solid ${Colors.light.border}`,
        }}>
          {(["high", "medium", "low"] as Difficulty[]).map((d) => (
            <div key={d} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{
                width: 6, height: 6, borderRadius: 3, display: "inline-block",
                background: DIFFICULTY_COLORS[d].accent,
              }} />
              <span style={{ fontSize: 11, color: Colors.light.textSecondary }}>{DIFFICULTY_LABELS[d]}</span>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{
              width: 6, height: 6, borderRadius: 3, display: "inline-block",
              background: Colors.light.danger,
            }} />
            <span style={{ fontSize: 11, color: Colors.light.textSecondary }}>미완료</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminTeacherDashboard() {
  const navigate = useNavigate();
  const { user, classes, plans, allUsers, progressLogs, getMonthlyProgress } = useApp();
  const now = new Date();
  const month = now.getMonth() + 1;
  const ym = getYearMonth(now);

  const isAdmin = user?.role === "admin";
  const students = allUsers.filter((u) => u.role === "student");
  const monthPlans = plans.filter((p) => p.yearMonth === ym);
  const uniquePlanDates = new Set(monthPlans.map((p) => p.date));

  const difficulties: Difficulty[] = ["high", "medium", "low"];
  const diffCounts = difficulties.map((d) => monthPlans.filter((p) => p.difficulty === d).length);
  const totalPlans = monthPlans.length;

  const classesWithMembers = classes.map((c) => ({
    ...c,
    memberCount: students.filter((u) => u.classId === c.id).length,
  }));

  return (
    <div style={{ fontFamily: FONT, padding: 16, maxWidth: 480, margin: "0 auto" }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text, marginBottom: 20 }}>
        {month}월 대시보드
      </h2>

      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <div style={{ ...CARD_STYLE, flex: 1, marginBottom: 0, textAlign: "center" }}>
          <div style={{
            width: 36, height: 36, borderRadius: 12, background: Colors.light.tintLight,
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px",
          }}>
            <User size={18} color={Colors.light.tint} />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: Colors.light.tint }}>{students.length}</div>
          <div style={{ fontSize: 12, color: Colors.light.textSecondary }}>학생 수</div>
        </div>
        <div style={{ ...CARD_STYLE, flex: 1, marginBottom: 0, textAlign: "center" }}>
          <div style={{
            width: 36, height: 36, borderRadius: 12, background: Colors.light.accentLight,
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px",
          }}>
            <Calendar size={18} color={Colors.light.accent} />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: Colors.light.accent }}>{uniquePlanDates.size}</div>
          <div style={{ fontSize: 12, color: Colors.light.textSecondary }}>이달 계획일</div>
        </div>
        {isAdmin && (
          <div style={{ ...CARD_STYLE, flex: 1, marginBottom: 0, textAlign: "center" }}>
            <div style={{
              width: 36, height: 36, borderRadius: 12, background: Colors.light.successLight,
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 8px",
            }}>
              <Users size={18} color={Colors.light.success} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: Colors.light.success }}>{classes.length}</div>
            <div style={{ fontSize: 12, color: Colors.light.textSecondary }}>반 수</div>
          </div>
        )}
      </div>

      <div style={CARD_STYLE}>
        <div style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text, marginBottom: 14 }}>난이도별 계획</div>
        {difficulties.map((d, i) => {
          const count = diffCounts[i];
          const percent = totalPlans > 0 ? Math.round((count / totalPlans) * 100) : 0;
          return (
            <div key={d} style={{ marginBottom: i < 2 ? 14 : 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{
                    display: "inline-block", width: 10, height: 10, borderRadius: 5,
                    background: DIFFICULTY_COLORS[d].accent,
                  }} />
                  <span style={{ fontSize: 14, fontWeight: 500, color: Colors.light.text }}>
                    {DIFFICULTY_LABELS[d]}
                  </span>
                </div>
                <span style={{ fontSize: 13, color: Colors.light.textSecondary }}>
                  {count}개 ({percent}%)
                </span>
              </div>
              <AnimatedBar percent={percent} color={DIFFICULTY_COLORS[d].accent} delay={200 + i * 150} />
            </div>
          );
        })}
      </div>

      <div style={CARD_STYLE}>
        <div style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text, marginBottom: 14 }}>반별 학생</div>
        {classesWithMembers.map((c) => (
          <div key={c.id} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "10px 0", borderBottom: `1px solid ${Colors.light.border}`,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 10, background: Colors.light.tintLight,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Users size={14} color={Colors.light.tint} />
              </div>
              <span style={{ fontSize: 14, fontWeight: 500, color: Colors.light.text }}>{c.name}</span>
            </div>
            <span style={{ fontSize: 13, color: Colors.light.textSecondary }}>{c.memberCount}명</span>
          </div>
        ))}
        {classesWithMembers.length === 0 && (
          <div style={{ fontSize: 13, color: Colors.light.textSecondary, textAlign: "center", padding: 16 }}>
            등록된 반이 없습니다
          </div>
        )}
      </div>

      <button
        onClick={() => navigate("/teacher/progress")}
        style={{
          width: "100%", padding: "14px 20px", background: Colors.light.tint, color: "white",
          border: "none", borderRadius: 14, fontSize: 15, fontWeight: 600, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          fontFamily: FONT, marginBottom: 16,
        }}
      >
        학생별 진도 자세히 보기
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useApp();

  if (!user) return null;

  if (user.role === "student") {
    return <StudentDashboard />;
  }

  return <AdminTeacherDashboard />;
}
