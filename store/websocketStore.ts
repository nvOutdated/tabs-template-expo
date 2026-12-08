import {
  ElectricDeviceData,
  MessageHandler,
  MessageQueue,
  MessageType,
  WebSocketState
} from "@/types/websocket";
import { WebSocketMessage, websocketManager } from "@/utils/websocket";
import { create } from "zustand";

// 添加节流函数
const throttle = <T extends (...args: any[]) => any>(func: T, limit: number) => {
  let inThrottle: boolean;
  return function(this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  }
};

// 添加防抖函数
const debounce = <T extends (...args: any[]) => any>(func: T, wait: number) => {
  let timeout: ReturnType<typeof setTimeout>;
  return function(this: any, ...args: Parameters<T>) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  }
};

// 创建消息队列
const messageQueue: MessageQueue = {
  messages: [],
  isProcessing: false
};

// 创建消息处理器
const createMessageHandlers = (set: any): MessageHandler[] => [
  {
    type: MessageType.SINGLE_CONTROL_RESP,
    handle: (message: WebSocketMessage) => {
      set({ WS_SingleControlResp_Data: message.device_content });
    }
  },
  {
    type: MessageType.DATA_CHANGE,
    handle: (message: WebSocketMessage) => {
      set({ WS_SmartLight_Data: message.device_content });
    }
  },
  {
    type: MessageType.WARNING,
    handle: (message: WebSocketMessage) => {
      console.log(message,"收到报警消息");
      
      set({ WS_SmartLight_Data: message.device_content });
    }
  },
  {
    type: MessageType.ONLINE,
    handle: (message: WebSocketMessage) => {
      set({ WS_SmartLight_Data: message.device_content });
    }
  },
  {
    type: MessageType.OFFLINE,
    handle: (message: WebSocketMessage) => {
      set({ WS_SmartLight_Data: message.device_content });
    }
  },
  {
    type: MessageType.CENTRAL_PARAMS_RESP,
    handle: (message: WebSocketMessage) => {
      set({ WS_CentralParamsResp_Data: message.device_content });
    }
  },
  {
    type: MessageType.SINGLE_DATETIME_RESP,
    handle: (message: WebSocketMessage) => {
      set({ WS_SingleDatetimeResp_Data: message.device_content });
    }
  },
  {
    type: MessageType.SWITCH_AUTO_RESP,
    handle: (message: WebSocketMessage) => {
      set({ WS_SwitchAutoResp_Data: message.device_content });
    }
  },
  {
    type: MessageType.DETECT_DATETIME_PARAMS_RESP,
    handle: (message: WebSocketMessage) => {
      set({ WS_DetectDatetimeParamsResp_Data: message.device_content });
    }
  },
];

// 处理消息队列的函数
const processMessageQueue = async (
  handlers: MessageHandler[],
  set: (
    state:
      | Partial<WebSocketState>
      | ((prev: WebSocketState) => Partial<WebSocketState>),
  ) => void,
) => {
  if (messageQueue.isProcessing || messageQueue.messages.length === 0) return;
  messageQueue.isProcessing = true;
  try {
    while (messageQueue.messages.length > 0) {
      const message = messageQueue.messages.shift();
      const deviceContent = message?.device_content;
      const deviceType = deviceContent?.type;
      const isSmartLight = message?.service_name === "smart-light";
      // 用电量监测终端（emims）：上下线 / 数据上报 / 检测数据返回
      const isElectricDevice =
        typeof message?.service_name === "string" &&
        message.service_name.includes("emims");
      // 电量设备报警可能以 warning 消息推送，同样需要参与处理
      const isElectricWarning =
        isElectricDevice && message?.message_type === "warning";
      if (
        (isSmartLight || isElectricDevice) &&
        (message?.message_type === "device" || isElectricWarning) &&
        deviceContent &&
        typeof deviceContent === 'object' &&
        (typeof deviceType === 'string' || isElectricDevice)
      ) {
        // 记录最新推送，看板页面据此刷新设备状态与数据
        if (
          isElectricDevice ||
          (typeof deviceType === "string" && deviceType.startsWith("emims"))
        ) {
          const content = deviceContent as ElectricDeviceData;
          // 同时按 did / sn 建索引，兼容看板设备分别用 id 或 sn 匹配
          const keys: string[] = [];
          if (content.did !== undefined && content.did !== null) {
            keys.push(`d:${content.did}`);
          }
          if (content.sn) {
            keys.push(`s:${content.sn}`);
          }
          set(state => {
            if (!keys.length) return { WS_ElectricDevice_Data: content };
            const electricDeviceDataByKey = {
              ...state.electricDeviceDataByKey,
            };
            keys.forEach(key => {
              electricDeviceDataByKey[key] = content;
            });
            return { WS_ElectricDevice_Data: content, electricDeviceDataByKey };
          });
        }
        const handler =
          typeof deviceType === 'string'
            ? handlers.find(h => h.type === deviceType)
            : undefined;
        if (handler) {
          handler.handle(message);
        }
      }
      // 添加小延迟，避免处理过快
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  } catch (error) {
    console.error('处理消息队列时出错:', error);
  } finally {
    messageQueue.isProcessing = false;
  }
};

export const useWebSocketStore = create<WebSocketState>((set) => {
  // 创建消息处理器
  const handlers = createMessageHandlers(set);
  
  // 使用节流包装消息处理函数
  const throttledProcessQueue = throttle(
    () => processMessageQueue(handlers, set),
    100,
  );

  return {
    isConnected: false,
    error: null,
    WS_SmartLight_Data: null,
    WS_ElectricDevice_Data: null,
    electricDeviceDataByKey: {},
    WS_SingleControlResp_Data: null,
    WS_CentralParamsResp_Data: null,
    WS_SingleDatetimeResp_Data: null,
    WS_SwitchAutoResp_Data: null,
    WS_DetectDatetimeParamsResp_Data: null,
    init: () => {
      websocketManager.reset();
     
      websocketManager.addStatusHandler((isConnected) => {
        set({ isConnected });
      });

      // 使用节流处理的消息处理器
      const messageHandler = (message: WebSocketMessage) => {
        messageQueue.messages.push(message);
        throttledProcessQueue();
      };
     
      websocketManager.addMessageHandler(messageHandler);
      websocketManager.init();
    },

    disconnect: () => {
      websocketManager.disconnect();
      websocketManager.reset();
      set({
        isConnected: false,
        error: null,
        WS_SmartLight_Data: null,
        WS_ElectricDevice_Data: null,
        electricDeviceDataByKey: {},
      });
      // 清空消息队列
      messageQueue.messages = [];
      messageQueue.isProcessing = false;
    },

    sendMessage: (message: string) => {
      websocketManager.send(message);
    },
  };
});
