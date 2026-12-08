import { DATA_TYPE_NAMES } from "@/api/electricDevices/electricLogs";
import { STATUS_META } from "@/components/dataBoard/DetailCard";
import {
  formatMetric,
  formatPhaseText,
  joinText,
} from "@/components/dataBoard/utils";
import { useTheme } from "@/components/ui/theme/ThemeProvider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import React, { memo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

/** 日志与实时报警共用的卡片数据模型 */
export interface RunDataCardItem {
  id: number | string;
  name?: string;
  sn?: string;
  isAlarm?: boolean;
  alarmDesc?: string;
  voltage?: (number | null)[];
  electricity?: (number | null)[];
  power?: (number | null)[];
  powerFactor?: (number | null)[];
  temperature?: number;
  networkSignal?: number;
  total?: number;
  frequency?: number;
  modeName?: string;
  dataType?: number;
  ios?: boolean[];
  loops?: boolean[];
  reportTypeName?: string;
  reportTime?: string;
  controlModeName?: string;
  controlTime?: string;
  deviceTime?: string;
  createdAt?: string;
}

interface ElectricRunCardProps {
  item: RunDataCardItem;
  /** 是否展示选择框（实时报警页使用） */
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: number | string) => void;
}

function Balls({ values, color }: { values?: boolean[]; color: string }) {
  if (!Array.isArray(values) || values.length === 0) {
    return <Text style={[styles.ballsEmpty, { color }]}>--</Text>;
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

function GridItem({
  label,
  value,
  tone,
  color,
  labelColor,
}: {
  label: string;
  value: string;
  tone?: string;
  color: string;
  labelColor: string;
}) {
  return (
    <View style={styles.gridItem}>
      <Text style={[styles.gridLabel, { color: labelColor }]}>{label}</Text>
      <Text
        style={[styles.gridValue, { color: tone ?? color }]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

const ElectricRunCard: React.FC<ElectricRunCardProps> = memo(
  ({ item, selectable = false, selected = false, onToggleSelect }) => {
    const [expanded, setExpanded] = useState(false);
    const { theme } = useTheme();
    const isDark = theme === "dark";
    const meta = STATUS_META[item.isAlarm ? "fault" : "online"];
    /** 浅色主题下用更深的强调色，保证在浅色卡片上可读 */
    const statusColor = isDark
      ? meta.accent
      : item.isAlarm
        ? "#d32020"
        : "#1a9c3f";

    const valueColor = isDark ? "#edf4ff" : "#303133";
    const labelColor = isDark ? "#9fb0cf" : "#909399";
    const footerColor = isDark ? "#a9b7d0" : "#606266";
    const dividerColor = isDark ? "rgba(255,255,255,0.12)" : "#ebeef5";

    return (
      <View style={styles.row}>
        {selectable && (
          <TouchableOpacity
            style={styles.checkbox}
            onPress={() => onToggleSelect?.(item.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={selected ? "checkbox" : "square-outline"}
              size={22}
              color={selected ? "#409eff" : "#909399"}
            />
          </TouchableOpacity>
        )}

        <View
          style={[
            styles.card,
            selectable ? styles.cardFlex : null,
            { borderLeftColor: isDark ? meta.accent : statusColor },
          ]}
          className="bg-background-50"
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setExpanded((value) => !value)}
          >
            <LinearGradient
              colors={meta.head}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.cardHeader}
            >
              <Ionicons
                name={meta.icon}
                size={14}
                color={isDark ? "#ffffff" : statusColor}
              />
              <Text
                style={[
                  styles.deviceName,
                  { color: isDark ? "#f1f6ff" : "#303133" },
                ]}
                numberOfLines={1}
              >
                {item.name || item.sn || "--"}
              </Text>
              <Text style={[styles.statusText, { color: statusColor }]}>
                {meta.label}
              </Text>
              <Ionicons
                name={expanded ? "chevron-up" : "chevron-down"}
                size={16}
                color={isDark ? "#cfe0ff" : "#909399"}
              />
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.grid}>
            <GridItem
              label="设备编号"
              value={item.sn || "--"}
              color={valueColor}
              labelColor={labelColor}
            />
            <GridItem
              label="运行描述"
              value={item.alarmDesc || "--"}
              tone={item.isAlarm ? "#f56c6c" : "#52c41a"}
              color={valueColor}
              labelColor={labelColor}
            />
            <GridItem
              label="运行模式"
              value={item.modeName || "--"}
              color={valueColor}
              labelColor={labelColor}
            />
            <GridItem
              label="数据类型"
              value={
                item.dataType != null
                  ? (DATA_TYPE_NAMES[item.dataType] ?? "--")
                  : "--"
              }
              color={valueColor}
              labelColor={labelColor}
            />
          </View>

          <View style={styles.ioRow}>
            <Text style={[styles.ioLabel, { color: labelColor }]}>
              输入开关量
            </Text>
            <Balls values={item.ios} color={valueColor} />
          </View>

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: labelColor }]}>
              设备时间
            </Text>
            <Text
              style={[styles.summaryValue, { color: valueColor }]}
              numberOfLines={1}
            >
              {item.deviceTime || "--"}
            </Text>
          </View>

          {expanded && (
            <>
              <View
                style={[
                  styles.grid,
                  styles.expandedGrid,
                  { borderTopColor: dividerColor },
                ]}
              >
                <GridItem
                  label="三相电压"
                  value={formatPhaseText(item.voltage, "V")}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="三相电流"
                  value={formatPhaseText(item.electricity, "A")}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="有功功率"
                  value={formatPhaseText(item.power, "W")}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="功率因数"
                  value={formatPhaseText(item.powerFactor)}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="设备温度"
                  value={formatMetric(item.temperature, "℃")}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="信号强度"
                  value={formatMetric(item.networkSignal)}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="总用电量"
                  value={formatMetric(item.total, "kW·h")}
                  color={valueColor}
                  labelColor={labelColor}
                />
                <GridItem
                  label="电网频率"
                  value={formatMetric(item.frequency, "Hz")}
                  color={valueColor}
                  labelColor={labelColor}
                />
              </View>

              <View style={styles.ioRow}>
                <Text style={[styles.ioLabel, { color: labelColor }]}>
                  输出控制
                </Text>
                <Balls values={item.loops} color={valueColor} />
              </View>

              <View
                style={[styles.footer, { borderTopColor: dividerColor }]}
              >
                <Text style={[styles.footerText, { color: footerColor }]}>
                  上报类型：{joinText(item.reportTypeName, item.reportTime)}
                </Text>
                <Text style={[styles.footerText, { color: footerColor }]}>
                  动作方式：{joinText(item.controlModeName, item.controlTime)}
                </Text>
                <Text style={[styles.footerText, { color: footerColor }]}>
                  入库时间：{item.createdAt || "--"}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>
    );
  },
);

ElectricRunCard.displayName = "ElectricRunCard";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  checkbox: {
    paddingTop: 14,
    paddingRight: 6,
  },
  cardFlex: {
    flex: 1,
  },
  card: {
    marginBottom: 8,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    height: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 6,
    paddingHorizontal: 8,
  },
  deviceName: {
    flex: 1,
    marginRight: 4,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
  },
  statusText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700",
  },
  summaryRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
  },
  summaryLabel: {
    width: 76,
    fontSize: 11,
    lineHeight: 16,
  },
  summaryValue: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 6,
  },
  expandedGrid: {
    marginTop: 4,
    marginBottom: 4,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  gridItem: {
    width: "50%",
    paddingVertical: 4,
    paddingRight: 6,
  },
  gridLabel: {
    fontSize: 11,
    lineHeight: 15,
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 13,
    lineHeight: 18,
  },
  ioRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  ioLabel: {
    width: 76,
    fontSize: 11,
    lineHeight: 16,
  },
  ballsRow: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  ballsEmpty: {
    fontSize: 13,
    lineHeight: 18,
  },
  ball: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  ballOn: {
    backgroundColor: "#409eff",
  },
  ballOff: {
    backgroundColor: "#9e9e9e",
  },
  ballText: {
    color: "#ffffff",
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "bold",
  },
  footer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  footerText: {
    fontSize: 11,
    lineHeight: 16,
  },
});

export default ElectricRunCard;
