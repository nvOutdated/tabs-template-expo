import {
  detectBoardTerminal,
  emergencyShutdownBoardTerminal,
  type BoardTerminalItem,
} from "@/api/dataBoard/dataBoardApi";
import type { DeviceStatus } from "@/components/dataBoard/DetailCard";
import {
  formatMetric,
  getDeviceStatus,
  joinText,
  pickTerminalPush,
  toTerminalPatch,
} from "@/components/dataBoard/utils";
import { RemoveTipModal } from "@/components/public/publicModal/removeTipmodal";
import { showMessageModal } from "@/components/ui/MessageGlobalModal";
import { useTheme } from "@/components/ui/theme/ThemeProvider";
import useLoadingStore from "@/store/loadingStore";
import { useWebSocketStore } from "@/store/websocketStore";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const backgroundImage = require("@/components/dataBoard/assets/background.png");

const STATUS_META: Record<DeviceStatus, { label: string; color: string }> = {
  on: { label: "开启", color: "#fad500" },
  online: { label: "在线", color: "#43d98b" },
  offline: { label: "离线", color: "#98a4bd" },
  fault: { label: "故障", color: "#ff6b6b" },
};

/** 浅色主题下更深的强调色 */
const LIGHT_STATUS_META: Record<DeviceStatus, { label: string; color: string }> =
  {
    on: { label: "开启", color: "#b58900" },
    online: { label: "在线", color: "#1a9c3f" },
    offline: { label: "离线", color: "#6b7a90" },
    fault: { label: "故障", color: "#d32020" },
  };

const DARK_BG = ["#0B2440", "#155E9E", "#1A3358"] as const;
const LIGHT_BG = ["#EEF4FC", "#DDE9F8", "#EFF5FC"] as const;

function InfoRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: ReactNode;
  tone?: string;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: isDark
            ? "rgba(70,106,255,0.16)"
            : "rgba(70,106,255,0.1)",
        },
      ]}
    >
      <Text
        style={[styles.rowLabel, { color: isDark ? "#adadad" : "#6b7a90" }]}
      >
        {label}
      </Text>
      {typeof value === "string" ? (
        <Text
          style={[
            styles.rowValue,
            { color: isDark ? "#edf4ff" : "#1c2b45" },
            tone ? { color: tone } : null,
          ]}
          numberOfLines={2}
        >
          {value}
        </Text>
      ) : (
        <View style={styles.rowNode}>{value}</View>
      )}
    </View>
  );
}

/** A/B/C 三相数值横向三列，三色区分，跨行按列对齐 */
const PHASE_COLORS = ["#ffd54a", "#43d98b", "#ff6b6b"];
const LIGHT_PHASE_COLORS = ["#b58900", "#1a9c3f", "#d32020"];

function PhaseRow({
  values,
  unit = "",
}: {
  values?: (number | null)[];
  unit?: string;
}) {
  const { theme } = useTheme();
  const phaseColors = theme === "dark" ? PHASE_COLORS : LIGHT_PHASE_COLORS;
  return (
    <View style={styles.phaseRow}>
      {Array.from({ length: 3 }, (_, index) => (
        <Text
          key={index}
          style={[styles.phaseValue, { color: phaseColors[index] }]}
          numberOfLines={1}
        >
          {formatMetric(values?.[index], unit)}
        </Text>
      ))}
    </View>
  );
}

function Balls({ values }: { values?: boolean[] }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  if (!values?.length) {
    return (
      <Text style={[styles.rowValue, { color: isDark ? "#edf4ff" : "#1c2b45" }]}>
        --
      </Text>
    );
  }
  return (
    <View style={styles.ballsRow}>
      {values.map((enabled, index) => (
        <View
          key={index}
          style={[styles.ball, enabled ? styles.ballOn : styles.ballOff]}
        >
          <Text style={styles.ballText}>{index + 1}</Text>
        </View>
      ))}
    </View>
  );
}

