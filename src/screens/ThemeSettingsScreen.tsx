import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { getSettings, saveSettings } from '../storage/settingsStorage';
import { ThemeColor, UserSettings } from '../types';

export default function ThemeSettingsScreen() {
  const navigation = useNavigation();
  const { themeColor, colors, setThemeColor } = useTheme();
  const [isSaving, setIsSaving] = useState(false);

  const themeOptions: { color: ThemeColor; label: string; hex: string }[] = [
    { color: 'blue', label: 'ブルー', hex: '#3B82F6' },
    { color: 'green', label: 'グリーン', hex: '#10B981' },
    { color: 'purple', label: 'パープル', hex: '#8B5CF6' },
    { color: 'orange', label: 'オレンジ', hex: '#F59E0B' },
  ];

  const handleSelectTheme = async (selectedTheme: ThemeColor) => {
    if (selectedTheme === themeColor) return;
    
    setIsSaving(true);
    try {
      // Optimitically update UI
      setThemeColor(selectedTheme);
      
      const settings = await getSettings();
      const newSettings: UserSettings = {
        ...settings,
        themeColor: selectedTheme,
      };
      await saveSettings(newSettings);
      
    } catch (error) {
      console.error('Failed to save theme setting', error);
      Alert.alert('エラー', '設定の保存に失敗しました。');
      // Revert if failed
      setThemeColor(themeColor);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.text }]}>テーマカラーの選択</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            アプリ全体のメインカラーを変更することができます。
          </Text>

          <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
            {themeOptions.map((option, index) => {
              const isSelected = themeColor === option.color;
              
              return (
                <TouchableOpacity
                  key={option.color}
                  style={[
                    styles.optionRow,
                    { borderColor: colors.border },
                    index === themeOptions.length - 1 && styles.lastOptionRow
                  ]}
                  onPress={() => handleSelectTheme(option.color)}
                  disabled={isSaving}
                >
                  <View style={[styles.colorCircle, { backgroundColor: option.hex }]} />
                  <Text style={[styles.optionLabel, { color: colors.text }]}>{option.label}</Text>
                  
                  {isSelected && (
                    <Feather name="check" size={24} color={colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
      
      {isSaving && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.m,
  },
  title: {
    ...typography.h2,
    marginBottom: spacing.xs,
  },
  description: {
    ...typography.body,
    marginBottom: spacing.l,
  },
  card: {
    borderRadius: borderRadius.m,
    borderWidth: 1,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.m,
    paddingHorizontal: spacing.m,
    borderBottomWidth: 1,
  },
  lastOptionRow: {
    borderBottomWidth: 0,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: spacing.m,
  },
  optionLabel: {
    ...typography.body,
    flex: 1,
  },
  savingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
