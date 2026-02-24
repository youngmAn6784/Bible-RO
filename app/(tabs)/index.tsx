import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  type Difficulty,
  getDateString,
  getYearMonth,
  progressKey,
} from "@/lib/bible-data";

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

function AdminHomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, plans, classes, allUsers } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const now = new Date();
  const ym = getYearMonth(now);
  const monthPlans = plans.filter((p) => p.yearMonth === ym);
  const difficulties: Difficulty[] = ["high", "medium", "low"];
  const studentCount = allUsers.filter((u) => u.role === "student").length;
  const teacherCount = allUsers.filter((u) => u.role === "teacher").length;

  const uniqueDates = new Set(monthPlans.map((p) => p.date));

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{user?.name}님</Text>
            <Text style={s.subGreeting}>관리자 모드</Text>
          </View>
        </View>

        <View style={ms.statsRow}>
          <View style={ms.statCard}>
            <Ionicons name="people" size={24} color={Colors.light.tint} />
            <Text style={ms.statValue}>{classes.length}</Text>
            <Text style={ms.statLabel}>등록된 반</Text>
          </View>
          <View style={ms.statCard}>
            <Ionicons name="person" size={24} color={Colors.light.success} />
            <Text style={ms.statValue}>{studentCount}</Text>
            <Text style={ms.statLabel}>학생 수</Text>
          </View>
          <View style={ms.statCard}>
            <Ionicons name="school" size={24} color={Colors.palette.gold} />
            <Text style={ms.statValue}>{teacherCount}</Text>
            <Text style={ms.statLabel}>교사 수</Text>
          </View>
        </View>

        <View style={ms.sectionCard}>
          <View style={ms.cardHeader}>
            <Ionicons name="calendar" size={20} color={Colors.light.tint} />
            <Text style={ms.cardTitle}>{MONTH_NAMES[now.getMonth()]} 읽기 계획</Text>
          </View>
          <Text style={ms.planSummary}>
            {uniqueDates.size > 0
              ? `${uniqueDates.size}일분의 계획이 등록되어 있습니다`
              : "아직 등록된 계획이 없습니다"}
          </Text>
          {difficulties.map((d) => {
            const count = monthPlans.filter((p) => p.difficulty === d).length;
            const colors = DIFFICULTY_COLORS[d];
            return (
              <View key={d} style={ms.planRow}>
                <View style={[ms.planDot, { backgroundColor: colors.accent }]} />
                <Text style={ms.planLabel}>{DIFFICULTY_LABELS[d]}</Text>
                <Text style={ms.planCount}>{count}개</Text>
              </View>
            );
          })}
        </View>

        <Text style={ms.quickMenuTitle}>빠른 메뉴</Text>
        <Pressable
          style={ms.menuItem}
          onPress={() => {
            router.push("/admin/plans");
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <View style={[ms.menuIcon, { backgroundColor: Colors.light.tintLight }]}>
            <Ionicons name="calendar" size={20} color={Colors.light.tint} />
          </View>
          <View style={ms.menuTextWrap}>
            <Text style={ms.menuLabel}>읽기 계획 관리</Text>
            <Text style={ms.menuDesc}>월별 읽기 범위를 설정합니다</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.textSecondary} />
        </Pressable>
        <Pressable
          style={ms.menuItem}
          onPress={() => {
            router.push("/admin/classes");
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <View style={[ms.menuIcon, { backgroundColor: "#FFF3E0" }]}>
            <Ionicons name="people" size={20} color={Colors.palette.gold} />
          </View>
          <View style={ms.menuTextWrap}>
            <Text style={ms.menuLabel}>반 관리</Text>
            <Text style={ms.menuDesc}>반을 추가하거나 삭제합니다</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.textSecondary} />
        </Pressable>
        <Pressable
          style={ms.menuItem}
          onPress={() => {
            router.push("/teacher/progress");
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <View style={[ms.menuIcon, { backgroundColor: "#E8F5E9" }]}>
            <Ionicons name="bar-chart" size={20} color={Colors.light.success} />
          </View>
          <View style={ms.menuTextWrap}>
            <Text style={ms.menuLabel}>학생 현황 관리</Text>
            <Text style={ms.menuDesc}>반별 학생 진도를 확인합니다</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.textSecondary} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

function TeacherHomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, plans, classes, allUsers, progressLogs, getPlansForDate } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekOffset, setWeekOffset] = useState(0);

  const now = new Date();
  const todayStr = getDateString(now);
  const selectedStr = getDateString(selectedDate);
  const ym = getYearMonth(now);
  const difficulties: Difficulty[] = ["high", "medium", "low"];

  const myClass = classes.find((c) => c.id === user?.classId);
  const classStudents = allUsers.filter(
    (u) => u.classId === user?.classId && u.role === "student",
  );

  const allDates = new Set<string>();
  plans.filter((p) => p.yearMonth === ym).forEach((p) => allDates.add(p.date));
  const totalDates = allDates.size;

  const baseDate = new Date(now);
  baseDate.setDate(baseDate.getDate() + weekOffset * 7);
  const weekDates = getWeekDates(baseDate);
  const displayMonth = weekDates[3];
  const monthLabel = `${displayMonth.getFullYear()}년 ${MONTH_NAMES[displayMonth.getMonth()]}`;

  const datePlans = getPlansForDate(selectedStr);
  const isToday = selectedStr === todayStr;

  const navigateWeek = (dir: number) => {
    setWeekOffset((prev) => prev + dir);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const goToToday = () => {
    setWeekOffset(0);
    setSelectedDate(new Date());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{user?.name}님</Text>
            <Text style={s.subGreeting}>{myClass?.name || "반 미지정"} 담당</Text>
          </View>
          {!isToday && (
            <Pressable style={s.todayBtn} onPress={goToToday}>
              <Ionicons name="today" size={16} color={Colors.light.tint} />
              <Text style={s.todayBtnText}>오늘</Text>
            </Pressable>
          )}
        </View>

        <View style={s.weekNav}>
          <Pressable style={s.weekArrow} onPress={() => navigateWeek(-1)}>
            <Ionicons name="chevron-back" size={22} color={Colors.light.text} />
          </Pressable>
          <Text style={s.monthLabel}>{monthLabel}</Text>
          <Pressable style={s.weekArrow} onPress={() => navigateWeek(1)}>
            <Ionicons name="chevron-forward" size={22} color={Colors.light.text} />
          </Pressable>
        </View>

        <View style={s.weekRow}>
          {weekDates.map((d) => {
            const ds = getDateString(d);
            const isSelected = ds === selectedStr;
            const isDayToday = ds === todayStr;
            const hasAnyPlan = plans.some((p) => p.date === ds);

            return (
              <Pressable
                key={ds}
                style={[
                  s.dayCell,
                  isSelected && s.dayCellSelected,
                  isDayToday && !isSelected && s.dayCellToday,
                ]}
                onPress={() => {
                  setSelectedDate(new Date(d));
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={[s.dayName, isSelected && s.dayNameSelected]}>{DAY_NAMES[d.getDay()]}</Text>
                <Text style={[s.dayNum, isSelected && s.dayNumSelected]}>{d.getDate()}</Text>
                {hasAnyPlan && <View style={[s.dayDot, s.dayDotDone]} />}
              </Pressable>
            );
          })}
        </View>

        <View style={s.dateInfo}>
          <Text style={s.selectedDateText}>
            {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일 ({DAY_NAMES[selectedDate.getDay()]})
          </Text>
        </View>

        <View style={s.diffGrid}>
          {difficulties.map((diff) => {
            const plan = datePlans[diff];
            const colors = DIFFICULTY_COLORS[diff];

            return (
              <View
                key={diff}
                style={[
                  s.diffCard,
                  { borderLeftColor: colors.accent, borderLeftWidth: 4 },
                ]}
              >
                <View style={s.diffCardHeader}>
                  <View style={[s.diffBadge, { backgroundColor: colors.bg }]}>
                    <Text style={[s.diffBadgeText, { color: colors.text }]}>{DIFFICULTY_LABELS[diff]}</Text>
                  </View>
                </View>

                {plan ? (
                  <View style={s.passageRow}>
                    <Ionicons name="book-outline" size={16} color={Colors.palette.gray400} />
                    <Text style={s.passageText}>{plan.passage}</Text>
                  </View>
                ) : (
                  <View style={s.noPlanRow}>
                    <Text style={s.noPlanText}>계획 없음</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {!datePlans.high && !datePlans.medium && !datePlans.low && (
          <View style={s.emptyCard}>
            <Ionicons name="calendar-outline" size={40} color={Colors.light.border} />
            <Text style={s.emptyTitle}>이 날짜에는 읽기 계획이 없습니다</Text>
          </View>
        )}

        <View style={ms.statsRow}>
          <View style={ms.statCard}>
            <Ionicons name="person" size={24} color={Colors.light.tint} />
            <Text style={ms.statValue}>{classStudents.length}</Text>
            <Text style={ms.statLabel}>반 학생 수</Text>
          </View>
          <View style={ms.statCard}>
            <Ionicons name="calendar" size={24} color={Colors.light.success} />
            <Text style={ms.statValue}>{totalDates}</Text>
            <Text style={ms.statLabel}>이달 계획일</Text>
          </View>
        </View>

        <View style={ms.sectionCard}>
          <View style={ms.cardHeader}>
            <Ionicons name="stats-chart" size={20} color={Colors.palette.gold} />
            <Text style={ms.cardTitle}>{MONTH_NAMES[now.getMonth()]} 반 현황</Text>
          </View>

          {classStudents.length === 0 ? (
            <Text style={ms.planSummary}>아직 등록된 학생이 없습니다</Text>
          ) : (
            classStudents.slice(0, 5).map((student) => {
              const completedDates = [...allDates].filter((date) =>
                difficulties.some((d) => {
                  const key = progressKey(date, d);
                  return progressLogs[key]?.completed;
                }),
              ).length;
              const percent = totalDates > 0 ? Math.round((completedDates / totalDates) * 100) : 0;
              return (
                <View key={student.id} style={ms.studentRow}>
                  <View style={ms.studentAvatar}>
                    <Ionicons name="person" size={14} color={Colors.light.tint} />
                  </View>
                  <Text style={ms.studentName}>{student.name}</Text>
                  <View style={ms.studentBar}>
                    <View style={[ms.studentBarFill, { width: `${percent}%` }]} />
                  </View>
                  <Text style={ms.studentPercent}>{percent}%</Text>
                </View>
              );
            })
          )}

          {classStudents.length > 5 && (
            <Text style={ms.moreText}>외 {classStudents.length - 5}명...</Text>
          )}
        </View>

        <Pressable
          style={ms.fullBtn}
          onPress={() => {
            router.push("/teacher/progress");
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Ionicons name="bar-chart" size={20} color="#fff" />
          <Text style={ms.fullBtnText}>학생 현황 자세히 보기</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function StudentHomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, isLoading, plans, progressLogs, toggleProgress, getPlansForDate, getStreak } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekOffset, setWeekOffset] = useState(0);

  if (isLoading) {
    return (
      <View style={[s.loadingContainer, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  if (!user) return null;

  const today = new Date();
  const todayStr = getDateString(today);
  const selectedStr = getDateString(selectedDate);

  const baseDate = new Date(today);
  baseDate.setDate(baseDate.getDate() + weekOffset * 7);
  const weekDates = getWeekDates(baseDate);

  const displayMonth = weekDates[3];
  const monthLabel = `${displayMonth.getFullYear()}년 ${MONTH_NAMES[displayMonth.getMonth()]}`;

  const datePlans = getPlansForDate(selectedStr);
  const streak = getStreak();

  const difficulties: Difficulty[] = ["high", "medium", "low"];

  const navigateWeek = (dir: number) => {
    setWeekOffset((prev) => prev + dir);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const goToToday = () => {
    setWeekOffset(0);
    setSelectedDate(new Date());
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleToggle = async (difficulty: Difficulty) => {
    await toggleProgress(selectedStr, difficulty);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const isToday = selectedStr === todayStr;
  const isPast = selectedDate < today && !isToday;
  const isFuture = selectedDate > today && !isToday;

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{user.name}님</Text>
            <Text style={s.subGreeting}>
              {streak > 0 ? `${streak}일 연속 읽기 중` : "오늘도 성경을 읽어볼까요?"}
            </Text>
          </View>
          {!isToday && (
            <Pressable style={s.todayBtn} onPress={goToToday} testID="go-today-btn">
              <Ionicons name="today" size={16} color={Colors.light.tint} />
              <Text style={s.todayBtnText}>오늘</Text>
            </Pressable>
          )}
        </View>

        <View style={s.weekNav}>
          <Pressable style={s.weekArrow} onPress={() => navigateWeek(-1)} testID="prev-week">
            <Ionicons name="chevron-back" size={22} color={Colors.light.text} />
          </Pressable>
          <Text style={s.monthLabel}>{monthLabel}</Text>
          <Pressable style={s.weekArrow} onPress={() => navigateWeek(1)} testID="next-week">
            <Ionicons name="chevron-forward" size={22} color={Colors.light.text} />
          </Pressable>
        </View>

        <View style={s.weekRow}>
          {weekDates.map((d) => {
            const ds = getDateString(d);
            const isSelected = ds === selectedStr;
            const isDayToday = ds === todayStr;
            const hasAnyPlan = plans.some((p) => p.date === ds);
            const hasCompletion = difficulties.some((diff) => progressLogs[progressKey(ds, diff)]?.completed);

            return (
              <Pressable
                key={ds}
                style={[
                  s.dayCell,
                  isSelected && s.dayCellSelected,
                  isDayToday && !isSelected && s.dayCellToday,
                ]}
                onPress={() => {
                  setSelectedDate(new Date(d));
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                testID={`day-${ds}`}
              >
                <Text style={[s.dayName, isSelected && s.dayNameSelected]}>{DAY_NAMES[d.getDay()]}</Text>
                <Text style={[s.dayNum, isSelected && s.dayNumSelected]}>{d.getDate()}</Text>
                {hasAnyPlan && (
                  <View style={[s.dayDot, hasCompletion ? s.dayDotDone : s.dayDotPending]} />
                )}
              </Pressable>
            );
          })}
        </View>

        <View style={s.dateInfo}>
          <Text style={s.selectedDateText}>
            {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일 ({DAY_NAMES[selectedDate.getDay()]})
          </Text>
          {isPast && (
            <View style={s.dateBadge}>
              <Ionicons name="time-outline" size={12} color={Colors.palette.gray500} />
              <Text style={s.dateBadgeText}>지난 날짜</Text>
            </View>
          )}
          {isFuture && (
            <View style={[s.dateBadge, s.dateBadgeFuture]}>
              <Ionicons name="calendar-outline" size={12} color={Colors.light.tint} />
              <Text style={[s.dateBadgeText, { color: Colors.light.tint }]}>예정</Text>
            </View>
          )}
        </View>

        <View style={s.diffGrid}>
          {(() => {
            const selectedDiff = difficulties.find((d) => {
              const k = progressKey(selectedStr, d);
              return progressLogs[k]?.completed;
            });

            return difficulties.map((diff) => {
              const plan = datePlans[diff];
              const key = progressKey(selectedStr, diff);
              const done = progressLogs[key]?.completed || false;
              const colors = DIFFICULTY_COLORS[diff];
              const otherSelected = !!selectedDiff && selectedDiff !== diff;

              return (
                <Pressable
                  key={diff}
                  style={[
                    s.diffCard,
                    { borderLeftColor: colors.accent, borderLeftWidth: 4 },
                    done && { backgroundColor: colors.bg, borderColor: colors.accent, borderWidth: 1.5 },
                    otherSelected && !done && { opacity: 0.5 },
                  ]}
                  onPress={() => plan && handleToggle(diff)}
                  disabled={!plan}
                  testID={`toggle-${diff}`}
                >
                  <View style={s.diffCardHeader}>
                    <View style={[s.diffBadge, { backgroundColor: done ? colors.accent : colors.bg }]}>
                      <Text style={[s.diffBadgeText, { color: done ? "#fff" : colors.text }]}>{DIFFICULTY_LABELS[diff]}</Text>
                    </View>
                    {plan && (
                      <Ionicons
                        name={done ? "checkmark-circle" : "radio-button-off"}
                        size={28}
                        color={done ? colors.text : Colors.light.border}
                      />
                    )}
                  </View>

                  {plan ? (
                    <View style={s.passageRow}>
                      <Ionicons name="book-outline" size={16} color={done ? colors.text : Colors.palette.gray400} />
                      <Text style={[s.passageText, done && { color: colors.text, fontFamily: "NotoSansKR_600SemiBold" }]}>{plan.passage}</Text>
                    </View>
                  ) : (
                    <View style={s.noPlanRow}>
                      <Text style={s.noPlanText}>계획 없음</Text>
                    </View>
                  )}

                  {done && (
                    <View style={[s.completedTag, { backgroundColor: colors.accent }]}>
                      <Ionicons name="checkmark" size={12} color="#fff" />
                      <Text style={[s.completedTagText, { color: "#fff" }]}>선택됨</Text>
                    </View>
                  )}
                </Pressable>
              );
            });
          })()}
        </View>

        {!datePlans.high && !datePlans.medium && !datePlans.low && (
          <View style={s.emptyCard}>
            <Ionicons name="calendar-outline" size={40} color={Colors.light.border} />
            <Text style={s.emptyTitle}>이 날짜에는 읽기 계획이 없습니다</Text>
            <Text style={s.emptyDesc}>관리자가 읽기 계획을 설정하면 여기에 표시됩니다</Text>
          </View>
        )}

        <View style={s.summaryCard}>
          <Text style={s.summaryTitle}>이 달 진행 현황</Text>
          <View style={s.summaryGrid}>
            {difficulties.map((diff) => {
              const ym = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}`;
              const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === diff);
              const total = monthPlans.length;
              const completed = monthPlans.filter((p) => {
                const k = progressKey(p.date, diff);
                return progressLogs[k]?.completed;
              }).length;
              const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
              const colors = DIFFICULTY_COLORS[diff];

              return (
                <View key={diff} style={s.summaryItem}>
                  <View style={[s.summaryDot, { backgroundColor: colors.accent }]} />
                  <Text style={s.summaryLabel}>{DIFFICULTY_LABELS[diff]}</Text>
                  <Text style={s.summaryValue}>{completed}/{total}</Text>
                  <View style={s.summaryBar}>
                    <View style={[s.summaryBarFill, { width: `${percent}%`, backgroundColor: colors.accent }]} />
                  </View>
                  <Text style={[s.summaryPercent, { color: colors.text }]}>{percent}%</Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default function TodayScreen() {
  const { user, isLoading } = useApp();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/setup");
    }
  }, [isLoading, user]);

  if (isLoading || !user) return null;

  if (user.role === "admin") return <AdminHomeScreen />;
  if (user.role === "teacher") return <TeacherHomeScreen />;
  return <StudentHomeScreen />;
}

const ms = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 6,
  },
  statValue: {
    fontSize: 22,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  sectionCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  planSummary: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    marginBottom: 12,
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  planDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  planLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
    width: 20,
  },
  planCount: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  quickMenuTitle: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    marginBottom: 10,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTextWrap: {
    flex: 1,
    gap: 2,
  },
  menuLabel: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  menuDesc: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  studentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
  },
  studentName: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
    width: 60,
  },
  studentBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.light.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  studentBarFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: Colors.light.tint,
  },
  studentPercent: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.tint,
    width: 36,
    textAlign: "right",
  },
  moreText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginTop: 4,
  },
  fullBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.light.tint,
    borderRadius: 14,
    paddingVertical: 14,
  },
  fullBtnText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: "#fff",
  },
});

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  subGreeting: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  todayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.light.tintLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  todayBtnText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.tint,
  },
  weekNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  weekArrow: {
    padding: 6,
  },
  monthLabel: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  weekRow: {
    flexDirection: "row",
    gap: 4,
    marginBottom: 16,
  },
  dayCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 14,
    gap: 4,
  },
  dayCellSelected: {
    backgroundColor: Colors.light.tint,
  },
  dayCellToday: {
    backgroundColor: Colors.light.tintLight,
  },
  dayName: {
    fontSize: 11,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  dayNameSelected: {
    color: Colors.palette.white,
  },
  dayNum: {
    fontSize: 16,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  dayNumSelected: {
    color: Colors.palette.white,
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  dayDotDone: {
    backgroundColor: Colors.light.success,
  },
  dayDotPending: {
    backgroundColor: Colors.light.danger,
  },
  dateInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  selectedDateText: {
    fontSize: 18,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.navy,
  },
  dateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.palette.gray100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dateBadgeFuture: {
    backgroundColor: Colors.light.tintLight,
  },
  dateBadgeText: {
    fontSize: 11,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.palette.gray500,
  },
  diffGrid: {
    gap: 12,
    marginBottom: 16,
  },
  diffCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  diffCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  diffBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  diffBadgeText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_700Bold",
  },
  passageRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  passageText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  noPlanRow: {
    paddingVertical: 2,
  },
  noPlanText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  completedTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginTop: 8,
  },
  completedTagText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_600SemiBold",
  },
  emptyCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.textSecondary,
  },
  emptyDesc: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.palette.gray400,
    textAlign: "center",
  },
  summaryCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
  },
  summaryTitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    marginBottom: 14,
  },
  summaryGrid: {
    gap: 12,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  summaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
    width: 20,
  },
  summaryValue: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    width: 38,
  },
  summaryBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.light.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  summaryBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  summaryPercent: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
    width: 36,
    textAlign: "right",
  },
});
