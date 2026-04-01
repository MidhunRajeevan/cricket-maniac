import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

const statusColors = {
  active: { bg: '#E8F5E9', text: colors.active },
  pending: { bg: '#FFF3E0', text: colors.pending },
  rejected: { bg: '#FFEBEE', text: colors.rejected },
  suspended: { bg: '#F5F5F5', text: colors.suspended },
  paid: { bg: '#E8F5E9', text: colors.success },
  overdue: { bg: '#FFEBEE', text: colors.error },
  going: { bg: '#E8F5E9', text: colors.success },
  not_going: { bg: '#FFEBEE', text: colors.error },
  maybe: { bg: '#FFF3E0', text: colors.warning },
  scheduled: { bg: '#E3F2FD', text: colors.info },
  in_progress: { bg: '#FFF8E1', text: colors.secondary },
  completed: { bg: '#F3E5F5', text: '#7B1FA2' },
  info: { bg: '#E3F2FD', text: colors.info },
};

const Badge = ({ label, status, style }) => {
  const scheme = statusColors[status] || { bg: colors.border, text: colors.textSecondary };
  return (
    <View style={[styles.badge, { backgroundColor: scheme.bg }, style]}>
      <Text style={[styles.text, { color: scheme.text }]}>{label || status}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: 20 },
  text: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, textTransform: 'capitalize' },
});

export default Badge;
