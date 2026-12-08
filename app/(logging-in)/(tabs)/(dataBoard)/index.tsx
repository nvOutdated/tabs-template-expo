import {
  getBoardAreaList,
  type BoardAreaItem,
  type BoardAreaSummary,
} from "@/api/dataBoard/dataBoardApi";
import DetailCard from "@/components/dataBoard/DetailCard";
import InfoBar from "@/components/dataBoard/InfoBar";
import { useBoardAutoRefresh } from "@/components/dataBoard/useBoardAutoRefresh";
import {
  BOARD_PAGE_SIZE,
  createAreaStats,
  createInfoItems,
  getAreaTitle,
} from "@/components/dataBoard/utils";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ImageBackground,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WEEK_TEXT = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
];

/** 底部 tabBar 高度，避免内容被遮挡 */
const TAB_BAR_HEIGHT = 50;

const backgroundImage = require("@/components/dataBoard/assets/background.png");
const logo = require("@/components/dataBoard/assets/logo.png");

const pad = (value: number) => String(value).padStart(2, "0");

/** 头部时间：MM-DD HH:mm */
const formatClock = (date: Date) =>
  `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => new Date());
  const [areaSummary, setAreaSummary] = useState<BoardAreaSummary | null>(null);
  const [areas, setAreas] = useState<BoardAreaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { refreshKey, triggerRefresh } = useBoardAutoRefresh();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getBoardAreaList({ current: 1, page_size: BOARD_PAGE_SIZE })
      .then((res) => {
        if (cancelled || res?.code !== 200 || !res.data) return;
        setAreaSummary(res.data);
        setAreas(res.data.items ?? []);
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
  }, [refreshKey]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    triggerRefresh();
  }, [triggerRefresh]);

  const openAreaDevices = useCallback((area: BoardAreaItem, index: number) => {
    router.push({
      pathname: "/(logging-in)/(modal)/dataBoardDevices",
      params: {
        areaId: String(area.id),
        areaName: getAreaTitle(area, index),
        area: JSON.stringify(area),
      },
    });
  }, []);

  return (
    <ImageBackground
      source={backgroundImage}
      resizeMode="cover"
      style={styles.background}
    >
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + 6,
            paddingBottom: insets.bottom + TAB_BAR_HEIGHT,
          },
        ]}
      >
        {/*  <View style={styles.header}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.clock}>
            {formatClock(now)} {WEEK_TEXT[now.getDay()]}
          </Text>
        </View> */}

        <FlatList
          data={areas}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#63b3ff"
              colors={["#63b3ff"]}
              progressBackgroundColor="#0b1a3a"
            />
          }
          ListHeaderComponent={
            <View>
              <Text style={styles.boardName} numberOfLines={1}>
                {areaSummary?.name || "华晟建设智能配电箱总信息"}
              </Text>
              <InfoBar items={createInfoItems(areaSummary)} />
              <View style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>项目列表</Text>
                <Text style={styles.sectionCount}>
                  共 {areaSummary?.total ?? areas.length} 个
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator
                style={styles.empty}
                size="small"
                color="#63b3ff"
              />
            ) : (
              <Text style={styles.empty}>暂无项目数据</Text>
            )
          }
          renderItem={({ item, index }) => (
            <DetailCard
              title={getAreaTitle(item, index)}
              stats={createAreaStats(item)}
              onClick={() => openAreaDevices(item, index)}
            />
          )}
        />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#02071c",
  },
  container: {
    flex: 1,
    paddingHorizontal: 14,
  },
  header: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: {
    width: 200,
    height: 40,
  },
  clock: {
    flexShrink: 0,
    marginLeft: 8,
    color: "#cfe0ff",
    fontSize: 12,
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 16,
  },
  boardName: {
    marginTop: 4,
    marginBottom: 10,
    color: "#dbe9ff",
    fontSize: 16,
    fontWeight: "700",
  },
  sectionRow: {
    marginTop: 6,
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
