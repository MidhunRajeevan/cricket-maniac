import React, { useState } from 'react';
import {
  View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Button from '../../components/common/Button';
import { registerGuestPlayer } from '../../api/bidding.api';

const POSITIONS = [
  'batter', 'bowler', 'all_rounder', 'batting_all_rounder',
  'bowling_all_rounder', 'wicket_keeper',
];

const BATTING_STYLES = ['right_hand', 'left_hand'];
const BOWLING_STYLES = ['right_arm_fast', 'right_arm_medium', 'right_arm_spin', 'left_arm_fast', 'left_arm_medium', 'left_arm_spin'];

export default function GuestPlayerRegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    cricket_position: '',
    batting_style: '',
    bowling_style: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field, val) => setForm(f => ({ ...f, [field]: val }));

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      Toast.show({ type: 'error', text1: 'Full name is required' });
      return;
    }
    if (!form.phone.trim() || form.phone.length < 10) {
      Toast.show({ type: 'error', text1: 'Valid phone number is required' });
      return;
    }
    if (!form.cricket_position) {
      Toast.show({ type: 'error', text1: 'Cricket position is required' });
      return;
    }

    setSubmitting(true);
    try {
      await registerGuestPlayer({
        name: form.name.trim(),
        phone: form.phone.trim(),
        cricket_position: form.cricket_position,
        batting_style: form.batting_style || undefined,
        bowling_style: form.bowling_style || undefined,
      });
      Toast.show({ type: 'success', text1: 'Registration submitted!', text2: 'Admin will approve your profile.' });
      navigation.goBack();
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Registration failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Register as Guest Player</Text>
      <Text style={styles.subtitle}>Submit your profile for admin approval to join the auction pool.</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Full Name <Text style={styles.req}>*</Text></Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Rohit Sharma"
          value={form.name}
          onChangeText={v => update('name', v)}
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Phone Number <Text style={styles.req}>*</Text></Text>
        <TextInput
          style={styles.input}
          placeholder="10-digit mobile number"
          value={form.phone}
          onChangeText={v => update('phone', v)}
          keyboardType="phone-pad"
          maxLength={15}
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Cricket Position <Text style={styles.req}>*</Text></Text>
        <View style={styles.picker}>
          {POSITIONS.map(pos => (
            <TouchableOpacity
              key={pos}
              style={[styles.pill, form.cricket_position === pos && styles.pillActive]}
              onPress={() => update('cricket_position', pos)}
            >
              <Text style={[styles.pillText, form.cricket_position === pos && styles.pillTextActive]}>
                {pos.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Batting Style <Text style={styles.optional}>(optional)</Text></Text>
        <View style={styles.picker}>
          {BATTING_STYLES.map(s => (
            <TouchableOpacity
              key={s}
              style={[styles.pill, form.batting_style === s && styles.pillActive]}
              onPress={() => update('batting_style', form.batting_style === s ? '' : s)}
            >
              <Text style={[styles.pillText, form.batting_style === s && styles.pillTextActive]}>
                {s.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Bowling Style <Text style={styles.optional}>(optional)</Text></Text>
        <View style={styles.picker}>
          {BOWLING_STYLES.map(s => (
            <TouchableOpacity
              key={s}
              style={[styles.pill, form.bowling_style === s && styles.pillActive]}
              onPress={() => update('bowling_style', form.bowling_style === s ? '' : s)}
            >
              <Text style={[styles.pillText, form.bowling_style === s && styles.pillTextActive]}>
                {s.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Button
        title={submitting ? 'Submitting...' : 'Submit Registration'}
        onPress={handleSubmit}
        disabled={submitting}
        style={styles.submitBtn}
      />

      <Text style={styles.note}>
        Your registration will be reviewed by the admin. You'll be notified once approved.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.base, paddingBottom: spacing.xxl },
  title: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.lg },
  field: { marginBottom: spacing.md },
  label: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.xs },
  req: { color: colors.error || '#ef4444' },
  optional: { fontWeight: typography.weights.normal, color: colors.textSecondary },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.sm,
    fontSize: typography.sizes.base, color: colors.text,
    backgroundColor: colors.surface,
  },
  picker: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.sm, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, marginRight: spacing.xs, marginBottom: spacing.xs,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: typography.sizes.xs, color: colors.text, textTransform: 'capitalize' },
  pillTextActive: { color: colors.textLight, fontWeight: typography.weights.semibold },
  submitBtn: { marginTop: spacing.md },
  note: { marginTop: spacing.md, fontSize: typography.sizes.xs, color: colors.textSecondary, textAlign: 'center' },
});
