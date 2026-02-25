import { useState } from "react";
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
        {(() => {
          const INCOMPLETE_COLOR = "#CBD5E1";
          const highStat = diffStats[0];
          const mediumStat = diffStats[1];
          const lowStat = diffStats[2];
          const totalPlans = highStat.total + mediumStat.total + lowStat.total;
          const totalCompleted = highStat.completed + mediumStat.completed + lowStat.completed;
          const totalIncomplete = totalPlans - totalCompleted;
          const highPct = totalPlans > 0 ? Math.round((highStat.completed / totalPlans) * 100) : 0;
          const medPct = totalPlans > 0 ? Math.round((mediumStat.completed / totalPlans) * 100) : 0;
          const lowPct = totalPlans > 0 ? Math.round((lowStat.completed / totalPlans) * 100) : 0;
          const incPct = totalPlans > 0 ? Math.round((totalIncomplete / totalPlans) * 100) : 0;
          const segments = [
            { percent: highPct, color: DIFFICULTY_COLORS.high.accent, label: DIFFICULTY_LABELS.high, count: highStat.completed },
            { percent: medPct, color: DIFFICULTY_COLORS.medium.accent, label: DIFFICULTY_LABELS.medium, count: mediumStat.completed },
            { percent: lowPct, color: DIFFICULTY_COLORS.low.accent, label: DIFFICULTY_LABELS.low, count: lowStat.completed },
            { percent: incPct, color: INCOMPLETE_COLOR, label: "미완료", count: totalIncomplete },
          ];
          return (
            <>
              <StackedBar segments={segments} height={24} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 10 }}>
                {segments.map((seg, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: seg.color, display: "inline-block" }} />
                    <span style={{ fontSize: 12, color: Colors.light.textSecondary }}>{seg.label} {seg.count}개 ({seg.percent}%)</span>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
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
                    background: "#CBD5E1",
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
              background: "#CBD5E1",
            }} />
            <span style={{ fontSize: 11, color: Colors.light.textSecondary }}>미완료</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StackedBar({ segments, height = 20 }: { segments: { percent: number; color: string; label: string }[]; height?: number }) {
  return (
    <div style={{ display: "flex", height, borderRadius: height / 2, overflow: "hidden", background: Colors.light.border }}>
      {segments.map((seg, i) => (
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
        ) : null
      ))}
    </div>
  );
}

