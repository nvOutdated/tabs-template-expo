import {
  getElectricRunDataList,
  type ElectricRunData,
  type ElectricRunDataParams,
} from '@/api/electricDevices/electricLogs';
import { useTheme } from '@/components/ui/theme/ThemeProvider';
import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ElectricRunCard from './ElectricRunCard';

const PAGE_SIZE = 10;

type AlarmFilter = 'all' | 'alarm' | 'normal';

const ALARM_FILTERS: { key: AlarmFilter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'alarm', label: '告警' },
  { key: 'normal', label: '正常' },
];

const pad = (value: number) => String(value).padStart(2, '0');

const formatDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const ElectricDeviceLog: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [alarmFilter, setAlarmFilter] = useState<AlarmFilter>('all');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showTimeFilter, setShowTimeFilter] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const [logs, setLogs] = useState<ElectricRunData[]>([]);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loadingRef = useRef(false);
  const flatListRef = useRef<FlatList<ElectricRunData>>(null);

  const fetchLogs = useCallback(
    async (page: number, isRefresh = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      try {
        const params: ElectricRunDataParams = {
          current: page,
          page_size: PAGE_SIZE,
        };
        if (alarmFilter !== 'all') {
          params.isAlarm = alarmFilter === 'alarm';
        }
        if (startDate) {
          params.startTime = `${formatDay(startDate)} 00:00:00`;
        }
        if (endDate) {
          params.endTime = `${formatDay(endDate)} 23:59:59`;
        }

        const res = await getElectricRunDataList(params);
        if (res?.code === 200 && res.success !== false) {
          const list = res.data ?? [];
          if (page === 1 || isRefresh) {
            setLogs(list);
            flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
          } else {
            setLogs((prev) => [...prev, ...list]);
          }
          setTotal(res.total ?? 0);
          setHasMore(list.length === PAGE_SIZE);
          setCurrent(page);
        } else {
          if (page === 1 || isRefresh) {
            setLogs([]);
            setTotal(0);
          }
          setHasMore(false);
        }
      } catch (error) {
        console.error('Failed to fetch electric device logs:', error);
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [alarmFilter, endDate, startDate],
  );

  useEffect(() => {
    fetchLogs(1, true);
  }, [fetchLogs]);

  const handleRefresh = useCallback(() => {
    if (loadingRef.current) return;
    setRefreshing(true);
    fetchLogs(1, true);
  }, [fetchLogs]);

  const handleLoadMore = useCallback(() => {
    if (loadingRef.current || loading || !hasMore) return;
    fetchLogs(current + 1);
  }, [current, fetchLogs, hasMore, loading]);

  const handleStartDateChange = (
    event: { type: string },
    selected?: Date,
  ) => {
    setShowStartPicker(false);
    if (event.type === 'set' && selected) {
      setStartDate(selected);
    }
  };

  const handleEndDateChange = (event: { type: string }, selected?: Date) => {
    setShowEndPicker(false);
    if (event.type === 'set' && selected) {
      setEndDate(selected);
    }
  };

  const clearDates = () => {
    setStartDate(null);
    setEndDate(null);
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
        <View style={styles.filterRow}>
          <View style={styles.chipGroup}>
            {ALARM_FILTERS.map(({ key, label }) => {
              const active = alarmFilter === key;
              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={0.8}
                  onPress={() => setAlarmFilter(key)}
                  style={[styles.chip, active ? styles.chipActive : null]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: isDark ? '#dbe9ff' : '#606266' },
                      active ? styles.chipTextActive : null,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text className="text-tertiary-500 text-xs">共 {total} 条</Text>
        </View>

        <View style={styles.timeRow}>
          <TouchableOpacity
            style={styles.timeToggle}
            activeOpacity={0.8}
            onPress={() => setShowTimeFilter((visible) => !visible)}
          >
            <Text className="text-tertiary-900 text-sm">时间范围</Text>
            <Ionicons
              name={showTimeFilter ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={isDark ? '#cfe0ff' : '#666'}
            />
          </TouchableOpacity>
          {showTimeFilter && (
            <View style={styles.timeInputs}>
              <TouchableOpacity
                style={styles.timeInput}
                className="bg-background-50 border border-tertiary-200"
                onPress={() => setShowStartPicker(true)}
              >
                <Text className="text-tertiary-900 text-sm">
                  {startDate ? formatDay(startDate) : '开始日期'}
                </Text>
              </TouchableOpacity>
              <Text className="text-tertiary-500 text-sm">至</Text>
              <TouchableOpacity
                style={styles.timeInput}
                className="bg-background-50 border border-tertiary-200"
                onPress={() => setShowEndPicker(true)}
              >
                <Text className="text-tertiary-900 text-sm">
                  {endDate ? formatDay(endDate) : '结束日期'}
                </Text>
              </TouchableOpacity>
              {(startDate || endDate) && (
                <TouchableOpacity onPress={clearDates} style={styles.clearDate}>
                  <Ionicons name="close-circle" size={20} color="#999" />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {showStartPicker && (
          <DateTimePicker
            value={startDate || new Date()}
            mode="date"
            onChange={handleStartDateChange}
          />
        )}
        {showEndPicker && (
          <DateTimePicker
            value={endDate || new Date()}
            mode="date"
            onChange={handleEndDateChange}
          />
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={logs}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ElectricRunCard item={item} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          logs.length === 0 && styles.emptyContent,
        ]}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.2}
        removeClippedSubviews
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.empty} size="small" color="#666" />
          ) : (
            <View style={styles.empty}>
              <Text className="text-tertiary-500 text-sm">
                暂无电量设备日志
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <View style={styles.listFooter}>
            {loading && logs.length > 0 ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color="#666" />
                <Text className="text-tertiary-500 text-sm ml-2">
                  加载中...
                </Text>
              </View>
            ) : logs.length > 0 && !hasMore ? (
              <Text className="text-tertiary-500 text-sm">没有更多数据了</Text>
            ) : null}
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(144,147,153,0.35)',
  },
  chipActive: {
    borderColor: '#409eff',
    backgroundColor: '#409eff',
  },
  chipText: {
    fontSize: 12,
    color: '#606266',
  },
  chipTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  timeRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeInputs: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeInput: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
    alignItems: 'center',
  },
  clearDate: {
    padding: 2,
  },
  listContent: {
    padding: 8,
    paddingBottom: 50,
  },
  emptyContent: {
    flexGrow: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  listFooter: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default ElectricDeviceLog;
