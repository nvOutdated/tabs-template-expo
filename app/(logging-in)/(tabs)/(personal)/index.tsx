import { useCurrentTheme, useTheme } from "@/components/ui/theme/ThemeProvider";
import { getUserInfo, saveToken } from "@/utils/useStorageState";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Theme = "light" | "dark" | "blue" | "yellow" | "pink" | "green";

const themes: { name: Theme; label: string; color: string }[] = [
  { name: "light", label: "浅色", color: "#ffffff" },
  { name: "dark", label: "深色", color: "#10243f" },
];

/** 与首页看板一致的深色背景 */
const DARK_BG = ["#0B2440", "#155E9E", "#1A3358"] as const;

export default function PersonIndex() {
  const [userInfo, setUserInfo] = useState<string>("");
  const { theme, setTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const currentTheme = useCurrentTheme();
  const isDark = theme === "dark";

  useEffect(() => {
    const fetchUserInfo = async () => {
      const info = await getUserInfo();
      if (info) {
        //console.log(info, "info");
        setUserInfo(info.name || "未登录用户");
      }
    };
    fetchUserInfo();
  }, []);

  const logout = async () => {
    await saveToken("");
    router.replace("/is-login");
  };

  const content = (
    <ScrollView className={`flex-1 ${isDark ? "" : "bg-background-100"}`}>
      {/* 页面标题 */}
      <View
        style={{
          paddingTop: insets.top,
          backgroundColor: isDark ? "transparent" : currentTheme.headerBg,
        }}
        className="mb-4 "
      >
        <Text className="text-2xl font-bold text-primary-500 text-center border-outline-200">
          个人中心
        </Text>
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle={
            currentTheme.headerBg === "#fff" ? "dark-content" : "light-content"
          }
        />
      </View>

      {/* 用户信息区域 */}
      <View className="p-4">
        <View className="items-center mb-8">
          <View className="w-24 h-24 rounded-full mb-4 bg-black items-center justify-center overflow-hidden">
            <Image
              source={require("@/assets/images/loginLogo/logo.png")}
              className="w-16 h-16"
              resizeMode="contain"
            />
          </View>
          <Text className={`text-xl font-bold text-typography-700`}>
            {userInfo}
          </Text>
        </View>
        {/* 主题选择区域 */}
        <View className="mb-8">
          <Text className="text-lg font-semibold mb-4 text-typography-800">
            主题选择
          </Text>
          <View className="flex-row flex-wrap justify-between">
            {themes.map((item) => (
              <TouchableOpacity
                key={item.name}
                onPress={() => setTheme(item.name)}
                style={styles.themeItem}
              >
                <View
                  style={[
                    styles.colorBox,
                    { backgroundColor: item.color },
                    theme === item.name && styles.selectedBox,
                  ]}
                />
                <Text
                  style={[
                    styles.themeName,
                    { color: isDark ? "#dbe9ff" : "#666" },
                    theme === item.name && styles.selectedText,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 退出登录按钮 */}
        <TouchableOpacity
          onPress={logout}
          style={styles.logoutButton}
          className="flex-row items-center justify-center p-4 rounded-lg"
        >
          <Ionicons name="log-out" size={20} color="white" />
          <Text className="text-white ml-2 text-lg">退出登录</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  if (isDark) {
    return (
      <LinearGradient
        colors={DARK_BG}
        start={[0, 1]}
        end={[1, 0]}
        style={styles.container}
      >
        {content}
      </LinearGradient>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  themeItem: {
    width: "30%",
    alignItems: "center",
    marginBottom: 8,
  },
  colorBox: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  selectedBox: {
    borderWidth: 2,
    borderColor: "#2196F3",
  },
  themeName: {
    fontSize: 14,
    color: "#666",
  },
  selectedText: {
    color: "#2196F3",
    fontWeight: "600",
  },
  logoutButton: {
    backgroundColor: "#334155",
  },
});
