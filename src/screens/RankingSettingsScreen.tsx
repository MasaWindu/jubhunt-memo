import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getSettings, saveSettings, defaultSettings } from '../storage/settingsStorage';
import { UserSettings } from '../types';
import WeightSlider from '../components/WeightSlider';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';

export default function RankingSettingsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  const isOnboarding = route.params?.isOnboarding ?? false;

  // Local state for sliders so we don't save on every drag
  const [salaryWeight, setSalaryWeight] = useState(5);
  const [holidayWeight, setHolidayWeight] = useState(5);
  const [locationWeight, setLocationWeight] = useState(5);
  const [emotionWeight, setEmotionWeight] = useState(5);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await getSettings();
    setSettings(data);
    
    // Initialize slider values from settings, falling back to default 5 if undefined
    const weights = data.rankingWeights || defaultSettings.rankingWeights;
    setSalaryWeight(weights.salary ?? 5);
    setHolidayWeight(weights.holiday ?? 5);
    setLocationWeight(weights.location ?? 5);
    setEmotionWeight(weights.emotion ?? 5);
  };

  const handleSave = async () => {
    if (settings) {
      const updatedSettings: UserSettings = {
        ...settings,
        rankingWeights: {
          salary: salaryWeight,
          holiday: holidayWeight,
          location: locationWeight,
          emotion: emotionWeight,
        }
      };
      
      try {
        await saveSettings(updatedSettings);
        if (isOnboarding) {
          navigation.navigate('NotificationSettings', { isOnboarding: true });
        } else {
          Alert.alert('保存完了', 'ランキングの重要度設定を保存しました。');
          navigation.goBack();
        }
      } catch (error) {
        Alert.alert('エラー', '設定の保存に失敗しました。');
      }
    }
  };

  if (!settings) return null;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.descriptionText}>
            各項目の重要度を1〜10の範囲で設定してください。この設定はランキング画面でのスコア計算に反映されます。
          </Text>
          
          <View style={styles.slidersContainer}>
            <WeightSlider label="給与" value={salaryWeight} onChange={setSalaryWeight} />
            <WeightSlider label="休日" value={holidayWeight} onChange={setHolidayWeight} />
            <WeightSlider label="勤務地・転勤" value={locationWeight} onChange={setLocationWeight} />
            <WeightSlider label="志望度" value={emotionWeight} onChange={setEmotionWeight} />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>
            {isOnboarding ? '次へ (通知設定)' : '設定を保存'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  section: {
    padding: spacing.l,
    backgroundColor: colors.cardBackground,
    marginBottom: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  descriptionText: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.l,
    lineHeight: 22,
  },
  slidersContainer: {
    // Adding standard spacing around sliders
    marginTop: spacing.s,
  },
  footer: {
    padding: spacing.l,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.m,
    borderRadius: borderRadius.m,
    alignItems: 'center',
  },
  saveButtonText: {
    ...typography.h3,
    color: '#fff',
    fontWeight: 'bold',
  },
});
