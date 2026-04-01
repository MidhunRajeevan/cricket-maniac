import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

const EmptyState = ({ icon = '🏏', title, message, children }) => (
  <View style={styles.container}>
    <Text style={styles.icon}>{icon}</Text>
    {title && <Text style={styles.title}>{title}</Text>}
    {message && <Text style={styles.message}>{message}</Text>}
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl },
  icon: { fontSize: 56, marginBottom: spacing.base },
  title: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
  message: { fontSize: typography.sizes.md, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
});

export default EmptyState;
