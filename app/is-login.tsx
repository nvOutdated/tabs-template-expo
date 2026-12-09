import Icon from "@expo/vector-icons/FontAwesome";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// import { useAuthStore } from "@/store/auther";
import { useCustomToast } from "@/components/public/UIComponents/ToastComponent";
import { getCurrentBaseUrl, useGlobalStore } from "@/store/globalStateStore";
import { getServerHttpUrl } from "@/constants/defaultConfig";
import { boardGradient } from "@/constants/themeColors";
import { getUserInfo, saveToken, saveUserInfo } from "@/utils/useStorageState";
import { router } from "expo-router";
import { md5 } from "js-md5";
const logo = require("@/assets/images/loginLogo/logo.png");
// const md5 = require('md5');
// const default_url = 'http://182.99.177.29:48099'
export default function LoginIndex() {
  // const {init}  = useWebSocketStore()
  const { showError } = useCustomToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberPassword, setRememberPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // 订阅当前服务器，切换地址后返回登录页立即生效
  const currentServer = useGlobalStore((state) => state.currentServer);
  const DEFAULT_BASE_URL = currentServer
    ? getServerHttpUrl(currentServer)
    : getCurrentBaseUrl();
  const loginForm = {
    username: "",
    password: "",
    grant_type: "password",
    client_id: "6eafe0d2-f2ab-4cdb-b829-6d4555c60b41",
    client_secret: "123456",
  };

  // 从存储中获取保存的用户信息
  useEffect(() => {
    const loadStoredUserInfo = async () => {
      const storedInfo = await getUserInfo();
      if (storedInfo) {
        setUsername(storedInfo.name);
        setPassword(storedInfo.password);
        setRememberPassword(true);
      }
    };
    loadStoredUserInfo();
  }, []);

  const login = async () => {
    if (isLoading) return;
    setIsLoading(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    let success = false;
    try {
      loginForm.username = username;
      loginForm.password = md5(password);
      const formBody = Object.keys(loginForm)
        .map(
          (key) =>
            encodeURIComponent(key) +
            "=" +
            encodeURIComponent(loginForm[key as keyof typeof loginForm]),
        )
        .join("&");

      console.log(
        "Login attempt with URL:",
        `${DEFAULT_BASE_URL}/smart/auth/token`,
      );

      const response = await fetch(`${DEFAULT_BASE_URL}/smart/auth/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: formBody,
        signal: controller.signal,
      });

      const responseText = await response.text();
      console.log("Response status:", response.status);
      console.log("Response text:", responseText);

      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        // console.error("Failed to parse response:", e);
        showError({
          title: "登录失败",
          message: "服务器响应格式错误",
        });
        return;
      }

      if (response.ok) {
        if (rememberPassword) {
          await saveUserInfo({ name: username, password: password });
        } else {
          await saveUserInfo({ name: username, password: "" });
        }

        if (responseData && responseData.access_token) {
          await saveToken(responseData.access_token);
          success = true;
          console.log("Login successful, token saved");

          setTimeout(() => {
            router.replace("/(logging-in)/(tabs)/(dataBoard)");
          }, 500);
        } else {
          // console.error("No access token in response:", responseData);
          showError({
            title: "登录失败",
            message: "服务器响应缺少必要信息",
          });
        }
      } else {
        const errorMessage =
          responseData?.error_description ||
          responseData?.error ||
          "用户名或密码错误";
        // console.error("Login failed:", errorMessage);
        showError({
          title: "登录失败",
          message: errorMessage,
        });
      }
    } catch (error) {
      console.error("Login request error:", error);
      const isTimeout = (error as Error)?.name === "AbortError";
      showError({
        title: "登录失败",
        message: isTimeout
          ? "网络请求超时，请检查网络连接或稍后再试"
          : `网络请求错误，请检查网络连接或稍后再试${DEFAULT_BASE_URL},${error}`,
      });
    } finally {
      clearTimeout(timeoutId);
      if (!success) setIsLoading(false);
    }
  };

  // 在组件顶部添加 ref
  const passwordInputRef = useRef<TextInput>(null);

  const handleLongPressLogo = () => {
    router.push("/change-ip");
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      <LinearGradient
        style={[
          styles.gradient,
          {
            paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
          },
        ]}
        colors={boardGradient.dark}
        start={[0, 1]}
        end={[1, 0]}
      >
        <StatusBar backgroundColor="transparent" translucent={true} />
        <View style={styles.logoWrapper}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <View style={styles.companyTextWrapper}>
            <Text style={styles.companyName}>四川蜀道华晟建设有限公司</Text>
            <Text style={styles.companyNameEn}>
              SICHUAN SHUDAO HUASHENG CONSTRUCTION CO., LTD.
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onLongPress={handleLongPressLogo}
          delayLongPress={2000}
          activeOpacity={0.7}
          style={styles.avatarWrapper}
        >
          <View style={styles.avatar}>
            <Icon name="user" size={36} color="#fff" />
          </View>
        </TouchableOpacity>
        <View style={styles.card}>
          <Text style={styles.title}>用户登录</Text>
          <View style={styles.inputContainer}>
            <View style={styles.inputWithIcon}>
              <Icon name="user" size={20} color="#fff" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="用户名"
                placeholderTextColor="#aaa"
                value={username}
                onChangeText={setUsername}
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
              />
            </View>
            <View style={styles.inputWithIcon}>
              <Icon name="lock" size={20} color="#fff" style={styles.icon} />
              <TextInput
                ref={passwordInputRef}
                style={styles.input}
                placeholder="密码"
                placeholderTextColor="#aaa"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={() => {
                  // 可选：在这里处理登录逻辑
                  // login();
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Icon
                  name={showPassword ? "eye" : "eye-slash"}
                  size={20}
                  color="#fff"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.rememberContainer}>
              <Switch
                value={rememberPassword}
                onValueChange={setRememberPassword}
                trackColor={{ false: "#767577", true: "#81b0ff" }}
                thumbColor={rememberPassword ? "#007AFF" : "#f4f3f4"}
              />
              <Text style={styles.rememberText}>记住密码</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={login}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>登录</Text>
            )}
          </TouchableOpacity>
        </View>
        {/*  <View style={styles.footer}>
          <Text style={styles.footerText}>
            Created By XDD 2025-{new Date().getFullYear()}.
          </Text>
        </View> */}
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logoWrapper: {
    width: "100%",
    paddingHorizontal: 24,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 48,
    height: 48,
    marginRight: 6,
  },
  companyTextWrapper: {
    flexShrink: 1,
  },
  companyName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    letterSpacing: 0.5,
  },
  companyNameEn: {
    fontSize: 8,
    color: "rgba(255, 255, 255, 0.85)",
    textAlign: "center",
    marginTop: 8,
    letterSpacing: 0.5,
  },
  avatarWrapper: {
    marginBottom: 20,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderRadius: 20,
    padding: 25,
    width: "85%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginVertical: 20,
    textAlign: "center",
    color: "#fff",
  },
  inputContainer: {
    width: "100%",
    marginBottom: 20,
  },
  input: {
    flex: 1,
    height: "100%",
    color: "#fff",
    fontSize: 16,
    paddingVertical: 0,
    includeFontPadding: false, // Android
    textAlignVertical: "center", // Android
  },
  button: {
    backgroundColor: "#007AFF",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    width: "100%",
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: 10,
    paddingLeft: 15,
    marginBottom: 15,
    height: 55,
  },
  icon: {
    marginRight: 10,
  },
  footer: {
    marginTop: 30,
  },
  footerText: {
    color: "#fff",
    fontSize: 14,
  },
  rememberContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  rememberText: {
    color: "#fff",
    marginLeft: 10,
    fontSize: 14,
  },
  eyeIcon: {
    padding: 10,
  },
});
