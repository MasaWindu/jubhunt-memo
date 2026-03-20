import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserSettings } from '../types';

const SETTINGS_KEY = '@settings';

export const defaultSettings: UserSettings = {
  graduationYear: new Date().getFullYear() + 1,
  educationLevel: 'bachelor',
  preferredLocations: [],
  preferredSalary: 25, // 250k yen/month baseline
  preferredAnnualHolidays: 120, // 120 days baseline
  rankingWeights: {
    salary: 5,
    holiday: 5,
    location: 5,
    emotion: 5,
  },
  themeColor: 'blue',
  calendarFirstDay: 0, // Default: Sunday
  calendarLanguage: 'jp', // Default: Japanese
  notificationEnabled: true,
  notificationRules: [
    { id: 'default_1', daysBefore: 1, hour: 20, minute: 0 },
    { id: 'default_2', daysBefore: 0, hour: 8, minute: 0 },
  ],
  isOnboardingComplete: false,
};

export const getSettings = async (): Promise<UserSettings> => {
  try {
    const jsonValue = await AsyncStorage.getItem(SETTINGS_KEY);
    if (jsonValue != null) {
      const parsed = JSON.parse(jsonValue);
      // Merge with defaultSettings to ensure any new keys (like notificationRules) are present
      return { ...defaultSettings, ...parsed };
    }
  } catch (e) {
    console.error('Failed to get settings', e);
  }
  return defaultSettings;
};

export const saveSettings = async (settings: UserSettings): Promise<void> => {
  try {
    const jsonValue = JSON.stringify(settings);
    await AsyncStorage.setItem(SETTINGS_KEY, jsonValue);
  } catch (e) {
    console.error('Failed to save settings', e);
    throw e;
  }
};
