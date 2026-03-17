import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/TabNavigator';
import { ThemeProvider } from './src/theme/ThemeContext';
import { getSettings } from './src/storage/settingsStorage';
import { ThemeColor } from './src/types';
import { initializeNotifications } from './src/services/notificationService';

export default function App() {
  const [initialTheme, setInitialTheme] = useState<ThemeColor>('blue');

  useEffect(() => {
    getSettings().then(s => {
      if (s.themeColor) setInitialTheme(s.themeColor);
    });
    initializeNotifications();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider initialTheme={initialTheme}>
        <AppNavigator />
        <StatusBar style="auto" />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
