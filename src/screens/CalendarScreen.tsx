import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, TouchableOpacity } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { getEvents, deleteEvent, saveEvent } from '../storage/eventStorage';
import { getSettings } from '../storage/settingsStorage';
import { scheduleEventNotifications, cancelEventNotifications } from '../services/notificationService';
import { JobEvent, UserSettings } from '../types';
import { Feather } from '@expo/vector-icons';
import AddEventModal from '../components/AddEventModal';
import DayDetailModal from '../components/DayDetailModal';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
  CalendarSettings: undefined;
};
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Configure locales
LocaleConfig.locales['en'] = {
  monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  today: 'Today'
};

LocaleConfig.locales['jp'] = {
  monthNames: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  monthNamesShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  dayNames: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
  dayNamesShort: ['日', '月', '火', '水', '木', '金', '土'],
  today: '今日'
};

export default function CalendarScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [selected, setSelected] = useState(new Date().toISOString().split('T')[0]);
  const [events, setEvents] = useState<JobEvent[]>([]);
  const [dayEvents, setDayEvents] = useState<JobEvent[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<JobEvent | null>(null);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused) {
      loadData();
    }
  }, [isFocused]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity 
          onPress={() => navigation.navigate('CalendarSettings')}
          style={{ marginRight: spacing.m, padding: spacing.xs }}
        >
          <Feather name="settings" size={20} color={colors.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, colors]);

  const loadData = async () => {
    const [eventData, userSettings] = await Promise.all([
      getEvents(),
      getSettings(),
    ]);
    setEvents(eventData);
    setSettings(userSettings);
    
    // Set locale
    LocaleConfig.defaultLocale = userSettings.calendarLanguage;
  };

  useEffect(() => {
    filterEvents();
  }, [selected, events]);

  const filterEvents = () => {
    const filtered = events.filter(e => e.date === selected);
    setDayEvents(filtered);
  };

  const onDayPress = (day: { dateString: string }) => {
    if (selected === day.dateString) {
      // Tap on already selected date -> Show Details
      setIsDetailModalVisible(true);
    } else {
      setSelected(day.dateString);
    }
  };

  // Helper to get short label for event type
  const getShortLabel = (event: JobEvent) => {
    if (event.type === 'es_deadline') return 'ES締';
    if (event.type === 'apply_deadline') return '応募締';
    if (event.type === 'intern_deadline') return 'インターン';
    if (event.type === 'info_session') return '説明会';
    if (event.type === 'test') return 'テスト';
    if (event.type === 'interview') return '面接';
    if (event.type === 'final_interview') return '最終面接';
    if (event.type === 'offer') return '内定';
    return event.title.substring(0, 4);
  };

  // Custom Day Component
  const renderDay = ({ date, state }: any) => {
    const isSelected = selected === date.dateString;
    const isToday = new Date().toISOString().split('T')[0] === date.dateString;
    const dayEvents = events.filter(e => e.date === date.dateString);
    const isDisabled = state === 'disabled';

    return (
      <TouchableOpacity 
        style={[
          styles.dayContainer,
          isSelected && styles.selectedDay
        ]}
        onPress={() => onDayPress({ dateString: date.dateString })}
      >
        <Text style={[
          styles.dayText,
          isSelected && styles.selectedDayText,
          isToday && !isSelected && { color: colors.primary, fontWeight: 'bold' },
          isDisabled && styles.disabledDayText
        ]}>
          {date.day}
        </Text>
        <View style={styles.eventLabelsContainer}>
          {dayEvents.slice(0, 2).map((event) => (
            <View key={event.id} style={styles.eventLabel}>
              <Text style={styles.eventLabelText} numberOfLines={1}>
                {getShortLabel(event)}
              </Text>
            </View>
          ))}
          {dayEvents.length > 2 && (
            <Text style={styles.moreText}>+{dayEvents.length - 2}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const handleSaveEvent = async (event: JobEvent) => {
    await saveEvent(event);
    loadData();
  };

  const handleEditEvent = (event: JobEvent) => {
    setEditingEvent(event);
    setIsEditModalVisible(true);
  };

  const handleAddEvent = () => {
    setEditingEvent(null);
    setIsEditModalVisible(true);
  };

  const handleToggleNotification = async (event: JobEvent) => {
    const updated = { ...event, notificationEnabled: !event.notificationEnabled };
    await saveEvent(updated);
    
    if (updated.notificationEnabled && settings) {
      await scheduleEventNotifications(updated, settings.notificationRules);
    } else {
      await cancelEventNotifications(updated.id);
    }
    
    loadData();
  };

  const handleDeleteEvent = (event: JobEvent) => {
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
            loadData();
          }
        }
      ]
    );
  };
  const handleNavigateDay = (direction: 'next' | 'prev') => {
    const currentDate = new Date(selected);
    if (direction === 'next') {
      currentDate.setDate(currentDate.getDate() + 1);
    } else {
      currentDate.setDate(currentDate.getDate() - 1);
    }
    setSelected(currentDate.toISOString().split('T')[0]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.calendarContainer}>
        <Calendar
          key={`${settings?.calendarLanguage}-${settings?.calendarFirstDay}`} // Add key to force re-render when settings change
          onDayPress={onDayPress}
          dayComponent={renderDay}
          enableSwipeMonths={true}
          firstDay={settings?.calendarFirstDay ?? 0}
          theme={{
            backgroundColor: colors.cardBackground,
            calendarBackground: colors.cardBackground,
            textSectionTitleColor: colors.textSecondary,
            selectedDayBackgroundColor: colors.primary,
            selectedDayTextColor: '#ffffff',
            todayTextColor: colors.primary,
            dayTextColor: colors.text,
            textDisabledColor: colors.border,
            dotColor: colors.primary,
            selectedDotColor: '#ffffff',
            arrowColor: colors.primary,
            monthTextColor: colors.text,
            indicatorColor: colors.primary,
            textDayFontWeight: '400',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: '600',
            textDayFontSize: 16,
            textMonthFontSize: 18,
            textDayHeaderFontSize: 14
          }}
          style={styles.calendar}
        />
      </View>

      <TouchableOpacity 
        style={styles.fab}
        onPress={handleAddEvent}
      >
        <Feather name="plus" size={24} color="#fff" />
      </TouchableOpacity>

      <DayDetailModal
        visible={isDetailModalVisible}
        onClose={() => setIsDetailModalVisible(false)}
        date={selected}
        events={dayEvents}
        onAddEvent={() => {
          setIsDetailModalVisible(false);
          handleAddEvent();
        }}
        onEditEvent={(event) => {
          setIsDetailModalVisible(false);
          handleEditEvent(event);
        }}
        onDeleteEvent={handleDeleteEvent}
        onNavigateDay={handleNavigateDay}
        onToggleNotification={handleToggleNotification}
      />

      <AddEventModal
        visible={isEditModalVisible}
        onClose={() => setIsEditModalVisible(false)}
        onSave={handleSaveEvent}
        companyId={editingEvent?.companyId}
        companyName={editingEvent?.companyName}
        initialEvent={editingEvent}
        defaultDate={selected}
      />
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingBottom: spacing.xxl * 2,
  },
  scrollContent: {
    flexGrow: 1,
  },
  calendarContainer: {
    backgroundColor: colors.cardBackground,
    marginHorizontal: spacing.m,
    marginTop: spacing.s, // Reduced margin to save vertical space
    borderRadius: borderRadius.l,
    overflow: 'hidden',
    ...shadows.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendar: {
    borderRadius: borderRadius.l,
  },
  dayContainer: {
    width: '100%',
    height: 58, // Further reduced to fit 6-row months without scrolling
    alignItems: 'center',
    paddingTop: 4,
    borderRadius: borderRadius.s,
  },
  selectedDay: {
    backgroundColor: colors.primary + '20', // Light primary background
    borderWidth: 1,
    borderColor: colors.primary,
  },
  dayText: {
    ...typography.body,
    fontSize: 14,
    color: colors.text,
  },
  selectedDayText: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  disabledDayText: {
    color: colors.border,
  },
  eventLabelsContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 2,
  },
  eventLabel: {
    backgroundColor: colors.primary,
    borderRadius: 2,
    paddingHorizontal: 2,
    marginVertical: 1,
    width: '90%',
  },
  eventLabelText: {
    fontSize: 8,
    color: '#fff',
    textAlign: 'center',
  },
  moreText: {
    fontSize: 8,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: spacing.m, // Moved to the very bottom (above tab bar area)
    right: spacing.m,
    backgroundColor: colors.primary,
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
    elevation: 8,
  },
});
