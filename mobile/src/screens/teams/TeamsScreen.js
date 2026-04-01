import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllTeams } from '../../api/teams.api';

export default function TeamsScreen({ navigation }) {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getAllTeams();
      setTeams(res.data.data || []);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      <FlatList
        data={teams}
        keyExtractor={t => t.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={<EmptyState title="No teams yet" message="Teams will appear here after the auction" />}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.card, { borderLeftColor: item.color || colors.primary }]} onPress={() => navigation.navigate('TeamDetail', { teamId: item.id })}>
            <View style={[styles.colorBadge, { backgroundColor: item.color || colors.primary }]} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.owner}>Captain: {item.owner_name || 'Unassigned'}</Text>
              <View style={styles.row}>
                <Text style={styles.meta}>👥 {item.member_count || 0} players</Text>
                <Text style={styles.meta}>💰 {item.remaining_budget} pts left</Text>
              </View>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.base },
  card: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 12, marginBottom: spacing.md, borderLeftWidth: 5, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  colorBadge: { width: 5 },
  info: { flex: 1, padding: spacing.base },
  name: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text },
  owner: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  row: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  arrow: { fontSize: 24, color: colors.border, alignSelf: 'center', paddingRight: spacing.md },
});
