import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { CompanyMemo } from '../types';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  memo: CompanyMemo;
  isSelectionMode?: boolean;
  isSelected?: boolean;
}

export default function CompanyCard({ memo, isSelectionMode, isSelected }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const getEmotionStyle = (val: number) => {
    if (val < 33) return { label: '普通', icon: '😐', bg: colors.emotion.neutral };
    if (val < 66) return { label: '迷っている', icon: '🤔', bg: colors.emotion.considering };
    return { label: '興味あり', icon: '😊', bg: colors.emotion.interested };
  };

  const emotion = getEmotionStyle(memo.emotion);

  return (
    <View style={styles.cardWrapper}>
      {isSelectionMode && (
        <View style={styles.selectionIndicator}>
          <View style={[
            styles.checkbox,
            isSelected && { backgroundColor: colors.primary, borderColor: colors.primary }
          ]}>
            {isSelected && <Text style={styles.checkmark}>✓</Text>}
          </View>
        </View>
      )}
      <View style={[styles.card, isSelectionMode && styles.cardSelectedOffset]}>
        {memo.coverImage ? (
          <Image source={{ uri: memo.coverImage }} style={[styles.coverImage, { backgroundColor: colors.logoBackground }]} />
        ) : (
          <View style={[styles.coverImagePlaceholder, { backgroundColor: getPlaceholderColor(memo.companyName) }]} />
        )}
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.companyName} numberOfLines={1}>
              {memo.companyName}
            </Text>
          </View>
          
          <View style={styles.body}>
            <View style={styles.row}>
              <Text style={styles.label}>給与</Text>
              <Text style={styles.value}>{memo.salary} 万円/月</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>休日</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.value, { flex: undefined }]}>{memo.annualHolidays}日</Text>
                {!!memo.holidayNote && (
                  <Text style={[styles.value, { flex: undefined, fontSize: 12, color: colors.textSecondary, marginTop: 2 }]} numberOfLines={2}>
                    {memo.holidayNote}
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>勤務地</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.value, { flex: undefined }]}>{memo.location}</Text>
                {!!memo.locationNote && (
                  <Text style={[styles.value, { flex: undefined, fontSize: 12, color: colors.textSecondary, marginTop: 2 }]} numberOfLines={2}>
                    {memo.locationNote}
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>職種</Text>
              <Text style={styles.value}>{memo.jobType}</Text>
            </View>
          </View>

          <View style={styles.footer}>
            <View style={[styles.emotionBadge, { backgroundColor: emotion.bg }]}>
              <Text style={styles.emotionIcon}>{emotion.icon}</Text>
              <Text style={styles.emotionLabel}>{emotion.label}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

// Generate a deterministic color based on the company name
const getPlaceholderColor = (name: string) => {
  const hash = name.split('').reduce((acc, char) => char.charCodeAt(0) + ((acc << 5) - acc), 0);
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 70%, 85%)`;
};

const createStyles = (colors: any) => StyleSheet.create({
  cardWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.m,
  },
  selectionIndicator: {
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  card: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.m,
    overflow: 'hidden',
    ...shadows.card,
  },
  cardSelectedOffset: {
    // Optional: add slight visual feedback if needed
  },
  coverImage: {
    width: '100%',
    height: 120,
    resizeMode: 'contain',
  },
  coverImagePlaceholder: {
    width: '100%',
    height: 60, // A smaller strip if no image is present to keep it slick
  },
  content: {
    padding: spacing.m,
  },
  header: {
    marginBottom: spacing.s,
    paddingBottom: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  companyName: {
    ...typography.h3,
    color: colors.text,
  },
  body: {
    marginBottom: spacing.m,
  },
  row: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    width: 60,
  },
  value: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  emotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.round,
  },
  emotionIcon: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  emotionLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
});
