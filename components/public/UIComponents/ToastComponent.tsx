import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastOptions {
  title?: string;
  message: string;
  duration?: number;
}

interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  message: string;
  duration: number;
}

interface ToastStore {
  toast: ToastItem | null;
  show: (toast: Omit<ToastItem, 'id'>) => void;
  hide: (id: number) => void;
}

const useToastStore = create<ToastStore>((set) => ({
  toast: null,
  show: (toast) => set({ toast: { ...toast, id: Date.now() + Math.random() } }),
  hide: (id) =>
    set((state) => (state.toast?.id === id ? { toast: null } : state)),
}));

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

const TOAST_PALETTE: Record<
  ToastType,
  { background: string; border: string; text: string; icon: string; iconName: IconName }
> = {
  success: {
    background: '#F0FDF4',
    border: '#BBF7D0',
    text: '#166534',
    icon: '#10B981',
    iconName: 'check-circle',
  },
  error: {
    background: '#FEF2F2',
    border: '#FECACA',
    text: '#991B1B',
    icon: '#EF4444',
    iconName: 'error-outline',
  },
  warning: {
    background: '#FFFBEB',
    border: '#FDE68A',
    text: '#92400E',
    icon: '#F59E0B',
    iconName: 'warning-amber',
  },
  info: {
    background: '#EFF6FF',
    border: '#BFDBFE',
    text: '#1E40AF',
    icon: '#3B82F6',
    iconName: 'info-outline',
  },
};

export const ToastHost = () => {
  const toast = useToastStore((state) => state.toast);
  const hide = useToastStore((state) => state.hide);
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;

    translateY.setValue(-120);
    opacity.setValue(0);
    AccessibilityInfo.announceForAccessibility(
      `${toast.title} ${toast.message}`
    );

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -120,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) hide(toast.id);
      });
    }, toast.duration);

    return () => clearTimeout(timer);
  }, [toast?.id]);

  if (!toast) return null;

  const palette = TOAST_PALETTE[toast.type];

  return (
    <View
      pointerEvents="none"
      style={[styles.host, { top: insets.top + 12 }]}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: palette.background,
            borderColor: palette.border,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <MaterialIcons name={palette.iconName} size={26} color={palette.icon} />
        <View style={styles.content}>
          <Text style={[styles.title, { color: palette.text }]}>
            {toast.title}
          </Text>
          <Text style={[styles.message, { color: palette.text }]}>
            {toast.message}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
};

export const useCustomToast = () => {
  const show = useToastStore((state) => state.show);

  return {
    showSuccess: ({ title = '成功', message, duration = 3000 }: ToastOptions) =>
      show({ type: 'success', title, message, duration }),
    showError: ({ title = '错误', message, duration = 3000 }: ToastOptions) =>
      show({ type: 'error', title, message, duration }),
    showWarning: ({ title = '警告', message, duration = 3000 }: ToastOptions) =>
      show({ type: 'warning', title, message, duration }),
    showInfo: ({ title = '提示', message, duration = 3000 }: ToastOptions) =>
      show({ type: 'info', title, message, duration }),
  };
};

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 9999,
    elevation: 9999,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  message: {
    fontSize: 13,
    marginTop: 2,
    opacity: 0.9,
  },
});
