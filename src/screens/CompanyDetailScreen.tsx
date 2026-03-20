import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Pressable, Linking, Image } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { CompanyMemo, JobEvent } from '../types';
import { getMemos, deleteMemo } from '../storage/memoStorage';
import { getEventsByCompany, saveEvent, deleteEvent } from '../storage/eventStorage';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import AddEventModal from '../components/AddEventModal';

// Extend the root param list
type RootStackParamList = {
  MainTabs: undefined;
  CompanyDetail: { id: string };
  AddCompany: { id?: string };
};

type DetailScreenRouteProp = RouteProp<RootStackParamList, 'CompanyDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function CompanyDetailScreen() {
  const route = useRoute<DetailScreenRouteProp>();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [memo, setMemo] = useState<CompanyMemo | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [events, setEvents] = useState<JobEvent[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<JobEvent | null>(null);

  useEffect(() => {
    loadMemo();
    loadEvents();
  }, [route.params.id]);



  const loadMemo = async () => {
    try {
      const memos = await getMemos();
      const found = memos.find(m => m.id === route.params.id);
      if (found) {
        setMemo(found);
      } else {
        Alert.alert('エラー', 'データが見つかりません');
        navigation.goBack();
      }
    } catch (e) {
      console.error(e);
      navigation.goBack();
    }
  };

  const loadEvents = async () => {
    try {
      const data = await getEventsByCompany(route.params.id);
      // Sort by date ascending
      setEvents(data.sort((a, b) => a.date.localeCompare(b.date)));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveEvent = async (event: JobEvent) => {
    await saveEvent(event);
    loadEvents();
  };

  const confirmDeleteEvent = (event: JobEvent) => {
    Alert.alert(
      '予定を削除',
      `「${event.title}」を削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        { 
          text: '削除', 
          style: 'destructive',
          onPress: async () => {
            await deleteEvent(event.id);
            loadEvents();
          }
        }
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'メモを削除',
      `${memo?.companyName}のメモを削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        { 
          text: '削除', 
          style: 'destructive',
          onPress: async () => {
            if (memo) {
              await deleteMemo(memo.id);
              navigation.goBack();
            }
          }
        }
      ]
    );
  };

  if (!memo) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>読み込み中...</Text>
      </View>
    );
  }

  // Determine Emotion Label
  const getEmotionDisplay = (val: number) => {
    if (val < 33) return { icon: '😐', label: '普通', color: colors.border };
    if (val < 66) return { icon: '🤔', label: '迷っている', color: colors.warning };
    return { icon: '😊', label: '興味あり', color: colors.success };
  };
  const emotionInfo = getEmotionDisplay(memo.emotion);

  return (
    <View style={styles.container}>
      <View style={[styles.customHeader, { paddingTop: insets.top + spacing.s }]}>
        <TouchableOpacity 
          style={styles.headerLeft} 
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          hitSlop={15}
        >
          <Feather name="chevron-left" size={28} color={colors.primary} />
          <Text style={styles.headerBackText}>戻る</Text>
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>企業詳細</Text>

        <View style={styles.headerRight}>
          <TouchableOpacity 
            onPress={handleDelete}
            style={{ marginRight: spacing.xl, padding: spacing.xs }}
            activeOpacity={0.7}
            hitSlop={15}
          >
            <Feather name="trash-2" size={26} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => navigation.navigate('AddCompany', { id: memo.id })}
            style={{ padding: spacing.xs }}
            activeOpacity={0.7}
            hitSlop={15}
          >
            <Feather name="edit-2" size={26} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.headerCard}>
          {memo.coverImage ? (
            <Image source={{ uri: memo.coverImage }} style={[styles.detailCoverImage, { backgroundColor: colors.logoBackground }]} />
          ) : (
            <View style={[styles.detailCoverImagePlaceholder, { backgroundColor: getPlaceholderColor(memo.companyName) }]} />
          )}
          <View style={styles.headerCardContent}>
            <Text style={styles.companyName}>{memo.companyName}</Text>
            <View style={[styles.emotionBadge, { backgroundColor: emotionInfo.color }]}>
              <Text style={styles.emotionIcon}>{emotionInfo.icon}</Text>
              <Text style={styles.emotionText}>{emotionInfo.label}</Text>
            </View>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>基本情報</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>給与</Text>
            <Text style={styles.detailValue}>{memo.salary} 万円/月</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>年間休日</Text>
            <View style={{ flex: 2, alignItems: 'flex-end' }}>
              <Text style={[styles.detailValue, { flex: undefined }]}>{memo.annualHolidays} 日</Text>
              {!!memo.holidayNote && (
                <Text style={[styles.detailValue, { flex: undefined, fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'right' }]}>
                  {memo.holidayNote}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>職種</Text>
            <Text style={styles.detailValue}>{memo.jobType || '未入力'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>勤務地</Text>
            <View style={{ flex: 2, alignItems: 'flex-end' }}>
              <Text style={[styles.detailValue, { flex: undefined }]}>{memo.location || '未入力'}</Text>
              {!!memo.locationNote && (
                <Text style={[styles.detailValue, { flex: undefined, fontSize: 13, color: colors.textSecondary, marginTop: 4, textAlign: 'right' }]}>
                  {memo.locationNote}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>業務時間</Text>
            <Text style={styles.detailValue}>{memo.workingHours || '未入力'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>転勤の有無</Text>
            <Text style={styles.detailValue}>{memo.transfer ? 'あり' : 'なし'}</Text>
          </View>
        </View>

        {!!memo.freeMemo && (
          <View style={[styles.detailsCard, { marginTop: spacing.m }]}>
            <Text style={styles.sectionTitle}>自由メモ</Text>
            <View style={{ marginTop: spacing.s }}>
              <Text style={styles.memoText}>{memo.freeMemo}</Text>
            </View>
          </View>
        )}

        {(memo.recruitUrl || memo.mypageUrl || memo.mypageId || memo.mypagePassword) && (
        <View style={[styles.detailsCard, { marginTop: spacing.m }]}>
          <Text style={styles.sectionTitle}>リンク＆マイページ情報</Text>
          
          {!!memo.recruitUrl && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>募集要項URL</Text>
              <TouchableOpacity onPress={() => Linking.openURL(memo.recruitUrl!)} style={{flex: 2, alignItems: 'flex-end'}}>
                <Text style={[styles.detailValue, {color: colors.primary, textDecorationLine: 'underline'}]} numberOfLines={1}>{memo.recruitUrl}</Text>
              </TouchableOpacity>
            </View>
          )}

          {!!memo.mypageUrl && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>マイページURL</Text>
              <TouchableOpacity onPress={() => Linking.openURL(memo.mypageUrl!)} style={{flex: 2, alignItems: 'flex-end'}}>
                <Text style={[styles.detailValue, {color: colors.primary, textDecorationLine: 'underline'}]} numberOfLines={1}>{memo.mypageUrl}</Text>
              </TouchableOpacity>
            </View>
          )}
          
          {!!memo.mypageId && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>マイページ ID</Text>
              <View style={{flexDirection: 'row', flex: 2, justifyContent: 'flex-end', alignItems: 'center'}}>
                <Text style={styles.detailValue} selectable>{memo.mypageId}</Text>
                <TouchableOpacity onPress={() => {Clipboard.setStringAsync(memo.mypageId!); Alert.alert('コピー完了', 'IDをクリップボードにコピーしました');}} style={{marginLeft: 12, padding: 4}}>
                  <Feather name="copy" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {!!memo.mypagePassword && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>パスワード</Text>
              <View style={{flexDirection: 'row', flex: 2, justifyContent: 'flex-end', alignItems: 'center'}}>
                <Text style={styles.detailValue} selectable>{showPassword ? memo.mypagePassword : '＊＊＊＊＊＊＊＊'}</Text>
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{marginLeft: 12, padding: 4}}>
                  <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => {Clipboard.setStringAsync(memo.mypagePassword!); Alert.alert('コピー完了', 'パスワードをクリップボードにコピーしました');}} style={{marginLeft: 8, padding: 4}}>
                  <Feather name="copy" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
        )}

        <View style={[styles.detailsCard, { marginTop: spacing.m }]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>就活スケジュール</Text>
            <TouchableOpacity 
              onPress={() => {
                setEditingEvent(null);
                setIsModalVisible(true);
              }}
              style={styles.addButton}
            >
              <Feather name="plus-circle" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
          
          {events.length === 0 ? (
            <Text style={styles.emptyText}>予定が登録されていません</Text>
          ) : (
            events.map((event) => (
              <TouchableOpacity 
                key={event.id} 
                style={styles.eventItem}
                onPress={() => {
                  setEditingEvent(event);
                  setIsModalVisible(true);
                }}
              >
                <View style={styles.eventDate}>
                  <Text style={styles.eventDateText}>{event.date.split('-')[1]}/{event.date.split('-')[2]}</Text>
                </View>
                <View style={styles.eventContent}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  {!!event.note && (
                    <Text style={styles.eventNote} numberOfLines={1}>{event.note}</Text>
                  )}
                </View>
                <TouchableOpacity 
                  onPress={() => confirmDeleteEvent(event)}
                  style={styles.deleteIconButton}
                >
                  <Feather name="trash-2" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )}
        </View>

      </ScrollView>

      <AddEventModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSave={handleSaveEvent}
        companyId={memo.id}
        companyName={memo.companyName}
        initialEvent={editingEvent}
      />
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardBackground,
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerBackText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '500',
    marginLeft: -6,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
    fontWeight: 'bold',
    flex: 2,
    textAlign: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  scrollContent: {
    padding: spacing.l,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.m,
    marginBottom: spacing.m,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailCoverImage: {
    width: '100%',
    height: 150,
    resizeMode: 'contain',
  },
  detailCoverImagePlaceholder: {
    width: '100%',
    height: 150,
  },
  headerCardContent: {
    padding: spacing.l,
    alignItems: 'center',
  },
  companyName: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.m,
    textAlign: 'center',
  },
  emotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
  },
  emotionIcon: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  emotionText: {
    ...typography.caption,
    color: '#fff',
    fontWeight: 'bold',
  },
  detailsCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.m,
    padding: spacing.l,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.primary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
  detailValue: {
    ...typography.body,
    color: colors.text,
    flex: 2,
    textAlign: 'right',
    fontWeight: '500',
  },
  memoText: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.xs,
  },
  addButton: {
    padding: spacing.xs,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginVertical: spacing.m,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.m,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  eventDate: {
    backgroundColor: colors.inputBackground,
    paddingHorizontal: spacing.s,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.s,
    marginRight: spacing.m,
    minWidth: 50,
    alignItems: 'center',
  },
  eventDateText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: 'bold',
  },
  eventContent: {
    flex: 1,
  },
  eventTitle: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.text,
  },
  eventNote: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deleteIconButton: {
    padding: spacing.s,
  },
});

// Generate a deterministic color based on the company name
const getPlaceholderColor = (name: string) => {
  const hash = name.split('').reduce((acc, char) => char.charCodeAt(0) + ((acc << 5) - acc), 0);
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 70%, 85%)`;
};
