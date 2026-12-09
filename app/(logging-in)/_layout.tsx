import { useCustomToast } from "@/components/public/UIComponents/ToastComponent";
import { useAuth } from "@/hooks/useAuth";
import { useAreaStore } from "@/store/areaStore";
// import { useEboxStore } from "@/store/eboxStore";
import { useRunLogStore } from "@/store/runlogStore";
// 路灯相关监听已隐藏，如需恢复请取消下方注释
// import { DEVICE_STATUS } from "@/store/eboxStore";
// import { useSmartLightStore } from "@/store/smartLightStore";
import { useWebSocketStore } from "@/store/websocketStore";
import { AlarmMessage } from "@/types/runlog";
import {
  setupLocalNotifications,
  showAlarmNotification,
} from "@/utils/localNotification";
import { getToken } from "@/utils/useStorageState";
import * as Notifications from "expo-notifications";
import { Redirect, Stack, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AuthLayout() {
  const { init, disconnect, isConnected, WS_ElectricDevice_Data } =
    useWebSocketStore();
  const { showError } = useCustomToast();
  const { isLoggedIn, isLoading, error } = useAuth();
  // const { initializeEboxTree } = useEboxStore();
  // 路灯设备初始化已隐藏
  // const { initializeSmartLightTree } = useSmartLightStore();
  const { fetchAreaList } = useAreaStore();
  const { addAlarm } = useRunLogStore();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // 记录已处理过的电量设备推送，避免同一条推送重复生成报警
  const lastElectricPushRef = useRef<typeof WS_ElectricDevice_Data>(null);

  // 点击报警通知 → 直接跳转实时报警页（含 APP 在后台时点击、冷启动时点击）
  useEffect(() => {
    if (!isLoggedIn) return;

    const gotoAlarm = (response: Notifications.NotificationResponse) => {
      if (response.notification.request.content.data?.type !== "alarm") return;
      router.navigate("/(logging-in)/(tabs)/(alarm)");
    };

    const subscription =
      Notifications.addNotificationResponseReceivedListener(gotoAlarm);
    // APP 被杀死后从通知点开的情况
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) gotoAlarm(response);
    });

    return () => subscription.remove();
  }, [isLoggedIn, router]);
  // 路灯（smart-light）报警监听已隐藏，如需恢复请取消下方注释
  /*
  // 监听 WebSocket 报警数据
  useEffect(() => {
    if (WS_SmartLight_Data?.type === "warning" && isConnected) {
      const deviceInfo = {
        online: WS_SmartLight_Data.data?.online ?? true,
        open: WS_SmartLight_Data.data?.open ?? false,
        warn: WS_SmartLight_Data.data?.warn ?? false,
        loops: WS_SmartLight_Data.data?.loops || Array(8).fill(false),
      };

      // 根据状态确定模块
      const deviceStatus =
        Object.values(DEVICE_STATUS).find((status) =>
          status.condition(deviceInfo),
        ) || DEVICE_STATUS.ONLINE;

      // 添加报警记录
      const newAlarm: Omit<AlarmMessage, "id" | "isRead" | "timestamp"> = {
        title: `${WS_SmartLight_Data.deviceName || ""} - ${WS_SmartLight_Data.data?.eventType || "报警"}`,
        content: `设备状态: ${WS_SmartLight_Data.data?.description || "无描述"}\n操作模式: ${WS_SmartLight_Data.data?.mode || "未知"}\n操作时间: ${WS_SmartLight_Data.data?.optTime || "未知"}`,
        type: "alarm",
        module: deviceStatus.module,
        status: "pending",
        sn: WS_SmartLight_Data.sn || "",
        deviceName: WS_SmartLight_Data.deviceName || "",
        data: {
          phase3Voltage: WS_SmartLight_Data.data?.phase3Voltage || [0, 0, 0],
          phase3Electric: WS_SmartLight_Data.data?.phase3Electric || [0, 0, 0],
          power: WS_SmartLight_Data.data?.power || 0,
          dateTime: WS_SmartLight_Data.data?.dateTime || "",
          powerOff: WS_SmartLight_Data.data?.powerOff || "",
          powerOn: WS_SmartLight_Data.data?.powerOn || "",
          loops: WS_SmartLight_Data.data?.loops || Array(8).fill(false),
          ios: WS_SmartLight_Data.data?.ios || Array(8).fill(false),
          enabledWeekly: WS_SmartLight_Data.data?.enabledWeekly || false,
          enabledAlways: WS_SmartLight_Data.data?.enabledAlways || false,
          enabledLocation: WS_SmartLight_Data.data?.enabledLocation || false,
          enabledMultiple: WS_SmartLight_Data.data?.enabledMultiple || false,
          enabledLight: WS_SmartLight_Data.data?.enabledLight || false,
          enabledWater: WS_SmartLight_Data.data?.enabledWater || false,
          enabledOneByOne: WS_SmartLight_Data.data?.enabledOneByOne || false,
          mode: WS_SmartLight_Data.data?.mode || "未知",
          optTime: WS_SmartLight_Data.data?.optTime || "未知",
          eventType: WS_SmartLight_Data.data?.eventType || "报警",
          reportTime: WS_SmartLight_Data.data?.reportTime || "",
          description: WS_SmartLight_Data.data?.description || "无描述",
          warn: deviceInfo.warn,
        },
      };
      addAlarm(newAlarm);
    }
  }, [WS_SmartLight_Data, isConnected, addAlarm]);
  */

  // 监听电量设备（emims）报警推送，每条报警推送生成一条实时报警
  useEffect(() => {
    const payload = WS_ElectricDevice_Data;
    if (!isConnected || !payload || payload === lastElectricPushRef.current) {
      return;
    }
    lastElectricPushRef.current = payload;

    const raw = (payload.data ?? {}) as Record<string, any>;
    const typeText =
      typeof payload.type === "string" ? payload.type.toLowerCase() : "";
    const isAlarm =
      typeText.includes("warn") ||
      raw.warn === true ||
      raw.isWarn === true ||
      raw.isAlarm === true;
    if (!isAlarm) return;

    const sn = payload.sn || raw.sn || "";
    const deviceName = payload.deviceName || raw.name || "";
    const eventType = raw.eventType || "设备报警";
    const alarmDesc = raw.alarmDesc || raw.reportTypeName || "设备报警";
    const description =
      raw.description || raw.alarmDesc || raw.runDescription || "无描述";
    const mode = raw.modeName || raw.mode || "未知";
    const reportTime = raw.reportTime || raw.timeStamp || raw.deviceTime || "";

    const newAlarm: Omit<AlarmMessage, "id" | "isRead" | "timestamp"> = {
      title: `${deviceName || sn || "电量设备"} - ${eventType}`,
      content: `设备状态: ${description}\n报警类型: ${alarmDesc}\n运行模式: ${mode}\n上报时间: ${reportTime || "未知"}`,
      type: "alarm",
      module: "设备报警",
      status: "pending",
      sn,
      deviceName,
      deviceData: raw,
      data: {
        phase3Voltage: Array.isArray(raw.phase3Voltage)
          ? raw.phase3Voltage
          : Array.isArray(raw.voltage)
            ? raw.voltage
            : [],
        phase3Electric: Array.isArray(raw.phase3Electric)
          ? raw.phase3Electric
          : Array.isArray(raw.electricity)
            ? raw.electricity
            : [],
        power: typeof raw.power === "number" ? raw.power : 0,
        dateTime: raw.dateTime || raw.deviceTime || "",
        powerOff: raw.powerOff || "",
        powerOn: raw.powerOn || "",
        loops: Array.isArray(raw.loops) ? raw.loops : [],
        ios: Array.isArray(raw.ios) ? raw.ios : [],
        enabledWeekly: false,
        enabledAlways: false,
        enabledLocation: false,
        enabledMultiple: false,
        enabledLight: false,
        enabledWater: false,
        enabledOneByOne: false,
        mode: String(mode),
        optTime: raw.optTime || "",
        eventType,
        reportTime,
        description,
        warn: true,
      },
    };
    addAlarm(newAlarm);
    showAlarmNotification(newAlarm.title, newAlarm.content);
  }, [WS_ElectricDevice_Data, isConnected, addAlarm]);

  useEffect(() => {
    const setupWebSocket = async () => {
      try {
        const token = await getToken();
        if (token && token !== "tokenKey" && !isConnected) {
          init();
          // initializeEboxTree();
          // 路灯设备数据初始化已隐藏
          // initializeSmartLightTree();
          fetchAreaList();
          // 申请通知权限并创建 Android 报警渠道（本地通知，无需第三方推送）
          setupLocalNotifications();
        }
      } catch (err) {
        console.error("Failed to setup WebSocket:", err);
      }
    };

    if (isLoggedIn) {
      setupWebSocket();
    }

    return () => {
      if (isConnected) {
        disconnect();
      }
    };
  }, [isLoggedIn, isConnected, init, disconnect, fetchAreaList]);

  // Show loading indicator while checking authentication status
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  // Handle authentication errors
  if (error) {
    // console.error('认证错误:', error);
    showError({
      title: "错误信息",
      message: "认证错误,退出登录",
    });
    return <Redirect href="/is-login" />;
  }

  // Redirect to login if not authenticated
  if (!isLoggedIn) {
    return <Redirect href="/is-login" />;
  }

  // Render the main stack if authenticated
  return (
    // <Slot/>
    <Stack>
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
          contentStyle: { paddingBottom: insets.bottom },
        }}
      />
      <Stack.Screen name="(modal)" options={{ headerShown: false }} />
    </Stack>
  );
}
