import request from '@/utils/request';

/** 分页查询项目看板信息 */
export interface BoardAreaItem {
  /** 区域ID */
  id: number;
  /** 区域名称，查询失败或未绑定时为空字符串 */
  name: string;
  /** 该区域设备总数 */
  deviceTotal: number;
  /** 该区域在线设备总数 */
  onlineTotal: number;
  /** 该区域离线设备总数 */
  offlineTotal: number;
  /** 该区域报警设备总数 */
  alarmTotal: number;
  /** 该区域功率总和，单位W */
  power: number;
  /** 该区域能耗总和，单位kWh */
  energy: number;
}

export interface BoardAreaSummary {
  /** 项目（区域）总数 */
  total: number;
  /** 看板名称 */
  name?: string;
  /** 设备总数 */
  deviceTotal: number;
  /** 在线设备总数 */
  onlineTotal: number;
  /** 离线设备总数 */
  offlineTotal: number;
  /** 报警设备总数 */
  alarmTotal: number;
  /** 功率总和，单位W */
  power: number;
  /** 能耗总和，单位kWh */
  energy: number;
  /** 项目（区域）看板列表 */
  items: BoardAreaItem[];
}

export interface BoardPageQuery {
  /** 当前页码，从1开始 */
  current: number;
  /** 每页记录数，取值范围1~200 */
  page_size: number;
}

/** 看板接口统一返回结构 */
export interface BoardApiResponse<T> {
  code: number;
  message?: string;
  data: T;
}

export function getBoardAreaList(
  params: BoardPageQuery,
): Promise<BoardApiResponse<BoardAreaSummary>> {
  return request('/smart/emims/board/area/query/list', {
    method: 'post',
    body: params,
  });
}

/** 分页查询设备看板信息 */
export interface BoardTerminalItem {
  /** 设备ID */
  id: number;
  /** 设备名称 */
  name: string;
  /** 设备编号 */
  sn: string;
  /** 设备是否在线 */
  online: boolean;
  /** 设备是否开启 */
  open: boolean;
  /** 输出回路状态（控制状态），固定8个元素 */
  loops: boolean[];
  /** 当前是否为报警状态 */
  warn: boolean;
  /** 三相电压数组，单位V，无数据的相为null */
  phase3Voltage: (number | null)[];
  /** 三相电流数组，单位A，无数据的相为null */
  phase3Electricity: (number | null)[];
  /** 三相有功功率数组，单位W，无数据的相为null */
  phase3Power: (number | null)[];
  /** 三相无功功率数组，单位var，无数据的相为null */
  phase3ReactivePower: (number | null)[];
  /** 三相功率因数数组，无数据的相为null */
  phase3PowerFactor: (number | null)[];
  /** 运行状态描述，设备离线或无运行缓存时为空字符串 */
  runDescription: string;
}

export interface BoardTerminalSummary {
  /** 所属区域ID */
  areaId: number;
  /** 该区域设备总数 */
  total: number;
  /** 终端看板列表 */
  items: BoardTerminalItem[];
}

export interface BoardTerminalQuery extends BoardPageQuery {
  /** 所属区域ID，必须大于0 */
  areaId: number;
}

export function getBoardTerminalList(
  params: BoardTerminalQuery,
): Promise<BoardApiResponse<BoardTerminalSummary>> {
  return request('/smart/emims/board/terminal/query/list', {
    method: 'post',
    body: params,
  });
}

/** 电量安全设备-发送设备检测数据命令 */
export interface TerminalCommandParams {
  ids: number[];
}

export interface TerminalCommandResponse {
  code: number;
  message?: string;
  data?: unknown;
}

export function detectBoardTerminal(
  params: TerminalCommandParams,
): Promise<TerminalCommandResponse> {
  return request('/smart/emims/terminal/detect', {
    method: 'post',
    body: params,
  });
}

/** 电量安全设备-发送紧急关停命令 */
export function emergencyShutdownBoardTerminal(
  params: TerminalCommandParams,
): Promise<TerminalCommandResponse> {
  return request('/smart/emims/terminal/emergencyShutdown', {
    method: 'post',
    body: params,
  });
}
