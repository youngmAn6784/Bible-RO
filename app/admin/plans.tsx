import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Alert,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import * as Crypto from "expo-crypto";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  type Difficulty,
  type ReadingPlan,
  BIBLE_BOOKS,
  getYearMonth,
  getDaysInMonth,
} from "@/lib/bible-data";

export default function PlansScreen() {
  const insets = useSafeAreaInsets();
  const { plans, savePlans, deleteReadingPlan } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editDifficulty, setEditDifficulty] = useState<Difficulty>("high");
  const [passages, setPassages] = useState<string[]>([]);

  const ym = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);

  const monthPlans = useMemo(
    () => plans.filter((p) => p.yearMonth === ym),
    [plans, ym],
  );

  const plansByDifficulty = useMemo(() => {
    const result: Record<Difficulty, ReadingPlan[]> = { high: [], medium: [], low: [] };
    monthPlans.forEach((p) => {
      result[p.difficulty].push(p);
    });
    return result;
  }, [monthPlans]);

  const handleOpenAdd = (diff: Difficulty) => {
    setEditDifficulty(diff);
    const existing = plansByDifficulty[diff];
    const initPassages: string[] = [];
    for (let i = 0; i < daysInMonth; i++) {
      const day = i + 1;
      const ds = `${ym}-${String(day).padStart(2, "0")}`;
      const existingPlan = existing.find((p) => p.date === ds);
      initPassages.push(existingPlan?.passage || "");
    }
    setPassages(initPassages);
    setShowAddModal(true);
  };

  const handleSavePlans = async () => {
    const otherPlans = plans.filter(
      (p) => !(p.yearMonth === ym && p.difficulty === editDifficulty),
    );

    const newPlans: ReadingPlan[] = [];
    for (let i = 0; i < daysInMonth; i++) {
      const passage = passages[i]?.trim();
      if (passage) {
        const day = i + 1;
        const ds = `${ym}-${String(day).padStart(2, "0")}`;
        newPlans.push({
          id: Crypto.randomUUID(),
          date: ds,
          difficulty: editDifficulty,
          passage,
          yearMonth: ym,
        });
      }
    }

    await savePlans([...otherPlans, ...newPlans]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowAddModal(false);
  };

  const handleAutoFill = () => {
    const booksStr = BIBLE_BOOKS.map((b) => b.name).join(", ");
    Alert.alert(
      "자동 채우기",
      "빈 날짜에 자동으로 성경 범위를 채웁니다. 기존 입력된 내용은 유지됩니다.",
      [
        { text: "취소", style: "cancel" },
        {
          text: "채우기",
          onPress: () => {
            const updated = [...passages];
            let bookIdx = 0;
            let chapterStart = 1;
            const chaptersPerDay = editDifficulty === "high" ? 5 : editDifficulty === "medium" ? 3 : 1;

            for (let i = 0; i < updated.length; i++) {
              if (updated[i]) continue;
              if (bookIdx >= BIBLE_BOOKS.length) break;

              const book = BIBLE_BOOKS[bookIdx];
              const chapterEnd = Math.min(chapterStart + chaptersPerDay - 1, book.chapters);
              updated[i] = chapterStart === chapterEnd
                ? `${book.name} ${chapterStart}장`
                : `${book.name} ${chapterStart}-${chapterEnd}장`;

              if (chapterEnd >= book.chapters) {
                bookIdx++;
                chapterStart = 1;
              } else {
                chapterStart = chapterEnd + 1;
              }
            }
            setPassages(updated);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          },
        },
      ],
    );
  };

  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={s.navBar}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.light.tint} />
        </Pressable>
        <Text style={s.navTitle}>읽기 계획 관리</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
      >
        <View style={s.monthSelector}>
          <Pressable
            onPress={() => {
              if (selectedMonth === 1) {
                setSelectedMonth(12);
                setSelectedYear(selectedYear - 1);
              } else {
                setSelectedMonth(selectedMonth - 1);
              }
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons name="chevron-back" size={24} color={Colors.light.tint} />
          </Pressable>
          <Text style={s.monthText}>
            {selectedYear}년 {monthNames[selectedMonth - 1]}
          </Text>
          <Pressable
            onPress={() => {
              if (selectedMonth === 12) {
                setSelectedMonth(1);
                setSelectedYear(selectedYear + 1);
              } else {
                setSelectedMonth(selectedMonth + 1);
              }
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons name="chevron-forward" size={24} color={Colors.light.tint} />
          </Pressable>
        </View>

        {(["high", "medium", "low"] as Difficulty[]).map((d) => (
          <View key={d} style={s.diffSection}>
            <View style={s.diffSectionHeader}>
              <View style={[s.diffBadge, { backgroundColor: DIFFICULTY_COLORS[d].bg }]}>
                <Text style={[s.diffBadgeText, { color: DIFFICULTY_COLORS[d].text }]}>
                  {DIFFICULTY_LABELS[d]}
                </Text>
              </View>
              <Text style={s.planCount}>
                {plansByDifficulty[d].length}/{daysInMonth}일
              </Text>
              <Pressable
                style={s.editBtn}
                onPress={() => handleOpenAdd(d)}
              >
                <Ionicons
                  name={plansByDifficulty[d].length > 0 ? "create-outline" : "add"}
                  size={18}
                  color={Colors.light.tint}
                />
              </Pressable>
            </View>
            {plansByDifficulty[d].length > 0 ? (
              <View style={s.planList}>
                {plansByDifficulty[d].slice(0, 5).map((p) => (
                  <View key={p.id} style={s.planItem}>
                    <Text style={s.planDate}>{p.date.split("-")[2]}일</Text>
                    <Text style={s.planPassage} numberOfLines={1}>{p.passage}</Text>
                  </View>
                ))}
                {plansByDifficulty[d].length > 5 && (
                  <Text style={s.moreText}>+{plansByDifficulty[d].length - 5}개 더</Text>
                )}
              </View>
            ) : (
              <Text style={s.emptyText}>아직 계획이 설정되지 않았습니다</Text>
            )}
          </View>
        ))}
      </ScrollView>

      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={[s.modalContainer, { paddingTop: Platform.OS === "web" ? 20 : 10 }]}>
          <View style={s.modalHeader}>
            <Pressable onPress={() => setShowAddModal(false)}>
              <Ionicons name="close" size={24} color={Colors.light.text} />
            </Pressable>
            <View style={[s.diffBadge, { backgroundColor: DIFFICULTY_COLORS[editDifficulty].bg }]}>
              <Text style={[s.diffBadgeText, { color: DIFFICULTY_COLORS[editDifficulty].text }]}>
                난이도 {DIFFICULTY_LABELS[editDifficulty]}
              </Text>
            </View>
            <Pressable onPress={handleSavePlans}>
              <Text style={s.saveText}>저장</Text>
            </Pressable>
          </View>

          <Pressable style={s.autoFillBtn} onPress={handleAutoFill}>
            <Ionicons name="flash" size={18} color={Colors.palette.gold} />
            <Text style={s.autoFillText}>자동 채우기</Text>
          </Pressable>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
          >
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
              <View key={day} style={s.dayInputRow}>
                <Text style={s.dayLabel}>{day}일</Text>
                <TextInput
                  style={s.dayInput}
                  placeholder="예: 창세기 1-3장"
                  placeholderTextColor={Colors.light.textSecondary}
                  value={passages[day - 1] || ""}
                  onChangeText={(text) => {
                    const updated = [...passages];
                    updated[day - 1] = text;
                    setPassages(updated);
                  }}
                />
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  navTitle: {
    fontSize: 17,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  monthSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    marginBottom: 24,
  },
  monthText: {
    fontSize: 18,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    minWidth: 120,
    textAlign: "center",
  },
  diffSection: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  diffSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  diffBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  diffBadgeText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
  },
  planCount: {
    flex: 1,
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
  },
  planList: {
    gap: 2,
  },
  planItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  planDate: {
    fontSize: 13,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
    width: 30,
  },
  planPassage: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
    flex: 1,
  },
  moreText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    paddingTop: 6,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  saveText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.tint,
  },
  autoFillBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginHorizontal: 20,
    marginVertical: 12,
    padding: 10,
    backgroundColor: Colors.light.accentLight,
    borderRadius: 10,
  },
  autoFillText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.palette.gold,
  },
  dayInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 8,
    gap: 10,
  },
  dayLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
    width: 35,
  },
  dayInput: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
});
