import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllCauses } from '../../api/charity.api';

export default function CharityScreen({ navigation }) {
  const [causes, setCauses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await getAllCauses();
      setCauses(res.data.data?.causes || []);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <FlatList
      data={causes}
      keyExtractor={c => c.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      ListEmptyComponent={<EmptyState icon="❤️" title="No causes" message="No charity campaigns at the moment" />}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('CauseDetail', { causeId: item.id })}>
          <View style={styles.cardTop}>
            <Text style={styles.title}>{item.title}</Text>
            <Badge label={item.status} status={item.status} />
          </View>
          {item.beneficiary_name && <Text style={styles.beneficiary}>For: {item.beneficiary_name}</Text>}
          {item.target_amount && (
            <>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${Math.min(item.progress_percent || 0, 100)}%` }]} />
              </View>
              <View style={styles.amounts}>
                <Text style={styles.collected}>₹{item.collected_amount} raised</Text>
                <Text style={styles.target}>of ₹{item.target_amount}</Text>
              </View>
            </>
          )}
          {item.status === 'active' && (
            <View style={styles.contributeBtn}>
              <Text style={styles.contributeBtnText}>Contribute →</Text>
            </View>
          )}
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
  title: { flex: 1, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, marginRight: spacing.sm },
  beneficiary: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.sm },
  progressBar: { height: 8, backgroundColor: colors.border, borderRadius: 4, overflow: 'hidden', marginVertical: spacing.sm },
  progressFill: { height: '100%', backgroundColor: colors.primaryLight, borderRadius: 4 },
  amounts: { flexDirection: 'row', justifyContent: 'space-between' },
  collected: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.primary },
  target: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  contributeBtn: { marginTop: spacing.sm, alignItems: 'flex-end' },
  contributeBtnText: { color: colors.secondary, fontWeight: typography.weights.semibold, fontSize: typography.sizes.md },
});
