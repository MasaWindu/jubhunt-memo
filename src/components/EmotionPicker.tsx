import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { Emotion } from '../types';
import { typography, spacing, borderRadius } from '../theme';
import { useTheme } from '../theme/ThemeContext';

interface Props {
  value: Emotion;
  onChange: (emotion: Emotion) => void;
}

// Helper to determine the emotion bracket
const getEmotionInfo = (val: number) => {
  if (val < 33) return { label: '普通', icon: '😐' };
  if (val < 66) return { label: '迷っている', icon: '🤔' };
  return { label: '興味あり', icon: '😊' };
};

export default function EmotionPicker({ value, onChange }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // value is now a number between 0 and 100
  const currentEmotionInfo = getEmotionInfo(value);

  // Local state to manage smooth sliding UI before propagating the value
  const [sliderValue, setSliderValue] = React.useState(value);

  const handleValueChange = (val: number) => {
    setSliderValue(val);
  };

  const handleSlidingComplete = (val: number) => {
    onChange(val);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>志望度（感情ログ）</Text>
      
      <View style={styles.selectedDisplay}>
        <Text style={styles.selectedIcon}>{currentEmotionInfo.icon}</Text>
        <Text style={styles.selectedLabel}>{currentEmotionInfo.label}</Text>
      </View>

      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={100}
        step={1}
        value={sliderValue}
        onValueChange={handleValueChange}
        onSlidingComplete={handleSlidingComplete}
        minimumTrackTintColor={colors.primary}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.primary}
      />
      
      <View style={styles.labelsContainer}>
        <Text style={styles.tickLabel}>😐</Text>
        <Text style={styles.tickLabel}>🤔</Text>
        <Text style={styles.tickLabel}>😊</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    marginVertical: spacing.m,
  },
  label: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.m,
  },
  selectedDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.l,
    padding: spacing.m,
    backgroundColor: '#fff',
    borderRadius: borderRadius.m,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedIcon: {
    fontSize: 32,
    marginRight: spacing.s,
  },
  selectedLabel: {
    ...typography.h2,
    color: colors.text,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  labelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.s,
    marginTop: -spacing.s,
  },
  tickLabel: {
    fontSize: 20,
  },
});
