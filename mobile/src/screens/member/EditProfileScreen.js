import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  Alert, KeyboardAvoidingView, Platform, TouchableOpacity,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getProfile, updateProfile } from '../../api/members.api';

const POSITIONS = ['batter', 'bowler', 'all_rounder', 'wicket_keeper'];
const POSITION_LABELS = {
  batter: '🏏 Batter',
  bowler: '⚽ Bowler',
  all_rounder: '⭐ All Rounder',
  wicket_keeper: '🧤 Wicket Keeper',
};

export default function EditProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [position, setPosition] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getProfile();
        const p = res.data.data;
        setProfile(p);
        setName(p.name || '');
        setEmail(p.email || '');
        setPosition(p.cricket_position || '');
        setJerseyNumber(p.jersey_number?.toString() || '');
        setBio(p.bio || '');
      } catch {
        Alert.alert('Error', 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Name is required');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert('Validation', 'Enter a valid email');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim() || undefined,
        cricket_position: position || undefined,
        jersey_number: jerseyNumber ? parseInt(jerseyNumber) : undefined,
        bio: bio.trim() || undefined,
      });
      Alert.alert('Saved', 'Profile updated successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save profile';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

        {/* Name */}
        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Your full name"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="words"
        />

        {/* Email */}
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="your@email.com"
          placeholderTextColor={colors.textSecondary}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        {/* Cricket Position */}
        <Text style={styles.label}>Cricket Position</Text>
        <View style={styles.chipRow}>
          {POSITIONS.map(pos => (
            <TouchableOpacity
              key={pos}
              style={[styles.chip, position === pos && styles.chipSelected]}
              onPress={() => setPosition(pos)}
            >
              <Text style={[styles.chipText, position === pos && styles.chipTextSelected]}>
                {POSITION_LABELS[pos]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Jersey Number */}
        <Text style={styles.label}>Jersey Number</Text>
        <TextInput
          style={styles.input}
          value={jerseyNumber}
          onChangeText={setJerseyNumber}
          placeholder="e.g. 7"
          placeholderTextColor={colors.textSecondary}
          keyboardType="numeric"
          maxLength={3}
        />

        {/* Bio */}
        <Text style={styles.label}>Bio</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={bio}
          onChangeText={setBio}
          placeholder="Tell the team about yourself..."
          placeholderTextColor={colors.textSecondary}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />

        {/* Read-only info */}
        <View style={styles.readOnlySection}>
          <Text style={styles.readOnlyLabel}>Phone (cannot change)</Text>
          <Text style={styles.readOnlyValue}>{profile?.phone || '—'}</Text>
        </View>
        <View style={styles.readOnlySection}>
          <Text style={styles.readOnlyLabel}>Role</Text>
          <Text style={styles.readOnlyValue}>{profile?.role || '—'}</Text>
        </View>

        <Button title="Save Changes" onPress={handleSave} loading={saving} style={styles.saveBtn} />
        <Button title="Cancel" variant="outline" onPress={() => navigation.goBack()} style={styles.cancelBtn} />

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.base },
  label: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.md, fontWeight: typography.weights.medium },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, fontSize: typography.sizes.md, color: colors.text, backgroundColor: colors.surface },
  inputMultiline: { height: 90, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 20, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: typography.weights.medium },
  chipTextSelected: { color: colors.textLight },
  readOnlySection: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider, marginTop: spacing.md },
  readOnlyLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  readOnlyValue: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium },
  saveBtn: { marginTop: spacing.xl },
  cancelBtn: { marginTop: spacing.sm },
});
