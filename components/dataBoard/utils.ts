import type {
  BoardAreaItem,
  BoardTerminalItem,
} from '@/api/dataBoard/dataBoardApi';
import type { ElectricDeviceData } from '@/types/websocket';
import type { DetailStat, DeviceField, DeviceStatus } from './DetailCard';
import type { InfoBarItem } from './InfoBar';

/** 看板接口单页最大记录数 */
export const BOARD_PAGE_SIZE = 200;

/** 数字展示：最多保留两位小数，无数据显示 -- */
export const formatNumber = (value?: number | null) => {
  if (value === null || value === undefined || Number.isNaN(value)) return '--';
  return String(Math.round(value * 100) / 100);
};

/** 接口功率单位为 W，看板展示单位为 Kw */
export const formatPower = (value?: number | null) =>
  value === null || value === undefined ? '--' : formatNumber(value / 1000);

export const getAreaTitle = (area: BoardAreaItem, index: number) =>
  `${String(index + 1).padStart(2, '0')}-${area.name || `区域${area.id}`}`;

/** 三相数据：接口返回 A/B/C 三个元素，整个数组或某一相为 null 时用 -- 占位 */
const toPhaseCells = (values: (number | null)[] | undefined, unit: string) =>
  Array.from({ length: 3 }, (_, index) => {
    const value = values?.[index];
    const hasValue =
      value !== null && value !== undefined && !Number.isNaN(value);
    return {
      value: hasValue ? formatNumber(value) : '--',
      unit: hasValue ? unit : '',
    };
  });

/** 顶部总览 / 区域卡片共用的统计字段 */
export type BoardSummarySource = {
  deviceTotal: number;
  onlineTotal: number;
  offlineTotal: number;
  alarmTotal: number;
  power: number;
  energy: number;
};

export const createInfoItems = (
  source: BoardSummarySource | null,
): InfoBarItem[] => [
  {
    label: '设备总数',
    value: formatNumber(source?.deviceTotal),
    unit: '台',
    icon: 'apps-outline',
    colors: ['#466aff99', '#2a40991f'],
  },
  {
    label: '在线设备',
    value: formatNumber(source?.onlineTotal),
    unit: '台',
    icon: 'wifi-outline',
    colors: ['#58ff7199', '#2a99421f'],
  },
  {
    label: '离线设备',
    value: formatNumber(source?.offlineTotal),
    unit: '台',
    icon: 'cloud-offline-outline',
    colors: ['#c2c2c299', '#8686861f'],
  },
  {
    label: '故障设备',
    value: formatNumber(source?.alarmTotal),
    icon: 'warning-outline',
    colors: ['#ff464699', '#992a2a1f'],
  },
  {
    label: '能耗信息',
    value: formatNumber(source?.energy),
    unit: 'Kw.h',
    icon: 'flash-outline',
    colors: ['#466aff99', '#2a40991f'],
  },
  {
    label: '功率信息',
    value: formatPower(source?.power),
    unit: 'Kw',
    icon: 'speedometer-outline',
    colors: ['#466aff99', '#2a40991f'],
  },
];

/**
 * 用设备列表实时统计区域总览：在线/离线/故障按设备状态统计，
 * 功率取三相有功之和，能耗沿用区域汇总（设备接口不返回能耗）。
 */
export function summarizeTerminals(
  terminals: BoardTerminalItem[],
  total: number | undefined,
  fallback: BoardSummarySource | null,
): BoardSummarySource | null {
  if (!terminals.length) return fallback;
  const deviceTotal = total ?? terminals.length;
  let onlineTotal = 0;
  let alarmTotal = 0;
  let power = 0;
  terminals.forEach((terminal) => {
    if (terminal.online) onlineTotal += 1;
    if (terminal.warn) alarmTotal += 1;
    terminal.phase3Power?.forEach((value) => {
      if (typeof value === 'number' && Number.isFinite(value)) power += value;
    });
  });
  return {
    deviceTotal,
    onlineTotal,
    offlineTotal: Math.max(deviceTotal - onlineTotal, 0),
    alarmTotal,
    power,
    energy: fallback?.energy ?? 0,
  };
}

export const createAreaStats = (area: BoardAreaItem): DetailStat[] => [
  { label: '设备总数', value: formatNumber(area.deviceTotal), unit: '台' },
  { label: '在线设备', value: formatNumber(area.onlineTotal), unit: '台' },
  { label: '能耗信息', value: formatNumber(area.energy), unit: 'Kw.h' },
  { label: '离线设备', value: formatNumber(area.offlineTotal), unit: '台' },
  { label: '功率信息', value: formatPower(area.power), unit: 'Kw' },
  { label: '故障设备', value: formatNumber(area.alarmTotal), unit: '台' },
];

export const getDeviceStatus = (
  terminal: BoardTerminalItem,
): DeviceStatus => {
  if (terminal.warn) return 'fault';
  if (!terminal.online) return 'offline';
  return terminal.open ? 'on' : 'online';
};

