import {
  getServerFileUrl,
  getServerHttpUrl,
  getServerWsUrl,
  resolveServer,
  saveAccessServer,
  SERVER_ADDRESSES,
  ServerAddress,
} from "@/constants/defaultConfig";
import { useGlobalStore } from "@/store/globalStateStore";
import {
  getCustomServers,
  saveCustomServers,
  saveToken,
  saveUserInfo,
  useAccessAddressState,
} from "@/utils/useStorageState";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// 比较两个服务器三项完整地址是否一致
const sameEndpoints = (a: ServerAddress, b: ServerAddress) =>
  getServerHttpUrl(a) === getServerHttpUrl(b) &&
  getServerWsUrl(a) === getServerWsUrl(b) &&
  getServerFileUrl(a) === getServerFileUrl(b);

const isValidIp = (ip: string) => {
  const parts = ip.split(".");
  return (
    parts.length === 4 &&
    parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)
  );
};

const isValidPort = (port: string) =>
  /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535;

/**
 * 解析完整地址，支持 “IP:端口” 或 “http://IP:端口”
 * 返回标准化的地址与拆分后的 host/port
 */
const parseAddress = (input: string, defaultScheme: string) => {
  let value = input.trim();
  if (!value) return null;

  let scheme = defaultScheme;
  const schemeMatch = value.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//);
  if (schemeMatch) {
    scheme = schemeMatch[1].toLowerCase();
    value = value.slice(schemeMatch[0].length);
  }
  value = value.replace(/\/+$/, "");

  const lastColon = value.lastIndexOf(":");
  if (lastColon <= 0) return null;
  const host = value.slice(0, lastColon);
  const port = value.slice(lastColon + 1);
  if (!isValidIp(host) || !isValidPort(port)) return null;

  return { scheme, host, port, url: `${scheme}://${host}:${port}` };
};

