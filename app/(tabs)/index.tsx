import React, { useState, useRef, useCallback } from "react";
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
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  type Difficulty,
  getDateString,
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

export default function TodayScreen() {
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
