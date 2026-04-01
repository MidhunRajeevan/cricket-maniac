import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

const Button = ({ title, onPress, variant = 'primary', loading = false, disabled = false, style }) => {
  const getContainerStyle = () => {
    switch (variant) {
      case 'secondary': return [styles.base, styles.secondary];
      case 'outline': return [styles.base, styles.outline];
      case 'danger': return [styles.base, styles.danger];
      default: return [styles.base, styles.primary];
    }
  };
  const getTextStyle = () => {
    return variant === 'outline' ? [styles.text, styles.outlineText] : styles.text;
  };

  return (
    <TouchableOpacity
      style={[...getContainerStyle(), (disabled || loading) && styles.disabled, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading
        ? <ActivityIndicator color={variant === 'outline' ? colors.primary : colors.textLight} size="small" />
        : <Text style={getTextStyle()}>{title}</Text>
      }
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.secondary },
  outline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary },
  danger: { backgroundColor: colors.error },
  disabled: { opacity: 0.5 },
  text: { color: colors.textLight, fontSize: typography.sizes.base, fontWeight: typography.weights.semibold },
  outlineText: { color: colors.primary },
});

export default Button;
