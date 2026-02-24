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
  const { user, isLoading, plans, progressLogs, allUsers, classes } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  if (isLoading) {
    return (
      <View style={[s.loadingContainer, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[s.loadingContainer, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  const now = new Date();
  const ym = getYearMonth(now);
  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

  const classUsers = allUsers.filter((u) => u.classId === user.classId);
  const className = classes.find((c) => c.id === user.classId)?.name || "미지정";

  const allDates = new Set<string>();
  plans.filter((p) => p.yearMonth === ym).forEach((p) => allDates.add(p.date));
  const totalDates = allDates.size;

  const completedDates = [...allDates].filter((date) => {
    return (["high", "medium", "low"] as Difficulty[]).some((d) => {
      const key = progressKey(date, d);
      return progressLogs[key]?.completed;
    });
  });
  const completedCount = completedDates.length;
  const overallPercent = totalDates > 0 ? Math.round((completedCount / totalDates) * 100) : 0;

  const diffBreakdown = (["high", "medium", "low"] as Difficulty[]).map((d) => {
    const count = completedDates.filter((date) => {
      const key = progressKey(date, d);
      return progressLogs[key]?.completed;
    }).length;
    return { difficulty: d, count };
  });
  const diffTotal = diffBreakdown.reduce((sum, db) => sum + db.count, 0);

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
      >
        <Text style={s.screenTitle}>{monthNames[now.getMonth()]} 대시보드</Text>

        <View style={s.personalCard}>
          <View style={s.cardHeader}>
            <Ionicons name="person-circle" size={24} color={Colors.light.tint} />
            <Text style={s.cardTitle}>개인 성취도</Text>
          </View>

          <View style={s.bigStatRow}>
            <View style={s.bigStat}>
              <Text style={s.bigStatValue}>{overallPercent}%</Text>
              <Text style={s.bigStatLabel}>달성률</Text>
            </View>
            <View style={s.bigStatDivider} />
            <View style={s.bigStat}>
              <Text style={s.bigStatValue}>{completedCount}/{totalDates}</Text>
              <Text style={s.bigStatLabel}>완료/전체</Text>
            </View>
          </View>

          <AnimatedBar percent={overallPercent} color={Colors.light.tint} delay={200} />
        </View>

        <View style={s.overviewCard}>
          <View style={s.cardHeader}>
            <Ionicons name="stats-chart" size={24} color={Colors.palette.gold} />
            <Text style={s.cardTitle}>난이도별 달성 현황</Text>
          </View>

          {completedCount === 0 ? (
            <Text style={s.emptyText}>아직 완료한 읽기가 없습니다</Text>
          ) : (
            <>
              {diffBreakdown.map((db, i) => {
                const colors = DIFFICULTY_COLORS[db.difficulty];
                const ratio = diffTotal > 0 ? Math.round((db.count / diffTotal) * 100) : 0;
                return (
                  <View key={db.difficulty} style={s.diffRow}>
                    <View style={s.diffRowLeft}>
                      <View style={[s.diffDot, { backgroundColor: colors.accent }]} />
                      <Text style={s.diffLabel}>{DIFFICULTY_LABELS[db.difficulty]}</Text>
                      <Text style={s.diffCount}>{db.count}회</Text>
                    </View>
                    <AnimatedBar
                      percent={ratio}
                      color={colors.accent}
                      delay={i * 150}
                    />
                    <Text style={[s.diffPercent, { color: colors.text }]}>{ratio}%</Text>
                  </View>
                );
              })}

              <View style={s.pieRow}>
                {diffBreakdown.filter((db) => db.count > 0).map((db) => {
                  const colors = DIFFICULTY_COLORS[db.difficulty];
                  const ratio = diffTotal > 0 ? Math.round((db.count / diffTotal) * 100) : 0;
                  return (
                    <View key={db.difficulty} style={s.pieItem}>
                      <View style={[s.pieDot, { backgroundColor: colors.accent }]} />
                      <Text style={s.pieLabel}>{DIFFICULTY_LABELS[db.difficulty]} {ratio}%</Text>
                    </View>
                  );
                })}
              </View>
            </>
          )}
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
              const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

              for (let i = 0; i < firstDay; i++) {
                cells.push(<View key={`empty-${i}`} style={s.calCell} />);
              }

              for (let day = 1; day <= daysInMonth; day++) {
                const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const hasPlan = allDates.has(ds);
                const done = (["high", "medium", "low"] as Difficulty[]).some((d) => {
                  const key = progressKey(ds, d);
                  return progressLogs[key]?.completed;
                });
                const isToday = ds === todayStr;

                let dotColor: string | null = null;
                if (done) {
                  const selectedDiff = (["high", "medium", "low"] as Difficulty[]).find((d) => {
                    const key = progressKey(ds, d);
                    return progressLogs[key]?.completed;
                  });
                  dotColor = selectedDiff ? DIFFICULTY_COLORS[selectedDiff].accent : Colors.light.success;
                }

                cells.push(
                  <View key={day} style={[s.calCell, isToday && s.calCellToday]}>
                    <Text style={[s.calCellText, isToday && s.calCellTextToday]}>{day}</Text>
                    {hasPlan && (
                      <View style={[s.calDot, done ? { backgroundColor: dotColor! } : s.calDotPending]} />
                    )}
                  </View>,
                );
              }

              return cells;
            })()}
          </View>
          <View style={s.legendRow}>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: DIFFICULTY_COLORS.high.accent }]} />
              <Text style={s.legendText}>상</Text>
            </View>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: DIFFICULTY_COLORS.medium.accent }]} />
              <Text style={s.legendText}>중</Text>
            </View>
            <View style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: DIFFICULTY_COLORS.low.accent }]} />
              <Text style={s.legendText}>하</Text>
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
  overviewCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    paddingVertical: 8,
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
    width: 80,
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
    width: 38,
    textAlign: "right",
  },
  pieRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  pieItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pieDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pieLabel: {
    fontSize: 13,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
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
  calDotPending: {
    backgroundColor: Colors.light.danger,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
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
