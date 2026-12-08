import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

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

export type DeviceTone = 'green' | 'red' | 'gray' | 'yellow';
export type DeviceStatus = 'on' | 'fault' | 'online' | 'offline';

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

type IconName = ComponentProps<typeof Ionicons>['name'];

const STATUS_META: Record<
  DeviceStatus,
  { accent: string; head: [string, string]; icon: IconName; label: string }
> = {
  on: {
    accent: '#fad500',
    head: ['rgba(250,213,0,0.75)', 'rgba(194,165,0,0.05)'],
    icon: 'flash',
    label: '开启',
  },
  fault: {
    accent: '#fa0000',
    head: ['rgba(250,0,0,0.7)', 'rgba(194,0,0,0.05)'],
    icon: 'warning',
    label: '故障',
  },
  online: {
    accent: '#68ff17',
    head: ['rgba(104,255,23,0.5)', 'rgba(0,194,29,0.03)'],
    icon: 'wifi',
    label: '在线',
  },
  offline: {
    accent: '#b7b7b7',
    head: ['rgba(183,183,183,0.45)', 'rgba(82,82,82,0.08)'],
    icon: 'cloud-offline',
    label: '离线',
  },
};

/** 三相值（三列）依次为黄、绿、红 */
const PHASE_COLORS = ['#ffd54a', '#43d98b', '#ff6b6b'];

const TONE_COLORS: Record<DeviceTone, string> = {
  green: '#43d98b',
  red: '#ff6b6b',
  gray: '#98a4bd',
  yellow: '#ffd54a',
};

/** 右侧指标行按行依次为绿、灰、红，左侧统一蓝色 */
const RIGHT_ROW_BACKGROUNDS = [
  'rgba(88,255,113,0.16)',
  'rgba(194,194,194,0.14)',
  'rgba(255,70,70,0.16)',
];

const DEFAULT_SWITCHES = [false, true, false, true, false, false, true, false];

