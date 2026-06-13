import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  ActivityIndicator,
  Alert,
  Image
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { CompanyMemo, Emotion, EducationLevel } from '../types';
import { saveMemo, getMemos } from '../storage/memoStorage';
import { getSettings } from '../storage/settingsStorage';
import { extractJobDetailsFromUrl } from '../services/geminiService';
import { fetchCompanyLogo } from '../services/logoService';
import EmotionPicker from '../components/EmotionPicker';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';

// All 47 prefectures for matching
const ALL_PREFECTURES = [
  '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
  '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
  '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県',
  '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
  '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県',
  '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
];

// Keywords or cities associated with prefectures for better inference
const CITY_TO_PREFECTURE: Record<string, string> = {
  '豊田': '愛知県', '名古屋': '愛知県', '岡崎': '愛知県',
  '新宿': '東京都', '渋谷': '東京都', '品川': '東京都', '大手町': '東京都', '丸の内': '東京都',
  '梅田': '大阪府', '難波': '大阪府', '心斎橋': '大阪府', '堺': '大阪府',
  '横浜': '神奈川県', '川崎': '神奈川県', 'みなとみらい': '神奈川県',
  '大宮': '埼玉県', '浦和': '埼玉県',
  '船橋': '千葉県', '市川': '千葉県', '柏': '千葉県',
  '博多': '福岡県', '天神': '福岡県', '北九州': '福岡県',
  '仙台': '宮城県', '石巻': '宮城県',
  '札幌': '北海道', '旭川': '北海道', '函館': '北海道',
  '広島': '広島県', '福山': '広島県',
  '京都': '京都府', '河原町': '京都府',
  '神戸': '兵庫県', '姫路': '兵庫県', '三宮': '兵庫県',
  '静岡': '静岡県', '浜松': '静岡県',
  '金沢': '石川県', '新潟': '新潟県', '長野': '長野県', '松本': '長野県',
  '高松': '香川県', '松山': '愛媛県', '徳島': '徳島県', '高知': '高知県',
  '熊本': '熊本県', '鹿児島': '鹿児島県', '那覇': '沖縄県',
};

/** Extract prefecture names from free-text location string */
const extractPrefectures = (text: string): string[] => {
  const matched = new Set<string>();

  // 1. Direct prefecture matching
  ALL_PREFECTURES.forEach(pref => {
    const base = pref.replace(/[都道府県]$/, '');
    if (text.includes(pref) || text.includes(base)) {
      matched.add(pref);
    }
  });

  // 2. City/Keyword inference mapping
  Object.entries(CITY_TO_PREFECTURE).forEach(([keyword, pref]) => {
    if (text.includes(keyword)) {
      matched.add(pref);
    }
  });

  return Array.from(matched);
};

/** 
 * Advanced Annual Holiday Calculator 
 * Estimates total days from natural language notes.
 */
const calculateHolidaysFromNote = (text: string): number | null => {
  const t = text.replace(/\s+/g, '').toLowerCase();
  
  // 1. Explicit override check: "年間休日125日"
  const explicitMatch = t.match(/年間休日[^\d]*(\d{2,3})/);
  if (explicitMatch) return parseInt(explicitMatch[1], 10);

  let score = 0;
  let hasBase = false;

  // 2. Base Weekly Holidays
  // Check for "Complete 2-day off" or explicitly "Sat & Sun"
  if (t.includes('完全週休2日') || (t.includes('土日') || (t.includes('土曜') && t.includes('日曜')))) {
    score += 104;
    hasBase = true;
  } else if (t.includes('週休2日')) {
    score += 100; // General 2-day weekend with some working Saturdays
    hasBase = true;
  } else if (t.includes('週休1日') || t.includes('隔週')) {
    score += 70; // Heuristic for less common patterns
    hasBase = true;
  } else if (t.includes('週休制')) {
    score += 52;
    hasBase = true;
  }

  // 3. National Holidays
  if (t.includes('祝日')) {
    score += 16;
    hasBase = true;
  }

  // 4. Seasonal & Extra Leaves
  const findDays = (keywords: string[], defaultDays: number) => {
    for (const key of keywords) {
      if (t.includes(key)) {
        const reg = new RegExp(`${key}[^\\d]*(\\d+)日`);
        const match = t.match(reg);
        return match ? parseInt(match[1], 10) : defaultDays;
      }
    }
    return 0;
  };

  score += findDays(['夏季', '夏期'], 3);
  score += findDays(['年末年始', '冬期', '冬季'], 5);
  score += findDays(['gw', 'ゴールデンウィーク'], 3);
  score += findDays(['リフレッシュ', '特別休暇'], 0); // Only add if days specified
  
  return hasBase ? score : null;
};

