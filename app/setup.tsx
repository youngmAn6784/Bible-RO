import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import { type UserRole } from "@/lib/bible-data";

const ROLES: { key: UserRole; icon: keyof typeof Ionicons.glyphMap; label: string; desc: string }[] = [
  { key: "student", icon: "person", label: "학생", desc: "매일 할당된 범위를 읽고 체크합니다" },
  { key: "teacher", icon: "school", label: "교사", desc: "반 학생들의 읽기 현황을 확인합니다" },
  { key: "admin", icon: "shield-checkmark", label: "관리자", desc: "읽기 계획을 설정하고 전체를 관리합니다" },
];

export default function SetupScreen() {
  const insets = useSafeAreaInsets();
  const { setupUser, loginUser, classes, addClass, allUsers } = useApp();

  const [mode, setMode] = useState<"choice" | "register" | "login">("choice");
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [personalId, setPersonalId] = useState("");
  const [idError, setIdError] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [newClassName, setNewClassName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [errorModal, setErrorModal] = useState("");

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const needsClassStep = role !== "admin";

  const handleIdChange = (text: string) => {
    const upper = text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setPersonalId(upper);
    if (!upper) {
      setIdError("");
    } else if (upper.length < 3) {
      setIdError("3자 이상 입력해주세요");
    } else if (mode === "register" && allUsers.some((u) => u.personalId === upper)) {
      setIdError("이미 사용 중인 ID입니다");
    } else {
      setIdError("");
    }
  };

  const handleAddClass = async () => {
    if (!newClassName.trim()) return;
    await addClass(newClassName.trim());
    setNewClassName("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const showError = (msg: string) => {
    setErrorModal(msg);
  };

  const handleLogin = async () => {
    if (!personalId || personalId.length < 3) {
      showError("개인 ID를 3자 이상 입력해주세요.");
      return;
    }
    if (!name.trim()) {
      showError("이름을 입력해주세요.");
      return;
    }
    setSaving(true);
    setLoginError("");
    try {
      await loginUser(personalId, name.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e: any) {
      setLoginError(e.message || "로그인에 실패했습니다");
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    if (!name.trim()) {
      showError("이름을 입력해주세요.");
      return;
    }
    if (!personalId || personalId.length < 3) {
      showError("개인 ID를 3자 이상 입력해주세요.");
      return;
    }
    if (allUsers.some((u) => u.personalId === personalId)) {
      showError("이미 사용 중인 ID입니다. 다른 ID를 입력해주세요.");
      return;
    }
    if (role === "student" && !selectedClassId) {
      showError("반을 선택해주세요.");
      return;
    }
    setSaving(true);
    try {
      await setupUser(name.trim(), role, role === "admin" ? "" : selectedClassId, personalId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e: any) {
      showError(e.message || "설정 중 문제가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const isIdValid = personalId.length >= 3 && (mode === "login" || !allUsers.some((u) => u.personalId === personalId));

  if (mode === "choice") {
    return (
      <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
        <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={s.choiceHeader}>
            <Ionicons name="book" size={56} color={Colors.light.tint} />
            <Text style={s.choiceTitle}>성경 통독 관리</Text>
            <Text style={s.choiceSubtitle}>매일 말씀을 읽고 함께 성장해요</Text>
          </View>

          <Pressable
            style={s.choiceCard}
            onPress={() => {
              setMode("register");
              setStep(0);
              setName("");
              setPersonalId("");
              setIdError("");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <View style={s.choiceIconWrap}>
              <Ionicons name="person-add" size={28} color={Colors.light.tint} />
            </View>
            <View style={s.choiceTextWrap}>
              <Text style={s.choiceCardTitle}>처음 사용합니다</Text>
              <Text style={s.choiceCardDesc}>새 계정을 만들어 시작합니다</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.light.textSecondary} />
          </Pressable>

          <Pressable
            style={s.choiceCard}
            onPress={() => {
              setMode("login");
              setName("");
              setPersonalId("");
              setIdError("");
              setLoginError("");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
          >
            <View style={s.choiceIconWrap}>
              <Ionicons name="log-in" size={28} color={Colors.light.success} />
            </View>
            <View style={s.choiceTextWrap}>
              <Text style={s.choiceCardTitle}>이미 계정이 있습니다</Text>
              <Text style={s.choiceCardDesc}>개인 ID와 이름으로 로그인합니다</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.light.textSecondary} />
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  if (mode === "login") {
    return (
      <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable style={s.backLink} onPress={() => setMode("choice")}>
            <Ionicons name="chevron-back" size={20} color={Colors.light.tint} />
            <Text style={s.backLinkText}>돌아가기</Text>
          </Pressable>

          <Text style={s.title}>로그인</Text>
          <Text style={s.subtitle}>등록할 때 사용한 개인 ID와 이름을 입력하세요</Text>

          <View style={s.inputWrap}>
            <Text style={s.fieldLabel}>개인 ID</Text>
            <TextInput
              style={[s.input, s.idInput]}
              placeholder="개인 ID 입력"
              placeholderTextColor={Colors.light.textSecondary}
              value={personalId}
              onChangeText={(text) => {
                const upper = text.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
                setPersonalId(upper);
                setLoginError("");
              }}
              autoCapitalize="characters"
              maxLength={6}
              autoFocus
            />

            <Text style={[s.fieldLabel, { marginTop: 20 }]}>이름</Text>
            <TextInput
              style={s.input}
              placeholder="이름 입력"
              placeholderTextColor={Colors.light.textSecondary}
              value={name}
              onChangeText={(text) => {
                setName(text);
                setLoginError("");
              }}
            />

            {loginError ? (
              <View style={s.loginErrorWrap}>
                <Ionicons name="alert-circle" size={16} color={Colors.light.danger} />
                <Text style={s.loginErrorText}>{loginError}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View style={[s.bottomWrap, { paddingBottom: Math.max(insets.bottom, 16) + (Platform.OS === "web" ? 34 : 0) }]}>
          <Pressable
            style={[s.nextBtn, (!personalId || personalId.length < 3 || !name.trim()) && { opacity: 0.4 }]}
            onPress={handleLogin}
            disabled={!personalId || personalId.length < 3 || !name.trim() || saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.nextBtnText}>로그인</Text>
            )}
          </Pressable>
        </View>

        <Modal visible={!!errorModal} transparent animationType="fade">
          <View style={s.modalOverlay}>
            <View style={s.modalBox}>
              <Text style={s.modalTitle}>알림</Text>
              <Text style={s.modalMsg}>{errorModal}</Text>
              <Pressable style={s.modalBtn} onPress={() => setErrorModal("")}>
                <Text style={s.modalBtnText}>확인</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  const allSteps: { title: string; subtitle: string; content: React.ReactNode }[] = [
    {
      title: "이름과 ID를 설정하세요",
      subtitle: "이름과 고유 ID로 본인을 식별합니다",
      content: (
        <View style={s.inputWrap}>
          <Text style={s.fieldLabel}>이름</Text>
          <TextInput
            style={s.input}
            placeholder="이름 입력"
            placeholderTextColor={Colors.light.textSecondary}
            value={name}
            onChangeText={setName}
            autoFocus
          />

          <Text style={[s.fieldLabel, { marginTop: 20 }]}>개인 ID</Text>
          <TextInput
            style={[
              s.input,
              s.idInput,
              idError ? s.inputError : isIdValid ? s.inputValid : null,
            ]}
            placeholder="영문 대문자, 숫자 조합"
            placeholderTextColor={Colors.light.textSecondary}
            value={personalId}
            onChangeText={handleIdChange}
            autoCapitalize="characters"
            maxLength={6}
          />
          {idError ? (
            <View style={s.idFeedbackRow}>
              <Ionicons name="alert-circle" size={14} color={Colors.light.danger} />
              <Text style={s.idErrorText}>{idError}</Text>
            </View>
          ) : isIdValid ? (
            <View style={s.idFeedbackRow}>
              <Ionicons name="checkmark-circle" size={14} color={Colors.light.success} />
              <Text style={s.idValidText}>사용 가능한 ID입니다</Text>
            </View>
          ) : null}
          <Text style={s.idHint}>동명이인 구별을 위한 고유 코드입니다. 본인만의 ID를 직접 만들어주세요. (3~6자)</Text>
        </View>
      ),
    },
    {
      title: "역할을 선택하세요",
      subtitle: "역할에 따라 사용할 수 있는 기능이 다릅니다",
      content: (
        <View style={s.roleWrap}>
          {ROLES.map((r) => (
            <Pressable
              key={r.key}
              style={[s.roleCard, role === r.key && s.roleCardActive]}
              onPress={() => {
                setRole(r.key);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              testID={`role-${r.key}`}
            >
              <Ionicons
                name={r.icon}
                size={28}
                color={role === r.key ? Colors.light.tint : Colors.light.textSecondary}
              />
              <View style={s.roleTextWrap}>
                <Text style={[s.roleTitle, role === r.key && s.roleTitleActive]}>{r.label}</Text>
                <Text style={s.roleDesc}>{r.desc}</Text>
              </View>
              {role === r.key && (
                <Ionicons name="checkmark-circle" size={22} color={Colors.light.tint} />
              )}
            </Pressable>
          ))}
        </View>
      ),
    },
  ];

  if (needsClassStep) {
    const isTeacher = role === "teacher";
    allSteps.push({
      title: isTeacher ? "소속 반을 선택하세요" : "반을 선택하세요",
      subtitle: isTeacher ? "담당하는 반을 선택하세요" : "소속 반을 선택하세요",
      content: (
        <View>
          {isTeacher && (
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
                {isTeacher
                  ? "반을 추가하거나 관리자에게 문의하세요"
                  : "아직 등록된 반이 없습니다.\n관리자에게 문의하세요."}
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
    });
  }

  const canProceed = () => {
    if (step === 0) return !!name.trim() && isIdValid;
    if (step === 1) return true;
    if (step === 2 && needsClassStep) return !!selectedClassId;
    return true;
  };

  const currentStep = allSteps[step];

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable style={s.backLink} onPress={() => { setMode("choice"); setStep(0); }}>
          <Ionicons name="chevron-back" size={20} color={Colors.light.tint} />
          <Text style={s.backLinkText}>돌아가기</Text>
        </Pressable>

        <View style={s.progressWrap}>
          {allSteps.map((_, i) => (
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
              if (step < allSteps.length - 1) {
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
                {step === allSteps.length - 1 ? "시작하기" : "다음"}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      <Modal visible={!!errorModal} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            <Text style={s.modalTitle}>알림</Text>
            <Text style={s.modalMsg}>{errorModal}</Text>
            <Pressable style={s.modalBtn} onPress={() => setErrorModal("")}>
              <Text style={s.modalBtnText}>확인</Text>
            </Pressable>
          </View>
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
  scrollContent: {
    padding: 24,
    paddingBottom: 120,
  },
  choiceHeader: {
    alignItems: "center",
    paddingTop: 40,
    paddingBottom: 48,
    gap: 12,
  },
  choiceTitle: {
    fontSize: 28,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  choiceSubtitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  choiceCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 16,
  },
  choiceIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
  },
  choiceTextWrap: {
    flex: 1,
    gap: 2,
  },
  choiceCardTitle: {
    fontSize: 17,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  choiceCardDesc: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 24,
  },
  backLinkText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.tint,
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
  fieldLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
    marginBottom: 8,
    marginLeft: 2,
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
  inputError: {
    borderColor: Colors.light.danger,
  },
  inputValid: {
    borderColor: Colors.light.success,
  },
  idInput: {
    letterSpacing: 4,
    fontSize: 20,
    fontFamily: "NotoSansKR_700Bold",
    textAlign: "center",
  },
  idFeedbackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8,
    marginLeft: 2,
  },
  idErrorText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.danger,
  },
  idValidText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.success,
  },
  idHint: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    marginTop: 10,
    lineHeight: 18,
  },
  loginErrorWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 16,
    padding: 14,
    backgroundColor: "#FEE2E2",
    borderRadius: 12,
  },
  loginErrorText: {
    fontSize: 14,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.danger,
    flex: 1,
  },
  roleWrap: {
    gap: 12,
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 2,
    borderColor: Colors.light.border,
    gap: 14,
  },
  roleCardActive: {
    borderColor: Colors.light.tint,
    backgroundColor: Colors.light.tintLight,
  },
  roleTextWrap: {
    flex: 1,
    gap: 2,
  },
  roleTitle: {
    fontSize: 17,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  roleTitleActive: {
    color: Colors.light.tint,
  },
  roleDesc: {
    fontSize: 13,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  modalMsg: {
    fontSize: 15,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  modalBtn: {
    backgroundColor: Colors.light.tint,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 32,
    marginTop: 4,
  },
  modalBtnText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: "#fff",
  },
});
