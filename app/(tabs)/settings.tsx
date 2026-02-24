import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Modal,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import { ROLE_LABELS } from "@/lib/bible-data";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, classes, updateUser, logout, biometricEnabled, setBiometric } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [pendingClassId, setPendingClassId] = useState<string | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState("");

  useEffect(() => {
    if (Platform.OS === "web") {
      setBiometricAvailable(false);
      return;
    }
    (async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometricAvailable(hasHardware && isEnrolled);
        if (hasHardware) {
          const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
          if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            setBiometricType("Face ID");
          } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            setBiometricType("지문 인식");
          } else {
            setBiometricType("생체 인증");
          }
        }
      } catch {
        setBiometricAvailable(false);
      }
    })();
  }, []);

  if (!user) return null;

  const className = classes.find((c) => c.id === user.classId)?.name || "미지정";
  const isAdmin = user.role === "admin";
  const isTeacher = user.role === "teacher";
  const isStudent = user.role === "student";
  const canManage = isAdmin || isTeacher;
  const showClassSelection = !isAdmin;
  const pendingClass = pendingClassId ? classes.find((c) => c.id === pendingClassId) : null;

  const handleClassChange = (classId: string) => {
    setPendingClassId(classId);
  };

  const confirmClassChange = async () => {
    if (!pendingClassId) return;
    await updateUser({ classId: pendingClassId });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setPendingClassId(null);
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/setup");
  };

  const roleLabel = ROLE_LABELS[user.role];
  const profileSubtext = isAdmin ? roleLabel : `${roleLabel} | ${className}`;

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
      >
        <Text style={s.screenTitle}>설정</Text>

        <View style={s.profileCard}>
          <View style={s.avatarWrap}>
            <Ionicons
              name={isAdmin ? "shield-checkmark" : isTeacher ? "school" : "person"}
              size={28}
              color={Colors.light.tint}
            />
          </View>
          <View style={s.profileInfo}>
            <View style={s.nameRow}>
              <Text style={s.profileName}>{user.name}</Text>
              {user.personalId ? (
                <View style={s.idBadge}>
                  <Text style={s.idBadgeText}>#{user.personalId}</Text>
                </View>
              ) : null}
            </View>
            <Text style={s.profileRole}>{profileSubtext}</Text>
          </View>
        </View>

        {showClassSelection && classes.length > 0 && (
          <>
            <Text style={s.sectionLabel}>반 선택</Text>
            <View style={s.section}>
              {classes.map((c) => (
                <Pressable
                  key={c.id}
                  style={[s.settingItem, user.classId === c.id && s.settingItemActive]}
                  onPress={() => {
                    if (user.classId !== c.id) {
                      handleClassChange(c.id);
                    }
                  }}
                >
                  <Ionicons
                    name="people"
                    size={18}
                    color={user.classId === c.id ? Colors.light.tint : Colors.light.textSecondary}
                  />
                  <Text style={s.settingItemText}>{c.name}</Text>
                  {user.classId === c.id && (
                    <Ionicons name="checkmark-circle" size={22} color={Colors.light.tint} />
                  )}
                </Pressable>
              ))}
            </View>
          </>
        )}

        {canManage && (
          <>
            <Text style={s.sectionLabel}>{isAdmin ? "관리자 메뉴" : "교사 메뉴"}</Text>
            <View style={s.section}>
              <Pressable
                style={s.menuItem}
                onPress={() => {
                  router.push("/teacher/progress");
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Ionicons name="bar-chart" size={20} color={Colors.light.success} />
                <Text style={s.menuItemText}>학생 현황 관리</Text>
                <Ionicons name="chevron-forward" size={18} color={Colors.light.textSecondary} />
              </Pressable>
              {isAdmin && (
                <>
                  <Pressable
                    style={s.menuItem}
                    onPress={() => {
                      router.push("/admin/plans");
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Ionicons name="calendar" size={20} color={Colors.light.tint} />
                    <Text style={s.menuItemText}>읽기 계획 관리</Text>
                    <Ionicons name="chevron-forward" size={18} color={Colors.light.textSecondary} />
                  </Pressable>
                  <Pressable
                    style={s.menuItem}
                    onPress={() => {
                      router.push("/admin/classes");
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                  >
                    <Ionicons name="people" size={20} color={Colors.palette.gold} />
                    <Text style={s.menuItemText}>반 관리</Text>
                    <Ionicons name="chevron-forward" size={18} color={Colors.light.textSecondary} />
                  </Pressable>
                </>
              )}
            </View>
          </>
        )}

        <Text style={s.sectionLabel}>보안</Text>
        <View style={s.section}>
          <View style={s.biometricItem}>
            <Ionicons
              name={biometricType === "Face ID" ? "scan-outline" : "finger-print"}
              size={20}
              color={biometricAvailable ? Colors.light.tint : Colors.light.textSecondary}
            />
            <View style={s.biometricTextWrap}>
              <Text style={s.menuItemText}>
                {biometricType || "생체 인증"} 잠금
              </Text>
              <Text style={s.biometricDesc}>
                {biometricAvailable
                  ? "앱 실행 시 본인 확인을 요청합니다"
                  : Platform.OS === "web"
                    ? "모바일 기기에서만 사용 가능합니다"
                    : "기기에서 생체 인증을 설정해주세요"}
              </Text>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={async (val) => {
                if (val && !biometricAvailable) return;
                await setBiometric(val);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              disabled={!biometricAvailable}
              trackColor={{ false: Colors.light.border, true: Colors.light.tint }}
              thumbColor="#fff"
            />
          </View>
        </View>

        <Pressable style={s.logoutBtn} onPress={() => setShowLogoutModal(true)}>
          <Ionicons name="log-out-outline" size={20} color={Colors.light.danger} />
          <Text style={s.logoutText}>로그아웃</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={showLogoutModal} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Ionicons name="log-out-outline" size={32} color={Colors.light.danger} />
            <Text style={s.modalTitle}>로그아웃</Text>
            <Text style={s.modalDesc}>모든 데이터가 초기화됩니다.{"\n"}계속하시겠습니까?</Text>
            <View style={s.modalBtnRow}>
              <Pressable style={s.modalCancelBtn} onPress={() => setShowLogoutModal(false)}>
                <Text style={s.modalCancelText}>취소</Text>
              </Pressable>
              <Pressable style={s.modalConfirmBtn} onPress={handleLogout}>
                <Text style={s.modalConfirmText}>로그아웃</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!pendingClassId} transparent animationType="fade">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Ionicons name="people" size={32} color={Colors.light.tint} />
            <Text style={s.modalTitle}>반 변경</Text>
            <Text style={s.modalDesc}>'{pendingClass?.name}'(으)로 변경하시겠습니까?</Text>
            <View style={s.modalBtnRow}>
              <Pressable style={s.modalCancelBtn} onPress={() => setPendingClassId(null)}>
                <Text style={s.modalCancelText}>취소</Text>
              </Pressable>
              <Pressable style={[s.modalConfirmBtn, { backgroundColor: Colors.light.tint }]} onPress={confirmClassChange}>
                <Text style={s.modalConfirmText}>변경</Text>
              </Pressable>
            </View>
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
    padding: 20,
    paddingBottom: 100,
  },
  screenTitle: {
    fontSize: 24,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
    marginBottom: 20,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    gap: 14,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  idBadge: {
    backgroundColor: Colors.light.tintLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  idBadgeText: {
    fontSize: 12,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.tint,
    letterSpacing: 1,
  },
  profileName: {
    fontSize: 18,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  profileRole: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.textSecondary,
    marginBottom: 10,
    marginLeft: 4,
  },
  section: {
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  settingItemActive: {
    backgroundColor: Colors.light.tintLight,
  },
  settingItemText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  menuItemText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  biometricItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  biometricTextWrap: {
    flex: 1,
    gap: 2,
  },
  biometricDesc: {
    fontSize: 12,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    marginTop: 8,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.danger,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.light.card,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 12,
    width: "100%",
    maxWidth: 320,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  modalDesc: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  modalBtnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
    width: "100%",
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  modalCancelText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.light.danger,
    alignItems: "center",
  },
  modalConfirmText: {
    fontSize: 15,
    fontFamily: "NotoSansKR_600SemiBold",
    color: "#fff",
  },
});
