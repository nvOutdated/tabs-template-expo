import { DATA_TYPE_NAMES } from "@/api/electricDevices/electricLogs";
import {
  formatMetric,
  formatPhaseText,
  joinText,
} from "@/components/dataBoard/utils";
import Ionicons from "@expo/vector-icons/Ionicons";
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

function Balls({ values }: { values?: boolean[] }) {
  if (!Array.isArray(values) || values.length === 0) {
    return <Text style={styles.ballsEmpty}>--</Text>;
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
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <View style={styles.gridItem}>
      <Text style={styles.gridLabel}>{label}</Text>
      <Text
        style={[styles.gridValue, tone ? { color: tone } : null]}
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
          style={[styles.card, selectable ? styles.cardFlex : null]}
          className="bg-background-50"
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setExpanded((value) => !value)}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.deviceName} numberOfLines={1}>
                {item.name || item.sn || "--"}
              </Text>
              <View
                style={[
                  styles.tag,
                  item.isAlarm ? styles.tagAlarm : styles.tagNormal,
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    item.isAlarm ? styles.tagTextAlarm : styles.tagTextNormal,
                  ]}
                >
                  {item.isAlarm ? "告警" : "正常"}
                </Text>
              </View>
              <Ionicons
                name={expanded ? "chevron-up" : "chevron-down"}
                size={16}
                color="#909399"
              />
            </View>
          </TouchableOpacity>

          <View style={styles.grid}>
            <GridItem label="设备编号" value={item.sn || "--"} />
            <GridItem
              label="运行描述"
              value={item.alarmDesc || "--"}
              tone={item.isAlarm ? "#f56c6c" : "#52c41a"}
            />
            <GridItem label="运行模式" value={item.modeName || "--"} />
            <GridItem
              label="数据类型"
              value={
                item.dataType != null
                  ? (DATA_TYPE_NAMES[item.dataType] ?? "--")
                  : "--"
              }
            />
          </View>

          <View style={styles.ioRow}>
            <Text style={styles.ioLabel}>输入开关量</Text>
            <Balls values={item.ios} />
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>设备时间</Text>
            <Text style={styles.summaryValue} numberOfLines={1}>
              {item.deviceTime || "--"}
            </Text>
          </View>

          {expanded && (
            <>
              <View style={[styles.grid, styles.expandedGrid]}>
                <GridItem
                  label="三相电压"
                  value={formatPhaseText(item.voltage, "V")}
                />
                <GridItem
                  label="三相电流"
                  value={formatPhaseText(item.electricity, "A")}
                />
                <GridItem
                  label="有功功率"
                  value={formatPhaseText(item.power, "W")}
                />
                <GridItem
                  label="功率因数"
                  value={formatPhaseText(item.powerFactor)}
                />
                <GridItem
                  label="设备温度"
                  value={formatMetric(item.temperature, "℃")}
                />
                <GridItem
                  label="信号强度"
                  value={formatMetric(item.networkSignal)}
                />
                <GridItem
                  label="总用电量"
                  value={formatMetric(item.total, "kW·h")}
                />
                <GridItem
                  label="电网频率"
                  value={formatMetric(item.frequency, "Hz")}
                />
              </View>

              <View style={styles.ioRow}>
                <Text style={styles.ioLabel}>输出控制</Text>
                <Balls values={item.loops} />
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  上报类型：{joinText(item.reportTypeName, item.reportTime)}
                </Text>
                <Text style={styles.footerText}>
                  动作方式：{joinText(item.controlModeName, item.controlTime)}
                </Text>
                <Text style={styles.footerText}>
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
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  deviceName: {
    flex: 1,
    marginRight: 8,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    color: "#303133",
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 6,
  },
  tagAlarm: {
    backgroundColor: "#fef0f0",
  },
  tagNormal: {
    backgroundColor: "#f0f9eb",
  },
  tagText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
  },
  tagTextAlarm: {
    color: "#f56c6c",
  },
  tagTextNormal: {
    color: "#52c41a",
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
    color: "#909399",
  },
  summaryValue: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: "#303133",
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
    borderTopColor: "#ebeef5",
  },
  gridItem: {
    width: "50%",
    paddingVertical: 4,
    paddingRight: 6,
  },
  gridLabel: {
    fontSize: 11,
    lineHeight: 15,
    color: "#909399",
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 13,
    lineHeight: 18,
    color: "#303133",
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
    color: "#909399",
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
    color: "#303133",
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
    borderTopColor: "#ebeef5",
    gap: 3,
  },
  footerText: {
    fontSize: 11,
    lineHeight: 16,
    color: "#606266",
  },
});

export default ElectricRunCard;
