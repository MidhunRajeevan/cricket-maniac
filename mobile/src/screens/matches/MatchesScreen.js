import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllMatches } from '../../api/matches.api';

const TABS = [{ key: 'scheduled', label: 'Upcoming' }, { key: 'in_progress', label: 'Live' }, { key: 'completed', label: 'Completed' }];

export default function MatchesScreen({ navigation }) {
  const [tab, setTab] = useState('scheduled');
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (status = tab) => {
    try {
      const res = await getAllMatches({ status });
      setMatches(res.data.data?.matches || []);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { setLoading(true); load(tab); }, [tab]);

  if (loading) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {TABS.map(t => (
          <TouchableOpacity key={t.key} style={[styles.tab, tab === t.key && styles.tabActive]} onPress={() => setTab(t.key)}>
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={matches}
        keyExtractor={m => m.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={<EmptyState title="No matches" message={`No ${TABS.find(t=>t.key===tab)?.label.toLowerCase()} matches`} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('MatchDetail', { matchId: item.id })}>
            <View style={styles.cardHeader}>
              <Badge label={item.format} status="info" />
              <Badge label={item.status?.replace('_', ' ')} status={item.status} />
            </View>
            <Text style={styles.matchTeams}>{item.team_a_name || 'TBD'} vs {item.team_b_name || 'TBD'}</Text>
            {item.status === 'completed' && (
              <Text style={styles.score}>{item.team_a_score}/{item.team_a_wickets} vs {item.team_b_score}/{item.team_b_wickets}</Text>
            )}
            <Text style={styles.meta}>📅 {new Date(item.scheduled_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
            {item.venue && <Text style={styles.meta}>📍 {item.venue}</Text>}
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, paddingHorizontal: spacing.base, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: typography.sizes.md, color: colors.textSecondary },
  tabTextActive: { color: colors.primary, fontWeight: typography.weights.semibold },
  list: { padding: spacing.base },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.base, marginBottom: spacing.md, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  matchTeams: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, marginBottom: 4 },
  score: { fontSize: typography.sizes.md, color: colors.primary, fontWeight: typography.weights.semibold, marginBottom: 4 },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
});
