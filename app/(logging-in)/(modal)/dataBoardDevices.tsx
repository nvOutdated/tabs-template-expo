import {
  getBoardTerminalList,
  type BoardAreaItem,
  type BoardTerminalItem,
} from "@/api/dataBoard/dataBoardApi";
import { DeviceSummaryCard } from "@/components/dataBoard/DetailCard";
import InfoBar from "@/components/dataBoard/InfoBar";
import { useBoardAutoRefresh } from "@/components/dataBoard/useBoardAutoRefresh";
import {
  BOARD_PAGE_SIZE,
  createInfoItems,
  getDeviceStatus,
  pickTerminalPush,
  summarizeTerminals,
  toTerminalPatch,
} from "@/components/dataBoard/utils";
import { useWebSocketStore } from "@/store/websocketStore";
import { useTheme } from "@/components/ui/theme/ThemeProvider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
type StatusFilter = "all" | "on" | "online" | "offline" | "fault";

const DARK_BG = ["#0B2440", "#155E9E", "#1A3358"] as const;
const LIGHT_BG = ["#EEF4FC", "#DDE9F8", "#EFF5FC"] as const;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "on", label: "开启" },
  { key: "online", label: "在线" },
  { key: "offline", label: "离线" },
  { key: "fault", label: "故障" },
];

