import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Avatar from '../../components/common/Avatar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getTeamById } from '../../api/teams.api';
import { API_URL } from '../../config';

export default function TeamDetailScreen({ route }) {
  const { teamId } = route.params;
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTeamById(teamId).then(res => setTeam(res.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <FlatList
      data={team?.squad || []}
      keyExtractor={p => p.id}
      ListHeaderComponent={() => (
        <View style={[styles.header, { backgroundColor: team?.color || colors.primary }]}>
          <Text style={styles.teamName}>{team?.name}</Text>
          <Text style={styles.owner}>Owner: {team?.owner_name || 'Unassigned'}</Text>
          <View style={styles.budgets}>
            <Text style={styles.budgetText}>Budget: {team?.remaining_budget}/{team?.total_budget} pts</Text>
          </View>
          <Text style={styles.squadTitle}>Squad ({team?.squad?.length || 0} players)</Text>
        </View>
      )}
      renderItem={({ item }) => (
        <View style={styles.playerRow}>
          <Avatar uri={item.photo_url ? `${API_URL}${item.photo_url}` : null} name={item.name} size={44} />
          <View style={styles.playerInfo}>
            <Text style={styles.playerName}>{item.name} {item.is_owner ? '👑' : ''}</Text>
            <Text style={styles.playerMeta}>{item.cricket_position?.replace(/_/g, ' ')} {item.jersey_number ? `• #${item.jersey_number}` : ''}</Text>
          </View>
          {item.bid_price > 0 && <Text style={styles.bidPrice}>₹{item.bid_price}</Text>}
        </View>
      )}
      contentContainerStyle={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: spacing.xl },
  teamName: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.textLight },
  owner: { fontSize: typography.sizes.md, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  budgets: { marginTop: spacing.sm },
  budgetText: { fontSize: typography.sizes.md, color: 'rgba(255,255,255,0.9)' },
  squadTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textLight, marginTop: spacing.lg },
  playerRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: spacing.base, borderBottomWidth: 1, borderBottomColor: colors.divider },
  playerInfo: { flex: 1, marginLeft: spacing.md },
  playerName: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  playerMeta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2, textTransform: 'capitalize' },
  bidPrice: { fontSize: typography.sizes.sm, color: colors.primary, fontWeight: typography.weights.bold },
});
