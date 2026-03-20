import React, { useState, useEffect, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  TextInput, 
  ScrollView, 
  Platform,
  KeyboardAvoidingView
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { JobEvent, JobEventType, CompanyMemo } from '../types';
import { getMemos } from '../storage/memoStorage';
import { Picker } from '@react-native-picker/picker';
import uuid from 'react-native-uuid';

interface AddEventModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (event: JobEvent) => void;
  companyId?: string; // Optional: if provided, fixed to this company
  companyName?: string;
  initialEvent?: JobEvent | null;
  defaultDate?: string; // NEW: Default date for new events
}

const EVENT_TYPES: { label: string; value: JobEventType; icon: string }[] = [
  { label: 'ES締め切り', value: 'es_deadline', icon: 'file-text' },
  { label: '応募締め切り', value: 'apply_deadline', icon: 'clipboard' },
  { label: 'インターン応募', value: 'intern_deadline', icon: 'briefcase' },
  { label: '説明会', value: 'info_session', icon: 'users' },
  { label: '適性検査/WebTest', value: 'test', icon: 'edit-3' },
  { label: '面接', value: 'interview', icon: 'message-circle' },
  { label: '最終面接', value: 'final_interview', icon: 'award' },
  { label: '内定', value: 'offer', icon: 'check-circle' },
  { label: 'その他', value: 'other', icon: 'more-horizontal' },
];

const OTHER_COMPANY_ID = 'other_company';

