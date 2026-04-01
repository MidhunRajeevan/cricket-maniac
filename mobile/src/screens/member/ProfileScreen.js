import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getProfile, getMemberStats } from '../../api/members.api';
import { clearAuth, getUser } from '../../store/authStore';
import { API_URL } from '../../config';

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [profileRes, user] = await Promise.all([getProfile(), getUser()]);
        setProfile(profileRes.data.data);
        if (user?.id) {
          const statsRes = await getMemberStats(user.id);
          setStats(statsRes.data.data?.career);
        }
      } catch {} finally { setLoading(false); }
    };
    load();
  }, []);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => { await clearAuth(); navigation.getParent()?.getParent()?.reset({ index: 0, routes: [{ name: 'Auth' }] }); } },
    ]);
  };

  if (loading) return <LoadingSpinner />;

  const photoUri = profile?.photo_url ? `${API_URL}${profile.photo_url}` : null;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerBg}>
        <Avatar uri={photoUri} name={profile?.name} size={90} style={styles.avatar} />
        <Text style={styles.name}>{profile?.name}</Text>
        <Text style={styles.position}>{profile?.cricket_position?.replace(/_/g, ' ')}</Text>
        <Badge label={profile?.status} status={profile?.status} style={styles.badge} />
      </View>

      {stats && (
        <Card style={styles.statsCard}>
          <View style={styles.statsRow}>
            {[
              { label: 'Matches', value: stats.matches_played || 0 },
              { label: 'Runs', value: stats.total_runs || 0 },
              { label: 'Wickets', value: stats.total_wickets || 0 },
              { label: 'Catches', value: stats.total_catches || 0 },
            ].map(s => (
              <View key={s.label} style={styles.statItem}>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      <Card style={styles.infoCard}>
        {[
          { label: 'Phone', value: profile?.phone },
          { label: 'Email', value: profile?.email || '—' },
          { label: 'Jersey #', value: profile?.jersey_number || '—' },
          { label: 'Address', value: profile?.address || '—' },
          { label: 'Member since', value: profile?.joined_at ? new Date(profile.joined_at).toLocaleDateString() : '—' },
        ].map(({ label, value }) => (
          <View key={label} style={styles.infoRow}>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value}</Text>
          </View>
        ))}
      </Card>

      <View style={styles.actions}>
        <Button title="Edit Profile" onPress={() => navigation.navigate('EditProfile')} style={styles.actionBtn} />
        <Button title="Logout" onPress={handleLogout} variant="outline" style={styles.actionBtn} />
      </View>
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerBg: { backgroundColor: colors.primary, alignItems: 'center', paddingTop: spacing.xl, paddingBottom: spacing.xxl },
  avatar: { borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  name: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.textLight, marginTop: spacing.md },
  position: { fontSize: typography.sizes.md, color: 'rgba(255,255,255,0.8)', marginTop: 4, textTransform: 'capitalize' },
  badge: { marginTop: spacing.sm },
  statsCard: { marginHorizontal: spacing.base, marginTop: -spacing.lg },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  infoCard: { marginHorizontal: spacing.base },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  infoLabel: { fontSize: typography.sizes.md, color: colors.textSecondary },
  infoValue: { fontSize: typography.sizes.md, color: colors.text, fontWeight: typography.weights.medium, flex: 1, textAlign: 'right' },
  actions: { padding: spacing.base, gap: spacing.sm },
  actionBtn: { marginBottom: 0 },
});
