import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, BackHandler, TextInput } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getMemos, deleteMemo, deleteMemos } from '../storage/memoStorage';
import { CompanyMemo } from '../types';
import CompanyCard from '../components/CompanyCard';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { Feather } from '@expo/vector-icons';

type RootStackParamList = {
  MainTabs: undefined;
  Settings: undefined;
  AddCompany: undefined;
  CompanyDetail: { id: string };
  ProfileSettings: undefined;
};
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function MemoScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [memos, setMemos] = useState<CompanyMemo[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Selection mode states
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      loadMemos();
    }, [])
  );

  // Handle hardware back button on Android to exit selection mode
  useEffect(() => {
    const backAction = () => {
      if (isEditMode) {
        cancelSelection();
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [isEditMode]);

  useEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity 
            onPress={() => isEditMode ? cancelSelection() : setIsEditMode(true)}
            style={{ marginLeft: spacing.m, padding: spacing.xs }}
          >
            <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 16 }}>
              {isEditMode ? 'キャンセル' : '選択'}
            </Text>
          </TouchableOpacity>
          {isEditMode && (
            <TouchableOpacity 
              onPress={toggleSelectAll}
              style={{ marginLeft: spacing.s, padding: spacing.xs }}
            >
              <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 16 }}>
                {selectedIds.size === filteredMemos.length ? '全解除' : '全選択'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ),
      headerRight: () => (
        isEditMode ? (
          <TouchableOpacity 
            onPress={handleBulkDelete}
            style={{ marginRight: spacing.m, padding: spacing.xs }}
            disabled={selectedIds.size === 0}
          >
            <Text style={{ 
              color: selectedIds.size > 0 ? '#FF3B30' : colors.textSecondary, 
              fontWeight: 'bold', 
              fontSize: 16 
            }}>
              削除{selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            onPress={() => navigation.navigate('ProfileSettings')}
            style={{ marginRight: spacing.m, padding: spacing.xs }}
          >
            <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 16 }}>希望条件</Text>
          </TouchableOpacity>
        )
      ),
    });
  }, [navigation, colors, isEditMode, selectedIds, memos, searchQuery]);

  const loadMemos = async () => {
    try {
      const data = await getMemos();
      setMemos(data);
    } catch (e) {
      console.error(e);
      Alert.alert('エラー', 'データの読み込みに失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const filteredMemos = useMemo(() => {
    if (!searchQuery) return memos;
    const query = searchQuery.toLowerCase();
    return memos.filter(memo => 
      memo.companyName.toLowerCase().includes(query) || 
      memo.location.toLowerCase().includes(query)
    );
  }, [memos, searchQuery]);

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredMemos.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredMemos.map(m => m.id)));
    }
  };

  const cancelSelection = () => {
    setIsEditMode(false);
    setSelectedIds(new Set());
  };

  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;

    Alert.alert(
      '一括削除',
      `選択した${selectedIds.size}件のメモを削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        { 
          text: '削除', 
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMemos(Array.from(selectedIds));
              cancelSelection();
              loadMemos();
            } catch (e) {
              Alert.alert('エラー', '削除に失敗しました');
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: CompanyMemo }) => (
    <TouchableOpacity 
      activeOpacity={0.8}
      onPress={() => isEditMode ? toggleSelection(item.id) : navigation.navigate('CompanyDetail', { id: item.id })}
      onLongPress={() => !isEditMode && setIsEditMode(true)}
    >
      <CompanyCard 
        memo={item} 
        isSelectionMode={isEditMode}
        isSelected={selectedIds.has(item.id)}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {!isEditMode && memos.length > 0 && (
        <View style={styles.searchWrapper}>
          <View style={styles.searchContainer}>
            <View style={styles.searchBar}>
              <Feather name="search" size={20} color={colors.textSecondary} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="企業名や所在地で検索"
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Feather name="x-circle" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {memos.length === 0 && !loading ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>登録されている企業がありません</Text>
          <Text style={styles.emptySubText}>右下の＋ボタンから追加してください</Text>
        </View>
      ) : filteredMemos.length === 0 && searchQuery ? (
        <View style={styles.emptyContainer}>
          <Feather name="search" size={48} color={colors.textSecondary} style={{ marginBottom: spacing.m }} />
          <Text style={styles.emptyText}>検索結果が見つかりませんでした</Text>
          <Text style={styles.emptySubText}>別のキーワードで試してみてください</Text>
        </View>
      ) : (
        <FlatList
          data={filteredMemos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {!isEditMode && (
        <TouchableOpacity 
          style={styles.fab}
          onPress={() => navigation.navigate('AddCompany')}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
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
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    padding: spacing.m,
  },
  searchContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: borderRadius.l,
    padding: spacing.xs,
    ...shadows.card,
    shadowOpacity: 0.1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(240, 240, 240, 0.5)',
    borderRadius: borderRadius.m,
    paddingHorizontal: spacing.m,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.s,
    fontSize: 16,
    height: '100%',
  },
  listContent: {
    padding: spacing.m,
    paddingTop: 80, // Adjust for floating search bar
    paddingBottom: spacing.xxl * 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    ...typography.h3,
    color: colors.textSecondary,
    marginBottom: spacing.s,
    textAlign: 'center',
  },
  emptySubText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: spacing.m,
    bottom: spacing.m,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.card,
    elevation: 4, // for android
  },
  fabText: {
    color: '#fff',
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '300',
  },
});
