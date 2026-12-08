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
import { useTheme } from "@/components/ui/theme/ThemeProvider";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
/** 底部 tabBar 高度，避免内容被遮挡 */
const TAB_BAR_HEIGHT = 50;
/** 首页深色 / 浅色渐变背景 */
const DARK_BG = ["#0B2440", "#155E9E", "#1A3358"] as const;
const LIGHT_BG = ["#EEF4FC", "#DDE9F8", "#EFF5FC"] as const;

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [areaSummary, setAreaSummary] = useState<BoardAreaSummary | null>(null);
  const [areas, setAreas] = useState<BoardAreaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { refreshKey, triggerRefresh } = useBoardAutoRefresh();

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
    <LinearGradient
      style={[
        styles.gradient,
        // {
        //   paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
        // },
      ]}
      colors={isDark ? DARK_BG : LIGHT_BG}
      start={[0, 1]}
      end={[1, 0]}
    >
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={isDark ? "light-content" : "dark-content"}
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
              tintColor={isDark ? "#63b3ff" : "#2f6fe4"}
              colors={[isDark ? "#63b3ff" : "#2f6fe4"]}
              progressBackgroundColor={isDark ? "#0b1a3a" : "#ffffff"}
            />
          }
          ListHeaderComponent={
            <View>
              <Text
                style={[
                  styles.boardName,
                  { color: isDark ? "#dbe9ff" : "#1c2b45" },
                ]}
                numberOfLines={1}
              >
                {areaSummary?.name || "华晟建设智能配电箱总信息"}
              </Text>
              <InfoBar items={createInfoItems(areaSummary)} />
              <View style={styles.sectionRow}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? "#dbe9ff" : "#1c2b45" },
                  ]}
                >
                  项目列表
                </Text>
                <Text
                  style={[
                    styles.sectionCount,
                    { color: isDark ? "#7f92b5" : "#6b7a90" },
                  ]}
                >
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
                color={isDark ? "#63b3ff" : "#2f6fe4"}
              />
            ) : (
              <Text
                style={[
                  styles.empty,
                  { color: isDark ? "#7f92b5" : "#6b7a90" },
                ]}
              >
                暂无项目数据
              </Text>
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
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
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
    fontSize: 14,
    fontWeight: "700",
  },
  sectionCount: {
    fontSize: 12,
  },
  separator: {
    height: 10,
  },
  empty: {
    marginTop: 40,
    fontSize: 13,
    textAlign: "center",
  },
});