export default function DataBoardDeviceDetail() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const params = useLocalSearchParams<{ device?: string; areaName?: string }>();

  const rawDevice = useMemo<BoardTerminalItem | null>(() => {
    if (typeof params.device !== "string") return null;
    try {
      return JSON.parse(params.device) as BoardTerminalItem;
    } catch {
      return null;
    }
  }, [params.device]);

  const devicePayloads = useWebSocketStore(
    (state) => state.electricDeviceDataByKey,
  );
  const payload = rawDevice
    ? pickTerminalPush(devicePayloads, rawDevice)
    : undefined;

  // 接口数据叠加推送数据，推送返回后实时信息自动补齐
  const terminal = useMemo(() => {
    if (!rawDevice) return null;
    return payload ? { ...rawDevice, ...toTerminalPatch(payload) } : rawDevice;
  }, [rawDevice, payload]);

  const rawData = useMemo<Record<string, any>>(
    () => (payload?.data ?? {}) as Record<string, any>,
    [payload],
  );

  const status = terminal ? getDeviceStatus(terminal) : "offline";
  const statusMeta = (isDark ? STATUS_META : LIGHT_STATUS_META)[status];
  const onlineTone = isDark ? "#43d98b" : "#1a9c3f";
  const idleTone = isDark ? "#98a4bd" : "#6b7a90";
  const onTone = isDark ? "#fad500" : "#b58900";
  const faultTone = isDark ? "#ff6b6b" : "#d32020";
  const cardStyle = {
    borderColor: isDark ? "rgba(70,106,255,0.28)" : "rgba(70,106,255,0.2)",
    backgroundColor: isDark
      ? "rgba(14,28,62,0.68)"
      : "rgba(255,255,255,0.94)",
  };
  const cardTitleColor = isDark ? "#eaf2ff" : "#1c2b45";
  const { showLoading, hideLoading } = useLoadingStore();
  const [shutdownVisible, setShutdownVisible] = useState(false);

  /** 发送检测数据命令，页面数据等推送返回后自动更新 */
  const handleDetect = async () => {
    if (!terminal) return;
    try {
      showLoading();
      const res = await detectBoardTerminal({ ids: [terminal.id] });
      if (res?.code === 200) {
        showMessageModal({ type: "success", message: "检测命令已发送" });
      } else {
        showMessageModal({
          type: "error",
          message: res?.message || "检测命令发送失败",
        });
      }
    } catch {
      showMessageModal({
        type: "error",
        message: "网络异常，检测命令发送失败",
      });
    } finally {
      hideLoading();
    }
  };

  /** 发送紧急关停命令，页面数据等推送返回后自动更新 */
  const handleEmergencyShutdown = async () => {
    setShutdownVisible(false);
    if (!terminal) return;
    try {
      showLoading();
      const res = await emergencyShutdownBoardTerminal({
        ids: [terminal.id],
      });
      if (res?.code === 200) {
        showMessageModal({ type: "success", message: "紧急关停命令已发送" });
      } else {
        showMessageModal({
          type: "error",
          message: res?.message || "紧急关停命令发送失败",
        });
      }
    } catch {
      showMessageModal({
        type: "error",
        message: "网络异常，紧急关停命令发送失败",
      });
    } finally {
      hideLoading();
    }
  };

  return (
    <LinearGradient
      style={[styles.gradient]}
      colors={isDark ? DARK_BG : LIGHT_BG}
      start={[0, 1]}
      end={[1, 0]}
    >
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={isDark ? "light-content" : "dark-content"}
      />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={8}
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={isDark ? "#dbe9ff" : "#1c2b45"}
          />
          <Text
            style={[
              styles.backText,
              { color: isDark ? "#dbe9ff" : "#1c2b45" },
            ]}
          >
            返回
          </Text>
        </TouchableOpacity>
        <Text
          style={[
            styles.title,
            { color: isDark ? "#eaf2ff" : "#1c2b45" },
          ]}
          numberOfLines={1}
        >
          {terminal?.name || params.areaName || "设备详情"}
        </Text>
        {terminal ? (
          <View style={[styles.statusPill, { borderColor: statusMeta.color }]}>
            <Text style={[styles.statusText, { color: statusMeta.color }]}>
              {statusMeta.label}
            </Text>
          </View>
        ) : (
          <View style={styles.statusPill} />
        )}
      </View>

      {!terminal ? (
        <Text
          style={[
            styles.empty,
            { color: isDark ? "#7f92b5" : "#6b7a90" },
          ]}
        >
          设备信息不存在
        </Text>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.container,
            { paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View style={[styles.card, cardStyle]}>
            <Text style={[styles.cardTitle, { color: cardTitleColor }]}>
              基础信息
            </Text>
            {/* <InfoRow label="设备名称" value={terminal.name || "--"} /> */}
            <InfoRow label="设备编号" value={terminal.sn || "--"} />
            <InfoRow
              label="在线状态"
              value={terminal.online ? "在线" : "离线"}
              tone={terminal.online ? onlineTone : idleTone}
            />
            <InfoRow
              label="控制状态"
              value={terminal.open ? "开启" : "关闭"}
              tone={terminal.open ? onTone : idleTone}
            />
            <InfoRow
              label="运行状态"
              value={terminal.runDescription || "--"}
              tone={terminal.warn ? faultTone : onlineTone}
            />
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.detectButton}
              onPress={handleDetect}
              activeOpacity={0.85}
            >
              <Ionicons name="pulse-outline" size={16} color="#ffffff" />
              <Text style={styles.detectText}>检测状态</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shutdownButton}
              onPress={() => setShutdownVisible(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="power" size={16} color="#ffffff" />
              <Text style={styles.shutdownText}>紧急关停</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, cardStyle]}>
            <View style={styles.cardHeadRow}>
              <Text style={[styles.cardTitle, { color: cardTitleColor }]}>
                实时信息
              </Text>
              <Text
                style={[
                  styles.reportTime,
                  { color: isDark ? "#7f92b5" : "#6b7a90" },
                ]}
              >
                {joinText(rawData.timeStamp ?? rawData.reportTime)}
              </Text>
            </View>
            <InfoRow
              label="三相电压"
              value={<PhaseRow values={terminal.phase3Voltage} unit="V" />}
            />
            <InfoRow
              label="三相电流"
              value={<PhaseRow values={terminal.phase3Electricity} unit="A" />}
            />
            <InfoRow
              label="有功功率"
              value={<PhaseRow values={terminal.phase3Power} unit="W" />}
            />
            <InfoRow
              label="无功功率"
              value={
                <PhaseRow values={terminal.phase3ReactivePower} unit="Var" />
              }
            />
            <InfoRow
              label="功率因数"
              value={<PhaseRow values={terminal.phase3PowerFactor} />}
            />
            <InfoRow
              label="设备温度"
              value={formatMetric(rawData.temperature, "°C")}
            />
            <InfoRow
              label="电网频率"
              value={formatMetric(rawData.Frequency ?? rawData.frequency, "Hz")}
            />
            <InfoRow
              label="累计用电量"
              value={formatMetric(rawData.total, "kW·h")}
            />
            <InfoRow
              label="输出控制"
              value={<Balls values={terminal.loops} />}
            />
            <InfoRow
              label="输入开关量"
              value={<Balls values={rawData.ios as boolean[] | undefined} />}
            />
            <InfoRow
              label="当前动作方式"
              value={joinText(rawData.controlModeName, rawData.controlTime)}
            />
            <InfoRow
              label="上报类型"
              value={joinText(rawData.reportTypeName, rawData.reportTime)}
            />
          </View>
        </ScrollView>
      )}

      <RemoveTipModal
        visible={shutdownVisible}
        title="紧急关停"
        message={`确定要对${
          terminal?.name || terminal?.sn || "该设备"
        }发送紧急关停命令吗？`}
        onCancel={() => setShutdownVisible(false)}
        onConfirm={handleEmergencyShutdown}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  backButton: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  backText: {
    color: "#dbe9ff",
    fontSize: 13,
    lineHeight: 20,
  },
  title: {
    flex: 1,
    marginHorizontal: 10,
    color: "#eaf2ff",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  statusPill: {
    flexShrink: 0,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(99,179,255,0.35)",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  container: {
    paddingHorizontal: 14,
  },
  card: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(70,106,255,0.28)",
    backgroundColor: "rgba(14,28,62,0.68)",
  },
  cardHeadRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    marginBottom: 8,
    color: "#eaf2ff",
    fontSize: 14,
    fontWeight: "700",
  },
  reportTime: {
    marginBottom: 8,
    color: "#7f92b5",
    fontSize: 11,
  },
  row: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "rgba(70,106,255,0.16)",
  },
  rowLabel: {
    width: 74,
    flexShrink: 0,
    marginRight: 6,
    color: "#adadad",
    fontSize: 11,
  },
  rowValue: {
    flex: 1,
    color: "#edf4ff",
    fontSize: 12,
    textAlign: "right",
  },
  rowNode: {
    flex: 1,
    alignItems: "flex-end",
  },
  phaseRow: {
    alignSelf: "stretch",
    flexDirection: "row",
    gap: 6,
  },
  phaseValue: {
    flex: 1,
    fontSize: 12,
    textAlign: "right",
  },
  ballsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },
  ball: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  ballOn: {
    backgroundColor: "#0a4bff",
  },
  ballOff: {
    backgroundColor: "#8f939c",
  },
  ballText: {
    color: "#ffffff",
    fontSize: 9,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  detectButton: {
    flex: 1,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 19,
    backgroundColor: "rgba(70,106,255,0.9)",
  },
  detectText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  shutdownButton: {
    flex: 1,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 19,
    backgroundColor: "rgba(217,54,62,0.9)",
  },
  shutdownText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  empty: {
    marginTop: 40,
    color: "#7f92b5",
    fontSize: 13,
    textAlign: "center",
  },
});
