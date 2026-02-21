import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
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

export default function ClassesScreen() {
  const insets = useSafeAreaInsets();
  const { classes, addClass, deleteClass, allUsers } = useApp();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [newName, setNewName] = useState("");

  const handleAdd = async () => {
    if (!newName.trim()) return;
    await addClass(newName.trim());
    setNewName("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleDelete = (id: string, name: string) => {
    const usersInClass = allUsers.filter((u) => u.classId === id).length;
    Alert.alert(
      "반 삭제",
      `'${name}'을(를) 삭제하시겠습니까?${usersInClass > 0 ? ` (${usersInClass}명의 학생이 소속되어 있습니다)` : ""}`,
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: async () => {
            await deleteClass(id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ],
    );
  };

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={s.navBar}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.light.tint} />
        </Pressable>
        <Text style={s.navTitle}>반 관리</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.addRow}>
          <TextInput
            style={s.input}
            placeholder="새 반 이름 입력"
            placeholderTextColor={Colors.light.textSecondary}
            value={newName}
            onChangeText={setNewName}
            onSubmitEditing={handleAdd}
          />
          <Pressable
            style={[s.addBtn, !newName.trim() && { opacity: 0.4 }]}
            onPress={handleAdd}
            disabled={!newName.trim()}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </Pressable>
        </View>

        {classes.length === 0 ? (
          <View style={s.emptyWrap}>
            <Ionicons name="people-outline" size={48} color={Colors.light.textSecondary} />
            <Text style={s.emptyText}>등록된 반이 없습니다</Text>
            <Text style={s.emptySubText}>위에서 새 반을 추가해보세요</Text>
          </View>
        ) : (
          classes.map((c) => {
            const memberCount = allUsers.filter((u) => u.classId === c.id).length;
            return (
              <View key={c.id} style={s.classCard}>
                <View style={s.classCardLeft}>
                  <View style={s.iconWrap}>
                    <Ionicons name="people" size={22} color={Colors.light.tint} />
                  </View>
                  <View>
                    <Text style={s.className}>{c.name}</Text>
                    <Text style={s.classMeta}>{memberCount}명</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => handleDelete(c.id, c.name)}
                >
                  <Ionicons name="trash-outline" size={20} color={Colors.light.danger} />
                </Pressable>
              </View>
            );
          })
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
  addRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.light.card,
    borderRadius: 14,
    padding: 14,
    fontSize: 15,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.text,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  addBtn: {
    backgroundColor: Colors.light.tint,
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 10,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_500Medium",
    color: Colors.light.text,
  },
  emptySubText: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
  classCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
  },
  classCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
  },
  className: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: Colors.light.text,
  },
  classMeta: {
    fontSize: 13,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
  },
});
