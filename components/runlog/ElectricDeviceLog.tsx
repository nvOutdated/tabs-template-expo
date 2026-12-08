import {
  DATA_TYPE_NAMES,
  getElectricRunDataList,
  type ElectricRunData,
  type ElectricRunDataParams,
} from '@/api/electricDevices/electricLogs';
import {
  formatMetric,
  formatPhaseText,
  joinText,
} from '@/components/dataBoard/utils';
import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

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

const LogCard = memo(({ item }: { item: ElectricRunData }) => (
  <View style={styles.card} className="bg-background-50">
    <View style={styles.cardHeader}>
      <Text style={styles.deviceName} numberOfLines={1}>
        {item.name || item.sn || '--'}
      </Text>
      <View
        style={[styles.tag, item.isAlarm ? styles.tagAlarm : styles.tagNormal]}
      >
        <Text
          style={[
            styles.tagText,
            item.isAlarm ? styles.tagTextAlarm : styles.tagTextNormal,
          ]}
        >
          {item.isAlarm ? '告警' : '正常'}
        </Text>
      </View>
    </View>

    <View style={styles.grid}>
      <GridItem label="设备编号" value={item.sn || '--'} />
      <GridItem
        label="运行描述"
        value={item.alarmDesc || '--'}
        tone={item.isAlarm ? '#f56c6c' : '#52c41a'}
      />
      <GridItem label="三相电压" value={formatPhaseText(item.voltage, 'V')} />
      <GridItem
        label="三相电流"
        value={formatPhaseText(item.electricity, 'A')}
      />
      <GridItem
        label="有功功率"
        value={formatPhaseText(item.power, 'W')}
      />
      <GridItem
        label="功率因数"
        value={formatPhaseText(item.powerFactor)}
      />
      <GridItem label="设备温度" value={formatMetric(item.temperature, '℃')} />
      <GridItem label="信号强度" value={formatMetric(item.networkSignal)} />
      <GridItem label="总用电量" value={formatMetric(item.total, 'kW·h')} />
      <GridItem label="电网频率" value={formatMetric(item.frequency, 'Hz')} />
      <GridItem label="运行模式" value={item.modeName || '--'} />
      <GridItem
        label="数据类型"
        value={DATA_TYPE_NAMES[item.dataType] ?? '--'}
      />
    </View>

    <View style={styles.ioRow}>
      <Text style={styles.ioLabel}>输入开关量</Text>
      <Balls values={item.ios} />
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
      <Text style={styles.footerText}>设备时间：{item.deviceTime || '--'}</Text>
      <Text style={styles.footerText}>入库时间：{item.createdAt || '--'}</Text>
    </View>
  </View>
));

LogCard.displayName = 'LogCard';

const ElectricDeviceLog: React.FC = () => {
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
    <View style={styles.container} className="bg-background-50">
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
              color="#666"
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
        renderItem={({ item }) => <LogCard item={item} />}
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
  card: {
    marginBottom: 8,
    padding: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  deviceName: {
    flex: 1,
    marginRight: 8,
    fontSize: 15,
    fontWeight: '700',
    color: '#303133',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagAlarm: {
    backgroundColor: '#fef0f0',
  },
  tagNormal: {
    backgroundColor: '#f0f9eb',
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tagTextAlarm: {
    color: '#f56c6c',
  },
  tagTextNormal: {
    color: '#52c41a',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  gridItem: {
    width: '50%',
    paddingVertical: 4,
    paddingRight: 6,
  },
  gridLabel: {
    fontSize: 11,
    color: '#909399',
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 13,
    color: '#303133',
  },
  ioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  ioLabel: {
    width: 76,
    fontSize: 11,
    color: '#909399',
  },
  ballsRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  ballsEmpty: {
    fontSize: 13,
    color: '#303133',
  },
  ball: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ballOn: {
    backgroundColor: '#409eff',
  },
  ballOff: {
    backgroundColor: '#9e9e9e',
  },
  ballText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: 'bold',
  },
  footer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ebeef5',
    gap: 3,
  },
  footerText: {
    fontSize: 11,
    color: '#606266',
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
