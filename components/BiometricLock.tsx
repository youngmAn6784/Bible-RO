import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { useApp } from "@/contexts/AppContext";

export default function BiometricLock() {
  const insets = useSafeAreaInsets();
  const { user, setAuthenticated } = useApp();
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const authenticate = async () => {
    setError("");

    if (Platform.OS === "web") {
      setAuthenticated(true);
      return;
    }

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        setAuthenticated(true);
        return;
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) {
        setAuthenticated(true);
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "본인 확인",
        cancelLabel: "취소",
        fallbackLabel: "비밀번호 사용",
        disableDeviceFallback: false,
      });

      if (result.success) {
        setAuthenticated(true);
      } else {
        setError("인증에 실패했습니다. 다시 시도해주세요.");
      }
    } catch (e) {
      setAuthenticated(true);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    authenticate();
  }, []);

  if (checking && !error) {
    return (
      <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={s.content}>
        <View style={s.iconWrap}>
          <Ionicons name="lock-closed" size={48} color={Colors.light.tint} />
        </View>
        <Text style={s.title}>잠금 화면</Text>
        <Text style={s.subtitle}>
          {user?.name}님, 본인 확인이 필요합니다
        </Text>

        {error ? <Text style={s.error}>{error}</Text> : null}

        <Pressable style={s.authBtn} onPress={authenticate}>
          <Ionicons name="finger-print" size={24} color="#fff" />
          <Text style={s.authBtnText}>인증하기</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
    padding: 32,
    gap: 16,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.light.tintLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontFamily: "NotoSansKR_700Bold",
    color: Colors.light.text,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  error: {
    fontSize: 14,
    fontFamily: "NotoSansKR_400Regular",
    color: Colors.light.danger,
    textAlign: "center",
    marginTop: 4,
  },
  authBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.light.tint,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    marginTop: 16,
  },
  authBtnText: {
    fontSize: 16,
    fontFamily: "NotoSansKR_600SemiBold",
    color: "#fff",
  },
});
