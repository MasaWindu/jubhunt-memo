import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { getSettings, saveSettings } from '../storage/settingsStorage';
import { useNavigation, useRoute } from '@react-navigation/native';

export default function UsageGuideScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const isOnboarding = route.params?.isOnboarding ?? false;

  const handleStart = async () => {
    const settings = await getSettings();
    await saveSettings({ ...settings, isOnboardingComplete: true });
    if (isOnboarding) {
      navigation.replace('MainTabs');
    } else {
      navigation.goBack();
    }
  };

  const steps = [
    {
      icon: 'pen-tool',
      title: '1. 企業メモを登録する',
      description: 'まずは「企業メモ」タブを開いて、気になる企業の情報を登録しましょう。右下の「＋」ボタンから手入力するか、マイナビなどのURLをコピーして自動で情報を抽出することができます。',
    },
    {
      icon: 'calendar',
      title: '2. 選考スケジュールを管理する',
      description: '「カレンダー」タブで、ESの締め切りや面接の予定を登録できます。設定した日時に通知を受け取ることも可能なので、重要な予定を逃しません。',
    },
    {
      icon: 'bar-chart-2',
      title: '3. 企業を比較する',
      description: '「ランキング」タブでは、登録した企業が自動でスコア化されランキング表示されます。設定画面から、給与・休日・勤務地・志望度の「重要度」を自分好みに調整して、あなたにピッタリの企業を見つけましょう。',
    },
    {
      icon: 'map-pin',
      title: '4. 勤務地を地図で確認する',
      description: '「マップ」タブを開くと、企業メモで登録した勤務地（都道府県）が色分けされて表示されます。どこで働く可能性があるのか、視覚的に把握できます。',
    },
    {
      icon: 'settings',
      title: '5. 自分好みにカスタマイズする',
      description: '「設定」タブから、テーマカラー（アプリの色合い）やプロフィールの設定、通知のタイミングなどを細かくカスタマイズできます。',
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>就活メモの使い方</Text>
          <Text style={styles.headerDescription}>
            このアプリは、就職活動における企業研究からスケジュール管理までを一括で行うためのサポートツールです。以下のステップで活用してみてください。
          </Text>
        </View>

        <View style={styles.stepsContainer}>
          {steps.map((step, index) => (
            <View key={index} style={styles.stepCard}>
              <View style={styles.stepHeader}>
                <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
                  <Feather name={step.icon as any} size={24} color={colors.primary} />
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
              </View>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            さあ、就活を効率よく進めましょう！
          </Text>
          {isOnboarding && (
            <TouchableOpacity 
              style={styles.startButton}
              onPress={handleStart}
              activeOpacity={0.8}
            >
              <Text style={styles.startButtonText}>アプリをはじめる</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.l,
    paddingBottom: spacing.xxl * 2,
  },
  header: {
    marginBottom: spacing.xl,
  },
  headerTitle: {
    ...typography.h1,
    color: colors.primary,
    marginBottom: spacing.m,
  },
  headerDescription: {
    ...typography.body,
    color: colors.text,
    lineHeight: 24,
  },
  stepsContainer: {
    gap: spacing.l,
  },
  stepCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.l,
    padding: spacing.l,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      default: {
        borderWidth: 1,
        borderColor: colors.border,
      }
    }),
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.m,
    gap: spacing.m,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    ...typography.h3,
    color: colors.text,
    flex: 1,
  },
  stepDescription: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  footer: {
    marginTop: spacing.xxl,
    alignItems: 'center',
    padding: spacing.l,
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.l,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footerText: {
    ...typography.h3,
    color: colors.primary,
    fontWeight: 'bold',
  },
  startButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.m,
    width: '100%',
    alignItems: 'center',
    ...shadows.card,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
