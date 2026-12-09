import RealtimeAlarmList from '@/components/runlog/RealtimeAlarmList';
import {
  useCurrentTheme,
  useTheme,
} from '@/components/ui/theme/ThemeProvider';
import { boardGradient } from '@/constants/themeColors';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function RealtimeAlarmScreen() {
  const currentTheme = useCurrentTheme();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  if (isDark) {
    return (
      <LinearGradient
        colors={boardGradient.dark}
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
          <RealtimeAlarmList />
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
          currentTheme.headerBg === '#fff' ? 'dark-content' : 'light-content'
        }
      />
      <RealtimeAlarmList />
    </View>
  );
}
