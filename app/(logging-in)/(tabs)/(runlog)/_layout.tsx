import ElectricDeviceLog from "@/components/runlog/ElectricDeviceLog";
import {
  useCurrentTheme,
  useTheme,
} from "@/components/ui/theme/ThemeProvider";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// 路灯日志已隐藏，保留文件以便后续恢复
// import LogScreen from "./lampLog";

/** 与首页看板一致的深色背景 */
const DARK_BG = ["#0B2440", "#155E9E", "#1A3358"] as const;

// 实时报警已独立为底部 tab，这里仅保留配电箱日志
export default function TabRunLogLayout() {
  const currentTheme = useCurrentTheme();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === "dark";

  if (isDark) {
    return (
      <LinearGradient
        colors={DARK_BG}
        start={[0, 1]}
        end={[1, 0]}
        style={{ flex: 1 }}
      >
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle="light-content"
        />
        <View style={{ flex: 1, paddingTop: insets.top }}>
          <ElectricDeviceLog />
        </View>
      </LinearGradient>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: currentTheme.headerBg,
        paddingTop: insets.top,
      }}
    >
      <StatusBar
        translucent
        backgroundColor={currentTheme.headerBg}
        barStyle={
          currentTheme.headerBg === "#fff" ? "dark-content" : "light-content"
        }
      />
      <ElectricDeviceLog />
    </View>
  );
}
