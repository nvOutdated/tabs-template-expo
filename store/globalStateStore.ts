import { getAccessServer, getServerFileUrl, getServerHttpUrl, getServerWsUrl, SERVER_ADDRESSES } from '@/constants/defaultConfig'
import { create } from 'zustand'

interface GlobalState {
    currentServer: typeof SERVER_ADDRESSES[0] | null
    setCurrentServer: (server: typeof SERVER_ADDRESSES[0]) => void
    initializeServer: () => Promise<void>
}

export const useGlobalStore = create<GlobalState>((set) => ({
    currentServer: null,
    setCurrentServer: (server) => set({ currentServer: server }),
    initializeServer: async () => {
        // 按本地最新保存的地址（固定或自定义）初始化
        const server = await getAccessServer()
        set({ currentServer: server })
    }
}))

// 导出一个同步获取当前服务器地址的函数
export const getCurrentServer = () => {
    const store = useGlobalStore.getState()
    return store.currentServer || SERVER_ADDRESSES[0]
}

// 导出一个同步获取当前服务器URL的函数
export const getCurrentBaseUrl = () => {
    return getServerHttpUrl(getCurrentServer())
}

// 导出一个同步获取当前服务器WebSocket URL的函数
export const getCurrentBaseWs = () => {
    return getServerWsUrl(getCurrentServer())
}

export const getCurrentFileUrl = () => {
    return getServerFileUrl(getCurrentServer())
} 
