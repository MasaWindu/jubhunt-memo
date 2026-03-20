import AsyncStorage from '@react-native-async-storage/async-storage';
import { JobEvent } from '../types';
import { scheduleEventNotifications, cancelEventNotifications } from '../services/notificationService';
import { getSettings } from './settingsStorage';

const STORAGE_KEY = 'syukatsu_events';

export const getEvents = async (): Promise<JobEvent[]> => {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (!json) return [];
    const parsed = JSON.parse(json);
    
    // Safety check in case parsed data is not an array (prevents map of undefined)
    const events: JobEvent[] = Array.isArray(parsed) ? parsed : [];
    
    // Backward compatibility: default notificationEnabled to true for old events
    return events.map(e => ({
      ...e,
      notificationEnabled: e.notificationEnabled ?? true,
    }));
  } catch (e) {
    console.error('Failed to get events:', e);
    return [];
  }
};

export const saveEvent = async (event: JobEvent): Promise<void> => {
  try {
    const events = await getEvents();
    const index = events.findIndex(e => e.id === event.id);
    
    if (index >= 0) {
      events[index] = event;
    } else {
      events.push(event);
    }
    
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(events));

    // Schedule or cancel notifications based on event settings
    try {
      const settings = await getSettings();
      if (settings.notificationEnabled && event.notificationEnabled) {
        await cancelEventNotifications(event.id);
        await scheduleEventNotifications(event, settings.notificationRules);
      } else {
        await cancelEventNotifications(event.id);
      }
    } catch (notifError) {
      console.warn('Notification scheduling failed (non-critical):', notifError);
    }
  } catch (e) {
    console.error('Failed to save event:', e);
    throw e;
  }
};

export const deleteEvent = async (id: string): Promise<void> => {
  try {
    const events = await getEvents();
    const filtered = events.filter(e => e.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));

    // Cancel any scheduled notifications for this event
    try {
      await cancelEventNotifications(id);
    } catch (notifError) {
      console.warn('Notification cancel failed (non-critical):', notifError);
    }
  } catch (e) {
    console.error('Failed to delete event:', e);
    throw e;
  }
};

export const getEventsByCompany = async (companyId: string): Promise<JobEvent[]> => {
  const events = await getEvents();
  return events.filter(e => e.companyId === companyId);
};

export const getEventsByDate = async (dateString: string): Promise<JobEvent[]> => {
  const events = await getEvents();
  // Compare by local date part only if necessary, here we assume date is stored as YYYY-MM-DD
  return events.filter(e => e.date === dateString);
};
