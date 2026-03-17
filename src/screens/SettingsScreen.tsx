import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';

type RootStackParamList = {
  ProfileSettings: undefined;
  RankingSettings: undefined;
  ThemeSettings: undefined;
  CalendarSettings: undefined;
  NotificationSettings: undefined;
  UsageGuide: undefined;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface MenuItem {
  title: string;
  icon: keyof typeof Feather.glyphMap;
  action: () => void;
  color?: string;
  description?: string;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

export default function SettingsScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const sections: MenuSection[] = [
    {
      title: 'アカウント・優先事項',
      items: [
        {
          title: 'プロフィールと希望条件',
          description: '個人情報や希望する業界・職種',
          icon: 'user',
          action: () => navigation.navigate('ProfileSettings'),
          color: '#4A90D9', // Soft blue
        },
        {
          title: 'ランキングの重要度設定',
          description: '企業評価の重み付けをカスタマイズ',
          icon: 'sliders',
          action: () => navigation.navigate('RankingSettings'),
          color: '#F2994A', // Orange
        },
      ]
    },
    {
      title: 'アプリの設定',
      items: [
        {
          title: 'テーマカラー設定',
          description: 'アプリのメインカラーを変更',
          icon: 'aperture',
          action: () => navigation.navigate('ThemeSettings'),
          color: '#9B51E0', // Purple
        },
        {
          title: 'カレンダー設定',
          description: '開始曜日などの表示設定',
          icon: 'calendar',
          action: () => navigation.navigate('CalendarSettings'),
          color: '#27AE60', // Emerald green
        },
        {
          title: '通知設定',
          description: 'イベントのリマインダー管理',
          icon: 'bell',
          action: () => navigation.navigate('NotificationSettings'),
          color: '#EB5757', // Red
        },
      ]
    },
    {
      title: 'サポート',
      items: [
        {
          title: 'アプリの利用方法',
          description: '基本機能と使い方のガイド',
          icon: 'book-open',
          action: () => navigation.navigate('UsageGuide'),
          color: '#2D9CDB', // Light blue
        },
      ]
    }
  ];

  const renderSection = (section: MenuSection) => (
    <View key={section.title} style={styles.sectionContainer}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
      <View style={styles.card}>
        {section.items.map((item, index) => (
          <TouchableOpacity 
            key={item.title}
            style={[
              styles.menuItem,
              index === section.items.length - 1 && styles.lastMenuItem
            ]}
            onPress={item.action}
            activeOpacity={0.7}
          >
            <View style={[styles.iconContainer, { backgroundColor: (item.color || colors.primary) + '15' }]}>
              <Feather name={item.icon} size={20} color={item.color || colors.primary} />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              {item.description && (
                <Text style={styles.menuDescription}>{item.description}</Text>
              )}
            </View>
            <Feather name="chevron-right" size={20} color={colors.textSecondary + '80'} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {sections.map(renderSection)}
        
        <View style={styles.footer}>
          <Text style={styles.versionText}>就活メモ v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ReturnType<typeof import('../theme/ThemeContext').useTheme>['colors']) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxl * 2,
    paddingTop: spacing.l, // Added some top padding since header was removed
  },
  sectionContainer: {
    marginTop: spacing.l,
    paddingHorizontal: spacing.m,
  },
  sectionTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.s,
    marginLeft: spacing.s,
    fontWeight: '600',
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.l,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      default: {
        borderWidth: 1,
        borderColor: colors.border,
      }
    }),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.m,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  lastMenuItem: {
    borderBottomWidth: 0,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.m,
  },
  menuTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  menuTitle: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
  },
  menuDescription: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footer: {
    marginTop: spacing.xxl,
    alignItems: 'center',
  },
  versionText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
