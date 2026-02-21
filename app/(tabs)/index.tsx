import React, { useEffect, useState } from "react";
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
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import {
  type Difficulty,
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  getDateString,
  getYearMonth,
  progressKey,
} from "@/lib/bible-data";

function ProgressRing({ percent }: { percent: number }) {
  const animVal = useSharedValue(0);

  useEffect(() => {
    animVal.value = withTiming(percent, { duration: 800 });
  }, [percent]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${animVal.value}%`,
  }));

  return (
    <View style={rs.container}>
      <View style={rs.track}>
        <Animated.View style={[rs.fill, animStyle]} />
      </View>
      <Text style={rs.text}>{percent}%</Text>
    </View>
  );
}

const rs = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  track: {
    flex: 1,
    height: 10,
    backgroundColor: Colors.light.border,
    borderRadius: 5,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: Colors.light.tint,
    borderRadius: 5,
  },
  text: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.tint,
    minWidth: 42,
    textAlign: "right",
  },
});

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { user, isLoading, plans, progressLogs, toggleProgress, getMonthlyProgress, getStreak, getPlanForDate } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>("medium");

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/setup");
    }
  }, [isLoading, user]);

  if (isLoading) {
    return (
      <View style={[s.loadingContainer, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  if (!user) return null;

  const today = getDateString(new Date());
  const todayPlan = getPlanForDate(today, selectedDifficulty);
  const pKey = progressKey(today, selectedDifficulty);
  const isCompleted = progressLogs[pKey]?.completed;
  const monthlyProgress = getMonthlyProgress(selectedDifficulty);
  const streak = getStreak();
  const ym = getYearMonth(new Date());

  const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === selectedDifficulty);
  const todayIdx = monthPlans.findIndex((p) => p.date === today);

  const now = new Date();
  const dayNames = ["일", "월", "화", "수", "목", "금", "토"];
  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

  const weekDates: Date[] = [];
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    weekDates.push(d);
  }

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{user.name}님, 안녕하세요</Text>
            <Text style={s.dateText}>
              {now.getFullYear()}년 {monthNames[now.getMonth()]} {now.getDate()}일 {dayNames[now.getDay()]}요일
            </Text>
          </View>
        </View>

        <View style={s.diffSelector}>
          {(["high", "medium", "low"] as Difficulty[]).map((d) => {
            const active = selectedDifficulty === d;
            const todayKey = progressKey(today, d);
            const doneForDiff = progressLogs[todayKey]?.completed;
            return (
              <Pressable
                key={d}
                style={[
                  s.diffTab,
                  active && { backgroundColor: DIFFICULTY_COLORS[d].bg, borderColor: DIFFICULTY_COLORS[d].text },
                ]}
                onPress={() => {
                  setSelectedDifficulty(d);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text
                  style={[
                    s.diffTabText,
                    active && { color: DIFFICULTY_COLORS[d].text },
                  ]}
                >
                  {DIFFICULTY_LABELS[d]}
                </Text>
                {doneForDiff && (
                  <Ionicons name="checkmark-circle" size={14} color={Colors.light.success} />
                )}
              </Pressable>
            );
          })}
        </View>

        <View style={s.weekRow}>
          {weekDates.map((d) => {
            const ds = getDateString(d);
            const isToday = ds === today;
            const wKey = progressKey(ds, selectedDifficulty);
            const done = progressLogs[wKey]?.completed;
            return (
              <View key={ds} style={[s.weekDay, isToday && s.weekDayToday]}>
                <Text style={[s.weekDayLabel, isToday && s.weekDayLabelToday]}>
                  {dayNames[d.getDay()]}
                </Text>
                <Text style={[s.weekDayNum, isToday && s.weekDayNumToday]}>
                  {d.getDate()}
                </Text>
                {done && (
                  <View style={s.weekDayDot}>
                    <Ionicons name="checkmark" size={10} color="#fff" />
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <View style={s.todayCard}>
          {todayPlan ? (
            <>
              <View style={s.todayCardHeader}>
                <Ionicons name="book" size={22} color={Colors.light.tint} />
                <Text style={s.todayCardTitle}>오늘의 읽기</Text>
                <View style={[s.diffMini, { backgroundColor: DIFFICULTY_COLORS[selectedDifficulty].bg }]}>
                  <Text style={[s.diffMiniText, { color: DIFFICULTY_COLORS[selectedDifficulty].text }]}>
                    {DIFFICULTY_LABELS[selectedDifficulty]}
                  </Text>
                </View>
                {todayIdx >= 0 && (
                  <Text style={s.todayCardDay}>
                    Day {todayIdx + 1}/{monthPlans.length}
                  </Text>
                )}
              </View>
              <Text style={s.passageText}>{todayPlan.passage}</Text>
              <Pressable
                style={[s.checkBtn, isCompleted && s.checkBtnDone]}
                onPress={() => {
                  toggleProgress(today, selectedDifficulty);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                }}
              >
                <Ionicons
                  name={isCompleted ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color={isCompleted ? "#fff" : Colors.light.tint}
                />
                <Text style={[s.checkBtnText, isCompleted && s.checkBtnTextDone]}>
                  {isCompleted ? "읽기 완료!" : "읽기 완료 체크"}
                </Text>
              </Pressable>
            </>
          ) : (
            <View style={s.noPlanWrap}>
              <Ionicons name="calendar-outline" size={40} color={Colors.light.textSecondary} />
              <Text style={s.noPlanText}>오늘은 읽기 계획이 없습니다</Text>
              <Text style={s.noPlanSub}>관리자가 이번 달 계획을 설정하면 여기에 표시됩니다</Text>
            </View>
          )}
        </View>

        <View style={s.statsRow}>
          <View style={s.statCard}>
            <Ionicons name="flame" size={22} color={Colors.palette.warning} />
            <Text style={s.statValue}>{streak}</Text>
            <Text style={s.statLabel}>연속 일수</Text>
          </View>
          <View style={s.statCard}>
            <Ionicons name="checkmark-done" size={22} color={Colors.light.success} />
            <Text style={s.statValue}>{monthlyProgress.completed}</Text>
            <Text style={s.statLabel}>이번 달 완료</Text>
          </View>
          <View style={s.statCard}>
            <Ionicons name="list" size={22} color={Colors.light.tint} />
            <Text style={s.statValue}>{monthlyProgress.total}</Text>
            <Text style={s.statLabel}>이번 달 전체</Text>
          </View>
        </View>

        <View style={s.progressCard}>
          <Text style={s.progressTitle}>
            이번 달 달성률 ({DIFFICULTY_LABELS[selectedDifficulty]})
          </Text>
          <ProgressRing percent={monthlyProgress.percent} />
        </View>

        {monthPlans.length > 0 && (
          <View style={s.upcomingCard}>
            <Text style={s.upcomingTitle}>이번 달 읽기 계획 ({DIFFICULTY_LABELS[selectedDifficulty]})</Text>
            {monthPlans.slice(0, 10).map((p) => {
              const k = progressKey(p.date, selectedDifficulty);
              const done = progressLogs[k]?.completed;
              const isPast = p.date < today;
              const isCurrent = p.date === today;
              return (
                <View key={p.id} style={[s.planItem, isCurrent && s.planItemCurrent]}>
                  <View style={s.planItemLeft}>
                    <Ionicons
                      name={done ? "checkmark-circle" : isPast ? "close-circle" : "ellipse-outline"}
                      size={20}
                      color={done ? Colors.light.success : isPast ? Colors.light.danger : Colors.light.textSecondary}
                    />
                    <View>
                      <Text style={[s.planDate, isCurrent && s.planDateCurrent]}>
                        {p.date.split("-").slice(1).join("/")}
                      </Text>
                    </View>
                  </View>
                  <Text style={s.planPassage} numberOfLines={1}>{p.passage}</Text>
                </View>
              );
            })}
            {monthPlans.length > 10 && (
              <Text style={s.moreText}>+{monthPlans.length - 10}개 더...</Text>
            )}
          </View>
        )}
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
    alignItems: "flex-start",
    marginBottom: 16,
  },
  greeting: {
    fontSize: 22,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  diffSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 6,
  },
  diffTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  diffTabText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.textSecondary,
  },
  diffMini: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
  },
  diffMiniText: {
    fontSize: 11,
    fontFamily: "NotoSansKR_600SemiBold",
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 12,
  },
  weekDay: {
    alignItems: "center",
    gap: 4,
    flex: 1,
    paddingVertical: 6,
    borderRadius: 12,
  },
  weekDayToday: {
    backgroundColor: Colors.light.tint,
  },
  weekDayLabel: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  weekDayLabelToday: {
    color: "rgba(255,255,255,0.8)",
  },
  weekDayNum: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  weekDayNumToday: {
    color: "#fff",
  },
  weekDayDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.light.success,
    alignItems: "center",
    justifyContent: "center",
  },
  todayCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 22,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  todayCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  todayCardTitle: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    flex: 1,
  },
  todayCardDay: {
    fontSize: 13,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
  },
  passageText: {
    fontSize: 20,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.navy,
    marginBottom: 18,
    lineHeight: 30,
  },
  checkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.light.tintLight,
    borderRadius: 14,
    paddingVertical: 14,
  },
  checkBtnDone: {
    backgroundColor: Colors.light.success,
  },
  checkBtnText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.tint,
  },
  checkBtnTextDone: {
    color: "#fff",
  },
  noPlanWrap: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 10,
  },
  noPlanText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  noPlanSub: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 14,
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
  progressCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    gap: 12,
  },
  progressTitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  upcomingCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  upcomingTitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    marginBottom: 14,
  },
  planItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  planItemCurrent: {
    backgroundColor: Colors.light.tintLight,
    marginHorizontal: -18,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderBottomWidth: 0,
  },
  planItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  planDate: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
  },
  planDateCurrent: {
    color: Colors.light.tint,
  },
  planPassage: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
    flex: 1,
    textAlign: "right",
    marginLeft: 12,
  },
  moreText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    paddingTop: 10,
  },
});
