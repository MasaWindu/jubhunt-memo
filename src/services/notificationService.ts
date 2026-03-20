import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { JobEvent, NotificationRule, UserSettings } from '../types';
import { getSettings } from '../storage/settingsStorage';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Request notification permissions
export const initializeNotifications = async (): Promise<boolean> => {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permission not granted');
      return false;
    }

    // Set up Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('event-reminders', {
        name: 'イベントリマインダー',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4A90D9',
        sound: 'default',
      });
    }

    return true;
  } catch (e) {
    console.error('Failed to initialize notifications:', e);
    return false;
  }
};

// Get event type label in Japanese
const getEventTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    es_deadline: 'ES締め切り',
    apply_deadline: '応募締め切り',
    intern_deadline: 'インターン応募',
    info_session: '説明会',
    test: '適性検査/WebTest',
    interview: '面接',
    final_interview: '最終面接',
    offer: '内定',
    other: 'その他',
  };
  return labels[type] || 'イベント';
};

// Build a unique notification identifier for an event + rule combination
const getNotificationId = (eventId: string, ruleId: string): string => {
  return `event_${eventId}_rule_${ruleId}`;
};

// Schedule notifications for a single event based on rules
export const scheduleEventNotifications = async (
  event: JobEvent,
  rules: NotificationRule[]
): Promise<void> => {
  if (!event.notificationEnabled) return;

  for (const rule of rules) {
    try {
      const eventDate = new Date(event.date + 'T00:00:00');
      const triggerDate = new Date(eventDate);
      triggerDate.setDate(triggerDate.getDate() - rule.daysBefore);
      triggerDate.setHours(rule.hour, rule.minute, 0, 0);

      // Don't schedule notifications for dates in the past
      if (triggerDate <= new Date()) continue;

      const daysLabel = rule.daysBefore === 0 ? '今日' : `${rule.daysBefore}日後`;
      const typeLabel = getEventTypeLabel(event.type);

      const notificationId = getNotificationId(event.id, rule.id);

      // Cancel existing notification with same ID first
      await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});

      await Notifications.scheduleNotificationAsync({
        identifier: notificationId,
        content: {
          title: `📅 ${event.companyName}`,
          body: `${typeLabel}（${event.title}）が${daysLabel}です`,
          data: { eventId: event.id },
          sound: 'default',
          ...(Platform.OS === 'android' ? { channelId: 'event-reminders' } : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
        },
      });

      console.log(`Scheduled notification: ${notificationId} at ${triggerDate.toISOString()}`);
    } catch (e) {
      console.error(`Failed to schedule notification for event ${event.id}, rule ${rule.id}:`, e);
    }
  }
};

// Cancel all notifications for a specific event
export const cancelEventNotifications = async (eventId: string): Promise<void> => {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const toCancel = scheduled.filter(n => n.identifier.startsWith(`event_${eventId}_`));

    for (const notification of toCancel) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
    console.log(`Cancelled ${toCancel.length} notifications for event ${eventId}`);
  } catch (e) {
    console.error('Failed to cancel event notifications:', e);
  }
};

// Reschedule all notifications (called when settings change)
export const rescheduleAllNotifications = async (events: JobEvent[]): Promise<void> => {
  try {
    // Cancel all existing scheduled notifications
    await Notifications.cancelAllScheduledNotificationsAsync();

    const settings = await getSettings();
    if (!settings.notificationEnabled) {
      console.log('Notifications disabled, all cancelled');
      return;
    }

    for (const event of events) {
      if (event.notificationEnabled) {
        await scheduleEventNotifications(event, settings.notificationRules);
      }
    }

    console.log(`Rescheduled notifications for ${events.filter(e => e.notificationEnabled).length} events`);
  } catch (e) {
    console.error('Failed to reschedule all notifications:', e);
  }
};
