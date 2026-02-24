import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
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
  getYearMonth,
  progressKey,
} from "@/lib/bible-data";

export default function TeacherProgressScreen() {
  const insets = useSafeAreaInsets();
  const { user, allUsers, classes, plans, progressLogs } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const [selectedClassId, setSelectedClassId] = useState(user?.classId || "");

  if (!user) return null;

  const now = new Date();
  const ym = getYearMonth(now);
  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

  const classStudents = allUsers.filter(
    (u) => u.classId === selectedClassId && u.id !== user.id && u.role === "student",
  );

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  const difficulties: Difficulty[] = ["high", "medium", "low"];

  const getStudentProgress = (studentId: string, difficulty: Difficulty) => {
    const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === difficulty);
    const total = monthPlans.length;
    const completed = monthPlans.filter((p) => {
      const key = progressKey(p.date, difficulty);
      return progressLogs[key]?.completed;
    }).length;
    return { total, completed, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  };

  const classOverview = difficulties.map((d) => {
    const monthPlans = plans.filter((p) => p.yearMonth === ym && p.difficulty === d);
    const total = monthPlans.length;
    const completed = monthPlans.filter((p) => {
      const key = progressKey(p.date, d);
      return progressLogs[key]?.completed;
    }).length;
    return {
      difficulty: d,
      total,
      completed,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={s.headerBar}>
        <Pressable style={s.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.light.text} />
        </Pressable>
        <Text style={s.headerTitle}>학생 현황 관리</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        {classes.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.classSelector}>
            {classes.map((c) => (
              <Pressable
                key={c.id}
                style={[s.classChip, selectedClassId === c.id && s.classChipActive]}
                onPress={() => {
                  setSelectedClassId(c.id);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={[s.classChipText, selectedClassId === c.id && s.classChipTextActive]}>
                  {c.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View style={s.overviewCard}>
          <View style={s.cardHeader}>
            <Ionicons name="stats-chart" size={20} color={Colors.palette.gold} />
            <Text style={s.cardTitle}>
              {selectedClass?.name || "전체"} - {monthNames[now.getMonth()]} 현황
            </Text>
          </View>

          {classOverview.map((stat) => {
            const colors = DIFFICULTY_COLORS[stat.difficulty];
            return (
              <View key={stat.difficulty} style={s.overviewRow}>
                <View style={[s.overviewDot, { backgroundColor: colors.accent }]} />
                <Text style={s.overviewLabel}>{DIFFICULTY_LABELS[stat.difficulty]}</Text>
                <Text style={s.overviewCount}>{stat.completed}/{stat.total}</Text>
                <View style={s.overviewBar}>
                  <View
                    style={[
                      s.overviewBarFill,
                      { width: `${stat.percent}%`, backgroundColor: colors.accent },
                    ]}
                  />
                </View>
                <Text style={[s.overviewPercent, { color: colors.text }]}>{stat.percent}%</Text>
              </View>
            );
          })}
        </View>

        <Text style={s.sectionTitle}>
          학생 목록 ({classStudents.length}명)
        </Text>

        {classStudents.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="people-outline" size={40} color={Colors.light.border} />
            <Text style={s.emptyTitle}>등록된 학생이 없습니다</Text>
            <Text style={s.emptyDesc}>
              학생이 이 반에 가입하면 여기에 표시됩니다
            </Text>
          </View>
        ) : (
          classStudents.map((student) => (
            <View key={student.id} style={s.studentCard}>
              <View style={s.studentHeader}>
                <View style={s.studentAvatar}>
                  <Ionicons name="person" size={18} color={Colors.light.tint} />
                </View>
                <Text style={s.studentName}>{student.name}</Text>
                {student.personalId ? (
                  <View style={s.studentIdBadge}>
                    <Text style={s.studentIdText}>#{student.personalId}</Text>
                  </View>
                ) : null}
              </View>
              <View style={s.studentDiffGrid}>
                {difficulties.map((d) => {
                  const prog = getStudentProgress(student.id, d);
                  const colors = DIFFICULTY_COLORS[d];
                  return (
                    <View key={d} style={s.studentDiffItem}>
                      <View style={[s.studentDiffBadge, { backgroundColor: colors.bg }]}>
                        <Text style={[s.studentDiffBadgeText, { color: colors.text }]}>
                          {DIFFICULTY_LABELS[d]}
                        </Text>
                      </View>
                      <Text style={s.studentDiffValue}>{prog.completed}/{prog.total}</Text>
                      <View style={s.studentBar}>
                        <View
                          style={[
                            s.studentBarFill,
                            { width: `${prog.percent}%`, backgroundColor: colors.accent },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))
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
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  classSelector: {
    marginBottom: 16,
  },
  classChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    marginRight: 8,
  },
  classChipActive: {
    backgroundColor: Colors.light.tintLight,
    borderColor: Colors.light.tint,
  },
  classChipText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
  },
  classChipTextActive: {
    color: Colors.light.tint,
  },
  overviewCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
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
  overviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  overviewDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  overviewLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
    width: 20,
  },
  overviewCount: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    width: 40,
  },
  overviewBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.light.border,
    borderRadius: 3,
    overflow: "hidden",
  },
  overviewBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  overviewPercent: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
    width: 36,
    textAlign: "right",
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    gap: 8,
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
  studentCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  studentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  studentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
  },
  studentName: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  studentIdBadge: {
    backgroundColor: Colors.light.tintLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginLeft: 4,
  },
  studentIdText: {
    fontSize: 11,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.tint,
    letterSpacing: 0.5,
  },
  studentDiffGrid: {
    gap: 8,
  },
  studentDiffItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  studentDiffBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    width: 32,
    alignItems: "center",
  },
  studentDiffBadgeText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_700Bold",
  },
  studentDiffValue: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    width: 40,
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
  },
});
