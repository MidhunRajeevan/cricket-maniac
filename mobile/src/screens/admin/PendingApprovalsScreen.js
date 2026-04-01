import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getPendingMembers, approveMember, rejectMember } from '../../api/admin.api';

export default function PendingApprovalsScreen() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState({});

  const loadData = useCallback(async () => {
    try {
      const res = await getPendingMembers();
      const list = res.data.data?.members || res.data.data || [];
      setMembers(list);
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load pending approvals' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, []);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const handleApprove = async (id) => {
    setBusy(prev => ({ ...prev, [id]: 'approving' }));
    try {
      await approveMember(id);
      Toast.show({ type: 'success', text1: 'Member approved successfully' });
      setMembers(prev => prev.filter(m => m.id !== id));
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to approve member' });
    } finally {
      setBusy(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleReject = (member) => {
    Alert.alert(
      'Reject Member',
      `Are you sure you want to reject ${member.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject', style: 'destructive', onPress: async () => {
            setBusy(prev => ({ ...prev, [member.id]: 'rejecting' }));
            try {
              await rejectMember(member.id);
              Toast.show({ type: 'success', text1: 'Member rejected' });
              setMembers(prev => prev.filter(m => m.id !== member.id));
            } catch {
              Toast.show({ type: 'error', text1: 'Failed to reject member' });
            } finally {
              setBusy(prev => ({ ...prev, [member.id]: null }));
            }
          },
        },
      ]
    );
  };

  if (loading) return <LoadingSpinner message="Loading pending approvals..." />;

  const renderMember = ({ item }) => (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <Avatar uri={item.photo_url} name={item.name} size={56} />
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.meta}>{item.phone}</Text>
          <Text style={styles.meta}>{item.cricket_position || 'Position not set'}</Text>
        </View>
      </View>
      {item.address && <Text style={styles.address}>📍 {item.address}</Text>}
      {item.created_at && (
        <Text style={styles.regDate}>
          Registered: {new Date(item.created_at).toLocaleDateString()}
        </Text>
      )}
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.btn, styles.approveBtn]}
          onPress={() => handleApprove(item.id)}
          disabled={!!busy[item.id]}
        >
          <Text style={styles.btnText}>
            {busy[item.id] === 'approving' ? 'Approving...' : '✓ Approve'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, styles.rejectBtn]}
          onPress={() => handleReject(item)}
          disabled={!!busy[item.id]}
        >
          <Text style={styles.btnText}>
            {busy[item.id] === 'rejecting' ? 'Rejecting...' : '✗ Reject'}
          </Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <FlatList
      data={members}
      keyExtractor={m => String(m.id)}
      renderItem={renderMember}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      ListEmptyComponent={<EmptyState message="No pending approvals" icon="✅" />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.base, flexGrow: 1 },
  card: { marginBottom: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  info: { flex: 1, marginLeft: spacing.md },
  name: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text },
  meta: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginTop: 2 },
  address: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.xs },
  regDate: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginBottom: spacing.sm },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btn: { flex: 1, paddingVertical: spacing.sm, borderRadius: 8, alignItems: 'center' },
  approveBtn: { backgroundColor: colors.success },
  rejectBtn: { backgroundColor: colors.error },
  btnText: { color: colors.textLight, fontWeight: typography.weights.semibold, fontSize: typography.sizes.sm },
});