export default function DataBoardDevicesModal() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const params = useLocalSearchParams<{
    areaId?: string;
    areaName?: string;
    area?: string;
  }>();
  const areaId = Number(params.areaId);
  const areaName =
    typeof params.areaName === "string" && params.areaName
      ? params.areaName
      : "设备详情";

  const areaStats = useMemo<BoardAreaItem | null>(() => {
    if (typeof params.area !== "string") return null;
    try {
      return JSON.parse(params.area) as BoardAreaItem;
    } catch {
      return null;
    }
  }, [params.area]);

  const [terminals, setTerminals] = useState<BoardTerminalItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [keyword, setKeyword] = useState("");
  const { refreshKey, triggerRefresh } = useBoardAutoRefresh();
  const devicePayloads = useWebSocketStore(
    (state) => state.electricDeviceDataByKey,
  );

  // 接口数据叠加最新的设备推送，让状态与内容实时更新
  const displayTerminals = useMemo(
    () =>
      terminals.map((terminal) => {
        const payload = pickTerminalPush(devicePayloads, terminal);
        return payload
          ? { ...terminal, ...toTerminalPatch(payload) }
          : terminal;
      }),
    [terminals, devicePayloads],
  );

  const summaryItems = useMemo(
    () =>
      createInfoItems(summarizeTerminals(displayTerminals, total, areaStats)),
    [displayTerminals, total, areaStats],
  );

  const counts = useMemo(() => {
    const result = {
      all: displayTerminals.length,
      on: 0,
      online: 0,
      offline: 0,
      fault: 0,
    };
    displayTerminals.forEach((terminal) => {
      const status = getDeviceStatus(terminal);
      if (status === "offline") result.offline += 1;
      else if (status === "fault") result.fault += 1;
      else if (status === "on") result.on += 1;
      else result.online += 1;
    });
    return result;
  }, [displayTerminals]);

  const filteredTerminals = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    return displayTerminals.filter((terminal) => {
      if (query && !(terminal.name ?? "").toLowerCase().includes(query)) {
        return false;
      }
      if (filter === "all") return true;
      return getDeviceStatus(terminal) === filter;
    });
  }, [displayTerminals, filter, keyword]);

  useEffect(() => {
    if (!Number.isFinite(areaId) || areaId <= 0) return;
    let cancelled = false;
    getBoardTerminalList({
      areaId,
      current: 1,
      page_size: BOARD_PAGE_SIZE,
    })
      .then((res) => {
        if (cancelled || res?.code !== 200 || !res.data) return;
        setTerminals(res.data.items ?? []);
        setTotal(res.data.total ?? 0);
      })
      .catch(() => undefined)
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [areaId, refreshKey]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    triggerRefresh();
  }, [triggerRefresh]);

  const openDeviceDetail = useCallback(
    (terminal: BoardTerminalItem) => {
      router.push({
        pathname: "/(logging-in)/(modal)/dataBoardDeviceDetail",
        params: {
          device: JSON.stringify(terminal),
          areaName,
        },
      });
    },
    [areaName],
  );

  return (
    <LinearGradient
      colors={isDark ? DARK_BG : LIGHT_BG}
      start={[0, 1]}
      end={[1, 0]}
      style={styles.background}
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
          {areaName}
        </Text>
        <Text
          style={[
            styles.total,
            { color: isDark ? "#7f92b5" : "#6b7a90" },
          ]}
        >
          {total} 台
        </Text>
      </View>

      <FlatList
        data={filteredTerminals}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? "#63b3ff" : "#2f6fe4"}
            colors={[isDark ? "#63b3ff" : "#2f6fe4"]}
            progressBackgroundColor={isDark ? "#0b1a3a" : "#ffffff"}
          />
        }
        ListHeaderComponent={
          <View>
            <InfoBar items={summaryItems} />
            <View
              style={[
                styles.searchBox,
                {
                  borderColor: isDark
                    ? "rgba(99,179,255,0.22)"
                    : "rgba(70,106,255,0.22)",
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.06)"
                    : "rgba(255,255,255,0.72)",
                },
              ]}
            >
              <Ionicons
                name="search"
                size={14}
                color={isDark ? "#7f92b5" : "#6b7a90"}
              />
              <TextInput
                style={[
                  styles.searchInput,
                  { color: isDark ? "#eaf2ff" : "#1c2b45" },
                ]}
                value={keyword}
                onChangeText={setKeyword}
                placeholder="搜索设备名称"
                placeholderTextColor={isDark ? "#7f92b5" : "#8c9ab0"}
                returnKeyType="search"
                autoCorrect={false}
              />
              {keyword ? (
                <TouchableOpacity
                  onPress={() => setKeyword("")}
                  hitSlop={8}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="close-circle"
                    size={14}
                    color={isDark ? "#7f92b5" : "#8c9ab0"}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.filterRow}>
              {FILTERS.map(({ key, label }) => {
                const active = filter === key;
                return (
                  <TouchableOpacity
                    key={key}
                    activeOpacity={0.8}
                    onPress={() => setFilter(key)}
                    style={[
                      styles.filterItem,
                      {
                        borderColor: isDark
                          ? "rgba(99,179,255,0.22)"
                          : "rgba(70,106,255,0.22)",
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.06)"
                          : "rgba(255,255,255,0.72)",
                      },
                      active ? styles.filterItemActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        { color: isDark ? "#9fb0cf" : "#5b6b82" },
                        active ? styles.filterTextActive : null,
                      ]}
                    >
                      {label} {counts[key]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.sectionRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? "#dbe9ff" : "#1c2b45" },
                ]}
              >
                设备列表
              </Text>
              <Text
                style={[
                  styles.sectionCount,
                  { color: isDark ? "#7f92b5" : "#6b7a90" },
                ]}
              >
                当前 {filteredTerminals.length} 台
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              style={styles.empty}
              size="small"
              color={isDark ? "#63b3ff" : "#2f6fe4"}
            />
          ) : (
            <Text
              style={[
                styles.empty,
                { color: isDark ? "#7f92b5" : "#6b7a90" },
              ]}
            >
              {keyword.trim() ? "未找到匹配设备" : "暂无设备数据"}
            </Text>
          )
        }
        renderItem={({ item }) => (
          <DeviceSummaryCard
            status={getDeviceStatus(item)}
            name={item.name}
            sn={item.sn}
            loops={item.loops}
            runDescription={item.runDescription}
            onPress={() => openDeviceDetail(item)}
          />
        )}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#02071c",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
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
  total: {
    flexShrink: 0,
    color: "#7f92b5",
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  searchBox: {
    marginTop: 8,
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "rgba(99,179,255,0.22)",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    paddingHorizontal: 0,
    fontSize: 12,
    lineHeight: 18,
    textAlignVertical: "center",
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  filterItem: {
    flex: 1,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(99,179,255,0.22)",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  filterItemActive: {
    borderColor: "#63b3ff",
    backgroundColor: "rgba(70,106,255,0.85)",
  },
  filterText: {
    fontSize: 12,
  },
  filterTextActive: {
    color: "#ffffff",
    fontWeight: "600",
  },
  sectionRow: {
    marginTop: 12,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: "#dbe9ff",
    fontSize: 14,
    fontWeight: "700",
  },
  sectionCount: {
    color: "#7f92b5",
    fontSize: 12,
  },
  separator: {
    height: 10,
  },
  empty: {
    marginTop: 40,
    color: "#7f92b5",
    fontSize: 13,
    textAlign: "center",
  },
});
