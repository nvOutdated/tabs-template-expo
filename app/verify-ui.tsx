import { useCustomToast } from '@/components/public/UIComponents/ToastComponent';
import { useCurrentTheme, useTheme } from '@/components/ui/theme/ThemeProvider';
import { Pressable, Text, View } from 'react-native';

const THEMES = ['light', 'dark', 'blue', 'yellow', 'pink', 'green'] as const;

export default function VerifyUI() {
  const { theme, setTheme } = useTheme();
  const currentTheme = useCurrentTheme();
  const { showSuccess, showError, showWarning, showInfo } = useCustomToast();

  return (
    <View className="flex-1 items-center justify-center gap-3 bg-background-0 p-6">
      <Text className="text-typography-900 text-lg font-bold">
        当前主题: {theme}
      </Text>
      <Text className="text-typography-900 text-xs">
        drawerBg: {currentTheme.drawerBg}
      </Text>

      <View className="h-14 w-full rounded bg-primary-500" />
      <View className="h-14 w-full rounded bg-secondary-300" />
      <View className="h-14 w-full rounded border-2 border-outline-300 bg-background-100" />
      <View className="h-14 w-full rounded bg-info-500" />

      <View className="mt-2 w-full flex-row flex-wrap justify-center gap-2">
        {THEMES.map((item) => (
          <Pressable
            key={item}
            onPress={() => setTheme(item)}
            className="rounded bg-primary-700 px-3 py-2"
          >
            <Text className="text-typography-0 text-sm">{item}</Text>
          </Pressable>
        ))}
      </View>

      <View className="mt-4 w-full flex-row flex-wrap justify-center gap-2">
        <Pressable
          onPress={() => showSuccess({ title: '成功', message: '操作成功提示' })}
          className="rounded bg-success-700 px-3 py-2"
        >
          <Text className="text-typography-0 text-sm">success toast</Text>
        </Pressable>
        <Pressable
          onPress={() => showError({ title: '错误', message: '操作失败提示' })}
          className="rounded bg-error-700 px-3 py-2"
        >
          <Text className="text-typography-0 text-sm">error toast</Text>
        </Pressable>
        <Pressable
          onPress={() => showWarning({ title: '警告', message: '警告提示信息' })}
          className="rounded bg-warning-700 px-3 py-2"
        >
          <Text className="text-typography-0 text-sm">warning toast</Text>
        </Pressable>
        <Pressable
          onPress={() => showInfo({ title: '提示', message: '普通提示信息' })}
          className="rounded bg-info-700 px-3 py-2"
        >
          <Text className="text-typography-0 text-sm">info toast</Text>
        </Pressable>
      </View>
    </View>
  );
}
