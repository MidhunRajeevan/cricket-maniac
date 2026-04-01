import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import { getProfile, getMemberStats } from '../../api/members.api';
import { getUpcomingMatches } from '../../api/matches.api';
import { getMemberDues } from '../../api/payments.api';
import { getUpcomingEvents } from '../../api/events.api';
import { getAllCauses } from '../../api/charity.api';
import { getActiveAuction } from '../../api/bidding.api';
import { getUser } from '../../store/authStore';

export default function HomeScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [matches, setMatches] = useState([]);
  const [dues, setDues] = useState({ pending: [], overdue: [] });
  const [events, setEvents] = useState([]);
  const [causes, setCauses] = useState([]);
  const [activeAuction, setActiveAuction] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const user = await getUser();
      setUserRole(user?.role || 'member');
      const [profileRes, matchesRes, duesRes, eventsRes, causesRes, auctionRes] = await Promise.all([
        getProfile(),
        getUpcomingMatches(3),
        getMemberDues(),
        getUpcomingEvents(3),
        getAllCauses({ status: 'active', limit: 3 }),
        getActiveAuction().catch(() => null),
      ]);
      setProfile(profileRes.data.data);
      setMatches(matchesRes.data.data || []);
      setDues(duesRes.data.data || { pending: [], overdue: [] });
      setEvents(eventsRes.data.data || []);
      setCauses(causesRes.data.data?.causes || []);
      if (auctionRes?.data?.data?.status === 'active') {
        setActiveAuction(auctionRes.data.data);
      } else {
        setActiveAuction(null);
      }

      if (user?.id) {
        const statsRes = await getMemberStats(user.id);
        setStats(statsRes.data.data?.career);
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Unknown error';
      const status = err?.response?.status;
      const url = err?.config?.url;
      Toast.show({ type: 'error', text1: 'Failed to load data', text2: `${status ? status + ' ' : ''}${url || ''}: ${msg}` });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadData(); }, []);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  if (loading) return <LoadingSpinner message="Loading your dashboard..." />;

  const pendingDuesAmount = [...(dues.pending || []), ...(dues.overdue || [])].reduce((s, d) => s + d.amount, 0);

  return (
    <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hey, {profile?.name?.split(' ')[0]}! 👋</Text>
          <Text style={styles.headerSub}>Welcome back to Cricket Maniac</Text>
        </View>
        <Badge label={profile?.status} status={profile?.status} />
      </View>

      {/* Admin Quick Access */}
      {userRole === 'admin' && (
        <TouchableOpacity
          style={styles.adminBanner}
          onPress={() => navigation.navigate('Admin')}
        >
          <Text style={styles.adminBannerIcon}>⚙️</Text>
          <View style={styles.adminBannerText}>
            <Text style={styles.adminBannerTitle}>Admin Panel</Text>
            <Text style={styles.adminBannerSub}>Manage members, matches & more</Text>
          </View>
          <Text style={styles.adminBannerArrow}>›</Text>
        </TouchableOpacity>
      )}

      {/* Live Auction Banner */}
      {activeAuction && (
        <TouchableOpacity
          style={styles.auctionBanner}
          onPress={() => navigation.navigate('AuctionHome')}
        >
          <Text style={styles.auctionBannerIcon}>🏏</Text>
          <View style={styles.auctionBannerText}>
            <Text style={styles.auctionBannerTitle}>Live Auction in Progress!</Text>
            <Text style={styles.auctionBannerSub}>Season {activeAuction.season} · Tap to join</Text>
          </View>
          <Text style={styles.auctionLiveDot}>●</Text>
        </TouchableOpacity>
      )}

      {/* Stats Row */}
      {stats && (
        <Card style={styles.statsCard} padding={spacing.lg}>
          <Text style={styles.sectionTitle}>Your Stats</Text>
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

      {/* Pending Dues Alert */}
      {pendingDuesAmount > 0 && (
        <Card style={styles.duesAlert} padding={spacing.base}>
          <View style={styles.duesRow}>
            <View>
              <Text style={styles.duesTitle}>⚠️ Pending Dues</Text>
              <Text style={styles.duesAmount}>₹{pendingDuesAmount} outstanding</Text>
            </View>
            <Button title="Pay Now" onPress={() => navigation.navigate('Payments')} variant="secondary" style={styles.payBtn} />
          </View>
        </Card>
      )}

      {/* Upcoming Matches */}
      <Text style={styles.sectionTitle}>Upcoming Matches</Text>
      {matches.length > 0 ? matches.map(m => (
        <TouchableOpacity key={m.id} onPress={() => navigation.navigate('Matches', { screen: 'MatchDetail', params: { matchId: m.id } })}>
          <Card>
            <Text style={styles.matchTitle}>{m.title}</Text>
            <Text style={styles.matchSub}>{m.team_a_name} vs {m.team_b_name}</Text>
            <Text style={styles.matchMeta}>📅 {new Date(m.scheduled_at).toLocaleDateString()}  📍 {m.venue || 'TBD'}</Text>
          </Card>
        </TouchableOpacity>
      )) : <Text style={styles.emptyText}>No upcoming matches</Text>}

      {/* Upcoming Events */}
      <Text style={styles.sectionTitle}>Upcoming Events</Text>
      {events.length > 0 ? events.map(e => (
        <TouchableOpacity key={e.id} onPress={() => navigation.navigate('More', { screen: 'EventDetail', params: { eventId: e.id } })}>
          <Card>
            <Text style={styles.matchTitle}>{e.title}</Text>
            <Text style={styles.matchMeta}>📅 {new Date(e.scheduled_at).toLocaleDateString()}  📍 {e.venue || 'TBD'}</Text>
            <Text style={styles.rsvpCount}>👥 {e.going_count || 0} going</Text>
          </Card>
        </TouchableOpacity>
      )) : <Text style={styles.emptyText}>No upcoming events</Text>}

      {/* Charity Causes */}
      {causes.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Active Charity Causes</Text>
          {causes.map(c => (
            <Card key={c.id}>
              <Text style={styles.matchTitle}>{c.title}</Text>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${Math.min(c.progress_percent || 0, 100)}%` }]} />
              </View>
              <Text style={styles.matchMeta}>₹{c.collected_amount} raised of ₹{c.target_amount}</Text>
            </Card>
          ))}
        </>
      )}

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: spacing.lg, paddingBottom: spacing.sm, backgroundColor: colors.primary },
  greeting: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.textLight },
  headerSub: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  statsCard: { margin: spacing.base, marginTop: -spacing.xs },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: spacing.sm },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  duesAlert: { marginHorizontal: spacing.base, backgroundColor: '#FFF8E1', borderLeftWidth: 4, borderLeftColor: colors.warning },
  duesRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  duesTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.semibold, color: colors.warning },
  duesAmount: { fontSize: typography.sizes.sm, color: colors.text, marginTop: 2 },
  payBtn: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
  sectionTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, paddingHorizontal: spacing.base, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  matchTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text, marginBottom: 4 },
  matchSub: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: 4 },
  matchMeta: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  rsvpCount: { fontSize: typography.sizes.xs, color: colors.primaryLight, marginTop: 4 },
  emptyText: { fontSize: typography.sizes.md, color: colors.textSecondary, paddingHorizontal: spacing.base, paddingBottom: spacing.sm },
  progressBar: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginVertical: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primaryLight, borderRadius: 3 },
  adminBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1B5E20', marginHorizontal: spacing.base, marginTop: spacing.sm, borderRadius: 10, padding: spacing.md },
  adminBannerIcon: { fontSize: 24, marginRight: spacing.sm },
  adminBannerText: { flex: 1 },
  adminBannerTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.textLight },
  adminBannerSub: { fontSize: typography.sizes.xs, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  adminBannerArrow: { fontSize: typography.sizes.xxl, color: 'rgba(255,255,255,0.6)', fontWeight: typography.weights.light },
  auctionBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.secondary, marginHorizontal: spacing.base, marginTop: spacing.sm, borderRadius: 10, padding: spacing.md },
  auctionBannerIcon: { fontSize: 24, marginRight: spacing.sm },
  auctionBannerText: { flex: 1 },
  auctionBannerTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.textLight },
  auctionBannerSub: { fontSize: typography.sizes.xs, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  auctionLiveDot: { fontSize: typography.sizes.lg, color: '#FF0000', marginLeft: spacing.sm },
});