export default function AddEventModal({ 
  visible, 
  onClose, 
  onSave, 
  companyId, 
  companyName,
  initialEvent,
  defaultDate
}: AddEventModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [type, setType] = useState<JobEventType>(initialEvent?.type || 'es_deadline');
  const [title, setTitle] = useState(initialEvent?.title || '');
  const [date, setDate] = useState(initialEvent?.date || defaultDate || new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState(initialEvent?.note || '');
  const [selectedCompanyId, setSelectedCompanyId] = useState(companyId || '');
  const [customCompanyName, setCustomCompanyName] = useState('');
  const [companies, setCompanies] = useState<CompanyMemo[]>([]);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible) {
      loadCompanies();
      if (initialEvent) {
        setType(initialEvent.type);
        setTitle(initialEvent.title);
        setDate(initialEvent.date);
        setNote(initialEvent.note || '');
        setSelectedCompanyId(initialEvent.companyId);
        setCustomCompanyName(initialEvent.companyId === OTHER_COMPANY_ID ? initialEvent.companyName : '');
      } else {
        setType('es_deadline');
        setTitle('');
        setDate(defaultDate || new Date().toISOString().split('T')[0]);
        setNote('');
        setSelectedCompanyId(companyId || '');
        setCustomCompanyName('');
      }
    }
  }, [initialEvent, visible, companyId, defaultDate]);

  const loadCompanies = async () => {
    const data = await getMemos();
    setCompanies(data);
    
    // Set default selection if not already set by props
    if (!selectedCompanyId) {
      if (data.length > 0) {
        setSelectedCompanyId(data[0].id);
      } else {
        setSelectedCompanyId(OTHER_COMPANY_ID);
      }
    }
  };

  const handleSave = () => {
    if (!selectedCompanyId) {
      alert('企業を選択してください');
      return;
    }

    if (selectedCompanyId === OTHER_COMPANY_ID && !customCompanyName.trim()) {
      alert('企業名を入力してください');
      return;
    }

    if (type === 'other' && !title.trim()) {
      alert('タイトルを入力してください');
      return;
    }

    const eventTitle = type === 'other' 
      ? title 
      : EVENT_TYPES.find(t => t.value === type)?.label || '';

    const company = companies.find((c: CompanyMemo) => c.id === selectedCompanyId);

    const newEvent: JobEvent = {
      id: initialEvent?.id || (uuid.v4() as string),
      companyId: selectedCompanyId,
      companyName: selectedCompanyId === OTHER_COMPANY_ID 
        ? customCompanyName 
        : company?.companyName || companyName || '不明な企業',
      type,
      title: eventTitle,
      date,
      note,
      notificationEnabled: initialEvent?.notificationEnabled ?? true,
    };

    onSave(newEvent);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.centeredView}
      >
        <View style={styles.modalView}>
          <View style={styles.header}>
            <Text style={styles.modalTitle}>{initialEvent ? '予定を編集' : '予定を追加'}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Company Picker (Only if not fixed by companyId prop) */}
            {!companyId && !initialEvent && (
              <>
                <Text style={styles.label}>対象企業</Text>
                <View style={styles.pickerWrapper}>
                  <Picker
                    selectedValue={selectedCompanyId}
                    onValueChange={(itemValue) => setSelectedCompanyId(itemValue)}
                    style={styles.picker}
                    itemStyle={styles.pickerItem}
                  >
                    {companies.map((c: CompanyMemo) => (
                      <Picker.Item key={c.id} label={c.companyName} value={c.id} color={colors.text} />
                    ))}
                    <Picker.Item label="その他（手入力）" value={OTHER_COMPANY_ID} color={colors.primary} />
                  </Picker>
                </View>

                {selectedCompanyId === OTHER_COMPANY_ID && (
                  <View style={{ marginTop: spacing.s }}>
                    <TextInput
                      style={styles.input}
                      placeholder="企業名を入力"
                      placeholderTextColor={colors.textSecondary}
                      value={customCompanyName}
                      onChangeText={setCustomCompanyName}
                    />
                  </View>
                )}
              </>
            )}

            <Text style={styles.label}>予定の種類</Text>
            <View style={styles.typeGrid}>
              {EVENT_TYPES.map((item) => (
                <TouchableOpacity
                  key={item.value}
                  style={[
                    styles.typeItem,
                    type === item.value && styles.typeItemActive
                  ]}
                  onPress={() => setType(item.value)}
                >
                  <Feather 
                    name={item.icon as any} 
                    size={20} 
                    color={type === item.value ? '#fff' : colors.primary} 
                  />
                  <Text style={[
                    styles.typeLabel,
                    type === item.value && styles.typeLabelActive
                  ]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {type === 'other' && (
              <>
                <Text style={styles.label}>タイトル</Text>
                <TextInput
                  style={styles.input}
                  placeholder="予定のタイトルを入力"
                  placeholderTextColor={colors.textSecondary}
                  value={title}
                  onChangeText={setTitle}
                />
              </>
            )}

            <Text style={styles.label}>日付</Text>
            <TouchableOpacity 
              style={styles.dateSelector}
              onPress={() => setShowCalendar(!showCalendar)}
            >
              <Feather name="calendar" size={20} color={colors.primary} />
              <Text style={styles.dateText}>{date.replace(/-/g, '/')}</Text>
            </TouchableOpacity>

            {showCalendar && (
              <View style={styles.calendarInline}>
                <Calendar
                  onDayPress={(day) => {
                    setDate(day.dateString);
                    setShowCalendar(false);
                  }}
                  markedDates={{
                    [date]: { selected: true, selectedColor: colors.primary }
                  }}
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
                    textDayFontSize: 14,
                    textMonthFontSize: 14,
                    textDayHeaderFontSize: 12
                  }}
                />
              </View>
            )}

            <Text style={styles.label}>メモ (任意)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="場所や持ち物など"
              placeholderTextColor={colors.textSecondary}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
            />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity 
              style={[styles.button, styles.cancelButton]} 
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>キャンセル</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, styles.saveButton]} 
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>保存する</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalView: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.l,
    width: '100%',
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.l,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.text,
  },
  closeButton: {
    padding: spacing.xs,
  },
  content: {
    marginBottom: spacing.l,
  },
  label: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.s,
    marginTop: spacing.m,
  },
  pickerWrapper: {
    backgroundColor: colors.inputBackground,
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
    fontSize: 16,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  typeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderRadius: borderRadius.round,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: 'transparent',
    gap: 6,
  },
  typeItemActive: {
    backgroundColor: colors.primary,
  },
  typeLabel: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: 'bold',
  },
  typeLabelActive: {
    color: '#fff',
  },
  input: {
    backgroundColor: colors.inputBackground,
    color: colors.text,
    padding: spacing.m,
    borderRadius: borderRadius.m,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 16,
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    padding: spacing.m,
    borderRadius: borderRadius.m,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.s,
  },
  dateText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  calendarInline: {
    marginTop: spacing.s,
    borderRadius: borderRadius.m,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.m,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    flex: 1,
    paddingVertical: spacing.m,
    borderRadius: borderRadius.m,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontWeight: 'bold',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});
