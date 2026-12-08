import { toTerminalPatch } from '@/components/dataBoard/utils';
import { useTheme } from '@/components/ui/theme/ThemeProvider';
import { useRunLogStore } from '@/store/runlogStore';
import { AlarmMessage } from '@/types/runlog';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ElectricRunCard, { type RunDataCardItem } from './ElectricRunCard';

const asPhase = (value: unknown) =>
  Array.isArray(value) ? (value as (number | null)[]) : undefined;

/** 推送报警 → 与运行日志一致的卡片参数 */
const toCardItem = (alarm: AlarmMessage): RunDataCardItem => {
  const raw = (alarm.deviceData ?? {}) as Record<string, any>;
  const patch = toTerminalPatch({
    type: 'warning',
    sn: alarm.sn,
    deviceName: alarm.deviceName,
    data: raw,
  });

  return {
    id: alarm.id,
    name: alarm.deviceName || patch.name,
    sn: alarm.sn || patch.sn,
    isAlarm: true,
    alarmDesc:
      raw.alarmDesc ||
      raw.runDescription ||
      alarm.data.description ||
      patch.runDescription,
    voltage:
      patch.phase3Voltage ?? asPhase(raw.voltage) ?? alarm.data.phase3Voltage,
    electricity:
      patch.phase3Electricity ??
      asPhase(raw.electricity) ??
      alarm.data.phase3Electric,
    power:
      patch.phase3Power ??
      asPhase(raw.power) ??
      (typeof alarm.data.power === 'number' ? [alarm.data.power] : undefined),
    powerFactor: patch.phase3PowerFactor ?? asPhase(raw.PowerFactor),
    temperature: raw.temperature,
    networkSignal: raw.networkSignal ?? raw.signal,
    total: raw.total ?? raw.totalEnergy,
    frequency: raw.frequency,
    modeName:
      typeof raw.modeName === 'string'
        ? raw.modeName
        : raw.mode != null
          ? String(raw.mode)
          : alarm.data.mode,
    dataType: raw.dataType,
    ios: Array.isArray(raw.ios) ? raw.ios : alarm.data.ios,
    loops: patch.loops ?? alarm.data.loops,
    reportTypeName: raw.reportTypeName,
    reportTime: raw.reportTime ?? alarm.data.reportTime,
    controlModeName: raw.controlModeName,
    controlTime: raw.controlTime,
    deviceTime:
      raw.deviceTime ??
      raw.dateTime ??
      alarm.data.dateTime ??
      alarm.data.reportTime,
    createdAt: raw.createdAt,
  };
};

const RealtimeAlarmList: React.FC = () => {
  const alarms = useRunLogStore((state) => state.alarms);
  const markAlarmAsRead = useRunLogStore((state) => state.markAlarmAsRead);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const items = useMemo(() => alarms.map(toCardItem), [alarms]);

  const toggleSelect = (id: number | string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const key = String(id);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) =>
      prev.size === alarms.length
        ? new Set()
        : new Set(alarms.map((alarm) => alarm.id)),
    );
  };

  const handleMarkAsRead = () => {
    selectedIds.forEach((id) => markAlarmAsRead(id));
    setSelectedIds(new Set());
  };

  return (
    <View
      style={styles.container}
      className={isDark ? undefined : 'bg-background-50'}
    >
      <View
        style={styles.header}
        className="bg-background-100 border-b border-tertiary-100"
      >
        <Text style={styles.headerTitle} className="text-info-500">
          未读信息（{alarms.length}）
        </Text>
        <View style={styles.headerButtons}>
          {alarms.length > 0 && (
            <TouchableOpacity onPress={toggleSelectAll}>
              <Text className="text-info-500 text-sm">
                {selectedIds.size === alarms.length ? '取消全选' : '全选'}
              </Text>
            </TouchableOpacity>
          )}
          {selectedIds.size > 0 && (
            <TouchableOpacity onPress={handleMarkAsRead}>
              <Text className="text-success-500 text-sm">已读</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ElectricRunCard
            item={item}
            selectable
            selected={selectedIds.has(String(item.id))}
            onToggleSelect={toggleSelect}
          />
        )}
        contentContainerStyle={[
          styles.list,
          items.length === 0 && styles.emptyList,
        ]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="notifications-off-outline"
              size={48}
              color="#909399"
            />
            <Text style={styles.emptyText} className="text-tertiary-500">
              暂无报警信息
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  list: {
    padding: 8,
    paddingBottom: 50,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
  },
});

export default RealtimeAlarmList;
