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
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  type Difficulty,
  getYearMonth,
  progressKey,
} from "@/lib/bible-data";

function AnimatedBar({ percent, color, delay }: { percent: number; color: string; delay: number }) {
  const width = useSharedValue(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      width.value = withTiming(percent, { duration: 600 });
    }, delay);
    return () => clearTimeout(timer);
  }, [percent, delay]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  return (
    <View style={bs.track}>
      <Animated.View style={[bs.fill, { backgroundColor: color }, animStyle]} />
    </View>
  );
}

const bs = StyleSheet.create({
  track: {
    height: 8,
    backgroundColor: Colors.light.border,
    borderRadius: 4,
    overflow: "hidden",
    flex: 1,
  },
  fill: {
    height: "100%",
    borderRadius: 4,
  },
});

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user, isLoading, plans, progressLogs, allUsers, classes, getMonthlyProgress } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>("medium");

  if (isLoading) {
    return (
      <View style={[s.loadingContainer, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  if (!user) return null;

  const now = new Date();
  const ym = getYearMonth(now);
  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

  const myProgress = getMonthlyProgress(selectedDifficulty);

  const classUsers = allUsers.filter((u) => u.classId === user.classId);
  const className = classes.find((c) => c.id === user.classId)?.name || "미지정";

  const diffCompletionStats = (["high", "medium", "low"] as Difficulty[]).map((d) => {
    const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === d);
    const total = monthPlans.length;
    const completed = monthPlans.filter((p) => {
      const key = progressKey(p.date, d);
      return progressLogs[key]?.completed;
    }).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { difficulty: d, total, completed, percent };
  });

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={s.screenTitle}>{monthNames[now.getMonth()]} 대시보드</Text>

        <View style={s.diffSelector}>
          {(["high", "medium", "low"] as Difficulty[]).map((d) => {
            const active = selectedDifficulty === d;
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
              </Pressable>
            );
          })}
        </View>

        <View style={s.personalCard}>
          <View style={s.cardHeader}>
            <Ionicons name="person-circle" size={24} color={Colors.light.tint} />
            <Text style={s.cardTitle}>개인 성취도</Text>
            <View style={[s.infoBadge, { backgroundColor: DIFFICULTY_COLORS[selectedDifficulty].bg }]}>
              <Text style={[s.infoBadgeText, { color: DIFFICULTY_COLORS[selectedDifficulty].text }]}>
                {DIFFICULTY_LABELS[selectedDifficulty]}
              </Text>
            </View>
          </View>

          <View style={s.bigStatRow}>
            <View style={s.bigStat}>
              <Text style={s.bigStatValue}>{myProgress.percent}%</Text>
              <Text style={s.bigStatLabel}>달성률</Text>
            </View>
            <View style={s.bigStatDivider} />
            <View style={s.bigStat}>
              <Text style={s.bigStatValue}>{myProgress.completed}/{myProgress.total}</Text>
              <Text style={s.bigStatLabel}>완료/전체</Text>
            </View>
          </View>

          <AnimatedBar percent={myProgress.percent} color={DIFFICULTY_COLORS[selectedDifficulty].text} delay={200} />
        </View>

        <View style={s.overviewCard}>
          <View style={s.cardHeader}>
            <Ionicons name="stats-chart" size={24} color={Colors.palette.gold} />
            <Text style={s.cardTitle}>난이도별 달성 현황</Text>
          </View>

          {diffCompletionStats.map((stat, i) => (
            <View key={stat.difficulty} style={s.diffRow}>
              <View style={s.diffRowLeft}>
                <View style={[s.diffDot, { backgroundColor: DIFFICULTY_COLORS[stat.difficulty].text }]} />
                <Text style={s.diffLabel}>{DIFFICULTY_LABELS[stat.difficulty]}</Text>
                <Text style={s.diffCount}>{stat.completed}/{stat.total}</Text>
              </View>
              <AnimatedBar
                percent={stat.percent}
                color={DIFFICULTY_COLORS[stat.difficulty].text}
                delay={i * 150}
              />
              <Text style={s.diffPercent}>{stat.percent}%</Text>
            </View>
          ))}
        </View>

        <View style={s.classCard}>
          <View style={s.cardHeader}>
            <Ionicons name="people" size={24} color={Colors.light.tint} />
            <Text style={s.cardTitle}>반 현황 - {className}</Text>
          </View>

          <View style={s.classStatRow}>
            <View style={s.classStat}>
              <Text style={s.classStatValue}>{classUsers.length}</Text>
              <Text style={s.classStatLabel}>전체 인원</Text>
            </View>
          </View>
        </View>

        <View style={s.calendarCard}>
          <View style={s.cardHeader}>
            <Ionicons name="calendar" size={24} color={Colors.light.success} />
            <Text style={s.cardTitle}>이번 달 읽기 달력 ({DIFFICULTY_LABELS[selectedDifficulty]})</Text>
          </View>
          <View style={s.calendarGrid}>
            {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
              <View key={day} style={s.calDayHeader}>
                <Text style={s.calDayHeaderText}>{day}</Text>
              </View>
            ))}
            {(() => {
              const year = now.getFullYear();
              const month = now.getMonth();
              const firstDay = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const cells: React.ReactNode[] = [];
              const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

              for (let i = 0; i < firstDay; i++) {
                cells.push(<View key={`empty-${i}`} style={s.calCell} />);
              }

              for (let day = 1; day <= daysInMonth; day++) {
                const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const hasPlan = plans.some((p) => p.date === ds && p.difficulty === selectedDifficulty);
                const key = progressKey(ds, selectedDifficulty);
                const done = progressLogs[key]?.completed;
                const isToday = ds === todayStr;

                cells.push(
                  <View key={day} style={[s.calCell, isToday && s.calCellToday]}>
                    <Text style={[s.calCellText, isToday && s.calCellTextToday]}>{day}</Text>
                    {hasPlan && (
                      <View style={[s.calDot, done ? s.calDotDone : s.calDotPending]} />
                    )}
                  </View>,
                );
              }

              return cells;
            })()}
          </View>
          <View style={s.legendRow}>
            <View style={s.legendItem}>
              <View style={[s.legendDot, s.calDotDone]} />
              <Text style={s.legendText}>완료</Text>
            </View>
            <View style={s.legendItem}>
              <View style={[s.legendDot, s.calDotPending]} />
              <Text style={s.legendText}>미완료</Text>
            </View>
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
  screenTitle: {
    fontSize: 24,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
    marginBottom: 16,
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
    alignItems: "center",
    justifyContent: "center",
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
  personalCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    flex: 1,
  },
  bigStatRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  bigStat: {
    flex: 1,
    alignItems: "center",
  },
  bigStatValue: {
    fontSize: 28,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.navy,
  },
  bigStatLabel: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  bigStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.light.border,
  },
  infoBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  infoBadgeText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_600SemiBold",
  },
  overviewCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  diffRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  diffRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    width: 85,
  },
  diffDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  diffLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  diffCount: {
    fontSize: 11,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  diffPercent: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    width: 38,
    textAlign: "right",
  },
  classCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  classStatRow: {
    flexDirection: "row",
    gap: 12,
  },
  classStat: {
    flex: 1,
    backgroundColor: Colors.light.background,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  classStatValue: {
    fontSize: 24,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  classStatLabel: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  calendarCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calDayHeader: {
    width: "14.28%",
    alignItems: "center",
    paddingVertical: 6,
  },
  calDayHeaderText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
  },
  calCell: {
    width: "14.28%",
    alignItems: "center",
    paddingVertical: 8,
    gap: 3,
  },
  calCellToday: {
    backgroundColor: Colors.light.tintLight,
    borderRadius: 10,
  },
  calCellText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
  },
  calCellTextToday: {
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.tint,
  },
  calDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  calDotDone: {
    backgroundColor: Colors.light.success,
  },
  calDotPending: {
    backgroundColor: Colors.light.danger,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
});
