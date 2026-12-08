import { useTheme } from "@/components/ui/theme/ThemeProvider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import type { ComponentProps } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface DetailStat {
  label: string;
  value: string;
  unit?: string;
}

export interface DetailCardProps {
  title: string;
  stats: DetailStat[];
  onClick?: () => void;
}

export type DeviceTone = "green" | "red" | "gray" | "yellow";
export type DeviceStatus = "on" | "fault" | "online" | "offline";

export interface DeviceCell {
  value: string;
  unit?: string;
}

export interface DeviceField {
  label: string;
  cells: DeviceCell[];
  /** 单值文字颜色 */
  tone?: DeviceTone;
  /** 控制状态行：渲染多个回路指示灯 */
  control?: boolean;
  /** 各输出回路的开关状态（true 表示开启） */
  switches?: boolean[];
}

export interface DeviceCardProps {
  /** 设备状态：决定标题条与左侧边框颜色 */
  status: DeviceStatus;
  title: string;
  fields: DeviceField[];
}

type IconName = ComponentProps<typeof Ionicons>["name"];

export const STATUS_META: Record<
  DeviceStatus,
  { accent: string; head: [string, string]; icon: IconName; label: string }
> = {
  on: {
    accent: "#fad500",
    head: ["rgba(250,213,0,0.75)", "rgba(194,165,0,0.05)"],
    icon: "flash",
    label: "开启",
  },
  fault: {
    accent: "#fa0000",
    head: ["rgba(250,0,0,0.7)", "rgba(194,0,0,0.05)"],
    icon: "warning",
    label: "故障",
  },
  online: {
    accent: "#68ff17",
    head: ["rgba(104,255,23,0.5)", "rgba(0,194,29,0.03)"],
    icon: "wifi",
    label: "在线",
  },
  offline: {
    accent: "#b7b7b7",
    head: ["rgba(183,183,183,0.45)", "rgba(82,82,82,0.08)"],
    icon: "cloud-offline",
    label: "离线",
  },
};

/** 浅色主题下更深的强调色，保证文字可读 */
const LIGHT_ACCENTS: Record<DeviceStatus, string> = {
  on: "#b58900",
  fault: "#d32020",
  online: "#1a9c3f",
  offline: "#6b7a90",
};

/** 三相值（三列）依次为黄、绿、红 */
const PHASE_COLORS = ["#ffd54a", "#43d98b", "#ff6b6b"];
const LIGHT_PHASE_COLORS = ["#b58900", "#1a9c3f", "#d32020"];

const TONE_COLORS: Record<DeviceTone, string> = {
  green: "#43d98b",
  red: "#ff6b6b",
  gray: "#98a4bd",
  yellow: "#ffd54a",
};
const LIGHT_TONE_COLORS: Record<DeviceTone, string> = {
  green: "#1a9c3f",
  red: "#d32020",
  gray: "#6b7a90",
  yellow: "#b58900",
};

/** 右侧指标行按行依次为绿、灰、红，左侧统一蓝色 */
const RIGHT_ROW_BACKGROUNDS = [
  "rgba(104,255,23,0.4)",
  "rgba(183,183,183,0.45)",
  "rgba(250,0,0,0.6)",
];

const DEFAULT_SWITCHES = [false, true, false, true, false, false, true, false];

