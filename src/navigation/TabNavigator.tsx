import React, { useMemo, useState, useEffect } from 'react';
// import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { TouchableOpacity, Text, StyleSheet, View, Platform, Image, ActivityIndicator } from 'react-native';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { getSettings } from '../storage/settingsStorage';

// Screens
import MemoScreen from '../screens/MemoScreen';
import CalendarScreen from '../screens/CalendarScreen';
import RankingScreen from '../screens/RankingScreen';
import MapScreen from '../screens/MapScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileSettingsScreen from '../screens/ProfileSettingsScreen';
import AddCompanyScreen from '../screens/AddCompanyScreen';
import CompanyDetailScreen from '../screens/CompanyDetailScreen';
import RankingSettingsScreen from '../screens/RankingSettingsScreen';
import ThemeSettingsScreen from '../screens/ThemeSettingsScreen';
import CalendarSettingsScreen from '../screens/CalendarSettingsScreen';
import NotificationSettingsScreen from '../screens/NotificationSettingsScreen';
import UsageGuideScreen from '../screens/UsageGuideScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/*
const AD_UNIT_ID = Platform.select({
  ios: 'ca-app-pub-7505635219664412/7456478569',
  android: TestIds.BANNER,
}) || TestIds.BANNER;
*/

type RootStackParamList = {
  MainTabs: undefined;
  ProfileSettings: undefined;
  AddCompany: undefined;
  CompanyDetail: { id: string };
  RankingSettings: undefined;
  ThemeSettings: undefined;
  CalendarSettings: undefined;
  NotificationSettings: undefined;
  UsageGuide: { isOnboarding?: boolean };
};
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const StandardHeader = ({ options, route, navigation, back }: any) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  
  const title = options.headerTitle !== undefined 
    ? (typeof options.headerTitle === 'function' ? options.headerTitle({ children: options.title || route.name }) : options.headerTitle)
    : (options.title || route.name);

  return (
    <View style={{ 
      backgroundColor: colors.cardBackground, 
      paddingTop: insets.top,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    }}>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.s }}>
        <View style={{ flex: 1.2, alignItems: 'flex-start' }}>
          {options.headerLeft ? (
            options.headerLeft({ canGoBack: !!back })
          ) : back ? (
            <TouchableOpacity 
              onPress={() => navigation.goBack()}
              style={{ padding: spacing.xs, flexDirection: 'row', alignItems: 'center' }}
              activeOpacity={0.7}
            >
              <Feather name="chevron-left" size={28} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 16, fontWeight: 'bold', marginLeft: -4 }} numberOfLines={1}>戻る</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={{ flex: 2, alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold' }} numberOfLines={1}>{title}</Text>
        </View>
        <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
          {options.headerRight ? options.headerRight({ canGoBack: !!back }) : null}
        </View>
      </View>
    </View>
  );
};

function TabNavigator() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Tab.Navigator
      tabBar={(props) => (
        <View style={styles.tabBarWrapper}>
          <BottomTabBar {...props} />
          <View style={styles.adBanner}>
            {/* 
            <BannerAd
              unitId={AD_UNIT_ID}
              size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            />
            */}
            <Text style={styles.adText}>広告スペース</Text>
          </View>
        </View>
      )}
      screenOptions={{
        header: (props) => <StandardHeader {...props} />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarShowLabel: true,
        tabBarStyle: {
          height: 75,
          paddingTop: 12,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          marginTop: 4,
          fontSize: 11,
        }
      }}
    >
      <Tab.Screen 
        name="Memo" 
        component={MemoScreen} 
        options={{ 
          title: '企業メモ',
          tabBarIcon: ({ color, size }) => (
            <Image 
              source={require('../../assets/pen.png')} 
              style={{ width: size + 18, height: size + 18, tintColor: color }} 
              resizeMode="contain"
            />
          )
        }}
      />
      <Tab.Screen 
        name="Calendar" 
        component={CalendarScreen} 
        options={{ 
          title: 'カレンダー',
          tabBarIcon: ({ color, size }) => (
            <Image 
              source={require('../../assets/calendar.png')} 
              style={{ width: size + 18, height: size + 18, tintColor: color }} 
              resizeMode="contain"
            />
          )
        }}
      />
      <Tab.Screen 
        name="Ranking" 
        component={RankingScreen} 
        options={{ 
          title: 'ランキング',
          tabBarIcon: ({ color, size }) => (
            <Image 
              source={require('../../assets/chart.png')} 
              style={{ width: size + 18, height: size + 18, tintColor: color }} 
              resizeMode="contain"
            />
          )
        }}
      />
      <Tab.Screen 
        name="Map" 
        component={MapScreen} 
        options={{ 
          title: 'マップ',
          tabBarIcon: ({ color, size }) => (
            <Image 
              source={require('../../assets/map.png')} 
              style={{ width: size + 18, height: size + 18, tintColor: color }} 
              resizeMode="contain"
            />
          )
        }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen} 
        options={{ 
          title: '設定',
          tabBarIcon: ({ color, size }) => (
            <Image 
              source={require('../../assets/gear.png')} 
              style={{ width: size + 8, height: size + 8, tintColor: color }} 
              resizeMode="contain"
            />
          )
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { colors } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [isOnboardingComplete, setIsOnboardingComplete] = useState(false);

  useEffect(() => {
    async function checkOnboarding() {
      try {
        const settings = await getSettings();
        setIsOnboardingComplete(settings.isOnboardingComplete);
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    checkOnboarding();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName={isOnboardingComplete ? "MainTabs" : "UsageGuide"}
        screenOptions={{ 
          header: (props) => (
            props.route.name === 'MainTabs' ? null : <StandardHeader {...props} />
          ),
        }}
      >
        <Stack.Screen 
          name="MainTabs" 
          component={TabNavigator} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="ProfileSettings" 
          component={ProfileSettingsScreen} 
          options={{ title: 'プロフィール設定' }}
        />
        <Stack.Screen 
          name="AddCompany" 
          component={AddCompanyScreen} 
          options={{ title: '企業を追加', presentation: 'modal' }}
        />
        <Stack.Screen 
          name="CompanyDetail" 
          component={CompanyDetailScreen} 
          options={{ title: '企業詳細', headerShown: false }}
        />
        <Stack.Screen 
          name="RankingSettings" 
          component={RankingSettingsScreen} 
          options={{ title: '重要度設定' }}
        />
        <Stack.Screen 
          name="ThemeSettings" 
          component={ThemeSettingsScreen} 
          options={{ title: 'テーマカラー設定' }}
        />
        <Stack.Screen 
          name="CalendarSettings" 
          component={CalendarSettingsScreen} 
          options={{ title: 'カレンダー設定' }}
        />
        <Stack.Screen 
          name="NotificationSettings" 
          component={NotificationSettingsScreen} 
          options={{ title: '通知設定' }}
        />
        <Stack.Screen 
          name="UsageGuide" 
          component={UsageGuideScreen} 
          options={{ title: 'アプリの利用方法' }}
          initialParams={{ isOnboarding: !isOnboardingComplete }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  tabBarWrapper: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingBottom: Platform.OS === 'ios' ? 50 : 30,
  },
  adBanner: {
    height: 50,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: 5,
  },
  adText: {
    color: '#999',
    fontSize: 12,
  },
});
