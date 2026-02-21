import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import { type Difficulty, DIFFICULTY_LABELS, DIFFICULTY_COLORS } from "@/lib/bible-data";

export default function SetupScreen() {
  const insets = useSafeAreaInsets();
  const { setupUser, classes, addClass } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"student" | "admin">("student");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [newClassName, setNewClassName] = useState("");
  const [saving, setSaving] = useState(false);

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const handleAddClass = async () => {
    if (!newClassName.trim()) return;
    await addClass(newClassName.trim());
    setNewClassName("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleFinish = async () => {
    if (!name.trim()) {
      Alert.alert("알림", "이름을 입력해주세요.");
      return;
    }
    if (!selectedClassId && role === "student") {
      Alert.alert("알림", "반을 선택해주세요.");
      return;
    }
    setSaving(true);
    try {
      await setupUser(name.trim(), role, selectedClassId, difficulty);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e) {
      Alert.alert("오류", "설정 중 문제가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const canProceed = () => {
    if (step === 0) return !!name.trim();
    if (step === 1) return true;
    if (step === 2) return role === "admin" || !!selectedClassId;
    return true;
  };

  const steps = [
    {
      title: "이름을 알려주세요",
      subtitle: "성경 통독에 사용할 이름을 입력하세요",
      content: (
        <View style={s.inputWrap}>
          <TextInput
            style={s.input}
            placeholder="이름 입력"
            placeholderTextColor={Colors.light.textSecondary}
            value={name}
            onChangeText={setName}
            autoFocus
          />
        </View>
      ),
    },
    {
      title: "역할을 선택하세요",
      subtitle: "관리자는 읽기 계획을 설정할 수 있습니다",
      content: (
        <View style={s.roleWrap}>
          <Pressable
            style={[s.roleCard, role === "student" && s.roleCardActive]}
            onPress={() => {
              setRole("student");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons
              name="person"
              size={32}
              color={role === "student" ? Colors.light.tint : Colors.light.textSecondary}
            />
            <Text style={[s.roleTitle, role === "student" && s.roleTitleActive]}>학생</Text>
            <Text style={s.roleDesc}>매일 할당된 범위를 읽고 체크합니다</Text>
          </Pressable>
          <Pressable
            style={[s.roleCard, role === "admin" && s.roleCardActive]}
            onPress={() => {
              setRole("admin");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <Ionicons
              name="shield-checkmark"
              size={32}
              color={role === "admin" ? Colors.light.tint : Colors.light.textSecondary}
            />
            <Text style={[s.roleTitle, role === "admin" && s.roleTitleActive]}>관리자</Text>
            <Text style={s.roleDesc}>읽기 계획을 설정하고 관리합니다</Text>
          </Pressable>
        </View>
      ),
    },
    {
      title: role === "admin" ? "반 관리" : "반을 선택하세요",
      subtitle: role === "admin" ? "반을 추가하고 관리하세요" : "소속 반을 선택하세요",
      content: (
        <View>
          {role === "admin" && (
            <View style={s.addClassWrap}>
              <TextInput
                style={[s.input, { flex: 1 }]}
                placeholder="새 반 이름 (예: 중등부 1반)"
                placeholderTextColor={Colors.light.textSecondary}
                value={newClassName}
                onChangeText={setNewClassName}
                onSubmitEditing={handleAddClass}
              />
              <Pressable
                style={[s.addBtn, !newClassName.trim() && { opacity: 0.4 }]}
                onPress={handleAddClass}
                disabled={!newClassName.trim()}
              >
                <Ionicons name="add" size={24} color="#fff" />
              </Pressable>
            </View>
          )}
          {classes.length === 0 ? (
            <View style={s.emptyWrap}>
              <Ionicons name="people-outline" size={48} color={Colors.light.textSecondary} />
              <Text style={s.emptyText}>
                {role === "admin"
                  ? "반을 추가해주세요"
                  : "아직 등록된 반이 없습니다. 관리자에게 문의하세요."}
              </Text>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
              {classes.map((c) => (
                <Pressable
                  key={c.id}
                  style={[s.classItem, selectedClassId === c.id && s.classItemActive]}
                  onPress={() => {
                    setSelectedClassId(c.id);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Text style={[s.classItemText, selectedClassId === c.id && s.classItemTextActive]}>
                    {c.name}
                  </Text>
                  {selectedClassId === c.id && (
                    <Ionicons name="checkmark-circle" size={22} color={Colors.light.tint} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      ),
    },
    {
      title: "목표 난이도를 선택하세요",
      subtitle: "매일 읽을 분량이 달라집니다",
      content: (
        <View style={s.difficultyWrap}>
          {(["high", "medium", "low"] as Difficulty[]).map((d) => (
            <Pressable
              key={d}
              style={[
                s.difficultyCard,
                difficulty === d && { borderColor: DIFFICULTY_COLORS[d].text, borderWidth: 2 },
              ]}
              onPress={() => {
                setDifficulty(d);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <View style={[s.diffBadge, { backgroundColor: DIFFICULTY_COLORS[d].bg }]}>
                <Text style={[s.diffBadgeText, { color: DIFFICULTY_COLORS[d].text }]}>
                  {DIFFICULTY_LABELS[d]}
                </Text>
              </View>
              <Text style={s.diffDesc}>
                {d === "high" ? "많은 분량" : d === "medium" ? "중간 분량" : "적은 분량"}
              </Text>
            </Pressable>
          ))}
        </View>
      ),
    },
  ];

  const currentStep = steps[step];

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.progressWrap}>
          {steps.map((_, i) => (
            <View key={i} style={[s.progressDot, i <= step && s.progressDotActive]} />
          ))}
        </View>

        <Text style={s.title}>{currentStep.title}</Text>
        <Text style={s.subtitle}>{currentStep.subtitle}</Text>

        <View style={s.contentWrap}>{currentStep.content}</View>
      </ScrollView>

      <View style={[s.bottomWrap, { paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === "web" ? 34 : 0) }]}>
        <View style={s.btnRow}>
          {step > 0 && (
            <Pressable
              style={s.backBtn}
              onPress={() => {
                setStep(step - 1);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Ionicons name="chevron-back" size={20} color={Colors.light.tint} />
              <Text style={s.backBtnText}>이전</Text>
            </Pressable>
          )}
          <Pressable
            style={[s.nextBtn, !canProceed() && { opacity: 0.4 }]}
            onPress={() => {
              if (!canProceed()) return;
              if (step < steps.length - 1) {
                setStep(step + 1);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } else {
                handleFinish();
              }
            }}
            disabled={!canProceed() || saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.nextBtnText}>
                {step === steps.length - 1 ? "시작하기" : "다음"}
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 120,
  },
  progressWrap: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 32,
    justifyContent: "center",
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.light.border,
  },
  progressDotActive: {
    backgroundColor: Colors.light.tint,
    width: 24,
  },
  title: {
    fontSize: 26,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    marginBottom: 32,
  },
  contentWrap: {
    flex: 1,
  },
  inputWrap: {
    marginTop: 8,
  },
  input: {
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  roleWrap: {
    gap: 16,
  },
  roleCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: Colors.light.border,
    gap: 8,
  },
  roleCardActive: {
    borderColor: Colors.light.tint,
    backgroundColor: Colors.light.tintLight,
  },
  roleTitle: {
    fontSize: 18,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  roleTitleActive: {
    color: Colors.light.tint,
  },
  roleDesc: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  addClassWrap: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  addBtn: {
    backgroundColor: Colors.light.tint,
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  classItem: {
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  classItemActive: {
    borderColor: Colors.light.tint,
    backgroundColor: Colors.light.tintLight,
  },
  classItemText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  classItemTextActive: {
    color: Colors.light.tint,
  },
  difficultyWrap: {
    gap: 12,
  },
  difficultyCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  diffBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  diffBadgeText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
  },
  diffDesc: {
    fontSize: 15,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
  },
  bottomWrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    backgroundColor: Colors.light.background,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  btnRow: {
    flexDirection: "row",
    gap: 12,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: Colors.light.card,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 4,
  },
  backBtnText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.tint,
  },
  nextBtn: {
    flex: 1,
    backgroundColor: Colors.light.tint,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  nextBtnText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: "#fff",
  },
});
