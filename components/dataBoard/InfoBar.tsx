import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export type InfoIconName = ComponentProps<typeof Ionicons>['name'];

export interface InfoBarItem {
  label: string;
  value: string;
  unit?: string;
  icon: InfoIconName;
  /** 每个胶囊的背景渐变色：依次为起始色、结束色（十六进制，可带 alpha） */
  colors: [string, string];
}

const hexToRgba = (hex: string, alpha: number) => {
  const value = hex.replace('#', '').slice(0, 6);
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** 顶部系统/项目概览：3 列 2 行的半透明渐变胶囊 */
export default function InfoBar({ items }: { items: InfoBarItem[] }) {
  return (
    <View style={styles.grid}>
      {items.map(({ label, value, unit, icon, colors: [from, to] }) => {
        // 主题色取起始色并去掉 alpha，用于图标、数值与边框
        const color = `#${from.replace('#', '').slice(0, 6)}`;
        return (
          <View style={styles.cell} key={label}>
            <LinearGradient
              colors={[from, to]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[styles.pill, { borderColor: hexToRgba(color, 0.45) }]}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    borderColor: hexToRgba(color, 0.55),
                    backgroundColor: hexToRgba(color, 0.16),
                  },
                ]}
              >
                <Ionicons name={icon} size={14} color={color} />
              </View>
              <View style={styles.textWrap}>
                <Text
                  style={[styles.label, { color }]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
                <View style={styles.valueRow}>
                  <Text style={styles.value} numberOfLines={1}>
                    {value}
                  </Text>
                  {unit ? <Text style={styles.unit}>{unit}</Text> : null}
                </View>
              </View>
            </LinearGradient>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  cell: {
    width: '33.333%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  pill: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
  },
  iconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 2,
  },
  value: {
    flexShrink: 1,
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  unit: {
    marginLeft: 2,
    marginBottom: 1,
    color: '#a9c8ff',
    fontSize: 10,
  },
});
