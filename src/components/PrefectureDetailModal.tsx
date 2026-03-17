import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { typography, spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { CompanyMemo } from '../types';

interface PrefectureDetailModalProps {
  visible: boolean;
  onClose: () => void;
  prefectureName: string;
  companies: CompanyMemo[];
  onSelectCompany: (companyId: string) => void;
  isCompanyPicker?: boolean;
  companyOptions?: string[];
  onSelectCompanyName?: (name: string) => void;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;

export default function PrefectureDetailModal({
  visible,
  onClose,
  prefectureName,
  companies,
  onSelectCompany,
  isCompanyPicker = false,
  companyOptions = [],
  onSelectCompanyName,
}: PrefectureDetailModalProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const renderCompanyItem = ({ item }: { item: CompanyMemo }) => (
    <TouchableOpacity
      style={styles.companyItem}
      onPress={() => onSelectCompany(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.companyIconContainer}>
        {item.coverImage ? (
          <Image source={{ uri: item.coverImage }} style={styles.thumbnail} resizeMode="contain" />
        ) : (
          <View style={[styles.thumbnailPlaceholder, { backgroundColor: colors.inputBackground }]}>
            <Feather name="briefcase" size={20} color={colors.textSecondary} />
          </View>
        )}
      </View>
      <View style={styles.companyInfo}>
        <Text style={styles.companyName} numberOfLines={1}>
          {item.companyName}
        </Text>
        <View style={styles.metaInfo}>
          <Text style={styles.metaLabel}>給与:</Text>
          <Text style={styles.metaValueText}>{item.salary}</Text>
          <Text style={styles.metaLabel}>休日:</Text>
          <Text style={styles.metaValueText}>{item.annualHolidays}日</Text>
        </View>
      </View>
      <Feather name="chevron-right" size={20} color={colors.primary} />
    </TouchableOpacity>
  );

  const renderPickerItem = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={styles.companyItem}
      onPress={() => onSelectCompanyName?.(item)}
      activeOpacity={0.7}
    >
      <View style={styles.companyInfo}>
        <Text style={[styles.companyName, { fontSize: 18 }]} numberOfLines={1}>
          {item}
        </Text>
      </View>
      <Feather name="check" size={20} color={colors.primary} style={{ opacity: item === prefectureName ? 1 : 0 }} />
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modalContainer, isCompanyPicker && { maxHeight: SCREEN_HEIGHT * 0.6 }]}>
              <View style={styles.header}>
                <Text style={styles.title}>{isCompanyPicker ? '企業を選択' : `${prefectureName}の企業一覧`}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Feather name="x" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              {isCompanyPicker ? (
                <FlatList
                  data={companyOptions}
                  keyExtractor={(item) => item}
                  renderItem={renderPickerItem}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                />
              ) : companies.length > 0 ? (
                <FlatList
                  data={companies}
                  keyExtractor={(item) => item.id}
                  renderItem={renderCompanyItem}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                />
              ) : (
                <View style={styles.emptyContainer}>
                  <Feather name="info" size={40} color={colors.textSecondary} style={{ marginBottom: spacing.m }} />
                  <Text style={styles.emptyText}>この都道府県に登録されている企業はありません</Text>
                </View>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const createStyles = (colors: any) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.m,
    },
    modalContainer: {
      backgroundColor: colors.cardBackground,
      borderRadius: borderRadius.l,
      width: '100%',
      maxHeight: SCREEN_HEIGHT * 0.7,
      ...shadows.card,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.m,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    title: {
      ...typography.h3,
      color: colors.text,
    },
    closeButton: {
      padding: spacing.xs,
    },
    listContent: {
      padding: spacing.m,
    },
    companyItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.background,
      padding: spacing.m,
      borderRadius: borderRadius.m,
      marginBottom: spacing.m,
      borderWidth: 1,
      borderColor: colors.border,
    },
    companyIconContainer: {
      marginRight: spacing.m,
    },
    thumbnail: {
      width: 48,
      height: 48,
      borderRadius: borderRadius.s,
      backgroundColor: colors.inputBackground,
    },
    thumbnailPlaceholder: {
      width: 48,
      height: 48,
      borderRadius: borderRadius.s,
      justifyContent: 'center',
      alignItems: 'center',
    },
    companyInfo: {
      flex: 1,
    },
    companyName: {
      ...typography.body,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 4,
    },
    metaInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    metaLabel: {
      fontSize: 10,
      color: colors.textSecondary,
      marginRight: 2,
    },
    metaValueText: {
      fontSize: 10,
      color: colors.text,
      fontWeight: '600',
      marginRight: 8,
    },
    emptyContainer: {
      padding: spacing.xl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      ...typography.body,
      color: colors.textSecondary,
      textAlign: 'center',
    },
  });
