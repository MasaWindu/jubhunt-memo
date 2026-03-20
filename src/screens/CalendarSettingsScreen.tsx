import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { getSettings, saveSettings } from '../storage/settingsStorage';
import { UserSettings } from '../types';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';

export default function CalendarSettingsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await getSettings();
    setSettings(data);
  };

  const handleSave = async () => {
    if (settings) {
      await saveSettings(settings);
      Alert.alert('保存しました');
      navigation.goBack();
    }
  };

  if (!settings) return null;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>週の開始日</Text>
          <View style={styles.grid}>
            {[
              { label: '日曜日', value: 0 },
              { label: '月曜日', value: 1 },
            ].map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.chip,
                  settings.calendarFirstDay === opt.value && styles.chipActive
                ]}
                onPress={() => setSettings({ ...settings, calendarFirstDay: opt.value as 0 | 1 })}
              >
                <Text style={[
                  styles.chipText,
                  settings.calendarFirstDay === opt.value && styles.chipTextActive
                ]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sectionNote}>カレンダーの左端に表示される曜日を選択します。</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>曜日の言語</Text>
          <View style={styles.grid}>
            {[
              { label: '日本語', value: 'jp' },
              { label: '英語', value: 'en' },
            ].map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.chip,
                  settings.calendarLanguage === opt.value && styles.chipActive
                ]}
                onPress={() => setSettings({ ...settings, calendarLanguage: opt.value as 'en' | 'jp' })}
              >
                <Text style={[
                  styles.chipText,
                  settings.calendarLanguage === opt.value && styles.chipTextActive
                ]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.sectionNote}>カレンダー上部の曜日表示の言語を選択します。</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>設定を保存</Text>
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
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.m,
  },
  sectionNote: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.m,
  },
  grid: {
    flexDirection: 'row',
    gap: spacing.m,
  },
  chip: {
    flex: 1,
    paddingVertical: spacing.m,
    borderRadius: borderRadius.m,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: '#fff',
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