/** 项目卡片：紧凑展示区域名称与 6 项指标 */
export default function DetailCard({
  title,
  stats,
  onClick,
}: DetailCardProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onClick}
      style={styles.card}
    >
      <LinearGradient
        colors={['rgba(70,106,255,0.55)', 'rgba(42,64,153,0.06)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.cardHead}
      >
        <Text style={styles.cardTitle} numberOfLines={1}>
          {title}
        </Text>
        <Ionicons name="chevron-forward" size={16} color="#8fb3ff" />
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
                      : 'rgba(70,106,255,0.18)',
                  },
                ]}
              >
                <Text style={styles.statLabel} numberOfLines={1}>
                  {stat.label}
                </Text>
                <View style={styles.statValueWrap}>
                  <Text style={styles.statValue} numberOfLines={1}>
                    {stat.value}
                  </Text>
                  {stat.unit ? (
                    <Text style={styles.statUnit}>{stat.unit}</Text>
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
  const meta = STATUS_META[status];
  return (
    <View style={[styles.deviceCard, { borderLeftColor: meta.accent }]}>
      <LinearGradient
        colors={meta.head}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.deviceHead}
      >
        <Ionicons name={meta.icon} size={15} color="#ffffff" />
        <Text style={styles.deviceTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.deviceStatusText, { color: meta.accent }]}>
          {meta.label}
        </Text>
      </LinearGradient>
      <View style={styles.deviceBody}>
        {fields.map(({ label, cells, tone, control, switches }) => (
          <View style={styles.deviceRow} key={label}>
            <Text style={styles.deviceLabel} numberOfLines={1}>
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
                          ? TONE_COLORS[tone]
                          : cells.length === 3
                            ? PHASE_COLORS[index]
                            : '#edf4ff',
                      },
                    ]}
                  >
                    {cell.value}
                    {cell.unit ? cell.unit : ''}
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
  const meta = STATUS_META[status];
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.summaryCard, { borderLeftColor: meta.accent }]}
    >
      <LinearGradient
        colors={meta.head}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.summaryHead}
      >
        <Ionicons name={meta.icon} size={14} color="#ffffff" />
        <Text style={styles.summaryTitle} numberOfLines={1}>
          {name || sn || '--'}
        </Text>
        <Text style={[styles.deviceStatusText, { color: meta.accent }]}>
          {meta.label}
        </Text>
      </LinearGradient>
      <View style={styles.summaryBody}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>编号</Text>
          <Text style={styles.summaryValue} numberOfLines={1}>
            {sn || '--'}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>控制状态</Text>
          <View style={styles.switchRow}>
            {(loops?.length ? loops : DEFAULT_SWITCHES).map((enabled, index) => (
              <View
                key={index}
                style={[
                  styles.switchDot,
                  enabled ? styles.switchOn : styles.switchOff,
                ]}
              >
                <Text style={styles.switchText}>{index + 1}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>运行状态</Text>
          <Text
            style={[
              styles.summaryRunText,
              status === 'fault' ? styles.summaryRunTextFault : null,
            ]}
            numberOfLines={1}
          >
            {runDescription || '--'}
          </Text>
        </View>
      </View>
      <View style={styles.summaryFooter}>
        <View style={styles.detailButton}>
          <Text style={styles.detailButtonText}>设备详情</Text>
          <Ionicons name="chevron-forward" size={13} color="#8fb3ff" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(70,106,255,0.28)',
    backgroundColor: 'rgba(14,28,62,0.62)',
    overflow: 'hidden',
  },
  cardHead: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  cardTitle: {
    flex: 1,
    marginRight: 6,
    color: '#eaf2ff',
    fontSize: 15,
    fontWeight: '700',
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 4,
  },
  statCell: {
    width: '50%',
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  statRow: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    paddingHorizontal: 10,
  },
  statLabel: {
    flexShrink: 0,
    marginRight: 6,
    color: '#adadad',
    fontSize: 11,
  },
  statValueWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  statValue: {
    flexShrink: 1,
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  statUnit: {
    marginLeft: 2,
    marginBottom: 1,
    color: '#a9c8ff',
    fontSize: 9,
  },
  deviceCard: {
    borderRadius: 12,
    borderLeftWidth: 3,
    backgroundColor: 'rgba(10,20,46,0.78)',
    overflow: 'hidden',
  },
  deviceHead: {
    height: 33,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  deviceTitle: {
    flex: 1,
    color: '#f1f6ff',
    fontSize: 13,
    fontWeight: '600',
  },
  deviceStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  deviceBody: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  deviceRow: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 17,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(70,106,255,0.16)',
  },
  deviceLabel: {
    width: 66,
    flexShrink: 0,
    marginRight: 6,
    color: '#adadad',
    fontSize: 11,
  },
  switchRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  switchDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchOn: {
    backgroundColor: '#0a4bff',
  },
  switchOff: {
    backgroundColor: '#8f939c',
  },
  switchText: {
    color: '#ffffff',
    fontSize: 9,
  },
  cellsRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cell: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11.5,
  },
  summaryCard: {
    borderRadius: 12,
    borderLeftWidth: 3,
    backgroundColor: 'rgba(10,20,46,0.78)',
    overflow: 'hidden',
  },
  summaryHead: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  summaryTitle: {
    flex: 1,
    color: '#f1f6ff',
    fontSize: 13,
    fontWeight: '600',
  },
  summaryBody: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 6,
  },
  summaryRow: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: {
    width: 60,
    flexShrink: 0,
    marginRight: 6,
    color: '#adadad',
    fontSize: 11,
  },
  summaryValue: {
    flex: 1,
    color: '#edf4ff',
    fontSize: 12,
    textAlign: 'right',
  },
  summaryRunText: {
    flex: 1,
    color: '#edf4ff',
    fontSize: 12,
    textAlign: 'right',
  },
  summaryRunTextFault: {
    color: '#ff6b6b',
  },
  summaryFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(99,179,255,0.35)',
    backgroundColor: 'rgba(70,106,255,0.22)',
  },
  detailButtonText: {
    color: '#8fb3ff',
    fontSize: 11,
  },
});
