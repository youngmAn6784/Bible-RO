import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Calendar, Users, User, GraduationCap, BarChart3, Book, CheckCircle2, Circle, Clock, CalendarDays } from "lucide-react";
import Colors from "../lib/colors";
import { useApp } from "../contexts/AppContext";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS, type Difficulty, getDateString, getYearMonth, progressKey } from "../lib/bible-data";

const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];
const MONTH_NAMES = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

function getWeekDates(centerDate: Date): Date[] {
  const day = centerDate.getDay();
  const start = new Date(centerDate);
  start.setDate(start.getDate() - day);
  const dates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    dates.push(d);
  }
  return dates;
}

function AdminHome() {
  const navigate = useNavigate();
  const { user, classes, plans, allUsers } = useApp();

  const studentCount = allUsers.filter((u) => u.role === "student").length;
  const teacherCount = allUsers.filter((u) => u.role === "teacher").length;

  const ym = getYearMonth(new Date());
  const monthPlans = plans.filter((p) => p.yearMonth === ym);
  const highCount = monthPlans.filter((p) => p.difficulty === "high").length;
  const mediumCount = monthPlans.filter((p) => p.difficulty === "medium").length;
  const lowCount = monthPlans.filter((p) => p.difficulty === "low").length;

  return (
    <div style={{ padding: 20, paddingBottom: 100, fontFamily: "'Noto Sans KR', sans-serif" }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text, margin: 0, marginBottom: 4 }}>
          {user?.name}님
        </h1>
        <p style={{ fontSize: 14, color: Colors.light.textSecondary, margin: 0 }}>관리자 모드</p>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        {[
          { icon: <Users size={20} color={Colors.light.tint} />, label: "등록된 반", value: classes.length },
          { icon: <User size={20} color={Colors.palette.success} />, label: "학생 수", value: studentCount },
          { icon: <GraduationCap size={20} color={Colors.palette.warning} />, label: "교사 수", value: teacherCount },
        ].map((stat, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              background: Colors.light.card,
              borderRadius: 12,
              padding: 16,
              textAlign: "center",
              border: `1px solid ${Colors.light.border}`,
            }}
          >
            <div style={{ marginBottom: 8 }}>{stat.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text }}>{stat.value}</div>
            <div style={{ fontSize: 12, color: Colors.light.textSecondary, marginTop: 4 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          background: Colors.light.card,
          borderRadius: 12,
          padding: 20,
          marginBottom: 24,
          border: `1px solid ${Colors.light.border}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <CalendarDays size={18} color={Colors.light.tint} />
          <h2 style={{ fontSize: 16, fontWeight: 600, color: Colors.light.text, margin: 0 }}>
            {MONTH_NAMES[new Date().getMonth()]} 읽기 계획
          </h2>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {(["high", "medium", "low"] as Difficulty[]).map((diff) => {
            const count = diff === "high" ? highCount : diff === "medium" ? mediumCount : lowCount;
            const colors = DIFFICULTY_COLORS[diff];
            return (
              <div
                key={diff}
                style={{
                  flex: 1,
                  background: colors.bg,
                  borderRadius: 10,
                  padding: 14,
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    display: "inline-block",
                    background: colors.accent,
                    color: "#fff",
                    borderRadius: 6,
                    padding: "2px 10px",
                    fontSize: 13,
                    fontWeight: 600,
                    marginBottom: 8,
                  }}
                >
                  {DIFFICULTY_LABELS[diff]}
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: colors.text }}>{count}</div>
                <div style={{ fontSize: 12, color: colors.text, opacity: 0.7, marginTop: 2 }}>일</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {[
          { label: "읽기 계획 관리", icon: <Book size={18} color={Colors.light.tint} />, path: "/admin/plans" },
          { label: "반 관리", icon: <Users size={18} color={Colors.light.tint} />, path: "/admin/classes" },
          { label: "학생 현황 관리", icon: <BarChart3 size={18} color={Colors.light.tint} />, path: "/teacher/progress" },
        ].map((menu, i) => (
          <div
            key={i}
            onClick={() => navigate(menu.path)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: Colors.light.card,
              borderRadius: 12,
              padding: "16px 20px",
              cursor: "pointer",
              border: `1px solid ${Colors.light.border}`,
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = Colors.light.tintLight)}
            onMouseLeave={(e) => (e.currentTarget.style.background = Colors.light.card)}
          >
            {menu.icon}
            <span style={{ fontSize: 15, fontWeight: 500, color: Colors.light.text, flex: 1 }}>{menu.label}</span>
            <ChevronRight size={18} color={Colors.light.textSecondary} />
          </div>
        ))}
      </div>
    </div>
  );
}

function WeekSelector({
  selectedDate,
  onSelectDate,
}: {
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
}) {
  const [weekCenter, setWeekCenter] = useState(selectedDate);
  const weekDates = getWeekDates(weekCenter);
  const todayStr = getDateString(new Date());

  const shiftWeek = (dir: number) => {
    const next = new Date(weekCenter);
    next.setDate(next.getDate() + dir * 7);
    setWeekCenter(next);
  };

  return (
    <div
      style={{
        background: Colors.light.card,
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
        border: `1px solid ${Colors.light.border}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button onClick={() => shiftWeek(-1)} style={navBtnStyle}>
          <ChevronLeft size={18} color={Colors.light.textSecondary} />
        </button>
        <span style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text }}>
          {weekDates[0].getFullYear()}년 {MONTH_NAMES[weekDates[0].getMonth()]}
        </span>
        <button onClick={() => shiftWeek(1)} style={navBtnStyle}>
          <ChevronRight size={18} color={Colors.light.textSecondary} />
        </button>
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        {weekDates.map((d, i) => {
          const ds = getDateString(d);
          const isSelected = ds === getDateString(selectedDate);
          const isToday = ds === todayStr;
          return (
            <div
              key={i}
              onClick={() => onSelectDate(d)}
              style={{
                flex: 1,
                textAlign: "center",
                padding: "8px 0",
                borderRadius: 10,
                cursor: "pointer",
                background: isSelected ? Colors.light.tint : "transparent",
                transition: "background 0.15s",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: isSelected ? "#fff" : Colors.light.textSecondary,
                  marginBottom: 4,
                  fontWeight: 500,
                }}
              >
                {DAY_NAMES[i]}
              </div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: isSelected || isToday ? 700 : 400,
                  color: isSelected ? "#fff" : isToday ? Colors.light.tint : Colors.light.text,
                }}
              >
                {d.getDate()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  padding: 4,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 8,
};

function TeacherHome() {
  const navigate = useNavigate();
  const { user, classes, plans, allUsers, progressLogs } = useApp();
  const [selectedDate, setSelectedDate] = useState(new Date());

  const myClass = classes.find((c) => c.id === user?.classId);
  const className = myClass?.name || "";
  const dateStr = getDateString(selectedDate);

  const datePlans = {
    high: plans.find((p) => p.date === dateStr && p.difficulty === "high") || null,
    medium: plans.find((p) => p.date === dateStr && p.difficulty === "medium") || null,
    low: plans.find((p) => p.date === dateStr && p.difficulty === "low") || null,
  };

  const classStudents = allUsers.filter((u) => u.role === "student" && u.classId === user?.classId);
  const ym = getYearMonth(new Date());
  const monthPlanCount = plans.filter((p) => p.yearMonth === ym).length;

  const studentProgress = classStudents
    .map((s) => {
      const monthPlans = plans.filter((p) => p.yearMonth === ym);
      let completed = 0;
      monthPlans.forEach((p) => {
        const key = progressKey(p.date, p.difficulty);
        if (progressLogs[key]?.completed) completed++;
      });
      return { ...s, completed, total: monthPlans.length };
    })
    .sort((a, b) => b.completed - a.completed)
    .slice(0, 5);

  return (
    <div style={{ padding: 20, paddingBottom: 100, fontFamily: "'Noto Sans KR', sans-serif" }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text, margin: 0, marginBottom: 4 }}>
          {user?.name}님
        </h1>
        <p style={{ fontSize: 14, color: Colors.light.textSecondary, margin: 0 }}>
          {className && `${className} 담당`}
        </p>
      </div>

      <WeekSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />

      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: Colors.light.text, margin: 0, marginBottom: 12 }}>
          {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일 읽기 계획
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(["high", "medium", "low"] as Difficulty[]).map((diff) => {
            const plan = datePlans[diff];
            const colors = DIFFICULTY_COLORS[diff];
            return (
              <div
                key={diff}
                style={{
                  background: colors.bg,
                  borderRadius: 12,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <span
                  style={{
                    background: colors.accent,
                    color: "#fff",
                    borderRadius: 6,
                    padding: "2px 10px",
                    fontSize: 13,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {DIFFICULTY_LABELS[diff]}
                </span>
                <span style={{ fontSize: 14, color: colors.text, fontWeight: 500 }}>
                  {plan ? plan.passage : "계획 없음"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <div
          style={{
            flex: 1,
            background: Colors.light.card,
            borderRadius: 12,
            padding: 16,
            textAlign: "center",
            border: `1px solid ${Colors.light.border}`,
          }}
        >
          <Users size={20} color={Colors.light.tint} style={{ marginBottom: 8 }} />
          <div style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text }}>{classStudents.length}</div>
          <div style={{ fontSize: 12, color: Colors.light.textSecondary, marginTop: 4 }}>반 학생 수</div>
        </div>
        <div
          style={{
            flex: 1,
            background: Colors.light.card,
            borderRadius: 12,
            padding: 16,
            textAlign: "center",
            border: `1px solid ${Colors.light.border}`,
          }}
        >
          <Calendar size={20} color={Colors.palette.warning} style={{ marginBottom: 8 }} />
          <div style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text }}>{monthPlanCount}</div>
          <div style={{ fontSize: 12, color: Colors.light.textSecondary, marginTop: 4 }}>이달 계획일</div>
        </div>
      </div>

      {classStudents.length > 0 && (
        <div
          style={{
            background: Colors.light.card,
            borderRadius: 12,
            padding: 20,
            border: `1px solid ${Colors.light.border}`,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: Colors.light.text, margin: 0 }}>학생 진행 현황</h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {studentProgress.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    background: Colors.light.tintLight,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <User size={16} color={Colors.light.tint} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: Colors.light.text }}>{s.name}</div>
                  <div
                    style={{
                      marginTop: 4,
                      height: 6,
                      borderRadius: 3,
                      background: Colors.light.border,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: s.total > 0 ? `${(s.completed / s.total) * 100}%` : "0%",
                        background: Colors.light.tint,
                        borderRadius: 3,
                        transition: "width 0.3s",
                      }}
                    />
                  </div>
                </div>
                <span style={{ fontSize: 13, color: Colors.light.textSecondary, flexShrink: 0 }}>
                  {s.completed}/{s.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        onClick={() => navigate("/teacher/progress")}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          background: Colors.light.tint,
          color: "#fff",
          borderRadius: 12,
          padding: "14px 20px",
          cursor: "pointer",
          fontSize: 15,
          fontWeight: 600,
          border: "none",
        }}
      >
        <BarChart3 size={18} />
        전체 학생 현황 보기
      </div>
    </div>
  );
}

function StudentHome() {
  const { user, plans, progressLogs, toggleProgress, getPlansForDate, getMonthlyProgress, getStreak } = useApp();
  const [selectedDate, setSelectedDate] = useState(new Date());

  const dateStr = getDateString(selectedDate);
  const datePlans = getPlansForDate(dateStr);
  const streak = getStreak();

  const difficulties: Difficulty[] = ["high", "medium", "low"];
  const selectedDifficulty = difficulties.find((d) => {
    const key = progressKey(dateStr, d);
    return progressLogs[key]?.completed;
  });

  const handleToggle = async (diff: Difficulty) => {
    await toggleProgress(dateStr, diff);
  };

  return (
    <div style={{ padding: 20, paddingBottom: 100, fontFamily: "'Noto Sans KR', sans-serif" }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: Colors.light.text, margin: 0, marginBottom: 4 }}>
          {user?.name}님
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Clock size={14} color={Colors.palette.warning} />
          <span style={{ fontSize: 14, color: Colors.light.textSecondary }}>
            {streak > 0 ? `${streak}일 연속 읽기 중` : "오늘부터 시작해보세요!"}
          </span>
        </div>
      </div>

      <WeekSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />

      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: Colors.light.text, margin: 0, marginBottom: 12 }}>
          {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일 읽기
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {difficulties.map((diff) => {
            const plan = datePlans[diff];
            const colors = DIFFICULTY_COLORS[diff];
            const key = progressKey(dateStr, diff);
            const isCompleted = progressLogs[key]?.completed || false;
            const isDimmed = selectedDifficulty && selectedDifficulty !== diff;

            return (
              <div
                key={diff}
                onClick={() => plan && handleToggle(diff)}
                style={{
                  background: colors.bg,
                  borderRadius: 12,
                  padding: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  cursor: plan ? "pointer" : "default",
                  opacity: isDimmed ? 0.5 : 1,
                  transition: "opacity 0.2s, transform 0.15s",
                  border: isCompleted ? `2px solid ${colors.accent}` : `2px solid transparent`,
                }}
              >
                <span
                  style={{
                    background: colors.accent,
                    color: "#fff",
                    borderRadius: 6,
                    padding: "2px 10px",
                    fontSize: 13,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {DIFFICULTY_LABELS[diff]}
                </span>
                <span style={{ flex: 1, fontSize: 14, color: colors.text, fontWeight: 500 }}>
                  {plan ? plan.passage : "계획 없음"}
                </span>
                {plan && (
                  <div style={{ flexShrink: 0 }}>
                    {isCompleted ? (
                      <CheckCircle2 size={24} color={colors.accent} />
                    ) : (
                      <Circle size={24} color={colors.accent} style={{ opacity: 0.4 }} />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          background: Colors.light.card,
          borderRadius: 12,
          padding: 20,
          border: `1px solid ${Colors.light.border}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <BarChart3 size={18} color={Colors.light.tint} />
          <h2 style={{ fontSize: 16, fontWeight: 600, color: Colors.light.text, margin: 0 }}>이 달 진행 현황</h2>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {difficulties.map((diff) => {
            const { total, completed, percent } = getMonthlyProgress(diff);
            const colors = DIFFICULTY_COLORS[diff];
            return (
              <div key={diff}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        background: colors.accent,
                        color: "#fff",
                        borderRadius: 4,
                        padding: "1px 8px",
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {DIFFICULTY_LABELS[diff]}
                    </span>
                    <span style={{ fontSize: 13, color: Colors.light.textSecondary }}>
                      {completed}/{total}
                    </span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: colors.text }}>{percent}%</span>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 4,
                    background: colors.bg,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${percent}%`,
                      background: colors.accent,
                      borderRadius: 4,
                      transition: "width 0.3s",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useApp();

  if (!user) return null;

  switch (user.role) {
    case "admin":
      return <AdminHome />;
    case "teacher":
      return <TeacherHome />;
    case "student":
      return <StudentHome />;
    default:
      return <StudentHome />;
  }
}
