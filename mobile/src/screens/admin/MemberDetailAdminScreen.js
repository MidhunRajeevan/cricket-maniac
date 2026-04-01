import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getMemberById, approveMember, rejectMember, suspendMember } from '../../api/admin.api';
import { getMemberStats } from '../../api/members.api';

export default function MemberDetailAdminScreen({ route, navigation }) {
  const { memberId } = route.params;
  const [member, setMember] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [memberRes, statsRes] = await Promise.all([
          getMemberById(memberId),
          getMemberStats(memberId),
        ]);
        setMember(memberRes.data.data);
        setStats(statsRes.data.data?.career);
      } catch {
        Toast.show({ type: 'error', text1: 'Failed to load member details' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [memberId]);

  const handleAction = (action) => {
    const labels = { approve: 'Approve', reject: 'Reject', suspend: 'Suspend' };
    Alert.alert(`${labels[action]} Member`, `${labels[action]} ${member?.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: labels[action],
        style: action === 'approve' ? 'default' : 'destructive',
        onPress: async () => {
          try {
            if (action === 'approve') await approveMember(memberId);
            else if (action === 'reject') await rejectMember(memberId);
            else if (action === 'suspend') await suspendMember(memberId);
            Toast.show({ type: 'success', text1: `Member ${labels[action].toLowerCase()}d` });
            navigation.goBack();
          } catch {
            Toast.show({ type: 'error', text1: `Failed to ${action} member` });
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingSpinner message="Loading member details..." />;
  if (!member) return null;

  const DetailRow = ({ label, value }) => value ? (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  ) : null;

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <Avatar uri={member.photo_url} name={member.name} size={80} />
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{member.name}</Text>
          <View style={styles.badgeRow}>
            <Badge label={member.status} status={member.status} />
            {member.role && member.role !== 'member' && (
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>{member.role}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Personal Details */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Details</Text>
        <DetailRow label="Phone" value={member.phone} />
        <DetailRow label="Email" value={member.email} />
        <DetailRow label="Address" value={member.address} />
        <DetailRow label="Date of Birth" value={member.date_of_birth ? new Date(member.date_of_birth).toLocaleDateString() : null} />
      </Card>

      {/* Cricket Info */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Cricket Profile</Text>
        <DetailRow label="Position" value={member.cricket_position} />
        <DetailRow label="Jersey Number" value={member.jersey_number ? `#${member.jersey_number}` : null} />
        <DetailRow label="Team" value={member.team_name} />
      </Card>

      {/* Stats */}
      {stats && (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Career Stats</Text>
          <View style={styles.statsRow}>
            {[
              { label: 'Matches', value: stats.matches_played || 0 },
              { label: 'Runs', value: stats.total_runs || 0 },
              { label: 'Wickets', value: stats.total_wickets || 0 },
            ].map(s => (
              <View key={s.label} style={styles.statItem}>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Admin Actions */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Admin Actions</Text>
        <View style={styles.actionsCol}>
          {member.status === 'pending' && (
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={() => handleAction('approve')}>
              <Text style={styles.actionBtnText}>✓ Approve Member</Text>
            </TouchableOpacity>
          )}
          {(member.status === 'pending' || member.status === 'active') && (
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.error }]} onPress={() => handleAction('reject')}>
              <Text style={styles.actionBtnText}>✗ Reject Member</Text>
            </TouchableOpacity>
          )}
          {member.status === 'active' && (
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.textSecondary }]} onPress={() => handleAction('suspend')}>
              <Text style={styles.actionBtnText}>⊘ Suspend Member</Text>
            </TouchableOpacity>
          )}
        </View>
      </Card>

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  profileHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, padding: spacing.lg },
  profileInfo: { flex: 1, marginLeft: spacing.md },
  name: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.textLight, marginBottom: spacing.xs },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  roleBadge: { backgroundColor: colors.secondary, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 4 },
  roleBadgeText: { color: colors.textLight, fontSize: typography.sizes.xs, fontWeight: typography.weights.bold },
  section: { margin: spacing.base, marginBottom: spacing.sm },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider, paddingBottom: spacing.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  detailLabel: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  detailValue: { fontSize: typography.sizes.sm, color: colors.text, fontWeight: typography.weights.medium, flex: 1, textAlign: 'right' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: spacing.sm },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  actionsCol: { gap: spacing.sm },
  actionBtn: { paddingVertical: spacing.md, borderRadius: 8, alignItems: 'center' },
  actionBtnText: { color: colors.textLight, fontWeight: typography.weights.bold, fontSize: typography.sizes.base },
});