export default function ChangeIp() {
  const [currentAddress] = useAccessAddressState();
  const setCurrentServer = useGlobalStore((state) => state.setCurrentServer);
  const storeCurrentServer = useGlobalStore((state) => state.currentServer);

  // 本地已保存的服务器配置（用于迁移旧数据）
  const savedServer = useMemo(
    () => resolveServer(currentAddress[1]),
    [currentAddress],
  );
  const currentServer = storeCurrentServer || savedServer;

  const [customServers, setCustomServers] = useState<ServerAddress[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tip, setTip] = useState("");

  // 新增/编辑弹窗
  const [formVisible, setFormVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [httpAddr, setHttpAddr] = useState(
    getServerHttpUrl(SERVER_ADDRESSES[0]),
  );
  const [wsAddr, setWsAddr] = useState(getServerWsUrl(SERVER_ADDRESSES[0]));
  const [fileAddr, setFileAddr] = useState(
    getServerFileUrl(SERVER_ADDRESSES[0]),
  );

  // 删除确认弹窗
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  // 读取自定义服务器列表；若旧版本保存过单个自定义地址，自动并入列表
  useEffect(() => {
    if (currentAddress[0]) return;
    let active = true;
    const load = async () => {
      const stored = await getCustomServers();
      const savedIsCustom = !!(
        savedServer.httpUrl ||
        savedServer.wsUrl ||
        savedServer.fileUrl
      );
      const alreadyIn = stored.some((s) => sameEndpoints(s, savedServer));
      const next =
        savedIsCustom && !alreadyIn ? [savedServer, ...stored] : stored;
      if (!active) return;
      setCustomServers(next);
      setLoaded(true);
      if (next !== stored) {
        await saveCustomServers(next);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [currentAddress, savedServer]);

  // 选中服务器并持久化（仅记录，不跳转）
  const applyServer = async (server: ServerAddress) => {
    await saveAccessServer(server);
    setCurrentServer(server);
    await saveToken(null);
    await saveUserInfo(null);
  };

  const resetForm = () => {
    setEditingIndex(null);
    setName("");
    setHttpAddr(getServerHttpUrl(SERVER_ADDRESSES[0]));
    setWsAddr(getServerWsUrl(SERVER_ADDRESSES[0]));
    setFileAddr(getServerFileUrl(SERVER_ADDRESSES[0]));
  };

  const closeForm = () => {
    setFormVisible(false);
    resetForm();
  };

  const openAddForm = () => {
    resetForm();
    setTip("");
    setFormVisible(true);
  };

  const openEditForm = (index: number) => {
    const server = customServers[index];
    setEditingIndex(index);
    setName(server.name);
    setHttpAddr(getServerHttpUrl(server));
    setWsAddr(getServerWsUrl(server));
    setFileAddr(getServerFileUrl(server));
    setFormVisible(true);
  };

  // 保存（新增或修改）：写入列表并设为当前地址，停留在当前页面
  const handleSave = async () => {
    const http = parseAddress(httpAddr, "http");
    const ws = parseAddress(wsAddr, "ws");
    const file = parseAddress(fileAddr, "http");

    if (!http) {
      Alert.alert(
        "提示",
        "HTTP 地址格式不正确，请填写 IP:端口，例如 192.168.1.180:48099",
      );
      return;
    }
    if (!ws) {
      Alert.alert(
        "提示",
        "WS 地址格式不正确，请填写 IP:端口，例如 192.168.1.180:38400",
      );
      return;
    }
    if (!file) {
      Alert.alert(
        "提示",
        "FILE 地址格式不正确，请填写 IP:端口，例如 192.168.1.180:48095",
      );
      return;
    }

    const server: ServerAddress = {
      name: name.trim() || `自定义 ${http.host}`,
      ip: http.host,
      httpPort: http.port,
      wsPort: ws.port,
      filePort: file.port,
      httpUrl: http.url,
      wsUrl: ws.url,
      fileUrl: file.url,
    };

    const next =
      editingIndex === null
        ? [...customServers, server]
        : customServers.map((item, index) =>
            index === editingIndex ? server : item,
          );

    await saveCustomServers(next);
    setCustomServers(next);
    await saveAccessServer(server);
    setCurrentServer(server);

    closeForm();
    setTip(`已保存“${server.name}”，并设为当前地址`);
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    const index = deleteIndex;
    const target = customServers[index];
    setDeleteIndex(null);

    const next = customServers.filter((_, i) => i !== index);
    await saveCustomServers(next);
    setCustomServers(next);

    if (editingIndex === index) {
      closeForm();
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }

    // 删除的是当前地址时，自动切换到剩余的第一个
    if (sameEndpoints(currentServer, target)) {
      const fallback = next[0] || SERVER_ADDRESSES[0];
      await saveAccessServer(fallback);
      setCurrentServer(fallback);
      setTip(`已切换到“${fallback.name}”`);
    }
  };

  const renderServerInfo = (server: ServerAddress) => (
    <>
      <Text className="font-medium">{server.name}</Text>
      <Text className="text-gray-600">HTTP: {getServerHttpUrl(server)}</Text>
      <Text className="text-gray-600">WS: {getServerWsUrl(server)}</Text>
      <Text className="text-gray-600">FILE: {getServerFileUrl(server)}</Text>
    </>
  );

  const inputClass =
    "flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-black";

  return (
    <>
      <StatusBar
        backgroundColor="transparent"
        translucent={true}
        barStyle="dark-content"
      />
      <ScrollView
        className="flex-1 bg-white"
        keyboardShouldPersistTaps="handled"
      >
        <View className="p-4">
          <Text className="text-lg font-bold mb-1">选择服务器地址</Text>

          {SERVER_ADDRESSES.map((server) => {
            const selected = sameEndpoints(server, currentServer);
            return (
              <TouchableOpacity
                key={server.name}
                className={`p-4 mb-2 rounded-lg border ${
                  selected
                    ? "bg-blue-100 border-blue-500"
                    : "bg-gray-50 border-gray-200"
                }`}
                onPress={() => applyServer(server)}
              >
                {renderServerInfo(server)}
              </TouchableOpacity>
            );
          })}

          <View className="flex-row items-center justify-between mt-6 mb-3">
            <Text className="text-lg font-bold">自定义服务器</Text>
            <TouchableOpacity
              onPress={openAddForm}
              className="px-3 py-1 bg-blue-500 rounded"
            >
              <Text className="text-white text-sm">新增</Text>
            </TouchableOpacity>
          </View>

          {loaded && customServers.length === 0 && (
            <Text className="text-gray-400 text-sm mb-2">
              暂无自定义服务器，点击“新增”添加
            </Text>
          )}

          {customServers.map((server, index) => {
            const selected = sameEndpoints(server, currentServer);
            return (
              <View
                key={`${server.name}-${index}`}
                className={`mb-2 rounded-lg border ${
                  selected
                    ? "bg-blue-100 border-blue-500"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <TouchableOpacity
                  className="p-4 pb-2"
                  onPress={() => applyServer(server)}
                >
                  {renderServerInfo(server)}
                </TouchableOpacity>
                <View className="flex-row justify-end px-4 pb-3">
                  <TouchableOpacity
                    onPress={() => openEditForm(index)}
                    className="px-3 py-1 rounded bg-white border border-gray-300 mr-2"
                  >
                    <Text className="text-gray-700 text-sm">编辑</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setDeleteIndex(index)}
                    className="px-3 py-1 rounded border bg-white border-red-300"
                  >
                    <Text className="text-sm text-red-500">删除</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          {tip !== "" && (
            <Text className="text-green-600 text-sm mt-2">{tip}</Text>
          )}

          <Text className="text-gray-400 text-xs mt-3 mb-6">
            三个地址可填写不同 IP，格式为 IP:端口（可省略 http:// 或
            ws://）；保存后可继续添加其他服务器，下次启动 APP 默认按当前地址访问
          </Text>
        </View>
      </ScrollView>

      {/* 新增/编辑弹窗 */}
      <Modal
        visible={formVisible}
        transparent
        animationType="fade"
        onRequestClose={closeForm}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View
            style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
            className="flex-1 justify-center px-6"
          >
            <View className="bg-white rounded-xl p-5">
              <Text className="text-lg font-bold mb-4">
                {editingIndex === null
                  ? "新增自定义服务器"
                  : "编辑自定义服务器"}
              </Text>

              <View className="flex-row items-center mb-3">
                <Text className="w-16 text-gray-600">名称</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={`自定义 ${SERVER_ADDRESSES[0].ip}`}
                  autoCapitalize="none"
                  autoCorrect={false}
                  className={inputClass}
                />
              </View>

              <View className="flex-row items-center mb-3">
                <Text className="w-16 text-gray-600">HTTP</Text>
                <TextInput
                  value={httpAddr}
                  onChangeText={setHttpAddr}
                  placeholder="192.168.1.180:48099"
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  autoCorrect={false}
                  className={inputClass}
                />
              </View>

              <View className="flex-row items-center mb-3">
                <Text className="w-16 text-gray-600">WS</Text>
                <TextInput
                  value={wsAddr}
                  onChangeText={setWsAddr}
                  placeholder="192.168.1.180:38400"
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  autoCorrect={false}
                  className={inputClass}
                />
              </View>

              <View className="flex-row items-center mb-4">
                <Text className="w-16 text-gray-600">FILE</Text>
                <TextInput
                  value={fileAddr}
                  onChangeText={setFileAddr}
                  placeholder="192.168.1.180:48095"
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  autoCorrect={false}
                  className={inputClass}
                />
              </View>

              <Text className="text-gray-400 text-xs mb-3">
                格式为 IP:端口，可省略 http:// 或 ws://
              </Text>

              <View className="flex-row">
                <TouchableOpacity
                  onPress={closeForm}
                  className="flex-1 bg-gray-200 rounded-lg p-3 items-center"
                >
                  <Text className="text-gray-700 font-medium">取消</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  className="flex-1 bg-blue-500 rounded-lg p-3 items-center ml-2"
                >
                  <Text className="text-white font-medium">
                    {editingIndex === null ? "保存" : "保存修改"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* 删除确认弹窗 */}
      <Modal
        visible={deleteIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteIndex(null)}
      >
        <View
          style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
          className="flex-1 justify-center px-8"
        >
          <View className="bg-white rounded-xl p-5">
            <Text className="text-lg font-bold mb-2">删除服务器</Text>
            <Text className="text-gray-600 mb-5">
              确定删除
              {deleteIndex !== null && customServers[deleteIndex]
                ? `“${customServers[deleteIndex].name}”`
                : "该服务器"}
              吗？
            </Text>
            <View className="flex-row">
              <TouchableOpacity
                onPress={() => setDeleteIndex(null)}
                className="flex-1 bg-gray-200 rounded-lg p-3 items-center"
              >
                <Text className="text-gray-700 font-medium">取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={confirmDelete}
                className="flex-1 bg-red-500 rounded-lg p-3 items-center ml-2"
              >
                <Text className="text-white font-medium">删除</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
