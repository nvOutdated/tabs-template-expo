import RealtimeAlarmList from '@/components/runlog/RealtimeAlarmList';
import { useCurrentTheme } from '@/components/ui/theme/ThemeProvider';
import { StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function RealtimeAlarmScreen() {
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
          currentTheme.headerBg === '#fff' ? 'dark-content' : 'light-content'
        }
      />
      <RealtimeAlarmList />
    </View>
  );
}
