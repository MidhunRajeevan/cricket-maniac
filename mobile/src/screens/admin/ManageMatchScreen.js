import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Modal, Alert,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getAllMatchesAdmin, startMatch } from '../../api/admin.api';

const STATUS_FILTERS = ['All', 'scheduled', 'in_progress', 'completed'];

const STATUS_COLORS = {
  scheduled: colors.info,
  in_progress: colors.warning,
  completed: colors.success,
  cancelled: colors.error,
};

export default function ManageMatchScreen({ navigation }) {
  const [matches, setMatches] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [tossModal, setTossModal] = useState(null); // { match }
  const [tossWinner, setTossWinner] = useState(null);
  const [tossDecision, setTossDecision] = useState('bat');
  const [starting, setStarting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await getAllMatchesAdmin({ limit: 50 });
      const list = res.data.data?.matches || res.data.data || [];
      setMatches(list);
      applyFilter(list, statusFilter);
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load matches' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => { loadData(); }, []);

  const applyFilter = (list, filter) => {
    if (filter === 'All') setFiltered(list);
    else setFiltered(list.filter(m => m.status === filter));
  };

  useEffect(() => { applyFilter(matches, statusFilter); }, [statusFilter, matches]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const openTossModal = (match) => {
    setTossWinner(match.team_a_id);
    setTossDecision('bat');
    setTossModal(match);
  };

  const confirmStart = async () => {
    if (!tossModal) return;
    setStarting(true);
    try {
      await startMatch(tossModal.id, {
        toss_winner_id: tossWinner,
        toss_decision: tossDecision,
      });
      Toast.show({ type: 'success', text1: 'Match started!' });
      setTossModal(null);
      loadData();
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to start match' });
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading matches..." />;

  const renderMatch = ({ item }) => (
    <Card style={styles.card}>
      <View style={styles.matchHeader}>
        <Text style={styles.matchTitle}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] || colors.textSecondary }]}>
          <Text style={styles.statusText}>{item.status?.replace('_', ' ')}</Text>
        </View>
      </View>
      <Text style={styles.teams}>{item.team_a_name} vs {item.team_b_name}</Text>
      <Text style={styles.meta}>
        📅 {new Date(item.scheduled_at).toLocaleDateString()}  📍 {item.venue || 'TBD'}
      </Text>
      <View style={styles.actionRow}>
        {item.status === 'scheduled' && (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={() => openTossModal(item)}>
            <Text style={styles.actionBtnText}>▶ Start Match</Text>
          </TouchableOpacity>
        )}
        {item.status === 'in_progress' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.warning }]}
            onPress={() => navigation.navigate('LiveScoring', { match: item })}
          >
            <Text style={styles.actionBtnText}>📊 Update Score</Text>
          </TouchableOpacity>
        )}
        {item.status === 'completed' && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.textSecondary }]}
            onPress={() => navigation.navigate('MatchDetail', { matchId: item.id })}
          >
            <Text style={styles.actionBtnText}>📋 View Summary</Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      {/* Status Filter */}
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, statusFilter === f && styles.filterChipActive]}
            onPress={() => setStatusFilter(f)}
          >
            <Text style={[styles.filterText, statusFilter === f && styles.filterTextActive]}>
              {f === 'in_progress' ? 'Live' : f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={m => String(m.id)}
        renderItem={renderMatch}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState message="No matches found" icon="🏏" />}
      />

      {/* Toss Modal */}
      <Modal visible={!!tossModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Toss</Text>
            <Text style={styles.modalSub}>{tossModal?.title}</Text>

            <Text style={styles.modalLabel}>Toss Winner</Text>
            <View style={styles.tossRow}>
              {[{ id: tossModal?.team_a_id, name: tossModal?.team_a_name }, { id: tossModal?.team_b_id, name: tossModal?.team_b_name }].map(t => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.tossBtn, tossWinner === t.id && styles.tossBtnActive]}
                  onPress={() => setTossWinner(t.id)}
                >
                  <Text style={[styles.tossBtnText, tossWinner === t.id && styles.tossBtnTextActive]}>{t.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Decision</Text>
            <View style={styles.tossRow}>
              {['bat', 'bowl'].map(d => (
                <TouchableOpacity
                  key={d}
                  style={[styles.tossBtn, tossDecision === d && styles.tossBtnActive]}
                  onPress={() => setTossDecision(d)}
                >
                  <Text style={[styles.tossBtnText, tossDecision === d && styles.tossBtnTextActive]}>
                    {d === 'bat' ? '🏏 Bat' : '⚾ Bowl'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Button title="Cancel" onPress={() => setTossModal(null)} variant="secondary" style={styles.modalBtn} />
              <Button title={starting ? 'Starting...' : 'Start Match'} onPress={confirmStart} disabled={starting} style={styles.modalBtn} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterRow: { flexDirection: 'row', padding: spacing.base, gap: spacing.sm, flexWrap: 'wrap' },
  filterChip: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: typography.weights.medium },
  filterTextActive: { color: colors.textLight },
  list: { paddingHorizontal: spacing.base, flexGrow: 1 },
  card: { marginBottom: spacing.md },
  matchHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  matchTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, flex: 1 },
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 4, marginLeft: spacing.sm },
  statusText: { color: colors.textLight, fontSize: typography.sizes.xs, fontWeight: typography.weights.bold, textTransform: 'uppercase' },
  teams: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: 4 },
  meta: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginBottom: spacing.sm },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  actionBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: 8 },
  actionBtnText: { color: colors.textLight, fontWeight: typography.weights.semibold, fontSize: typography.sizes.sm },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalBox: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.xl },
  modalTitle: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: 4 },
  modalSub: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.lg },
  modalLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: spacing.sm },
  tossRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  tossBtn: { flex: 1, padding: spacing.md, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.surface },
  tossBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tossBtnText: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium },
  tossBtnTextActive: { color: colors.textLight, fontWeight: typography.weights.bold },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  modalBtn: { flex: 1 },
});
