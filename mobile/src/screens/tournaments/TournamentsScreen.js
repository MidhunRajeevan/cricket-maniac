import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllTournaments } from '../../api/tournaments.api';

export default function TournamentsScreen({ navigation }) {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getAllTournaments();
      setTournaments(res.data.data?.tournaments || []);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <FlatList
      data={tournaments}
      keyExtractor={t => t.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      ListEmptyComponent={<EmptyState icon="🏆" title="No tournaments" message="Tournaments will appear here" />}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('TournamentDetail', { tournamentId: item.id })}>
          <View style={styles.cardTop}>
            <Text style={styles.name}>{item.name}</Text>
            <Badge label={item.status?.replace(/_/g, ' ')} status={item.status === 'registration_open' ? 'active' : item.status} />
          </View>
          <Text style={styles.meta}>🗓 {new Date(item.start_date).toLocaleDateString()} – {new Date(item.end_date).toLocaleDateString()}</Text>
          {item.venue && <Text style={styles.meta}>📍 {item.venue}</Text>}
          <View style={styles.footer}>
            <Text style={styles.teams}>👥 {item.team_count || 0}/{item.max_teams} teams</Text>
            <Text style={styles.format}>🏏 {item.format}</Text>
            {item.entry_fee > 0 && <Text style={styles.fee}>₹{item.entry_fee} entry</Text>}
          </View>
        </TouchableOpacity>
      )}
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.base, backgroundColor: colors.background },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.base, marginBottom: spacing.md, elevation: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  name: { flex: 1, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, marginRight: spacing.sm },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  footer: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  teams: { fontSize: typography.sizes.sm, color: colors.primaryLight },
  format: { fontSize: typography.sizes.sm, color: colors.textSecondary, textTransform: 'capitalize' },
  fee: { fontSize: typography.sizes.sm, color: colors.secondary, fontWeight: typography.weights.semibold },
});
