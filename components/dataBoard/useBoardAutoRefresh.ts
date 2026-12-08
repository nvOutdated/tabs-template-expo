import { useWebSocketStore } from "@/store/websocketStore";
import { useCallback, useEffect, useRef, useState } from "react";

/** 设备推送触发的看板刷新最小间隔，避免频繁查询 */
const WS_REFRESH_THROTTLE_MS = 1000;

/**
 * 监听用电量监测终端（ElectricDevice / emims）消息推送（上下线 / 数据上报 / 检测返回），
 * 节流合并后返回自增的 refreshKey，页面只需把 refreshKey 放进请求依赖里即可自动刷新。
 */
export function useBoardAutoRefresh(throttleMs = WS_REFRESH_THROTTLE_MS) {
  const wsData = useWebSocketStore((state) => state.WS_ElectricDevice_Data);
  const [refreshKey, setRefreshKey] = useState(0);
  const lastDataRef = useRef(wsData);
  const lastRefreshAtRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const triggerRefresh = useCallback(() => {
    lastRefreshAtRef.current = Date.now();
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (!wsData || wsData === lastDataRef.current) return;
    lastDataRef.current = wsData;

    const wait = throttleMs - (Date.now() - lastRefreshAtRef.current);
    if (wait <= 0) {
      triggerRefresh();
      return;
    }
    if (timerRef.current) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = undefined;
      triggerRefresh();
    }, wait);
  }, [wsData, throttleMs, triggerRefresh]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return { refreshKey, triggerRefresh };
}