const REGIONS = [
  {
    name: '北海道・東北',
    prefectures: ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  },
  {
    name: '関東',
    prefectures: ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  },
  {
    name: '中部',
    prefectures: ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'],
  },
  {
    name: '近畿',
    prefectures: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  },
  {
    name: '中国・四国',
    prefectures: ['鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県'],
  },
  {
    name: '九州・沖縄',
    prefectures: ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'],
  },
];

type RouteParams = {
  AddCompany: { id?: string };
};

export default function AddCompanyScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, 'AddCompany'>>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [activeTab, setActiveTab] = useState<'manual' | 'url'>('manual');
  
  // Track existing ID and creation date for edit mode
  const editingId = route.params?.id;
  const [createdAt, setCreatedAt] = useState<Date>(new Date());
  const [isLoading, setIsLoading] = useState(!!editingId);
  const [isProcessingUrl, setIsProcessingUrl] = useState(false);
  const [postUrl, setPostUrl] = useState('');

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [salary, setSalary] = useState('');
  const [annualHolidays, setAnnualHolidays] = useState('');
  const [holidayNote, setHolidayNote] = useState('');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [locationNote, setLocationNote] = useState('');
  const [jobType, setJobType] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [transfer, setTransfer] = useState(false);
  const [recruitUrl, setRecruitUrl] = useState('');
  const [mypageUrl, setMypageUrl] = useState('');
  const [mypageId, setMypageId] = useState('');
  const [mypagePassword, setMypagePassword] = useState('');
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [emotion, setEmotion] = useState<Emotion>(0);
  const [freeMemo, setFreeMemo] = useState('');
  
  // User profile
  const [userEducation, setUserEducation] = useState<EducationLevel | undefined>(undefined);

  // Load existing data if editing & User Settings
  React.useEffect(() => {
    const init = async () => {
      try {
        const settings = await getSettings();
        setUserEducation(settings.educationLevel);
      } catch (e) {
        console.error('Failed to get settings in AddCompanyScreen', e);
      }
      if (editingId) {
        loadExistingMemo();
      }
    };
    init();
  }, [editingId]);

  // Auto-calculate annual holidays from note if it looks like a list of criteria
  React.useEffect(() => {
    if (!annualHolidays || annualHolidays === '0') {
      const estimate = calculateHolidaysFromNote(holidayNote);
      if (estimate !== null) {
        setAnnualHolidays(String(estimate));
      }
    }
  }, [holidayNote]);

  const loadExistingMemo = async () => {
    try {
      const memos = await getMemos();
      const existingMemo = memos.find(m => m.id === editingId);
      if (existingMemo) {
        setCompanyName(existingMemo.companyName);
        setSalary(existingMemo.salary);
        setAnnualHolidays(String(existingMemo.annualHolidays));
        setHolidayNote(existingMemo.holidayNote || '');
        setSelectedLocations(existingMemo.location ? existingMemo.location.split(', ') : []);
        setLocationNote(existingMemo.locationNote || '');
        setJobType(existingMemo.jobType || '');
        setWorkingHours(existingMemo.workingHours || '');
        setTransfer(existingMemo.transfer || false);
        setRecruitUrl(existingMemo.recruitUrl || '');
        setMypageUrl(existingMemo.mypageUrl || '');
        setMypageId(existingMemo.mypageId || '');
        setMypagePassword(existingMemo.mypagePassword || '');
        setCoverImage(existingMemo.coverImage);
        setEmotion(existingMemo.emotion);
        setFreeMemo(existingMemo.freeMemo || '');
        setCreatedAt(existingMemo.createdAt);
      }
    } catch (e) {
      console.error(e);
      Alert.alert('エラー', 'データの読み込みに失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    console.log('--- handleSave triggered ---');
    console.log('Current state:', { companyName, salary, annualHolidays, emotion });
    
    const trimmedName = String(companyName || '').trim();
    const trimmedSalary = String(salary || '').trim();
    const trimmedHolidays = String(annualHolidays || '').trim();

    const errors: string[] = [];

    if (!trimmedName) {
      errors.push('・企業名が入力されていません');
    }

    if (!trimmedSalary) {
      errors.push('・給与が入力されていません');
    } else if (isNaN(Number(trimmedSalary))) {
      errors.push('・給与は半角数字で入力してください');
    }

    if (!trimmedHolidays) {
      errors.push('・年間休日が入力されていません');
    } else if (isNaN(Number(trimmedHolidays))) {
      errors.push('・年間休日は半角数字で入力してください');
    }

    if (errors.length > 0) {
      Alert.alert('入力内容に誤りがあります', `${errors.join('\n')}`);
      return;
    }

    setIsLoading(true);

    let finalCoverImage = coverImage;
    if (!finalCoverImage) {
      // Auto-fetch logo if none explicitly set
      try {
        const fetchedLogo = await fetchCompanyLogo(companyName, recruitUrl || undefined);
        if (fetchedLogo) {
          finalCoverImage = fetchedLogo;
        }
      } catch (e) {
        console.warn('Failed to auto-fetch logo during save', e);
      }
    }

    const memo: CompanyMemo = {
      id: editingId || (Date.now().toString() + Math.random().toString(36).substring(2)),
      companyName,
      salary,
      annualHolidays: parseInt(trimmedHolidays) || 0,
      holidayNote: String(holidayNote || '').trim(),
      location: selectedLocations.join(', '),
      locationNote: String(locationNote || '').trim(),
      jobType,
      workingHours,
      transfer,
      recruitUrl: String(recruitUrl || '').trim(),
      mypageUrl: String(mypageUrl || '').trim(),
      mypageId: String(mypageId || '').trim(),
      mypagePassword: String(mypagePassword || ''), // Passwords might have leading/trailing spaces intentionally
      coverImage: finalCoverImage,
      emotion,
      freeMemo: String(freeMemo || '').trim(),
      createdAt,
    };

    try {
      console.log('Attempting to save memo:', memo);
      await saveMemo(memo);
      console.log('Save successful! Showing alert...');
      Alert.alert('追加完了', '企業メモを保存しました。', [
        {
          text: 'OK',
          onPress: () => {
            console.log('Dismissing AddCompanyScreen modal');
            navigation.goBack();
          },
        }
      ]);
    } catch (e) {
      console.error('Save failed:', e);
      Alert.alert('エラー', `保存に失敗しました: ${e}`);
    } finally {
      setIsLoading(false);
    }
  };

  const processUrl = async () => {
    if (!postUrl.trim()) {
      Alert.alert('エラー', 'URLを入力してください');
      return;
    }

    setIsProcessingUrl(true);
    try {
      const data = await extractJobDetailsFromUrl(postUrl.trim(), userEducation);
      
      // Populate form
      setCompanyName(data.companyName || '');
      setSalary(data.salary || '');
      setAnnualHolidays(data.annualHolidays || '');
      setHolidayNote(data.holidayNote || '');
      setJobType(data.jobType || '');
      setWorkingHours(data.workingHours || '');
      
      if (data.location) {
        // Extract prefecture names from the text and auto-select them
        const matchedPrefectures = extractPrefectures(data.location);
        setSelectedLocations(matchedPrefectures);
        // Store the original text as location note
        setLocationNote(data.location);
      } else {
        setSelectedLocations([]);
        setLocationNote('');
      }
      
      setTransfer(!!data.transfer);
      if (data.recruitUrl) {
        setRecruitUrl(data.recruitUrl);
      }
      
      if (data.freeMemo) {
        setFreeMemo(data.freeMemo);
      }
      
      Alert.alert('読み取り成功', 'URLから情報を抽出しました。内容を確認して保存してください。');
      
      // Switch back to manual tab to show the filled data
      setActiveTab('manual');

    } catch (error: any) {
      console.error('URL processing error:', error);
      Alert.alert('エラー', 'URLの解析に失敗しました。詳細: ' + (error.message || '不明なエラー'));
    } finally {
      setIsProcessingUrl(false);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setCoverImage(result.assets[0].uri);
    }
  };

  const renderManualForm = () => (
    <View style={styles.formContent}>
      <TouchableOpacity style={styles.coverImageContainer} onPress={pickImage}>
        {coverImage ? (
          <Image source={{ uri: coverImage }} style={[styles.coverImage, { backgroundColor: colors.logoBackground }]} />
        ) : (
          <View style={styles.coverImagePlaceholder}>
            <Feather name="image" size={32} color={colors.textSecondary} />
            <Text style={styles.coverImageText}>カバー画像を選択</Text>
          </View>
        )}
      </TouchableOpacity>
      
      <Text style={styles.inputLabel}>企業名 (必須)</Text>
      <TextInput 
        style={styles.input} 
        value={companyName}
        onChangeText={setCompanyName}
        placeholder="例：○○株式会社"
      />

      <Text style={styles.inputLabel}>給与 (必須・万円/月)</Text>
      <TextInput 
        style={styles.input} 
        value={salary}
        onChangeText={setSalary}
        keyboardType="numeric"
        placeholder="例：25"
      />

      <Text style={styles.inputLabel}>年間休日 (必須・日数)</Text>
      <TextInput 
        style={styles.input} 
        value={annualHolidays}
        onChangeText={setAnnualHolidays}
        keyboardType="numeric"
        placeholder="例：120"
      />

      <Text style={styles.inputLabel}>年間休日のメモ</Text>
      <TextInput 
        style={[styles.input, { minHeight: 80 }]} 
        value={holidayNote}
        onChangeText={setHolidayNote}
        multiline
        placeholder="例：土日祝休み"
      />

      <Text style={styles.inputLabel}>勤務地 (複数選択可)</Text>
      {REGIONS.map(region => (
        <View key={region.name} style={styles.regionContainer}>
          <Text style={styles.regionTitle}>{region.name}</Text>
          <View style={styles.grid}>
            {region.prefectures.map(pref => {
              const isActive = selectedLocations.includes(pref);
              return (
                <TouchableOpacity
                  key={pref}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => {
                    if (isActive) {
                      setSelectedLocations(selectedLocations.filter(p => p !== pref));
                    } else {
                      setSelectedLocations([...selectedLocations, pref]);
                    }
                  }}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{pref}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}

      <Text style={styles.inputLabel}>勤務地メモ</Text>
      <TextInput 
        style={[styles.input, { minHeight: 60 }]} 
        value={locationNote}
        onChangeText={setLocationNote}
        multiline
        placeholder="例：本社は東京、転勤で大阪・名古屋の可能性あり"
      />

      <Text style={styles.inputLabel}>職種</Text>
      <TextInput 
        style={styles.input} 
        value={jobType}
        onChangeText={setJobType}
        placeholder="例：エンジニア"
      />

      <Text style={styles.inputLabel}>業務時間</Text>
      <TextInput 
        style={styles.input} 
        value={workingHours}
        onChangeText={setWorkingHours}
        placeholder="例：9:00〜18:00"
      />

      <View style={styles.switchRow}>
        <Text style={styles.inputLabel}>転勤あり</Text>
        <TouchableOpacity 
          style={[styles.switch, transfer && styles.switchActive]}
          onPress={() => setTransfer(!transfer)}
        >
          <Text style={[styles.switchText, transfer && styles.switchTextActive]}>
            {transfer ? 'あり' : 'なし'}
          </Text>
        </TouchableOpacity>
      </View>

      <EmotionPicker value={emotion} onChange={setEmotion} />

      <Text style={styles.inputLabel}>自由メモ</Text>
      <TextInput 
        style={[styles.input, { minHeight: 120 }]} 
        value={freeMemo}
        onChangeText={setFreeMemo}
        multiline
        placeholder="例：面接の感想、企業の特徴、独自の調査内容など"
      />

      <View style={styles.linkSection}>
        <Text style={styles.sectionHeading}>リンク＆マイページ情報</Text>
        <Text style={styles.inputLabel}>募集要項URL</Text>
        <TextInput 
          style={styles.input} 
          value={recruitUrl}
          onChangeText={setRecruitUrl}
          placeholder="https://..."
          autoCapitalize="none"
          keyboardType="url"
        />

        <Text style={styles.inputLabel}>マイページURL</Text>
        <TextInput 
          style={styles.input} 
          value={mypageUrl}
          onChangeText={setMypageUrl}
          placeholder="https://..."
          autoCapitalize="none"
          keyboardType="url"
        />

        <Text style={styles.inputLabel}>マイページ ID</Text>
        <TextInput 
          style={styles.input} 
          value={mypageId}
          onChangeText={setMypageId}
          placeholder="例：user@example.com"
          autoCapitalize="none"
        />

        <Text style={styles.inputLabel}>マイページ パスワード</Text>
        <TextInput 
          style={styles.input} 
          value={mypagePassword}
          onChangeText={setMypagePassword}
          placeholder="パスワードを入力"
          autoCapitalize="none"
          secureTextEntry={true}
        />
      </View>
    </View>
  );

  const renderUrlForm = () => (
    <View style={styles.formContent}>
      <Text style={styles.inputLabel}>募集要項のURL</Text>
      <TextInput
        style={styles.urlInput}
        value={postUrl}
        onChangeText={setPostUrl}
        placeholder="https://..."
        autoCapitalize="none"
        keyboardType="url"
        editable={!isProcessingUrl}
      />
      <TouchableOpacity 
        style={[styles.extractButton, isProcessingUrl && styles.extractButtonDisabled]} 
        onPress={processUrl}
        disabled={isProcessingUrl}
      >
        {isProcessingUrl ? (
          <>
            <ActivityIndicator size="small" color="#fff" style={{ marginRight: spacing.s }} />
            <Text style={styles.extractButtonText}>解析中...</Text>
          </>
        ) : (
          <Text style={styles.extractButtonText}>URLから自動入力</Text>
        )}
      </TouchableOpacity>
      {!isProcessingUrl && <EmotionPicker value={emotion} onChange={setEmotion} />}
    </View>
  );

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.keyboardView} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'manual' && styles.activeTab]}
            onPress={() => setActiveTab('manual')}
          >
            <Text style={[styles.tabText, activeTab === 'manual' && styles.activeTabText]}>
              手動入力
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'url' && styles.activeTab]}
            onPress={() => setActiveTab('url')}
          >
            <Text style={[styles.tabText, activeTab === 'url' && styles.activeTabText]}>
              URLから追加
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {activeTab === 'manual' ? renderManualForm() : renderUrlForm()}
          
          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.saveButton} 
              onPress={handleSave}
              activeOpacity={0.8}
            >
              <Text style={styles.saveButtonText}>
                {editingId ? '更新する' : '保存する'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    padding: spacing.s,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.s,
    alignItems: 'center',
    borderRadius: borderRadius.m,
  },
  activeTab: {
    backgroundColor: colors.logoBackground,
  },
  tabText: {
    ...typography.h3,
    color: colors.textSecondary,
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  formContent: {
    padding: spacing.l,
    paddingBottom: spacing.m, // Reduced from xxl * 2 since footer is below it
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.m,
  },
  input: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.m,
    padding: spacing.m,
    ...typography.body,
    color: colors.text,
  },
  regionContainer: {
    marginBottom: spacing.m,
    marginTop: spacing.xs,
  },
  regionTitle: {
    ...typography.caption,
    fontWeight: 'bold',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  chip: {
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.round,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 70,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  switch: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.l,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.round,
  },
  switchActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  switchText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  switchTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  footer: {
    padding: spacing.l,
    paddingBottom: spacing.xxl, // Extra padding at the very bottom
    marginTop: 'auto', // Pushes to bottom if content is short
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.m,
    borderRadius: borderRadius.m,
    alignItems: 'center',
  },
  saveButtonText: {
    ...typography.h3,
    color: '#fff',
    fontWeight: 'bold',
  },
  urlInput: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.m,
    padding: spacing.m,
    ...typography.body,
    color: colors.text,
    marginBottom: spacing.m,
  },
  extractButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.m,
    borderRadius: borderRadius.m,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  extractButtonDisabled: {
    backgroundColor: '#999',
  },
  extractButtonText: {
    ...typography.h3,
    color: '#fff',
    fontWeight: 'bold',
  },
  coverImageContainer: {
    width: '100%',
    height: 150,
    backgroundColor: colors.inputBackground,
    borderRadius: borderRadius.m,
    overflow: 'hidden',
    marginBottom: spacing.l,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  coverImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  coverImagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverImageText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  linkSection: {
    marginTop: spacing.xl,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionHeading: {
    ...typography.h3,
    color: colors.primary,
    marginBottom: spacing.s,
    fontWeight: '600',
  },
});
