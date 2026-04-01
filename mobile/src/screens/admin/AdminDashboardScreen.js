import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Avatar from '../../components/common/Avatar';
import { getAdminDashboard, getPendingMembers, approveMember, rejectMember } from '../../api/admin.api';

export default function AdminDashboardScreen({ navigation }) {
  const [dashboard, setDashboard] = useState(null);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [approving, setApproving] = useState({});

  const loadData = useCallback(async () => {
    try {
      const [dashRes, pendingRes] = await Promise.all([
        getAdminDashboard(),
        getPendingMembers(),
      ]);
      setDashboard(dashRes.data.data);
      const members = pendingRes.data.data?.members || pendingRes.data.data || [];
      setPending(members.slice(0, 5));
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load dashboard' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, []);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const handleApprove = async (id) => {
    setApproving(prev => ({ ...prev, [id]: 'approving' }));
    try {
      await approveMember(id);
      Toast.show({ type: 'success', text1: 'Member approved' });
      setPending(prev => prev.filter(m => m.id !== id));
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to approve member' });
    } finally {
      setApproving(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleReject = (member) => {
    Alert.alert('Reject Member', `Reject ${member.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject', style: 'destructive', onPress: async () => {
          setApproving(prev => ({ ...prev, [member.id]: 'rejecting' }));
          try {
            await rejectMember(member.id);
            Toast.show({ type: 'success', text1: 'Member rejected' });
            setPending(prev => prev.filter(m => m.id !== member.id));
          } catch {
            Toast.show({ type: 'error', text1: 'Failed to reject member' });
          } finally {
            setApproving(prev => ({ ...prev, [member.id]: null }));
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading admin dashboard..." />;

  const stats = dashboard?.members || {};
  const financial = dashboard?.financial || {};
  const charity = dashboard?.charity || {};

  const statCards = [
    { label: 'Total Members', value: stats.total || 0, color: colors.primary, icon: '👥' },
    { label: 'Pending Approvals', value: stats.pending || pending.length || 0, color: colors.warning, icon: '⏳' },
    { label: 'This Month', value: `₹${financial.this_month_total || 0}`, color: colors.success, icon: '💰' },
    { label: 'Active Causes', value: charity.active_causes || 0, color: colors.secondary, icon: '❤️' },
  ];

  const quickActions = [
    { label: 'Create Match', icon: '🏏', screen: 'CreateMatch' },
    { label: 'Create Tournament', icon: '🏆', screen: 'Tournaments' },
    { label: 'Create Event', icon: '📅', screen: 'Events' },
    { label: 'Create Due', icon: '💳', screen: 'PaymentsMain' },
  ];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <Text style={styles.headerSub}>Club management overview</Text>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        {statCards.map(s => (
          <Card key={s.label} style={styles.statCard} padding={spacing.md}>
            <Text style={styles.statIcon}>{s.icon}</Text>
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </Card>
        ))}
      </View>

      {/* Pending Approvals */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pending Approvals</Text>
        {pending.length > 0 && (
          <TouchableOpacity onPress={() => navigation.navigate('PendingApprovals')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        )}
      </View>

      {pending.length === 0 ? (
        <Text style={styles.emptyText}>No pending approvals</Text>
      ) : (
        pending.map(member => (
          <Card key={member.id} style={styles.memberCard}>
            <View style={styles.memberRow}>
              <Avatar uri={member.photo_url} name={member.name} size={44} />
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.name}</Text>
                <Text style={styles.memberMeta}>{member.phone} · {member.cricket_position || 'Unknown'}</Text>
              </View>
            </View>
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.approveBtn]}
                onPress={() => handleApprove(member.id)}
                disabled={!!approving[member.id]}
              >
                <Text style={styles.actionBtnText}>{approving[member.id] === 'approving' ? '...' : '✓ Approve'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.rejectBtn]}
                onPress={() => handleReject(member)}
                disabled={!!approving[member.id]}
              >
                <Text style={styles.actionBtnText}>{approving[member.id] === 'rejecting' ? '...' : '✗ Reject'}</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickGrid}>
        {quickActions.map(a => (
          <TouchableOpacity
            key={a.label}
            style={styles.quickBtn}
            onPress={() => {
              if (a.screen === 'CreateMatch') navigation.navigate('CreateMatch');
              else navigation.navigate('More', { screen: a.screen });
            }}
          >
            <Text style={styles.quickIcon}>{a.icon}</Text>
            <Text style={styles.quickLabel}>{a.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Manage Matches shortcut */}
      <Card style={styles.manageCard}>
        <View style={styles.manageRow}>
          <Text style={styles.manageTitle}>🏏 Match Management</Text>
          <Button
            title="Manage"
            onPress={() => navigation.navigate('ManageMatch')}
            variant="secondary"
            style={styles.manageBtn}
          />
        </View>
        <Text style={styles.manageSub}>Start, score and manage all matches</Text>
      </Card>

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, padding: spacing.lg, paddingBottom: spacing.xl },
  headerTitle: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.bold, color: colors.textLight },
  headerSub: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: spacing.sm, marginTop: -spacing.lg },
  statCard: { width: '47%', margin: '1.5%', alignItems: 'center' },
  statIcon: { fontSize: 24, marginBottom: spacing.xs },
  statValue: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extrabold },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, textAlign: 'center', marginTop: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.base, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  sectionTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, paddingHorizontal: spacing.base, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  seeAll: { fontSize: typography.sizes.sm, color: colors.primary, fontWeight: typography.weights.semibold, paddingTop: spacing.lg },
  emptyText: { fontSize: typography.sizes.md, color: colors.textSecondary, paddingHorizontal: spacing.base, paddingBottom: spacing.sm },
  memberCard: { marginHorizontal: spacing.base, marginBottom: spacing.sm },
  memberRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  memberInfo: { flex: 1, marginLeft: spacing.sm },
  memberName: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  memberMeta: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: 6, alignItems: 'center' },
  approveBtn: { backgroundColor: colors.success },
  rejectBtn: { backgroundColor: colors.error },
  actionBtnText: { color: colors.textLight, fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
  quickBtn: { width: '47%', margin: '1.5%', backgroundColor: colors.surface, borderRadius: 10, padding: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  quickIcon: { fontSize: 28, marginBottom: spacing.xs },
  quickLabel: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium, textAlign: 'center' },
  manageCard: { marginHorizontal: spacing.base, marginTop: spacing.sm },
  manageRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  manageTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  manageSub: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 4 },
  manageBtn: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
});
