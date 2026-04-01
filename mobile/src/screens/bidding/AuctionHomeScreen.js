import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  getActiveAuction, createAuction, startAuction,
  getAuctionFees, enrollInAuction,
} from '../../api/bidding.api';
import { getUser } from '../../store/authStore';

const TEAM_COLORS = [colors.teamAlpha, colors.teamBeta, colors.teamGamma];

const STATUS_COLORS = {
  pending: colors.warning,
  active: colors.success,
  completed: colors.textSecondary,
};

export default function AuctionHomeScreen({ navigation }) {
  const [auction, setAuction] = useState(null);
  const [user, setUser] = useState(null);
  const [feeConfig, setFeeConfig] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [startingAuction, setStartingAuction] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [u, auctionRes] = await Promise.all([
        getUser(),
        getActiveAuction().catch(() => null),
      ]);
      setUser(u);
      const auctionData = auctionRes?.data?.data || null;
      setAuction(auctionData);

      if (auctionData) {
        try {
          const feesRes = await getAuctionFees(auctionData.id);
          const feesData = feesRes?.data?.data;
          setFeeConfig(feesData?.config || null);
          // Find current user's enrollment from enrollment member fee details
          setEnrollment(feesData?.memberFeeDetails || null);
        } catch {}
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load auction data' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load enrollments separately to find user's enrollment status
  const loadEnrollmentStatus = useCallback(async (auctionId) => {
    if (!auctionId) return;
    try {
      const { getEnrollments } = require('../../api/bidding.api');
      const res = await getEnrollments(auctionId).catch(() => null);
      if (res?.data?.data) {
        const { enrollments } = res.data.data;
        const mine = enrollments?.find(e => e.member_id === user?.id);
        if (mine) setEnrollment(mine);
      }
    } catch {}
  }, [user]);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (auction && user) loadEnrollmentStatus(auction.id);
  }, [auction, user]);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const handleCreateAuction = async () => {
    const currentYear = new Date().getFullYear();
    const season = `${currentYear}-${String(currentYear + 1).slice(2)}`;
    setCreating(true);
    try {
      const res = await createAuction({ season });
      Toast.show({ type: 'success', text1: `Auction created for ${season}` });
      setAuction(res.data.data);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to create auction' });
    } finally {
      setCreating(false);
    }
  };

  const handleStartAuction = async () => {
    if (!auction) return;
    setStartingAuction(true);
    try {
      await startAuction(auction.id);
      Toast.show({ type: 'success', text1: 'Auction started! Let the bidding begin!' });
      navigation.navigate('LiveAuction', { auctionId: auction.id });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to start auction' });
    } finally {
      setStartingAuction(false);
    }
  };

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      const res = await enrollInAuction(auction.id);
      const { enrollment: newEnrollment, feeDetails } = res.data.data;
      setEnrollment(newEnrollment);
      Toast.show({
        type: 'success',
        text1: `Enrolled! Pay ₹${feeDetails.final_fee} to confirm your spot.`,
      });
      loadEnrollmentStatus(auction.id);
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to enroll' });
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading auction..." />;

  const isAdmin = user?.role === 'admin';
  const isOwner = user?.role === 'owner';
  const isMember = user?.role === 'member';

  const enrollmentOpen = auction?.enrollment_open;
  const deadline = auction?.enrollment_deadline;
  const memberFee = feeConfig?.member_base_fee ?? 0;
  const guestFee = feeConfig?.guest_base_fee ?? 0;

  // Enrollment status
  const alreadyEnrolled = enrollment && enrollment.enrolled_at;
  const feePaid = enrollment?.fee_paid;
  const poolOrder = enrollment?.bidding_order;

  if (!auction) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🏏</Text>
        <Text style={styles.emptyTitle}>No Active Auction</Text>
        <Text style={styles.emptyText}>No auction is currently scheduled.</Text>
        {isAdmin && (
          <Button
            title={creating ? 'Creating...' : 'Create New Auction'}
            onPress={handleCreateAuction}
            disabled={creating}
            style={styles.createBtn}
          />
        )}
        <TouchableOpacity
          style={styles.guestRegisterLink}
          onPress={() => navigation.navigate('GuestPlayerRegister')}
        >
          <Text style={styles.guestRegisterText}>Register as Guest Player for Auction</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const teams = auction.teams || [];
  const statusColor = STATUS_COLORS[auction.status] || colors.textSecondary;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Auction Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>IPL-Style Auction</Text>
        <Text style={styles.headerSeason}>Season {auction.season}</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{auction.status?.toUpperCase()}</Text>
        </View>
      </View>

      {/* Enrollment Banner */}
      {feeConfig && (
        <View style={[styles.enrollmentBanner, enrollmentOpen ? styles.enrollBannerOpen : styles.enrollBannerClosed]}>
          <Text style={styles.enrollBannerText}>
            {enrollmentOpen
              ? `Enrollment open${deadline ? ` until ${new Date(deadline).toLocaleDateString()}` : ''}`
              : 'Enrollment closed'}
          </Text>
          {enrollmentOpen && (
            <Text style={styles.enrollFeeText}>
              Member fee: ₹{memberFee}  •  Guest fee: ₹{guestFee}
            </Text>
          )}
        </View>
      )}

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{auction.total_players || 0}</Text>
          <Text style={styles.statLabel}>Players</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{auction.sold_players || 0}</Text>
          <Text style={styles.statLabel}>Sold</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{auction.unsold_players || 0}</Text>
          <Text style={styles.statLabel}>Unsold</Text>
        </View>
      </View>

      {/* My Enrollment Status */}
      {isMember && feeConfig && (
        <Card style={styles.enrollCard}>
          <Text style={styles.sectionTitle}>My Enrollment</Text>
          {!alreadyEnrolled ? (
            enrollmentOpen ? (
              <>
                <Text style={styles.enrollMsg}>
                  Your fee: ₹{memberFee}
                </Text>
                <Button
                  title={enrolling ? 'Enrolling...' : `Enroll Now — ₹${memberFee}`}
                  onPress={handleEnroll}
                  disabled={enrolling}
                  style={styles.enrollBtn}
                />
              </>
            ) : (
              <Text style={styles.enrollMsg}>Enrollment is not open yet.</Text>
            )
          ) : !feePaid ? (
            <>
              <Text style={[styles.enrollMsg, { color: colors.warning }]}>
                Enrolled — payment pending
              </Text>
              <Button
                title={`Pay ₹${enrollment.enrollment_fee}`}
                onPress={() => navigation.navigate('EnrollmentPayment', { enrollment })}
                style={styles.enrollBtn}
              />
            </>
          ) : (
            <View style={styles.enrolledBadge}>
              <Text style={styles.enrolledText}>
                You're in!{poolOrder ? ` Pool position #${poolOrder}` : ''}
              </Text>
            </View>
          )}
        </Card>
      )}

      {/* Team Budgets */}
      <Text style={styles.sectionTitle}>Team Budgets</Text>
      {teams.map((team, idx) => {
        const color = TEAM_COLORS[idx % TEAM_COLORS.length];
        const total = team.total_budget || 1000;
        const remaining = team.remaining_budget ?? total;
        const used = total - remaining;
        const pct = Math.max(0, Math.min(100, (used / total) * 100));
        return (
          <Card key={team.id} style={styles.teamCard}>
            <View style={styles.teamHeader}>
              <View style={[styles.teamColorDot, { backgroundColor: color }]} />
              <Text style={styles.teamName}>{team.name}</Text>
              <Text style={[styles.teamBudget, { color }]}>₹{remaining} left</Text>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color }]} />
            </View>
            <Text style={styles.budgetMeta}>₹{used} used of ₹{total}</Text>
          </Card>
        );
      })}

      {/* Action Buttons */}
      <View style={styles.actions}>
        {auction.status === 'pending' && isAdmin && (
          <Button
            title={startingAuction ? 'Starting...' : '🚀 Start Auction'}
            onPress={handleStartAuction}
            disabled={startingAuction}
            style={styles.mainActionBtn}
          />
        )}
        {auction.status === 'active' && (
          <Button
            title="🏏 Join Live Auction"
            onPress={() => navigation.navigate('LiveAuction', { auctionId: auction.id })}
            style={styles.mainActionBtn}
          />
        )}
        {auction.status === 'completed' && (
          <Button
            title="🏆 View Results"
            onPress={() => navigation.navigate('AuctionResult', { auctionId: auction.id })}
            style={styles.mainActionBtn}
          />
        )}
      </View>

      <TouchableOpacity
        style={styles.guestRegisterLink}
        onPress={() => navigation.navigate('GuestPlayerRegister')}
      >
        <Text style={styles.guestRegisterText}>Register as Guest Player for Auction</Text>
      </TouchableOpacity>

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  emptyIcon: { fontSize: 64, marginBottom: spacing.md },
  emptyTitle: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.bold, color: colors.text, marginBottom: spacing.sm },
  emptyText: { fontSize: typography.sizes.base, color: colors.textSecondary, marginBottom: spacing.xl, textAlign: 'center' },
  createBtn: { width: '100%' },
  header: { backgroundColor: colors.primaryDark, padding: spacing.xl, alignItems: 'center' },
  headerTitle: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.textLight },
  headerSeason: { fontSize: typography.sizes.base, color: 'rgba(255,255,255,0.75)', marginTop: 4, marginBottom: spacing.sm },
  statusBadge: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, borderRadius: 20 },
  statusText: { color: colors.textLight, fontWeight: typography.weights.extrabold, fontSize: typography.sizes.sm, letterSpacing: 1 },
  enrollmentBanner: { paddingVertical: spacing.sm, paddingHorizontal: spacing.base, alignItems: 'center' },
  enrollBannerOpen: { backgroundColor: '#d1fae5' },
  enrollBannerClosed: { backgroundColor: '#f3f4f6' },
  enrollBannerText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.text },
  enrollFeeText: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: colors.surface, paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.divider },
  statBox: { alignItems: 'center' },
  statValue: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  statLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  enrollCard: { marginHorizontal: spacing.base, marginTop: spacing.base },
  enrollMsg: { fontSize: typography.sizes.sm, color: colors.text, marginBottom: spacing.sm },
  enrollBtn: { marginTop: 4 },
  enrolledBadge: { backgroundColor: '#d1fae5', borderRadius: 8, padding: spacing.sm },
  enrolledText: { color: '#065f46', fontWeight: typography.weights.semibold, fontSize: typography.sizes.sm },
  sectionTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.text, padding: spacing.base, paddingBottom: spacing.sm },
  teamCard: { marginHorizontal: spacing.base, marginBottom: spacing.sm },
  teamHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  teamColorDot: { width: 12, height: 12, borderRadius: 6, marginRight: spacing.sm },
  teamName: { flex: 1, fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  teamBudget: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold },
  progressBar: { height: 8, backgroundColor: colors.border, borderRadius: 4, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: '100%', borderRadius: 4 },
  budgetMeta: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  actions: { padding: spacing.base, paddingTop: spacing.md },
  mainActionBtn: {},
  guestRegisterLink: { alignItems: 'center', paddingVertical: spacing.sm },
  guestRegisterText: { color: colors.primary, fontSize: typography.sizes.sm, textDecorationLine: 'underline' },
});
