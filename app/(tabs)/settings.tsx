import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";
import { DIFFICULTY_LABELS, DIFFICULTY_COLORS, type Difficulty } from "@/lib/bible-data";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, classes, updateUser, logout } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  if (!user) return null;

  const className = classes.find((c) => c.id === user.classId)?.name || "미지정";

  const handleDifficultyChange = (d: Difficulty) => {
    Alert.alert(
      "난이도 변경",
      `난이도를 '${DIFFICULTY_LABELS[d]}'(으)로 변경하시겠습니까?`,
      [
        { text: "취소", style: "cancel" },
        {
          text: "변경",
          onPress: async () => {
            await updateUser({ difficulty: d });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  const handleClassChange = (classId: string) => {
    const cl = classes.find((c) => c.id === classId);
    if (!cl) return;
    Alert.alert(
      "반 변경",
      `'${cl.name}'(으)로 변경하시겠습니까?`,
      [
        { text: "취소", style: "cancel" },
        {
          text: "변경",
          onPress: async () => {
            await updateUser({ classId });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    Alert.alert(
      "로그아웃",
      "모든 데이터가 초기화됩니다. 계속하시겠습니까?",
      [
        { text: "취소", style: "cancel" },
        {
          text: "로그아웃",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/setup");
          },
        },
      ],
    );
  };

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={s.screenTitle}>설정</Text>

        <View style={s.profileCard}>
          <View style={s.avatarWrap}>
            <Ionicons name="person" size={28} color={Colors.light.tint} />
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{user.name}</Text>
            <Text style={s.profileRole}>
              {user.role === "admin" ? "관리자" : "학생"} | {className}
            </Text>
          </View>
        </View>

        <Text style={s.sectionLabel}>난이도 설정</Text>
        <View style={s.section}>
          {(["high", "medium", "low"] as Difficulty[]).map((d) => (
            <Pressable
              key={d}
              style={[s.settingItem, user.difficulty === d && s.settingItemActive]}
              onPress={() => {
                if (user.difficulty !== d) {
                  handleDifficultyChange(d);
                }
              }}
            >
              <View style={[s.diffBadge, { backgroundColor: DIFFICULTY_COLORS[d].bg }]}>
                <Text style={[s.diffBadgeText, { color: DIFFICULTY_COLORS[d].text }]}>
                  {DIFFICULTY_LABELS[d]}
                </Text>
              </View>
              <Text style={s.settingItemText}>
                {d === "high" ? "많은 분량" : d === "medium" ? "중간 분량" : "적은 분량"}
              </Text>
              {user.difficulty === d && (
                <Ionicons name="checkmark-circle" size={22} color={Colors.light.tint} />
              )}
            </Pressable>
          ))}
        </View>

        {classes.length > 0 && (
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

        {user.role === "admin" && (
          <>
            <Text style={s.sectionLabel}>관리자 메뉴</Text>
            <View style={s.section}>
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
            </View>
          </>
        )}

        <Pressable style={s.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.light.danger} />
          <Text style={s.logoutText}>로그아웃</Text>
        </Pressable>
      </ScrollView>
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
    marginBottom: 24,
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
    gap: 2,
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
  diffBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  diffBadgeText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_600SemiBold",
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
});
