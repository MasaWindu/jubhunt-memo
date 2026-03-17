import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, TextInput } from 'react-native';
import Svg, { G, Path, Polygon, Circle, Text as SvgText } from 'react-native-svg';
import { typography, spacing, shadows, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { REGIONS, PrefectureData } from '../constants/regions';
import { getSettings } from '../storage/settingsStorage';
import { getMemos } from '../storage/memoStorage';
import { UserSettings, CompanyMemo } from '../types';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import PrefectureDetailModal from '../components/PrefectureDetailModal';
import { PREFECTURE_CENTERS } from '../constants/prefectureCenters';
import { Feather } from '@expo/vector-icons';

const SCREEN_WIDTH = Dimensions.get('window').width;
const MAP_WIDTH = SCREEN_WIDTH - spacing.m * 2;

type RootStackParamList = {
  CompanyDetail: { id: string };
};
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function MapScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isFocused = useIsFocused();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [memos, setMemos] = useState<CompanyMemo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPref, setSelectedPref] = useState<PrefectureData | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  useEffect(() => {
    if (isFocused) {
      loadData();
    }
  }, [isFocused]);

  const loadData = async () => {
    const [userSettings, allMemos] = await Promise.all([
      getSettings(),
      getMemos(),
    ]);
    setSettings(userSettings);
    setMemos(allMemos);
  };

  const [isPickerVisible, setIsPickerVisible] = useState(false);

  const companyList = useMemo(() => {
    const names = Array.from(new Set(memos.map(m => m.companyName))).sort();
    return ['すべて', ...names];
  }, [memos]);

  const selectedCompany = searchQuery || 'すべて';

  const handleSelectCompanyFromPicker = (name: string) => {
    setSearchQuery(name === 'すべて' ? '' : name);
    setIsPickerVisible(false);
  };

  const filteredMemos = useMemo(() => {
    if (!searchQuery) return memos;
    const query = searchQuery.toLowerCase();
    return memos.filter(memo => 
      memo.companyName.toLowerCase() === query
    );
  }, [memos, searchQuery]);

  const companiesByPref = useMemo(() => {
    const mapping: Record<string, CompanyMemo[]> = {};
    const allPrefectures = REGIONS.flatMap(r => r.prefectures);

    filteredMemos.forEach(memo => {
      const matchedPrefs = allPrefectures.filter(p => memo.location.includes(p.name));
      matchedPrefs.forEach(pref => {
        if (!mapping[pref.name]) mapping[pref.name] = [];
        mapping[pref.name].push(memo);
      });
    });
    return mapping;
  }, [filteredMemos]);

  const isPreferred = (prefName: string) => {
    return settings?.preferredLocations.some(loc => loc.includes(prefName)) ?? false;
  };

  const handlePrefPress = (pref: PrefectureData) => {
    setSelectedPref(pref);
    setIsModalVisible(true);
  };

  const handleSelectCompany = (companyId: string) => {
    setIsModalVisible(false);
    navigation.navigate('CompanyDetail', { id: companyId });
  };

  const renderPrefecture = (pref: PrefectureData) => {
    const highlighted = isPreferred(pref.name);
    const prefCompanies = companiesByPref[pref.name] || [];
    const hasCompanies = prefCompanies.length > 0;
    const center = PREFECTURE_CENTERS[pref.name] || { cx: 20, cy: 20 };
    
    return (
      <G 
        key={pref.code} 
        transform={pref.transform}
        onPress={() => handlePrefPress(pref)}
      >
        {pref.paths?.map((d, i) => (
          <Path
            key={`path-${i}`}
            d={d}
            fill={highlighted ? `${colors.primary}44` : colors.cardBackground}
            stroke="#8D7B68"
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
        ))}
        {pref.polygons?.map((points, i) => (
          <Polygon
            key={`poly-${i}`}
            points={points}
            fill={highlighted ? `${colors.primary}44` : colors.cardBackground}
            stroke="#8D7B68"
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
        ))}
        {hasCompanies && (
          <G pointerEvents="none">
             <Circle
                cx={center.cx}
                cy={center.cy}
                r="9"
                fill={colors.primary}
                stroke="#fff"
                strokeWidth={1}
             />
             <SvgText
                x={center.cx}
                y={center.cy + 4}
                fill="#fff"
                fontSize="11"
                fontWeight="bold"
                textAnchor="middle"
             >
                {String(prefCompanies.length)}
             </SvgText>
          </G>
        )}
      </G>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchWrapper}>
        <TouchableOpacity 
          style={styles.searchContainer}
          onPress={() => setIsPickerVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.searchBar}>
            <Feather name="filter" size={18} color={colors.textSecondary} />
            <Text 
              style={[styles.searchInput, { color: searchQuery ? colors.primary : colors.textSecondary, textAlignVertical: 'center' }]}
              numberOfLines={1}
            >
              {selectedCompany}
            </Text>
            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
          </View>
        </TouchableOpacity>
      </View>

      <PrefectureDetailModal
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        prefectureName={selectedCompany}
        isCompanyPicker={true}
        companies={[]} 
        companyOptions={companyList}
        onSelectCompany={handleSelectCompany}
        onSelectCompanyName={handleSelectCompanyFromPicker}
      />

      <View style={styles.mapWrapper}>
        <Svg width={MAP_WIDTH} height={MAP_WIDTH} viewBox="0 0 1000 1000">
          <G transform="matrix(1.453488, 0, 0, 1.453488, -435.334259, -216.944946)">
            <G transform="matrix(1, 0, 0, 1, 6, 18)">
              {REGIONS.flatMap(region => region.prefectures).map(pref => renderPrefecture(pref))}
            </G>
          </G>
        </Svg>

        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendIndicator, { backgroundColor: `${colors.primary}44`, borderWidth: 1, borderColor: '#8D7B68' }]} />
            <Text style={styles.legendText}>希望勤務地</Text>
          </View>
          <View style={[styles.legendItem, { marginTop: spacing.s }]}>
            <View style={[styles.legendIndicator, { backgroundColor: colors.primary, borderRadius: 6 }]} />
            <Text style={styles.legendText}>企業拠点</Text>
          </View>
        </View>
      </View>

      <PrefectureDetailModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        prefectureName={selectedPref?.name || ''}
        companies={selectedPref ? (companiesByPref[selectedPref.name] || []) : []}
        onSelectCompany={handleSelectCompany}
      />
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchWrapper: {
    position: 'absolute',
    top: spacing.m,
    left: spacing.m,
    right: spacing.m,
    zIndex: 100,
  },
  searchContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: borderRadius.l,
    padding: spacing.xs,
    ...shadows.card,
    shadowOpacity: 0.15,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(240, 240, 240, 0.4)',
    borderRadius: borderRadius.m,
    paddingHorizontal: spacing.m,
    height: 44,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.s,
    fontSize: 14,
    height: '100%',
  },
  mapWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  legendContainer: {
    position: 'absolute',
    bottom: spacing.m,
    right: spacing.m,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: borderRadius.m,
    padding: spacing.s,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    ...shadows.card,
    shadowOpacity: 0.1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendIndicator: {
    width: 12,
    height: 12,
    marginRight: spacing.s,
  },
  legendText: {
    fontSize: 10,
    color: colors.text,
    fontWeight: '600',
  },
});
