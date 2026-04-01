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
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getTournamentById, getTournamentSummary } from '../../api/tournaments.api';

const FORMAT_ICON = { knockout: '⚔️', league: '🔄', mixed: '🌀' };
const ROUND_LABELS = { quarter_final: 'QF', semi_final: 'SF', final: 'F', group: 'GS', league: 'L' };

export default function TournamentDetailScreen({ route }) {
  const { tournamentId } = route.params;
  const [tournament, setTournament] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [tRes, sRes] = await Promise.all([
        getTournamentById(tournamentId),
        getTournamentSummary(tournamentId),
      ]);
      setTournament(tRes.data.data?.tournament || tRes.data.data);
      setSummary(sRes.data.data);
    } catch {
      Alert.alert('Error', 'Failed to load tournament details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;
  if (!tournament) return null;

  const t = tournament;
  const teams = summary?.teams || [];
  const fixtures = summary?.fixtures || [];
  const sponsors = summary?.sponsors || [];
  const formatIcon = FORMAT_ICON[t.format] || '🏏';

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.badgeRow}>
          <Badge
            label={t.status?.replace(/_/g, ' ')}
            status={t.status === 'registration_open' ? 'active' : t.status}
          />
          <Text style={styles.formatIcon}>{formatIcon}</Text>
        </View>
        <Text style={styles.name}>{t.name}</Text>
        <Text style={styles.meta}>🗓 {new Date(t.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} – {new Date(t.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
        {t.venue ? <Text style={styles.meta}>📍 {t.venue}</Text> : null}
        {t.description ? <Text style={styles.description}>{t.description}</Text> : null}
      </View>

      {/* Stats */}
      <Card style={styles.section}>
        <View style={styles.statsRow}>
          <StatItem label="Teams" value={`${teams.length}/${t.max_teams}`} />
          <StatItem label="Format" value={t.format} />
          <StatItem label="Entry Fee" value={t.entry_fee > 0 ? `₹${t.entry_fee}` : 'Free'} />
        </View>
        {t.prize_pool > 0 && (
          <Text style={styles.prizePool}>🏆 Prize Pool: ₹{parseFloat(t.prize_pool).toLocaleString('en-IN')}</Text>
        )}
      </Card>

      {/* Registered Teams */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Registered Teams ({teams.length})</Text>
        {teams.length === 0
          ? <EmptyState title="No teams yet" message="Registration is open" />
          : teams.map((team, i) => (
            <View key={team.id || i} style={styles.teamRow}>
              <View style={styles.teamInfo}>
                <Text style={styles.teamName}>{team.team_name}</Text>
                <Text style={styles.teamCaptain}>Captain: {team.captain_name || 'TBD'}</Text>
              </View>
              <Badge
                label={team.payment_status || 'pending'}
                status={team.payment_status || 'pending'}
              />
            </View>
          ))
        }
      </Card>

      {/* Fixtures */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Fixtures ({fixtures.length})</Text>
        {fixtures.length === 0
          ? <EmptyState title="No fixtures yet" message="Fixtures will be generated after registration closes" />
          : fixtures.map((f, i) => (
            <View key={f.id || i} style={styles.fixtureRow}>
              <View style={styles.fixtureRound}>
                <Text style={styles.roundLabel}>{ROUND_LABELS[f.round] || f.round?.toUpperCase() || '#'}{f.match_number || ''}</Text>
              </View>
              <View style={styles.fixtureTeams}>
                <Text style={styles.fixtureTeamName}>{f.team_a_name || 'TBD'}</Text>
                <Text style={styles.fixtureVs}>vs</Text>
                <Text style={styles.fixtureTeamName}>{f.team_b_name || 'TBD'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {f.scheduled_at ? (
                  <Text style={styles.fixtureDate}>{new Date(f.scheduled_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
                ) : null}
                <Badge
                  label={f.status?.replace(/_/g, ' ') || 'scheduled'}
                  status={f.status || 'scheduled'}
                />
              </View>
            </View>
          ))
        }
      </Card>

      {/* Sponsors */}
      {sponsors.length > 0 && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Sponsors</Text>
          {sponsors.map((s, i) => (
            <View key={s.id || i} style={styles.sponsorRow}>
              <View>
                <Text style={styles.sponsorName}>{s.name}</Text>
                {s.tier ? <Text style={styles.sponsorTier}>{s.tier} sponsor</Text> : null}
              </View>
              {s.contribution_amount > 0 && (
                <Text style={styles.sponsorAmount}>₹{parseFloat(s.contribution_amount).toLocaleString('en-IN')}</Text>
              )}
            </View>
          ))}
        </Card>
      )}

      {/* Tournament Info */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Tournament Info</Text>
        <InfoRow label="Format" value={t.format} />
        <InfoRow label="Status" value={t.status?.replace(/_/g, ' ')} />
        {t.organizer ? <InfoRow label="Organizer" value={t.organizer} /> : null}
        {t.contact_phone ? <InfoRow label="Contact" value={t.contact_phone} /> : null}
        {t.rules ? <InfoRow label="Rules" value={t.rules} /> : null}
      </Card>

      <View style={{ height: spacing.xxl }} />
    </ScrollView>
  );
}

function StatItem({ label, value }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.surface, padding: spacing.base, marginBottom: spacing.md },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  formatIcon: { fontSize: 20 },
  name: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.xs },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  description: { fontSize: typography.sizes.md, color: colors.textSecondary, lineHeight: 22, marginTop: spacing.sm },
  section: { marginHorizontal: spacing.base, marginBottom: spacing.md },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.md },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extrabold, color: colors.primary },
  statLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2, textTransform: 'capitalize' },
  prizePool: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.secondary, textAlign: 'center', marginTop: spacing.md },
  teamRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  teamInfo: { flex: 1 },
  teamName: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text },
  teamCaptain: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  fixtureRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider, gap: spacing.sm },
  fixtureRound: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  roundLabel: { fontSize: typography.sizes.xs, color: colors.textLight, fontWeight: typography.weights.bold },
  fixtureTeams: { flex: 1 },
  fixtureTeamName: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium },
  fixtureVs: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  fixtureDate: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginBottom: 2 },
  sponsorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  sponsorName: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.text },
  sponsorTier: { fontSize: typography.sizes.sm, color: colors.textSecondary, textTransform: 'capitalize', marginTop: 2 },
  sponsorAmount: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.primary },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.divider },
  infoLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  infoValue: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium, textTransform: 'capitalize', flexShrink: 1, textAlign: 'right' },
});
