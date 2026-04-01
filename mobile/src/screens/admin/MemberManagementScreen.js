import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, TextInput,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getAllMembers } from '../../api/admin.api';

const FILTERS = ['All', 'Active', 'Pending', 'Rejected'];

export default function MemberManagementScreen({ navigation }) {
  const [members, setMembers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const loadData = useCallback(async () => {
    try {
      const res = await getAllMembers({ limit: 100 });
      const list = res.data.data?.members || res.data.data || [];
      setMembers(list);
      applyFilters(list, activeFilter, search);
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load members' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeFilter, search]);

  useEffect(() => { loadData(); }, []);

  const applyFilters = (list, filter, query) => {
    let result = list;
    if (filter !== 'All') {
      result = result.filter(m => m.status?.toLowerCase() === filter.toLowerCase());
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(m =>
        m.name?.toLowerCase().includes(q) || m.phone?.includes(q)
      );
    }
    setFiltered(result);
  };

  useEffect(() => { applyFilters(members, activeFilter, search); }, [activeFilter, search, members]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const roleBadgeColor = (role) => {
    if (role === 'admin') return colors.error;
    if (role === 'owner') return colors.secondary;
    return colors.primary;
  };

  if (loading) return <LoadingSpinner message="Loading members..." />;

  const renderMember = ({ item }) => (
    <TouchableOpacity onPress={() => navigation.navigate('MemberDetailAdmin', { memberId: item.id })}>
      <Card style={styles.card}>
        <View style={styles.row}>
          <Avatar uri={item.photo_url} name={item.name} size={44} />
          <View style={styles.info}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.phone}>{item.phone}</Text>
            {item.cricket_position && (
              <Text style={styles.position}>{item.cricket_position}</Text>
            )}
          </View>
          <View style={styles.badges}>
            <Badge label={item.status} status={item.status} style={styles.badge} />
            {item.role && item.role !== 'member' && (
              <View style={[styles.roleBadge, { backgroundColor: roleBadgeColor(item.role) }]}>
                <Text style={styles.roleBadgeText}>{item.role}</Text>
              </View>
            )}
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchBar}
        placeholder="Search by name or phone..."
        placeholderTextColor={colors.textSecondary}
        value={search}
        onChangeText={setSearch}
      />
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={filtered}
        keyExtractor={m => String(m.id)}
        renderItem={renderMember}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState message="No members found" icon="👥" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchBar: {
    margin: spacing.base,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.sizes.base,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
  filterRow: { flexDirection: 'row', paddingHorizontal: spacing.base, gap: spacing.sm, marginBottom: spacing.sm },
  filterChip: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: typography.weights.medium },
  filterTextActive: { color: colors.textLight },
  list: { paddingHorizontal: spacing.base, flexGrow: 1 },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  info: { flex: 1, marginLeft: spacing.sm },
  name: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  phone: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  position: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  badges: { alignItems: 'flex-end', gap: spacing.xs },
  badge: { marginBottom: 4 },
  roleBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 4 },
  roleBadgeText: { color: colors.textLight, fontSize: typography.sizes.xs, fontWeight: typography.weights.bold },
});