export const createDeviceFields = (
  terminal: BoardTerminalItem,
): DeviceField[] => {
  const status = getDeviceStatus(terminal);
  return [
    { label: '设备编号', cells: [{ value: terminal.sn || '--' }] },
    {
      label: '控制状态',
      cells: [],
      control: true,
      switches: terminal.loops,
    },
    { label: '三相电压', cells: toPhaseCells(terminal.phase3Voltage, 'V') },
    { label: '三相电流', cells: toPhaseCells(terminal.phase3Electricity, 'A') },
    { label: '有功功率', cells: toPhaseCells(terminal.phase3Power, 'W') },
    {
      label: '无功功率',
      cells: toPhaseCells(terminal.phase3ReactivePower, 'Var'),
    },
    {
      label: '功率因数',
      cells: toPhaseCells(terminal.phase3PowerFactor, ''),
    },
    {
      label: '运行状态',
      cells: [{ value: terminal.runDescription || '--' }],
      tone: status === 'fault' ? 'red' : status === 'offline' ? 'gray' : 'green',
    },
  ];
};

const toNumberOrNull = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (
    typeof value === 'string' &&
    value.trim() !== '' &&
    Number.isFinite(Number(value))
  ) {
    return Number(value);
  }
  return null;
};

/** 单值展示：数字保留两位小数并追加单位，缺失显示 -- */
export const formatMetric = (value: unknown, unit = '') => {
  const number = toNumberOrNull(value);
  return number === null ? '--' : `${formatNumber(number)}${unit}`;
};

/** 三相值展示：A / B / C 三列用 / 连接 */
export const formatPhaseText = (
  values?: (number | null)[],
  unit = '',
) =>
  Array.from({ length: 3 }, (_, index) => {
    const value = values?.[index];
    const hasValue =
      value !== null && value !== undefined && !Number.isNaN(value);
    return hasValue ? `${formatNumber(value)}${unit}` : '--';
  }).join(' / ');

/** 描述 + 时间等文本组合展示，空值自动忽略 */
export const joinText = (...values: unknown[]) =>
  values
    .map((value) => {
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
      return '';
    })
    .filter(Boolean)
    .join(' ') || '--';

/** 三相数据：优先取数组字段，否则按 A/B/C 三个键读取 */
const readPhaseValues = (
  raw: Record<string, any>,
  keys: [string, string, string],
  arrayKey: string,
): (number | null)[] => {
  const array = raw[arrayKey];
  if (Array.isArray(array)) {
    return Array.from({ length: 3 }, (_, index) => toNumberOrNull(array[index]));
  }
  return keys.map((key) => toNumberOrNull(raw[key]));
};

/**
 * 用电量监测终端推送 → 看板设备字段。
 * 字段映射与网页版 emims 返回表格保持一致：
 * voltage1~3 / electricity1~3 / power1~3 / RPower1~3 / PowerFactor1~3。
 */
export function toTerminalPatch(
  payload: ElectricDeviceData,
): Partial<BoardTerminalItem> {
  if (payload.type === 'online') return { online: true };
  if (payload.type === 'offline') {
    return { online: false, open: false, warn: false };
  }

  const raw = (payload.data ?? {}) as Record<string, any>;
  const patch: Partial<BoardTerminalItem> = {
    online: typeof raw.online === 'boolean' ? raw.online : true,
    open: typeof raw.open === 'boolean' ? raw.open : false,
    warn: Boolean(raw.warn ?? raw.isWarn),
    runDescription:
      typeof raw.runDescription === 'string'
        ? raw.runDescription
        : typeof payload.description === 'string'
          ? payload.description
          : '',
    phase3Voltage: readPhaseValues(
      raw,
      ['voltage1', 'voltage2', 'voltage3'],
      'voltage',
    ),
    phase3Electricity: readPhaseValues(
      raw,
      ['electricity1', 'electricity2', 'electricity3'],
      'electricity',
    ),
    phase3Power: readPhaseValues(
      raw,
      ['power1', 'power2', 'power3'],
      'power',
    ),
    phase3ReactivePower: readPhaseValues(
      raw,
      ['RPower1', 'RPower2', 'RPower3'],
      'RPower',
    ),
    phase3PowerFactor: readPhaseValues(
      raw,
      ['PowerFactor1', 'PowerFactor2', 'PowerFactor3'],
      'PowerFactor',
    ),
  };
  if (Array.isArray(raw.loops)) {
    patch.loops = raw.loops.map(Boolean);
  }
  if (typeof payload.deviceName === 'string' && payload.deviceName.trim()) {
    patch.name = payload.deviceName;
  }
  return patch;
}

/** 按 did / sn 匹配该设备的最新推送 */
export function pickTerminalPush(
  payloads: Record<string, ElectricDeviceData>,
  terminal: BoardTerminalItem,
): ElectricDeviceData | undefined {
  return payloads[`d:${terminal.id}`] ?? payloads[`s:${terminal.sn}`];
}
