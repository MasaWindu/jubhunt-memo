import React, { useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  Platform
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { JobEvent } from '../types';
// import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

/*
const AD_UNIT_ID = Platform.select({
  ios: 'ca-app-pub-7505635219664412/7456478569',
  android: TestIds.BANNER,
}) || TestIds.BANNER;
*/

interface DayDetailModalProps {
  visible: boolean;
  onClose: () => void;
  date: string;
  events: JobEvent[];
  onAddEvent: () => void;
  onEditEvent: (event: JobEvent) => void;
  onDeleteEvent: (event: JobEvent) => void;
  onNavigateDay: (direction: 'next' | 'prev') => void;
  onToggleNotification: (event: JobEvent) => void;
}

export default function DayDetailModal({ 
  visible, 
  onClose, 
  date, 
  events, 
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
  onNavigateDay,
  onToggleNotification
}: DayDetailModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const formattedDate = useMemo(() => {
    const d = new Date(date);
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    return `${d.getMonth() + 1}月${d.getDate()}日 (${weekdays[d.getDay()]})`;
  }, [date]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <View style={styles.headerSide} />

            <View style={styles.navigationContainer}>
              <TouchableOpacity 
                style={styles.navButton} 
                onPress={() => onNavigateDay('prev')}
                activeOpacity={0.7}
              >
                <Feather name="chevron-left" size={32} color={colors.primary} />
              </TouchableOpacity>
              
              <Text style={styles.dateLabel}>{formattedDate}</Text>
              
              <TouchableOpacity 
                style={styles.navButton} 
                onPress={() => onNavigateDay('next')}
                activeOpacity={0.7}
              >
                <Feather name="chevron-right" size={32} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.headerIconButton} 
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Feather name="x" size={30} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.content} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            bounces={true}
          >
            {events.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Feather name="calendar" size={48} color={colors.border} />
                <Text style={styles.emptyText}>この日の予定はありません</Text>
              </View>
            ) : (
              events.map((event) => (
                <TouchableOpacity 
                  key={event.id} 
                  style={styles.eventItem}
                  onPress={() => onEditEvent(event)}
                  activeOpacity={0.7}
                >
                  <View style={styles.eventIndicator} />
                  <View style={styles.eventInfo}>
                    <Text style={styles.companyName}>{event.companyName}</Text>
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    {!!event.note && (
                      <Text style={styles.eventNote} numberOfLines={1}>{event.note}</Text>
                    )}
                  </View>
                  <TouchableOpacity 
                    onPress={() => onToggleNotification(event)}
                    style={styles.notificationButton}
                  >
                    <Feather 
                      name={event.notificationEnabled ? 'bell' : 'bell-off'} 
                      size={18} 
                      color={event.notificationEnabled ? colors.primary : colors.textSecondary} 
                    />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => onDeleteEvent(event)}
                    style={styles.deleteButton}
                  >
                    <Feather name="trash-2" size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          {/* Ad Banner */}
          <View style={styles.adBanner}>
            {/* 
            <BannerAd
              unitId={AD_UNIT_ID}
              size={BannerAdSize.MEDIUM_RECTANGLE}
            />
            */}
            <Text style={styles.adText}>広告スペース</Text>
          </View>

          {/* Floating Action Button for Adding Events */}
          <TouchableOpacity 
            style={styles.fab} 
            onPress={onAddEvent}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={32} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '92%',
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.l,
    paddingTop: spacing.l, // Increased for cleaner look
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
    height: 60,
  },
  headerSide: {
    width: 44, // Matches close button width for centering
  },
  headerIconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navigationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  navButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.s,
  },
  dateLabel: {
    ...typography.h2,
    color: colors.text,
    fontWeight: 'bold',
    minWidth: 150,
    textAlign: 'center',
    fontSize: 22,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 310, // Space for 250px ad + margins + FAB
  },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: 310, // Positioned safely above the 250px ad banner & margins
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl * 2,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.m,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    padding: spacing.m,
    borderRadius: borderRadius.m,
    marginBottom: spacing.s,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eventIndicator: {
    width: 4,
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.s,
    marginRight: spacing.m,
  },
  eventInfo: {
    flex: 1,
  },
  companyName: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: 'bold',
  },
  eventTitle: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.text,
  },
  eventNote: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  notificationButton: {
    padding: spacing.s,
  },
  deleteButton: {
    padding: spacing.s,
  },
  adBanner: {
    height: 250,
    width: 300,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.l,
    borderRadius: borderRadius.m,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  adText: {
    color: '#999',
    fontSize: 12,
  },
});
