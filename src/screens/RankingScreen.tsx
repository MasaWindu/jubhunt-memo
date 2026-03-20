import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Alert, TouchableOpacity, Image } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getMemos } from '../storage/memoStorage';
import { getSettings, defaultSettings } from '../storage/settingsStorage';
import { CompanyMemo, RankingWeights, UserSettings } from '../types';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { REGIONS } from '../constants/regions';

type ScoreBreakdown = {
  salary: number;
  holiday: number;
  location: number;
  emotion: number;
};

type RankedCompany = CompanyMemo & { 
  score: number;
  breakdown: ScoreBreakdown;
};

type RootStackParamList = {
  CompanyDetail: { id: string };
  RankingSettings: undefined;
};
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function RankingScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [memos, setMemos] = useState<CompanyMemo[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);

  useFocusEffect(
    useCallback(() => {
      loadMemos();
    }, [])
  );

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          onPress={() => navigation.navigate('RankingSettings')}
          style={{ padding: spacing.xs }}
        >
          <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 16 }} numberOfLines={1}>設定</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, colors]);

  const loadMemos = async () => {
    try {
      const [data, userSettings] = await Promise.all([
        getMemos(),
        getSettings(),
      ]);
      setSettings(userSettings);
      setMemos(data);
    } catch (e) {
      console.error(e);
      Alert.alert('エラー', 'データの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = (memo: CompanyMemo): { score: number, breakdown: ScoreBreakdown } => {
    const { 
      preferredSalary, 
      preferredAnnualHolidays, 
      preferredLocations,
      rankingWeights 
    } = settings;

    // Use values from settings
    const userPrefSalary = preferredSalary ?? 25;
    const userPrefHolidays = preferredAnnualHolidays ?? 120;
    const userPrefLocations = preferredLocations ?? [];

    // 1. Salary Score (Relative to preference)
    // Extract salary: e.g., "30.5万円" -> 30.5
    const salaryMatch = memo.salary.match(/(\d+\.?\d*)/);
    const actualSalary = salaryMatch ? parseFloat(salaryMatch[0]) : 25;
    const salaryDiff = actualSalary - userPrefSalary;
    // Score: 10 if +2.5 or more, 7.5 if equal, 0 if -7.5 or more.
    const normSalary = Math.min(Math.max(7.5 + (salaryDiff * 1.0), 0), 10);

    // 2. Holiday Score (Relative to preference)
    const holidayDiff = memo.annualHolidays - userPrefHolidays;
    // Score: 10 if +5 days or more, 7.5 if equal, 0 if -15 days or more.
    const normHolidays = Math.min(Math.max(7.5 + (holidayDiff * 0.5), 0), 10);

    // 3. Location Score (Distance-based penalty)
    let normLocation = 0;
    if (!memo.location || memo.location.trim() === '' || memo.location === '不明' || memo.location === '記載なし') {
      normLocation = 3; // Unknown or missing location treated as 3 points
    } else if (userPrefLocations.length === 0) {
      normLocation = 10; // No preference set
    } else {
      const isDirectMatch = userPrefLocations.some(loc => memo.location.includes(loc));
      if (isDirectMatch) {
        normLocation = 10;
      } else {
        // Find region of memo location
        const memoRegion = REGIONS.find(r => r.prefectures.some(p => memo.location.includes(p.name)));
        // Find regions of preferred locations
        const prefRegions = REGIONS.filter(r => r.prefectures.some(p => userPrefLocations.some(ul => ul.includes(p.name))));
        
        const isSameRegion = memoRegion && prefRegions.some(pr => pr.name === memoRegion.name);
        
        if (isSameRegion) {
          normLocation = 7; // Same region (e.g. Kanto) but different prefecture
        } else {
          normLocation = 4; // Different region
        }
      }
    }

    // 4. Emotion Score (0-100 to 0-10)
    const normEmotion = memo.emotion / 10;

    const { salary, holiday, location, emotion } = rankingWeights || settings.rankingWeights;
    const totalWeight = salary + holiday + location + emotion;
    
    if (totalWeight === 0) {
      return { 
        score: 0, 
        breakdown: { salary: normSalary, holiday: normHolidays, location: normLocation, emotion: normEmotion } 
      };
    }

    const rawScore = 
      (normSalary * salary) +
      (normHolidays * holiday) +
      (normLocation * location) +
      (normEmotion * emotion);

    const score = Math.round((rawScore / totalWeight) * 10) / 10;
    
    return {
      score,
      breakdown: {
        salary: normSalary,
        holiday: normHolidays,
        location: normLocation,
        emotion: normEmotion
      }
    };
  };

  const rankedMemos: RankedCompany[] = memos
    .map(memo => {
      const result = calculateScore(memo);
      return { ...memo, ...result };
    })
    .sort((a, b) => b.score - a.score);

  const renderScoreItem = (label: string, score: number, color: string) => (
    <View style={styles.breakdownItem}>
      <View style={styles.breakdownHeader}>
        <Text style={styles.breakdownLabel}>{label}</Text>
        <Text style={[styles.breakdownValue, { color }]}>{score.toFixed(1)}</Text>
      </View>
      <View style={styles.progressBarBg}>
        <View style={[styles.progressBarFill, { width: `${score * 10}%`, backgroundColor: color }]} />
      </View>
    </View>
  );

  const renderItem = ({ item, index }: { item: RankedCompany, index: number }) => (
    <TouchableOpacity 
      style={styles.rankCard}
      onPress={() => navigation.navigate('CompanyDetail', { id: item.id })}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.rankBadgeContainer}>
          <View style={[styles.rankBadge, index === 0 ? styles.rank1 : index === 1 ? styles.rank2 : index === 2 ? styles.rank3 : null]}>
            <Text style={styles.rankText}>{index + 1}</Text>
          </View>
        </View>
        <View style={styles.companyInfoMain}>
          <Text style={styles.companyName} numberOfLines={1}>{item.companyName}</Text>
        </View>
        <View style={styles.overallScoreContainer}>
          <Text style={styles.overallScoreValue}>{item.score.toFixed(1)}</Text>
          <Text style={styles.overallScoreLabel}>SCORE</Text>
        </View>
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.mainContentRow}>
        {item.coverImage && (
          <Image 
            source={{ uri: item.coverImage }} 
            style={styles.companyThumbnail} 
            resizeMode="contain"
          />
        )}
        <View style={styles.breakdownContainer}>
          <View style={styles.breakdownRow}>
            {renderScoreItem('給与', item.breakdown.salary, '#10B981')}
            {renderScoreItem('休日', item.breakdown.holiday, '#3B82F6')}
          </View>
          <View style={styles.breakdownRow}>
            {renderScoreItem('立地', item.breakdown.location, '#F59E0B')}
            {renderScoreItem('志望', item.breakdown.emotion, '#EC4899')}
          </View>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.locationSmall}>📍 {item.location || '勤務地未記載'}</Text>
        <Text style={styles.chevron}>詳細を表示 ›</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {memos.length === 0 && !loading ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>登録されている企業がありません</Text>
        </View>
      ) : (
        <FlatList
          data={rankedMemos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.m,
    paddingBottom: spacing.xl,
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  rankCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.l,
    padding: spacing.m,
    marginBottom: spacing.m,
    ...shadows.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.s,
  },
  rankBadgeContainer: {
    marginRight: spacing.s,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rank1: { backgroundColor: '#FFD700' }, // Gold
  rank2: { backgroundColor: '#C0C0C0' }, // Silver
  rank3: { backgroundColor: '#CD7F32' }, // Bronze
  rankText: {
    ...typography.caption,
    fontWeight: 'bold',
    color: colors.text,
  },
  companyName: {
    ...typography.h3,
    color: colors.text,
    fontWeight: 'bold',
  },
  companyInfoMain: {
    flex: 1,
    flexShrink: 1,
    marginRight: spacing.s,
    justifyContent: 'center',
  },
  overallScoreContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 75,
    backgroundColor: colors.primary, // Solid primary background for maximum visibility
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.m,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  overallScoreLabel: {
    fontSize: 9,
    color: 'rgba(255, 255, 255, 0.9)', // High contrast white
    fontWeight: '900',
    letterSpacing: 0.5,
    marginTop: -2,
  },
  overallScoreValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 30,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.s,
    opacity: 0.5,
  },
  mainContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    marginBottom: spacing.m,
  },
  companyThumbnail: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.m,
    backgroundColor: colors.inputBackground,
  },
  breakdownContainer: {
    flex: 1,
    gap: spacing.s,
  },
  breakdownRow: {
    flexDirection: 'row',
    gap: spacing.m,
  },
  breakdownItem: {
    flex: 1,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  breakdownLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  breakdownValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: colors.inputBackground,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  locationSmall: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  chevron: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: 'bold',
  },
});
