import { getAccessAddress, saveAccessAddress } from "@/utils/useStorageState";

export interface ServerAddress {
  name: string;
  ip: string;
  httpPort: string;
  wsPort: string;
  filePort: string;
  // 自定义服务器的完整地址（支持三项服务使用不同 IP），未设置时按 ip+端口 拼接
  httpUrl?: string;
  wsUrl?: string;
  fileUrl?: string;
}

// 固定服务器地址（仅保留 180、197），自定义地址在“切换服务器”页面自行设置
export const SERVER_ADDRESSES: ServerAddress[] = [
  { name: "本地180", ip: "192.168.1.180", httpPort: "48099", wsPort: "38400", filePort: "48095" },
  { name: "本地197", ip: "192.168.1.197", httpPort: "38099", wsPort: "38400", filePort: "38095" }
];

// 默认服务器（未保存过地址时使用）
export const DEFAULT_SERVER: ServerAddress = SERVER_ADDRESSES[0];

// 自定义服务器未填写端口时使用的默认端口
export const DEFAULT_PORTS = {
  httpPort: DEFAULT_SERVER.httpPort,
  wsPort: DEFAULT_SERVER.wsPort,
  filePort: DEFAULT_SERVER.filePort,
};

// 服务访问地址（优先使用完整地址，兼容固定服务器的 ip+端口）
export const getServerHttpUrl = (server: ServerAddress): string =>
  server.httpUrl || `http://${server.ip}:${server.httpPort}`;
export const getServerWsUrl = (server: ServerAddress): string =>
  server.wsUrl || `ws://${server.ip}:${server.wsPort}`;
export const getServerFileUrl = (server: ServerAddress): string =>
  server.fileUrl || `http://${server.ip}:${server.filePort}`;

/**
 * 将本地存储的原始地址解析为服务器配置
 * 兼容两种存储格式：服务器名称（旧版本）或完整配置的 JSON（固定/自定义地址）
 */
export const resolveServer = (raw: string | null): ServerAddress => {
  if (!raw) return DEFAULT_SERVER;
  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.ip === "string" && parsed.ip) {
        return {
          name: parsed.name || `自定义 ${parsed.ip}`,
          ip: parsed.ip,
          httpPort: String(parsed.httpPort ?? DEFAULT_PORTS.httpPort),
          wsPort: String(parsed.wsPort ?? DEFAULT_PORTS.wsPort),
          filePort: String(parsed.filePort ?? DEFAULT_PORTS.filePort),
          httpUrl: typeof parsed.httpUrl === "string" ? parsed.httpUrl : undefined,
          wsUrl: typeof parsed.wsUrl === "string" ? parsed.wsUrl : undefined,
          fileUrl: typeof parsed.fileUrl === "string" ? parsed.fileUrl : undefined,
        };
      }
    } catch (e) {
      console.log("解析服务器地址失败:", e);
    }
  }
  return SERVER_ADDRESSES.find(s => s.name === raw) || DEFAULT_SERVER;
};

// 读取当前保存的服务器配置（下次进入 APP 按最新保存的地址访问）
export const getAccessServer = async (): Promise<ServerAddress> => {
  return resolveServer(await getAccessAddress());
};

// 保存服务器配置（固定或自定义），持久化到本地存储
export const saveAccessServer = async (server: ServerAddress) => {
  await saveAccessAddress(JSON.stringify(server));
};

export const getBaseUrl = async (): Promise<string> => {
  const server = await getAccessServer();
  return getServerHttpUrl(server);
};

export const getBaseWs = async (): Promise<string> => {
  const server = await getAccessServer();
  return getServerWsUrl(server);
};

export const getFileUrl = async (): Promise<string> => {
  const server = await getAccessServer();
  return getServerFileUrl(server);
};


// 为了向后兼容，保留这些常量，但标记为已废弃
/** @deprecated 请使用 getBaseUrl() 替代 */
export const DEFAULT_BASE_URL: string = `http://${SERVER_ADDRESSES[0].ip}:${SERVER_ADDRESSES[0].httpPort}`;

/** @deprecated 请使用 getBaseWs() 替代 */
export const DEFAULT_BASE_WS: string = `ws://${SERVER_ADDRESSES[0].ip}:${SERVER_ADDRESSES[0].wsPort}`;

export const DEFAULT_FILE_URL:string = `http://${SERVER_ADDRESSES[0].ip}:${SERVER_ADDRESSES[0].filePort}`

//http://192.168.1.197:38099  本地197
//http://192.168.1.180:48099 本地180
