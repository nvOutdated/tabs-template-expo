import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Android 报警通知渠道 */
const ALARM_CHANNEL_ID = 'alarm';

/** APP 在前台时也展示通知 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let ready = false;

/**
 * 初始化本地通知：创建 Android 渠道并申请通知权限。
 * 说明：这是本地通知，不依赖 FCM / 极光等第三方推送服务，
 * 只有 APP 进程存活、收到 WebSocket 报警推送时才会弹出。
 */
export async function setupLocalNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
        name: '设备报警',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#E53935',
        sound: 'default',
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const result = await Notifications.requestPermissionsAsync();
      status = result.status;
    }

    ready = status === 'granted';
    return ready;
  } catch (error) {
    console.warn('初始化本地通知失败:', error);
    return false;
  }
}

/** 立即弹出一条报警通知 */
export async function showAlarmNotification(title: string, body: string) {
  if (Platform.OS === 'web') return;
  if (!ready && !(await setupLocalNotifications())) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        // 标记为报警通知，点击时跳转实时报警页
        data: { type: 'alarm' },
      },
      trigger:
        Platform.OS === 'android' ? { channelId: ALARM_CHANNEL_ID } : null,
    });
  } catch (error) {
    console.warn('发送本地报警通知失败:', error);
  }
}