function ClassStatusCard({
  classId,
  className,
  allUsers: users,
  allProgressLogs: logs,
  monthPlans,
  uniquePlanDates,
  now,
  todayStr,
  expanded,
  onToggle,
}: {
  classId: string;
  className: string;
  allUsers: { id: string; classId: string; role: string }[];
  allProgressLogs: { userId: string; date: string; difficulty: string; completed: boolean }[];
  monthPlans: { date: string; difficulty: string; yearMonth: string }[];
  uniquePlanDates: Set<string>;
  now: Date;
  todayStr: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const INCOMPLETE_COLOR = "#CBD5E1";
  const classStudents = users.filter((u) => u.role === "student" && u.classId === classId);
  const studentCount = classStudents.length;
  const studentIds = new Set(classStudents.map((s) => s.id));

  function computeStats(dateFilter: (date: string) => boolean) {
    const relevantDates = Array.from(uniquePlanDates).filter(dateFilter);
    if (relevantDates.length === 0 || studentCount === 0) {
      return { high: 0, medium: 0, low: 0, incomplete: 0, total: 0 };
    }
    let highCount = 0, mediumCount = 0, lowCount = 0;
    const totalSlots = relevantDates.length * studentCount;
    for (const sid of studentIds) {
      for (const date of relevantDates) {
        let completedDiff: string | null = null;
        for (const log of logs) {
          if (log.userId === sid && log.date === date && log.completed) {
            completedDiff = log.difficulty;
            break;
          }
        }
        if (completedDiff === "high") highCount++;
        else if (completedDiff === "medium") mediumCount++;
        else if (completedDiff === "low") lowCount++;
      }
    }
    return {
      high: totalSlots > 0 ? Math.round((highCount / totalSlots) * 100) : 0,
      medium: totalSlots > 0 ? Math.round((mediumCount / totalSlots) * 100) : 0,
      low: totalSlots > 0 ? Math.round((lowCount / totalSlots) * 100) : 0,
      incomplete: totalSlots > 0 ? Math.round(((totalSlots - highCount - mediumCount - lowCount) / totalSlots) * 100) : 0,
      total: totalSlots,
    };
  }

  function makeSegments(stats: { high: number; medium: number; low: number; incomplete: number }) {
    return [
      { percent: stats.high, color: DIFFICULTY_COLORS.high.accent, label: DIFFICULTY_LABELS.high },
      { percent: stats.medium, color: DIFFICULTY_COLORS.medium.accent, label: DIFFICULTY_LABELS.medium },
      { percent: stats.low, color: DIFFICULTY_COLORS.low.accent, label: DIFFICULTY_LABELS.low },
      { percent: stats.incomplete, color: INCOMPLETE_COLOR, label: "미완료" },
    ];
  }

  const todayStats = computeStats((d) => d === todayStr);
  const cumulativeStats = computeStats((d) => d <= todayStr);
  const todaySegments = makeSegments(todayStats);
  const cumulativeSegments = makeSegments(cumulativeStats);

  return (
    <div
      style={{
        ...CARD_STYLE,
        cursor: "pointer",
        transition: "box-shadow 0.2s",
      }}
      onClick={onToggle}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: expanded ? 16 : 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 10, background: Colors.light.tintLight,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Users size={16} color={Colors.light.tint} />
          </div>
          <span style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text }}>{className}</span>
          <span style={{ fontSize: 13, color: Colors.light.textSecondary }}>{studentCount}명</span>
        </div>
        <ChevronRight
          size={18}
          color={Colors.light.textSecondary}
          style={{ transform: expanded ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.2s" }}
        />
      </div>

      {expanded && (
        <div onClick={(e) => e.stopPropagation()}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: Colors.light.textSecondary, marginBottom: 6 }}>
              오늘 ({now.getDate()}일)
            </div>
            <StackedBar segments={todaySegments} height={20} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 6 }}>
              {todaySegments.map((seg, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 4, background: seg.color, display: "inline-block" }} />
                  <span style={{ fontSize: 11, color: Colors.light.textSecondary }}>{seg.label} {seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: Colors.light.textSecondary, marginBottom: 6 }}>
              이달 누적 (~{now.getDate()}일)
            </div>
            <StackedBar segments={cumulativeSegments} height={20} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 6 }}>
              {cumulativeSegments.map((seg, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 4, background: seg.color, display: "inline-block" }} />
                  <span style={{ fontSize: 11, color: Colors.light.textSecondary }}>{seg.label} {seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminTeacherDashboard() {
  const navigate = useNavigate();
  const { user, classes, plans, allUsers, allProgressLogs } = useApp();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const ym = getYearMonth(now);
  const todayStr = `${year}-${String(month).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const isAdmin = user?.role === "admin";
  const myClassId = user?.classId || "";
  const myClass = classes.find((c) => c.id === myClassId);

  const allStudents = allUsers.filter((u) => u.role === "student");
  const classStudents = isAdmin
    ? allStudents
    : allStudents.filter((u) => u.classId === myClassId);
  const studentCount = classStudents.length;

  const monthPlans = plans.filter((p) => p.yearMonth === ym);
  const uniquePlanDates = new Set(monthPlans.map((p) => p.date));

  const INCOMPLETE_COLOR = "#CBD5E1";

  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  function computeStatsForStudents(sIds: Set<string>, dateFilter: (d: string) => boolean) {
    const relevantDates = Array.from(uniquePlanDates).filter(dateFilter);
    const sc = sIds.size;
    if (relevantDates.length === 0 || sc === 0) return { high: 0, medium: 0, low: 0, incomplete: 0, total: 0 };
    let highCount = 0, mediumCount = 0, lowCount = 0;
    const totalSlots = relevantDates.length * sc;
    for (const sid of sIds) {
      for (const date of relevantDates) {
        let completedDiff: string | null = null;
        for (const log of allProgressLogs) {
          if (log.userId === sid && log.date === date && log.completed) { completedDiff = log.difficulty; break; }
        }
        if (completedDiff === "high") highCount++;
        else if (completedDiff === "medium") mediumCount++;
        else if (completedDiff === "low") lowCount++;
      }
    }
    return {
      high: totalSlots > 0 ? Math.round((highCount / totalSlots) * 100) : 0,
      medium: totalSlots > 0 ? Math.round((mediumCount / totalSlots) * 100) : 0,
      low: totalSlots > 0 ? Math.round((lowCount / totalSlots) * 100) : 0,
      incomplete: totalSlots > 0 ? Math.round(((totalSlots - highCount - mediumCount - lowCount) / totalSlots) * 100) : 0,
      total: totalSlots,
    };
  }

  function makeSegments(stats: { high: number; medium: number; low: number; incomplete: number }) {
    return [
      { percent: stats.high, color: DIFFICULTY_COLORS.high.accent, label: DIFFICULTY_LABELS.high },
      { percent: stats.medium, color: DIFFICULTY_COLORS.medium.accent, label: DIFFICULTY_LABELS.medium },
      { percent: stats.low, color: DIFFICULTY_COLORS.low.accent, label: DIFFICULTY_LABELS.low },
      { percent: stats.incomplete, color: INCOMPLETE_COLOR, label: "미완료" },
    ];
  }

  const teacherStudentIds = new Set(classStudents.map((s) => s.id));
  const teacherTodayStats = computeStatsForStudents(teacherStudentIds, (d) => d === todayStr);
  const teacherCumulativeStats = computeStatsForStudents(teacherStudentIds, (d) => d <= todayStr);
  const teacherTodaySegments = makeSegments(teacherTodayStats);
  const teacherCumulativeSegments = makeSegments(teacherCumulativeStats);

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
          <div style={{ fontSize: 22, fontWeight: 800, color: Colors.light.tint }}>{studentCount}</div>
          <div style={{ fontSize: 12, color: Colors.light.textSecondary }}>
            {isAdmin ? "전체 학생" : myClass ? `${myClass.name} 학생` : "학생 수"}
          </div>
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

      {isAdmin ? (
        <>
          <div style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text, marginBottom: 12 }}>반별 현황</div>
          {classes.length === 0 ? (
            <div style={{ ...CARD_STYLE, textAlign: "center", color: Colors.light.textSecondary, fontSize: 14 }}>
              등록된 반이 없습니다
            </div>
          ) : (
            classes.map((cls) => (
              <ClassStatusCard
                key={cls.id}
                classId={cls.id}
                className={cls.name}
                allUsers={allUsers}
                allProgressLogs={allProgressLogs}
                monthPlans={monthPlans}
                uniquePlanDates={uniquePlanDates}
                now={now}
                todayStr={todayStr}
                expanded={expandedClassId === cls.id}
                onToggle={() => setExpandedClassId(expandedClassId === cls.id ? null : cls.id)}
              />
            ))
          )}
        </>
      ) : (
        <div style={CARD_STYLE}>
          <div style={{ fontSize: 15, fontWeight: 600, color: Colors.light.text, marginBottom: 18 }}>우리반 현황</div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: Colors.light.textSecondary, marginBottom: 8 }}>
              오늘 ({now.getDate()}일)
            </div>
            <StackedBar segments={teacherTodaySegments} height={24} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 8 }}>
              {teacherTodaySegments.map((seg, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 4, background: seg.color, display: "inline-block" }} />
                  <span style={{ fontSize: 12, color: Colors.light.textSecondary }}>{seg.label} {seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: Colors.light.textSecondary, marginBottom: 8 }}>
              이달 누적 (~{now.getDate()}일)
            </div>
            <StackedBar segments={teacherCumulativeSegments} height={24} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 8 }}>
              {teacherCumulativeSegments.map((seg, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 4, background: seg.color, display: "inline-block" }} />
                  <span style={{ fontSize: 12, color: Colors.light.textSecondary }}>{seg.label} {seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => navigate("/teacher/progress")}
        style={{
          width: "100%", padding: "14px 20px", background: Colors.light.tint, color: "white",
          border: "none", borderRadius: 14, fontSize: 15, fontWeight: 600, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
          fontFamily: FONT, marginTop: isAdmin ? 16 : 0, marginBottom: 16,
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