/** 项目卡片：紧凑展示区域名称与 6 项指标 */
export default function DetailCard({ title, stats, onClick }: DetailCardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onClick}
      style={[
        styles.card,
        {
          borderColor: isDark
            ? "rgba(70,106,255,0.28)"
            : "rgba(70,106,255,0.2)",
          backgroundColor: isDark
            ? "rgba(14,28,62,0.62)"
            : "rgba(255,255,255,0.92)",
        },
      ]}
    >
      <LinearGradient
        colors={
          isDark
            ? ["rgba(70,106,255,0.55)", "rgba(42,64,153,0.06)"]
            : ["rgba(70,106,255,0.16)", "rgba(70,106,255,0.03)"]
        }
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.cardHead}
      >
        <Text
          style={[styles.cardTitle, { color: isDark ? "#eaf2ff" : "#1c2b45" }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={isDark ? "#8fb3ff" : "#3f6ee0"}
        />
      </LinearGradient>
      <View style={styles.statGrid}>
        {stats.map((stat, index) => {
          const isRight = index % 2 === 1;
          return (
            <View style={styles.statCell} key={stat.label}>
              <View
                style={[
                  styles.statRow,
                  {
                    backgroundColor: isRight
                      ? RIGHT_ROW_BACKGROUNDS[
                          Math.floor(index / 2) % RIGHT_ROW_BACKGROUNDS.length
                        ]
                      : isDark
                        ? "rgba(70,106,255,0.18)"
                        : "rgba(70,106,255,0.12)",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statLabel,
                    { color: isDark ? "#fff" : "#1c2b45" },
                  ]}
                  numberOfLines={1}
                >
                  {stat.label}
                </Text>
                <View style={styles.statValueWrap}>
                  <Text
                    style={[
                      styles.statValue,
                      { color: isDark ? "#ffffff" : "#1c2b45" },
                    ]}
                    numberOfLines={1}
                  >
                    {stat.value}
                  </Text>
                  {stat.unit ? (
                    <Text
                      style={[
                        styles.statUnit,
                        { color: isDark ? "#a9c8ff" : "#5b6b82" },
                      ]}
                    >
                      {stat.unit}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </TouchableOpacity>
  );
}

/** 设备卡片：标题条按状态着色，主体展示设备运行数据 */
export function DeviceCard({ status, title, fields }: DeviceCardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const meta = STATUS_META[status];
  const accent = isDark ? meta.accent : LIGHT_ACCENTS[status];
  const phaseColors = isDark ? PHASE_COLORS : LIGHT_PHASE_COLORS;
  const toneColors = isDark ? TONE_COLORS : LIGHT_TONE_COLORS;

  return (
    <View
      style={[
        styles.deviceCard,
        {
          borderLeftColor: accent,
          backgroundColor: isDark
            ? "rgba(10,20,46,0.78)"
            : "rgba(255,255,255,0.94)",
        },
      ]}
    >
      <LinearGradient
        colors={meta.head}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.deviceHead}
      >
        <Ionicons
          name={meta.icon}
          size={15}
          color={isDark ? "#ffffff" : accent}
        />
        <Text
          style={[
            styles.deviceTitle,
            { color: isDark ? "#f1f6ff" : "#1c2b45" },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text style={[styles.deviceStatusText, { color: accent }]}>
          {meta.label}
        </Text>
      </LinearGradient>
      <View style={styles.deviceBody}>
        {fields.map(({ label, cells, tone, control, switches }) => (
          <View
            style={[
              styles.deviceRow,
              {
                backgroundColor: isDark
                  ? "rgba(70,106,255,0.16)"
                  : "rgba(70,106,255,0.1)",
              },
            ]}
            key={label}
          >
            <Text
              style={[
                styles.deviceLabel,
                { color: isDark ? "#adadad" : "#6b7a90" },
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
            {control ? (
              <View style={styles.switchRow}>
                {(switches?.length ? switches : DEFAULT_SWITCHES).map(
                  (enabled, index) => (
                    <View
                      key={index}
                      style={[
                        styles.switchDot,
                        enabled ? styles.switchOn : styles.switchOff,
                      ]}
                    >
                      <Text style={styles.switchText}>{index + 1}</Text>
                    </View>
                  ),
                )}
              </View>
            ) : (
              <View style={styles.cellsRow}>
                {cells.map((cell, index) => (
                  <Text
                    key={index}
                    numberOfLines={1}
                    style={[
                      styles.cell,
                      {
                        color: tone
                          ? toneColors[tone]
                          : cells.length === 3
                            ? phaseColors[index]
                            : isDark
                              ? "#edf4ff"
                              : "#1c2b45",
                      },
                    ]}
                  >
                    {cell.value}
                    {cell.unit ? cell.unit : ""}
                  </Text>
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface DeviceSummaryCardProps {
  status: DeviceStatus;
  name: string;
  sn: string;
  loops?: boolean[];
  runDescription: string;
  onPress: () => void;
}

/** 设备列表卡片：只展示编号、控制状态与运行状态，点击进入详情 */
export function DeviceSummaryCard({
  status,
  name,
  sn,
  loops,
  runDescription,
  onPress,
}: DeviceSummaryCardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const meta = STATUS_META[status];
  const accent = isDark ? meta.accent : LIGHT_ACCENTS[status];

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.summaryCard,
        {
          borderLeftColor: accent,
          backgroundColor: isDark
            ? "rgba(10,20,46,0.78)"
            : "rgba(255,255,255,0.94)",
        },
      ]}
    >
      <LinearGradient
        colors={meta.head}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.summaryHead}
      >
        <Ionicons
          name={meta.icon}
          size={14}
          color={isDark ? "#ffffff" : accent}
        />
        <Text
          style={[
            styles.summaryTitle,
            { color: isDark ? "#f1f6ff" : "#1c2b45" },
          ]}
          numberOfLines={1}
        >
          {name || sn || "--"}
        </Text>
        <Text style={[styles.deviceStatusText, { color: accent }]}>
          {meta.label}
        </Text>
      </LinearGradient>
      <View style={styles.summaryBody}>
        <View style={styles.summaryRow}>
          <Text
            style={[
              styles.summaryLabel,
              { color: isDark ? "#adadad" : "#6b7a90" },
            ]}
          >
            编号
          </Text>
          <Text
            style={[
              styles.summaryValue,
              { color: isDark ? "#edf4ff" : "#1c2b45" },
            ]}
            numberOfLines={1}
          >
            {sn || "--"}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text
            style={[
              styles.summaryLabel,
              { color: isDark ? "#adadad" : "#6b7a90" },
            ]}
          >
            控制状态
          </Text>
          <View style={styles.switchRow}>
            {(loops?.length ? loops : DEFAULT_SWITCHES).map(
              (enabled, index) => (
                <View
                  key={index}
                  style={[
                    styles.switchDot,
                    enabled ? styles.switchOn : styles.switchOff,
                  ]}
                >
                  <Text style={styles.switchText}>{index + 1}</Text>
                </View>
              ),
            )}
          </View>
        </View>
        <View style={styles.summaryRow}>
          <Text
            style={[
              styles.summaryLabel,
              { color: isDark ? "#adadad" : "#6b7a90" },
            ]}
          >
            运行状态
          </Text>
          <Text
            style={[
              styles.summaryRunText,
              { color: isDark ? "#edf4ff" : "#1c2b45" },
              status === "fault"
                ? {
                    color: isDark ? "#ff6b6b" : "#d32020",
                  }
                : null,
            ]}
            numberOfLines={1}
          >
            {runDescription || "--"}
          </Text>
        </View>
      </View>
      <View style={styles.summaryFooter}>
        <View
          style={[
            styles.detailButton,
            {
              borderColor: isDark
                ? "rgba(99,179,255,0.35)"
                : "rgba(70,106,255,0.35)",
              backgroundColor: isDark
                ? "rgba(70,106,255,0.22)"
                : "rgba(70,106,255,0.12)",
            },
          ]}
        >
          <Text
            style={[
              styles.detailButtonText,
              { color: isDark ? "#8fb3ff" : "#3f6ee0" },
            ]}
          >
            设备详情
          </Text>
          <Ionicons
            name="chevron-forward"
            size={13}
            color={isDark ? "#8fb3ff" : "#3f6ee0"}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardHead: {
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  cardTitle: {
    flex: 1,
    marginRight: 6,
    fontSize: 15,
    fontWeight: "700",
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 4,
  },
  statCell: {
    width: "50%",
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  statRow: {
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 15,
    paddingHorizontal: 10,
  },
  statLabel: {
    flexShrink: 0,
    marginRight: 6,
    fontSize: 11,
  },
  statValueWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-end",
  },
  statValue: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "600",
  },
  statUnit: {
    marginLeft: 2,
    marginBottom: 1,
    fontSize: 9,
  },
  deviceCard: {
    borderRadius: 12,
    borderLeftWidth: 3,
    overflow: "hidden",
  },
  deviceHead: {
    height: 33,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
  },
  deviceTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
  },
  deviceStatusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  deviceBody: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  deviceRow: {
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 17,
    paddingHorizontal: 10,
  },
  deviceLabel: {
    width: 66,
    flexShrink: 0,
    marginRight: 6,
    fontSize: 11,
  },
  switchRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },
  switchDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  switchOn: {
    backgroundColor: "#0a4bff",
  },
  switchOff: {
    backgroundColor: "#8f939c",
  },
  switchText: {
    color: "#ffffff",
    fontSize: 9,
  },
  cellsRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cell: {
    flex: 1,
    textAlign: "right",
    fontSize: 11.5,
  },
  summaryCard: {
    borderRadius: 12,
    borderLeftWidth: 3,
    overflow: "hidden",
  },
  summaryHead: {
    height: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
  },
  summaryTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
  },
  summaryBody: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 6,
  },
  summaryRow: {
    height: 28,
    flexDirection: "row",
    alignItems: "center",
  },
  summaryLabel: {
    width: 60,
    flexShrink: 0,
    marginRight: 6,
    fontSize: 11,
  },
  summaryValue: {
    flex: 1,
    fontSize: 12,
    textAlign: "right",
  },
  summaryRunText: {
    flex: 1,
    fontSize: 12,
    textAlign: "right",
  },
  summaryFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  detailButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  detailButtonText: {
    fontSize: 11,
  },
});
