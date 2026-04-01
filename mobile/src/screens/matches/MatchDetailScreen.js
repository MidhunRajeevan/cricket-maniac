import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Alert, RefreshControl,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getMatchById, markAvailability } from '../../api/matches.api';

const POSITION_ICONS = {
  batter: '🏏',
  bowler: '⚽',
  all_rounder: '⭐',
  wicket_keeper: '🧤',
};

export default function MatchDetailScreen({ route }) {
  const { matchId } = route.params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [availLoading, setAvailLoading] = useState(false);

  const load = async () => {
    try {
      const res = await getMatchById(matchId);
      setData(res.data.data);
    } catch {
      Alert.alert('Error', 'Failed to load match details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAvailability = async (isAvailable) => {
    setAvailLoading(true);
    try {
      await markAvailability(matchId, isAvailable, null);
      Alert.alert('Updated', isAvailable ? 'Marked as available' : 'Marked as unavailable');
    } catch {
      Alert.alert('Error', 'Failed to update availability');
    } finally {
      setAvailLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const m = data.match || data;
  const squads = data.squads || {};
  const isScheduled = m.status === 'scheduled';
  const isLiveOrDone = m.status === 'in_progress' || m.status === 'completed';

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      {/* Match Header */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge label={m.format} status="info" />
          <Badge label={m.status?.replace('_', ' ')} status={m.status} />
        </View>
        <Text style={styles.teams}>{m.team_a_name || 'Team A'}  vs  {m.team_b_name || 'Team B'}</Text>
        <Text style={styles.meta}>📅 {new Date(m.scheduled_at).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        {m.venue ? <Text style={styles.meta}>📍 {m.venue}</Text> : null}
      </View>

      {/* Scoreboard */}
      {isLiveOrDone && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Scoreboard</Text>
          <View style={styles.scoreRow}>
            <View style={styles.scoreTeam}>
              <Text style={styles.teamLabel}>{m.team_a_name || 'Team A'}</Text>
              <Text style={styles.score}>{m.team_a_score ?? '-'}/{m.team_a_wickets ?? '-'}</Text>
              {m.team_a_overs != null && <Text style={styles.overs}>({m.team_a_overs} ov)</Text>}
            </View>
            <Text style={styles.vs}>VS</Text>
            <View style={styles.scoreTeam}>
              <Text style={styles.teamLabel}>{m.team_b_name || 'Team B'}</Text>
              <Text style={styles.score}>{m.team_b_score ?? '-'}/{m.team_b_wickets ?? '-'}</Text>
              {m.team_b_overs != null && <Text style={styles.overs}>({m.team_b_overs} ov)</Text>}
            </View>
          </View>
          {m.status === 'completed' && m.result ? (
            <Text style={styles.result}>{m.result}</Text>
          ) : null}
          {m.toss_winner ? (
            <Text style={styles.toss}>Toss: {m.toss_winner} chose to {m.toss_decision}</Text>
          ) : null}
        </Card>
      )}

      {/* Availability — scheduled only */}
      {isScheduled && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Your Availability</Text>
          <Text style={styles.sub}>Let the team captain know if you can play</Text>
          <View style={styles.availRow}>
            <Button title="Available" onPress={() => handleAvailability(true)} loading={availLoading} style={styles.availBtn} />
            <Button title="Not Available" variant="outline" onPress={() => handleAvailability(false)} loading={availLoading} style={styles.availBtn} />
          </View>
        </Card>
      )}

      {/* Match Info */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Match Info</Text>
        <InfoRow label="Type" value={m.match_type?.replace(/_/g, ' ')} />
        <InfoRow label="Format" value={m.format} />
        {m.overs ? <InfoRow label="Overs" value={`${m.overs} overs`} /> : null}
        {m.umpire ? <InfoRow label="Umpire" value={m.umpire} /> : null}
        {m.notes ? <InfoRow label="Notes" value={m.notes} /> : null}
      </Card>

      {/* Squads */}
      {squads.team_a?.length > 0 && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{m.team_a_name || 'Team A'} Squad</Text>
          {squads.team_a.map((p, i) => <SquadRow key={p.member_id || i} player={p} />)}
        </Card>
      )}

      {squads.team_b?.length > 0 && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>{m.team_b_name || 'Team B'} Squad</Text>
          {squads.team_b.map((p, i) => <SquadRow key={p.member_id || i} player={p} />)}
        </Card>
      )}

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
  );
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function SquadRow({ player }) {
  const icon = POSITION_ICONS[player.cricket_position] || '🏏';
  return (
    <View style={styles.playerRow}>
      <Text style={styles.playerIcon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.playerName}>{player.name}</Text>
        <Text style={styles.playerPos}>{player.cricket_position?.replace(/_/g, ' ')}</Text>
      </View>
      {player.is_captain && (
        <View style={styles.captainBadge}><Text style={styles.captainText}>C</Text></View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.surface, padding: spacing.base, marginBottom: spacing.md },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  teams: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.xs },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  section: { marginHorizontal: spacing.base, marginBottom: spacing.md },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.md },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  scoreTeam: { flex: 1, alignItems: 'center' },
  teamLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: typography.weights.medium, marginBottom: 4 },
  score: { fontSize: typography.sizes.xxxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  overs: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  vs: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textSecondary, marginHorizontal: spacing.md },
  result: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.success, textAlign: 'center', marginTop: spacing.md },
  toss: { fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
  sub: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.md },
  availRow: { flexDirection: 'row', gap: spacing.md },
  availBtn: { flex: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.divider },
  infoLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  infoValue: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium, textTransform: 'capitalize', flexShrink: 1, textAlign: 'right' },
  playerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  playerIcon: { fontSize: 20, marginRight: spacing.sm },
  playerName: { fontSize: typography.sizes.md, fontWeight: typography.weights.medium, color: colors.text },
  playerPos: { fontSize: typography.sizes.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  captainBadge: { backgroundColor: colors.secondary, borderRadius: 10, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  captainText: { color: colors.textLight, fontWeight: typography.weights.bold, fontSize: typography.sizes.xs },
});
