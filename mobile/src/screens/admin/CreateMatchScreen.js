import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { createMatch } from '../../api/admin.api';
import { getAllTeams } from '../../api/teams.api';

const MATCH_TYPES = ['internal', 'internal_flexible', 'tournament'];
const FORMATS = ['T5', 'T10', 'T20'];

function Picker({ label, options, value, onChange }) {
  return (
    <View style={styles.pickerGroup}>
      <Text style={styles.pickerLabel}>{label}</Text>
      <View style={styles.pickerRow}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt}
            style={[styles.pickerOption, value === opt && styles.pickerOptionActive]}
            onPress={() => onChange(opt)}
          >
            <Text style={[styles.pickerOptionText, value === opt && styles.pickerOptionTextActive]}>
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function CreateMatchScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [matchType, setMatchType] = useState('internal');
  const [format, setFormat] = useState('T20');
  const [venue, setVenue] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [teamAId, setTeamAId] = useState(null);
  const [teamBId, setTeamBId] = useState(null);
  const [teams, setTeams] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getAllTeams().then(res => {
      setTeams(res.data.data || []);
    }).catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!title.trim()) return Toast.show({ type: 'error', text1: 'Match title is required' });
    if (!venue.trim()) return Toast.show({ type: 'error', text1: 'Venue is required' });
    if (!scheduledAt.trim()) return Toast.show({ type: 'error', text1: 'Date & time is required' });
    if (!teamAId || !teamBId) return Toast.show({ type: 'error', text1: 'Select both teams' });
    if (teamAId === teamBId) return Toast.show({ type: 'error', text1: 'Teams must be different' });

    setSubmitting(true);
    try {
      await createMatch({
        title: title.trim(),
        match_type: matchType,
        format,
        venue: venue.trim(),
        scheduled_at: new Date(scheduledAt).toISOString(),
        team_a_id: teamAId,
        team_b_id: teamBId,
      });
      Toast.show({ type: 'success', text1: 'Match created successfully' });
      navigation.goBack();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create match';
      Toast.show({ type: 'error', text1: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const TeamPicker = ({ label, value, onChange }) => (
    <View style={styles.pickerGroup}>
      <Text style={styles.pickerLabel}>{label}</Text>
      <View style={styles.pickerRow}>
        {teams.map(t => (
          <TouchableOpacity
            key={t.id}
            style={[styles.pickerOption, value === t.id && styles.pickerOptionActive]}
            onPress={() => onChange(t.id)}
          >
            <Text style={[styles.pickerOptionText, value === t.id && styles.pickerOptionTextActive]}>
              {t.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card>
        <Input
          label="Match Title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Alpha vs Beta - Week 5"
        />
        <Picker
          label="Match Type"
          options={MATCH_TYPES}
          value={matchType}
          onChange={setMatchType}
        />
        <Picker
          label="Format"
          options={FORMATS}
          value={format}
          onChange={setFormat}
        />
        <Input
          label="Venue"
          value={venue}
          onChangeText={setVenue}
          placeholder="e.g. DY Patil Stadium"
        />
        <Input
          label="Date & Time (YYYY-MM-DD HH:MM)"
          value={scheduledAt}
          onChangeText={setScheduledAt}
          placeholder="2024-12-25 10:00"
          keyboardType="default"
        />
        <TeamPicker label="Team A" value={teamAId} onChange={setTeamAId} />
        <TeamPicker label="Team B" value={teamBId} onChange={setTeamBId} />
      </Card>

      <Button
        title={submitting ? 'Creating...' : 'Create Match'}
        onPress={handleSubmit}
        disabled={submitting}
        style={styles.submitBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.base, paddingBottom: spacing.xxxl },
  pickerGroup: { marginBottom: spacing.md },
  pickerLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.sm },
  pickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pickerOption: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  pickerOptionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickerOptionText: { fontSize: typography.sizes.sm, color: colors.text },
  pickerOptionTextActive: { color: colors.textLight, fontWeight: typography.weights.semibold },
  submitBtn: { marginTop: spacing.md },
});
