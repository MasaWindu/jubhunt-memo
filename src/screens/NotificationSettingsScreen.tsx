import React, { useState, useEffect, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  Switch,
  Platform,
  Modal,
  SafeAreaView
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { getSettings, saveSettings } from '../storage/settingsStorage';
import { UserSettings, NotificationRule } from '../types';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { initializeNotifications, rescheduleAllNotifications } from '../services/notificationService';
import { getEvents } from '../storage/eventStorage';
import uuid from 'react-native-uuid';

export default function NotificationSettingsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(true);

  const isOnboarding = route.params?.isOnboarding ?? false;
  
  // State for rule editing modal
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const data = await getSettings();
    setSettings(data);
    const granted = await initializeNotifications();
    setPermissionGranted(granted);
  };

  const handleToggleNotification = (value: boolean) => {
    if (!settings) return;
    setSettings({ ...settings, notificationEnabled: value });
  };

  const handleAddRule = () => {
    if (!settings) return;
    const newRule: NotificationRule = {
      id: uuid.v4() as string,
      daysBefore: 1,
      hour: 9,
      minute: 0,
    };
    setSettings({
      ...settings,
      notificationRules: [...settings.notificationRules, newRule],
    });
    setEditingRuleId(newRule.id);
  };

  const handleDeleteRule = (ruleId: string) => {
    if (!settings) return;
    if (settings.notificationRules.length <= 1) {
      Alert.alert('注意', '最低1つの通知ルールが必要です。通知が不要な場合はメインスイッチをOFFにしてください。');
      return;
    }
    setSettings({
      ...settings,
      notificationRules: settings.notificationRules.filter(r => r.id !== ruleId),
    });
    setEditingRuleId(null);
  };

  const handleUpdateRule = (ruleId: string, field: keyof NotificationRule, value: number) => {
    if (!settings) return;
    setSettings({
      ...settings,
      notificationRules: settings.notificationRules.map(r =>
        r.id === ruleId ? { ...r, [field]: value } : r
      ),
    });
  };

  const handleSave = async () => {
    if (!settings) return;
    
    // If onboarding, mark as complete
    const finalSettings: UserSettings = {
      ...settings,
      isOnboardingComplete: true
    };
    
    await saveSettings(isOnboarding ? finalSettings : settings);
    
    // Fetch events and pass them to reschedule
    const events = await getEvents();
    await rescheduleAllNotifications(events);
    
    if (isOnboarding) {
      navigation.replace('MainTabs');
    } else {
      Alert.alert('保存しました', '通知設定を更新しました。');
      navigation.goBack();
    }
  };

  if (!settings) return <View style={styles.container} />;

  const daysOptions = [
    { label: '当日', value: 0 },
    { label: '1日前', value: 1 },
    { label: '2日前', value: 2 },
    { label: '3日前', value: 3 },
    { label: '5日前', value: 5 },
    { label: '7日前（1週間前）', value: 7 },
    { label: '14日前（2週間前）', value: 14 },
    { label: '30日前（1ヶ月前）', value: 30 },
  ];

  const hourOptions = Array.from({ length: 24 }, (_, i) => ({
    label: `${i.toString().padStart(2, '0')}`,
    value: i,
  }));

  const minuteOptions = [
    { label: '00', value: 0 },
    { label: '15', value: 15 },
    { label: '30', value: 30 },
    { label: '45', value: 45 },
  ];

  const getDaysLabel = (days: number): string => {
    const found = daysOptions.find(o => o.value === days);
    return found ? found.label : `${days}日前`;
  };

  const editingRule = settings.notificationRules.find(r => r.id === editingRuleId);

  return (
    <View style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {!permissionGranted && (
          <View style={styles.warningBanner}>
            <View style={styles.warningIconContainer}>
              <Feather name="alert-triangle" size={20} color="#e74c3c" />
            </View>
            <View style={styles.warningTextContainer}>
              <Text style={styles.warningTitle}>通知が許可されていません</Text>
              <Text style={styles.warningText}>
                端末の設定アプリからこのアプリの通知を許可してください。
              </Text>
            </View>
          </View>
        )}

        <View style={styles.header}>
          <Text style={styles.headerTitle}>通知設定</Text>
          <Text style={styles.headerSubtitle}>重要な選考予定をリマインドします</Text>
        </View>

        <View style={styles.mainToggleCard}>
          <View style={styles.mainToggleInfo}>
            <View style={[styles.iconContainer, { backgroundColor: settings.notificationEnabled ? colors.primary + '15' : colors.border }]}>
              <Feather 
                name={settings.notificationEnabled ? 'bell' : 'bell-off'} 
                size={22} 
                color={settings.notificationEnabled ? colors.primary : colors.textSecondary} 
              />
            </View>
            <View>
              <Text style={styles.mainToggleTitle}>プッシュ通知</Text>
              <Text style={styles.mainToggleSubtitle}>
                {settings.notificationEnabled ? 'オンになっています' : 'オフになっています'}
              </Text>
            </View>
          </View>
          <Switch
            value={settings.notificationEnabled}
            onValueChange={handleToggleNotification}
            trackColor={{ false: colors.border, true: colors.primary + '80' }}
            thumbColor={settings.notificationEnabled ? colors.primary : '#f4f3f4'}
            ios_backgroundColor={colors.border}
          />
        </View>

        {settings.notificationEnabled && (
          <View style={styles.rulesSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>通知ルール</Text>
              <TouchableOpacity onPress={handleAddRule} style={styles.addButton}>
                <Feather name="plus" size={16} color={colors.primary} />
                <Text style={[styles.addButtonText, { color: colors.primary }]}>ルール追加</Text>
              </TouchableOpacity>
            </View>

            {settings.notificationRules.map((rule, index) => (
              <TouchableOpacity 
                key={rule.id} 
                style={styles.compactRuleCard}
                onPress={() => setEditingRuleId(rule.id)}
                activeOpacity={0.7}
              >
                <View style={styles.compactRuleContent}>
                  <View style={[styles.compactRuleIconBadge, { backgroundColor: colors.primary + '15' }]}>
                    <Feather name="clock" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.compactRuleTextContainer}>
                    <Text style={styles.compactRuleTitle}>ル－ル {index + 1}</Text>
                    <Text style={styles.compactRuleDescription}>
                      イベントの {getDaysLabel(rule.daysBefore)} {rule.hour.toString().padStart(2, '0')}:{rule.minute.toString().padStart(2, '0')} に通知
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.textSecondary + '80'} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.primary }]} onPress={handleSave}>
          <Text style={styles.saveButtonText}>
            {isOnboarding ? 'アプリをはじめる' : '設定を保存する'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Detail Editing Modal */}
      <Modal
        visible={!!editingRuleId && !!editingRule}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditingRuleId(null)}
      >
        <View style={styles.modalOverlay}>
          <SafeAreaView style={styles.modalSafeArea}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setEditingRuleId(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Feather name="x" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>ルールの編集</Text>
                <TouchableOpacity onPress={() => editingRule && handleDeleteRule(editingRule.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Text style={styles.deleteText}>削除</Text>
                </TouchableOpacity>
              </View>

              {editingRule && (
                <ScrollView contentContainerStyle={styles.modalScrollBody} showsVerticalScrollIndicator={false}>
                  <View style={styles.pickerSection}>
                    <Text style={styles.pickerLabel}>何日前に通知するか</Text>
                    <View style={styles.pickerWrapper}>
                      <Picker
                        selectedValue={editingRule.daysBefore}
                        onValueChange={(v) => handleUpdateRule(editingRule.id, 'daysBefore', v)}
                        style={styles.picker}
                        itemStyle={styles.pickerItem}
                      >
                        {daysOptions.map(opt => (
                          <Picker.Item key={opt.value} label={opt.label} value={opt.value} color={colors.text} />
                        ))}
                      </Picker>
                    </View>
                  </View>

                  <View style={styles.pickerSection}>
                    <Text style={styles.pickerLabel}>何時に通知するか</Text>
                    <View style={styles.timeRow}>
                      <View style={[styles.pickerWrapper, { flex: 1 }]}>
                        <Picker
                          selectedValue={editingRule.hour}
                          onValueChange={(v) => handleUpdateRule(editingRule.id, 'hour', v)}
                          style={styles.picker}
                          itemStyle={styles.pickerItem}
                        >
                          {hourOptions.map(opt => (
                            <Picker.Item key={opt.value} label={opt.label} value={opt.value} color={colors.text} />
                          ))}
                        </Picker>
                      </View>
                      <Text style={styles.timeSeparator}>:</Text>
                      <View style={[styles.pickerWrapper, { flex: 1 }]}>
                        <Picker
                          selectedValue={editingRule.minute}
                          onValueChange={(v) => handleUpdateRule(editingRule.id, 'minute', v)}
                          style={styles.picker}
                          itemStyle={styles.pickerItem}
                        >
                          {minuteOptions.map(opt => (
                            <Picker.Item key={opt.value} label={opt.label} value={opt.value} color={colors.text} />
                          ))}
                        </Picker>
                      </View>
                    </View>
                  </View>

                  <View style={[styles.ruleSummaryModal, { backgroundColor: colors.primary + '10' }]}>
                    <Feather name="info" size={16} color={colors.primary} />
                    <Text style={[styles.ruleSummaryText, { color: colors.primary }]}>
                      イベントの {getDaysLabel(editingRule.daysBefore)} {editingRule.hour.toString().padStart(2, '0')}:{editingRule.minute.toString().padStart(2, '0')} に通知されます
                    </Text>
                  </View>

                </ScrollView>
              )}
              
              <View style={styles.modalFooter}>
                <TouchableOpacity style={[styles.doneButton, { backgroundColor: colors.primary }]} onPress={() => setEditingRuleId(null)}>
                  <Text style={styles.doneButtonText}>完了</Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </View>
      </Modal>

    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxl * 2,
  },
  warningBanner: {
    flexDirection: 'row',
    backgroundColor: '#fdecea',
    padding: spacing.m,
    marginHorizontal: spacing.l,
    marginTop: spacing.l,
    borderRadius: borderRadius.l,
    borderWidth: 1,
    borderColor: '#fadcd9',
  },
  warningIconContainer: {
    marginRight: spacing.s,
    marginTop: 2,
  },
  warningTextContainer: {
    flex: 1,
  },
  warningTitle: {
    ...typography.body,
    fontWeight: 'bold',
    color: '#e74c3c',
    marginBottom: 2,
  },
  warningText: {
    ...typography.caption,
    color: '#c0392b',
    lineHeight: 18,
  },
  header: {
    paddingHorizontal: spacing.l,
    paddingTop: spacing.xl,
    paddingBottom: spacing.l,
  },
  headerTitle: {
    ...typography.h1,
    color: colors.text,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  mainToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardBackground,
    marginHorizontal: spacing.l,
    padding: spacing.l,
    borderRadius: borderRadius.l,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
      default: {
        borderWidth: 1,
        borderColor: colors.border,
      }
    }),
  },
  mainToggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.m,
  },
  mainToggleTitle: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '600',
  },
  mainToggleSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
  },
  rulesSection: {
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.l,
    marginBottom: spacing.m,
  },
  sectionTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.round,
    gap: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
      },
      android: {
        elevation: 1,
      },
      default: {
        borderWidth: 1,
        borderColor: colors.border,
      }
    }),
  },
  addButtonText: {
    ...typography.caption,
    fontWeight: 'bold',
  },
  compactRuleCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    marginHorizontal: spacing.l,
    marginBottom: spacing.m,
    borderRadius: borderRadius.l,
    padding: spacing.l,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
      default: {
        borderWidth: 1,
        borderColor: colors.border,
      }
    }),
  },
  compactRuleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  compactRuleIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.m,
  },
  compactRuleTextContainer: {
    flex: 1,
  },
  compactRuleTitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  compactRuleDescription: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSafeArea: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    height: '75%', // covers 3/4 of the screen
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
      },
      android: {
        elevation: 10,
      }
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.l,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h2,
    fontWeight: '600',
    color: colors.text,
  },
  deleteText: {
    ...typography.body,
    color: '#e74c3c',
    fontWeight: '500',
  },
  modalScrollBody: {
    padding: spacing.l,
    paddingBottom: spacing.xxl,
  },
  pickerSection: {
    marginBottom: spacing.l,
  },
  pickerLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: spacing.s || 8,
    marginLeft: spacing.xs,
  },
  pickerWrapper: {
    backgroundColor: colors.inputBackground || (colors.background + '80'),
    borderRadius: borderRadius.m,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  picker: {
    width: '100%',
    color: colors.text,
  },
  pickerItem: {
    fontSize: 15,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
  },
  timeSeparator: {
    ...typography.h2,
    color: colors.textSecondary,
    fontWeight: '400',
  },
  ruleSummaryModal: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.m,
    borderRadius: borderRadius.m,
    gap: spacing.s,
    marginTop: spacing.m,
  },
  ruleSummaryText: {
    ...typography.caption,
    flex: 1,
    fontWeight: '500',
    lineHeight: 18,
  },
  modalFooter: {
    padding: spacing.l,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.l,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  doneButton: {
    paddingVertical: 16,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    ...typography.h3,
    color: '#fff',
    fontWeight: 'bold',
  },
  footer: {
    padding: spacing.l,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.l,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      }
    }),
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    ...typography.h3,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});
