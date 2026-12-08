import request from '@/utils/request';

/**
 * 分页查询电量设备运行数据
 * 接口文档：设备运行数据相关接口文档（/smart/emims/terminal/data/query/list）
 */
export interface ElectricRunDataParams {
  /** 设备ID，不传或传0表示不限设备 */
  terminalId?: number;
  /** 是否为报警数据，不传表示不限 */
  isAlarm?: boolean;
  current: number;
  page_size: number;
  /** 开始时间，按入库时间过滤，格式：yyyy-MM-dd HH:mm:ss */
  startTime?: string;
  /** 结束时间，按入库时间过滤，格式：yyyy-MM-dd HH:mm:ss */
  endTime?: string;
}

/** A/B/C 三相数据数组，无数据的相为 null */
export type ElectricPhaseValues = (number | null)[];

export interface ElectricRunData {
  id: number;
  sn: string;
  name: string;
  softWare: string;
  hardWare: string;
  /** 网络类型：0-未安装，1-NB-Lot，2-4G-CAT1，3-4G-LTE，4-GSM */
  networkModel: number;
  sim: string;
  temperature: number;
  networkSignal: number;
  voltage: ElectricPhaseValues;
  electricity: ElectricPhaseValues;
  power: ElectricPhaseValues;
  powerTotal: number;
  consumption: ElectricPhaseValues;
  total: number;
  appPower: ElectricPhaseValues;
  appPowerTotal: number;
  rPower: ElectricPhaseValues;
  rPowerTotal: number;
  paEnergy: ElectricPhaseValues;
  paEnergyTotal: number;
  naEnergy: ElectricPhaseValues;
  naEnergyTotal: number;
  rEnergy: ElectricPhaseValues;
  rEnergyTotal: number;
  powerFactor: ElectricPhaseValues;
  powerFactorTotal: number;
  qrEnergy1: number;
  qrEnergy2: number;
  qrEnergy3: number;
  qrEnergy4: number;
  frequency: number;
  ioInStatus: boolean;
  ioOutStatus: boolean;
  voltageFlag: boolean[];
  mode: number;
  modeName: string;
  controlMode: number;
  controlModeName: string;
  lastAlarmStatus: number;
  currentAlarmStatus: number;
  /** 数据类型：1-检测返回，2-主动上报，3-黑匣子记录，4-离线补录 */
  dataType: number;
  reportType: number;
  reportTypeName: string;
  isAlarm: boolean;
  alarmDesc: string;
  controlTime: string;
  reportTime: string;
  deviceTime: string;
  createdAt: string;
  loops: boolean[];
  ios: boolean[];
}

export interface ElectricRunDataResponse {
  code: number;
  success?: boolean;
  message?: string;
  total?: number;
  data?: ElectricRunData[];
}

export const DATA_TYPE_NAMES: Record<number, string> = {
  1: '检测返回',
  2: '主动上报',
  3: '黑匣子记录',
  4: '离线补录',
};

export const NETWORK_MODEL_NAMES: Record<number, string> = {
  0: '未安装',
  1: 'NB-Lot',
  2: '4G-CAT1',
  3: '4G-LTE',
  4: 'GSM',
};

export const getElectricRunDataList = (
  params: ElectricRunDataParams,
): Promise<ElectricRunDataResponse> =>
  request('/smart/emims/terminal/data/query/list', {
    method: 'post',
    body: params,
  });
