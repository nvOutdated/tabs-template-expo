import ElectricDeviceLog from "@/components/runlog/ElectricDeviceLog";
import { useCurrentTheme } from "@/components/ui/theme/ThemeProvider";
import { StatusBar, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// 路灯日志已隐藏，保留文件以便后续恢复
// import LogScreen from "./lampLog";

// 实时报警已独立为底部 tab，这里仅保留配电箱日志
export default function TabRunLogLayout() {
  const currentTheme = useCurrentTheme();
  const insets = useSafeAreaInsets();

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
