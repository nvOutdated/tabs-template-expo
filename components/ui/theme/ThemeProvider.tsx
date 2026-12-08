"use client";

import { themeColors } from "@/constants/themeColors";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { View } from "react-native";
import { themeVars } from "./themeConfig";

export type Theme = "light" | "dark" | "blue" | "yellow" | "pink" | "green";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// 暂时只保留浅色 / 深色两种主题
const themeOrder: Theme[] = ["light", "dark"];

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    (async () => {
      const savedTheme = (await AsyncStorage.getItem("theme")) as Theme | null;
      if (savedTheme && themeOrder.includes(savedTheme)) {
        setTheme(savedTheme);
      } else if (savedTheme) {
        // 旧的多主题值统一回落到浅色
        setTheme("light");
        AsyncStorage.setItem("theme", "light");
      }
    })();
  }, []);

  const toggleTheme = () => {
    const currentIndex = themeOrder.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themeOrder.length;
    const newTheme = themeOrder[nextIndex];
    setTheme(newTheme);
    AsyncStorage.setItem("theme", newTheme);
  };

  const changeTheme = (newTheme: Theme) => {
    setTheme(newTheme);
    AsyncStorage.setItem("theme", newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme: changeTheme }}>
      <View style={[themeVars[theme], { flex: 1 }]}>{children}</View>
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export const useCurrentTheme = () => {
  const { theme } = useTheme();
  return themeColors[theme as keyof typeof themeColors];
};
