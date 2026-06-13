import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker';
import { getSettings, saveSettings } from '../storage/settingsStorage';
import { UserSettings, EducationLevel } from '../types';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { REGIONS } from '../constants/regions';

const EDUCATION_OPTIONS: { label: string; value: EducationLevel }[] = [
  { label: '高校', value: 'highschool' },
  { label: '高専', value: 'kosen' },
  { label: '短大', value: 'juniorCollege' },
  { label: '専門', value: 'vocational' },
  { label: '学士', value: 'bachelor' },
  { label: '修士', value: 'master' },
  { label: '博士', value: 'doctor' },
];


export default function ProfileSettingsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  const isOnboarding = route.params?.isOnboarding ?? false;

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 7 }, (_, i) => currentYear + i);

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
      if (isOnboarding) {
        navigation.navigate('RankingSettings', { isOnboarding: true });
      } else {
        Alert.alert('保存しました');
        navigation.goBack();
      }
    }
  };

  const togglePrefecture = (pref: string) => {
    if (!settings) return;
    const current = settings.preferredLocations;
    if (current.includes(pref)) {
      setSettings({ ...settings, preferredLocations: current.filter(p => p !== pref) });
    } else {
      setSettings({ ...settings, preferredLocations: [...current, pref] });
    }
  };

  if (!settings) return null;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>卒業年</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={settings.graduationYear}
              onValueChange={(itemValue) => 
                setSettings({ ...settings, graduationYear: itemValue })
              }
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {yearOptions.map(year => (
                <Picker.Item key={year} label={`${year}年`} value={year} color={colors.text} />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>希望月収 (ベース)</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={settings.preferredSalary}
              onValueChange={(val) => setSettings({ ...settings, preferredSalary: val })}
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {Array.from({ length: 81 }, (_, i) => 15 + i).map(val => (
                <Picker.Item key={`salary-${val}`} label={`${val}万円`} value={val} color={colors.text} />
              ))}
            </Picker>
          </View>
          <Text style={styles.sectionNote}>※この金額を基準に点数を計算します</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>希望年間休日 (ベース)</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={settings.preferredAnnualHolidays}
              onValueChange={(val) => setSettings({ ...settings, preferredAnnualHolidays: val })}
              style={styles.picker}
              itemStyle={styles.pickerItem}
            >
              {Array.from({ length: 61 }, (_, i) => 90 + i).map(val => (
                <Picker.Item key={`holiday-${val}`} label={`${val}日`} value={val} color={colors.text} />
              ))}
            </Picker>
          </View>
          <Text style={styles.sectionNote}>※この日数を基準に点数を計算します</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>学歴</Text>
          <View style={styles.grid}>
            {EDUCATION_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.chip,
                  settings.educationLevel === opt.value && styles.chipActive
                ]}
                onPress={() => setSettings({ ...settings, educationLevel: opt.value })}
              >
                <Text style={[
                  styles.chipText,
                  settings.educationLevel === opt.value && styles.chipTextActive
                ]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>希望勤務地 (複数選択可)</Text>
          {REGIONS.map(region => (
            <View key={region.name} style={styles.regionContainer}>
              <Text style={styles.regionTitle}>{region.name}</Text>
              <View style={styles.grid}>
                {region.prefectures.map(pref => (
                  <TouchableOpacity
                    key={pref.name}
                    style={[
                      styles.chip,
                      settings.preferredLocations.includes(pref.name) && styles.chipActive
                    ]}
                    onPress={() => togglePrefecture(pref.name)}
                  >
                    <Text style={[
                      styles.chipText,
                      settings.preferredLocations.includes(pref.name) && styles.chipTextActive
                    ]}>{pref.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>
            {isOnboarding ? '次へ (重要度設定)' : '設定を保存'}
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
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  sectionNote: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.m,
    backgroundColor: colors.inputBackground,
    overflow: 'hidden',
    justifyContent: 'center',
    height: Platform.OS === 'ios' ? 150 : 50,
  },
  picker: {
    width: '100%',
    color: colors.text,
  },
  pickerItem: {
    fontSize: 16,
    color: colors.text,
    height: Platform.OS === 'ios' ? 150 : 50,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  regionContainer: {
    marginBottom: spacing.l,
  },
  regionTitle: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.round,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 80,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: 'bold',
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
