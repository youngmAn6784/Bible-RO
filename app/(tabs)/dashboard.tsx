import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  type Difficulty,
  getYearMonth,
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
  const { user, isLoading, plans, progressLogs, allUsers, classes } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  if (isLoading) {
    return (
      <View style={[s.loadingContainer, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  if (!user) return null;

  const ym = getYearMonth(new Date());

  const myPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === user.difficulty);
  const myCompleted = myPlans.filter((p) => progressLogs[p.date]?.completed).length;
  const myPercent = myPlans.length > 0 ? Math.round((myCompleted / myPlans.length) * 100) : 0;

  const classUsers = allUsers.filter((u) => u.classId === user.classId);
  const className = classes.find((c) => c.id === user.classId)?.name || "미지정";

  const difficultyStats: Record<Difficulty, number> = { high: 0, medium: 0, low: 0 };
  classUsers.forEach((u) => {
    difficultyStats[u.difficulty]++;
  });

  const now = new Date();
  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={s.screenTitle}>{monthNames[now.getMonth()]} 대시보드</Text>

        <View style={s.personalCard}>
          <View style={s.cardHeader}>
            <Ionicons name="person-circle" size={24} color={Colors.light.tint} />
            <Text style={s.cardTitle}>개인 성취도</Text>
          </View>

          <View style={s.bigStatRow}>
            <View style={s.bigStat}>
              <Text style={s.bigStatValue}>{myPercent}%</Text>
              <Text style={s.bigStatLabel}>달성률</Text>
            </View>
            <View style={s.bigStatDivider} />
            <View style={s.bigStat}>
              <Text style={s.bigStatValue}>{myCompleted}/{myPlans.length}</Text>
              <Text style={s.bigStatLabel}>완료/전체</Text>
            </View>
          </View>

          <View style={s.progressSection}>
            <AnimatedBar percent={myPercent} color={Colors.light.tint} delay={200} />
          </View>

          <View style={s.infoRow}>
            <View style={[s.infoBadge, { backgroundColor: DIFFICULTY_COLORS[user.difficulty].bg }]}>
              <Text style={[s.infoBadgeText, { color: DIFFICULTY_COLORS[user.difficulty].text }]}>
                난이도 {DIFFICULTY_LABELS[user.difficulty]}
              </Text>
            </View>
            <Text style={s.infoText}>{className}</Text>
          </View>
        </View>

        <View style={s.classCard}>
          <View style={s.cardHeader}>
            <Ionicons name="people" size={24} color={Colors.palette.gold} />
            <Text style={s.cardTitle}>반별 현황 - {className}</Text>
          </View>

          <View style={s.classStatRow}>
            <View style={s.classStat}>
              <Text style={s.classStatValue}>{classUsers.length}</Text>
              <Text style={s.classStatLabel}>전체 인원</Text>
            </View>
          </View>

          <Text style={s.sectionTitle}>난이도별 분포</Text>
          {(["high", "medium", "low"] as Difficulty[]).map((d, i) => (
            <View key={d} style={s.diffRow}>
              <View style={s.diffRowLeft}>
                <View style={[s.diffDot, { backgroundColor: DIFFICULTY_COLORS[d].text }]} />
                <Text style={s.diffLabel}>{DIFFICULTY_LABELS[d]}</Text>
                <Text style={s.diffCount}>{difficultyStats[d]}명</Text>
              </View>
              <AnimatedBar
                percent={classUsers.length > 0 ? Math.round((difficultyStats[d] / classUsers.length) * 100) : 0}
                color={DIFFICULTY_COLORS[d].text}
                delay={i * 150}
              />
            </View>
          ))}
        </View>

        <View style={s.calendarCard}>
          <View style={s.cardHeader}>
            <Ionicons name="calendar" size={24} color={Colors.light.success} />
            <Text style={s.cardTitle}>이번 달 읽기 달력</Text>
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

              for (let i = 0; i < firstDay; i++) {
                cells.push(<View key={`empty-${i}`} style={s.calCell} />);
              }

              for (let day = 1; day <= daysInMonth; day++) {
                const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const hasPlan = plans.some((p) => p.date === ds && p.difficulty === user.difficulty);
                const done = progressLogs[ds]?.completed;
                const isToday = ds === `${year}-${String(month + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

                cells.push(
                  <View
                    key={day}
                    style={[
                      s.calCell,
                      isToday && s.calCellToday,
                    ]}
                  >
                    <Text style={[s.calCellText, isToday && s.calCellTextToday]}>
                      {day}
                    </Text>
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
    marginBottom: 20,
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
  progressSection: {
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  infoText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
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
    marginBottom: 16,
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
  sectionTitle: {
    fontSize: 14,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    marginBottom: 12,
  },
  diffRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  diffRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    width: 90,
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
