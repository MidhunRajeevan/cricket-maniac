import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getAuctionResults } from '../../api/bidding.api';

const TEAM_COLORS = [colors.teamAlpha, colors.teamBeta, colors.teamGamma];

// Simple confetti-like celebration using Animated API
function ConfettiDot({ color, delay }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.timing(anim, { toValue: 1, duration: 1500, useNativeDriver: true }),
    ]).start();
  }, []);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-10, 200] });
  const opacity = anim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] });
  const left = Math.random() * 350;
  return (
    <Animated.View style={[styles.confettiDot, { backgroundColor: color, left, opacity, transform: [{ translateY }] }]} />
  );
}

export default function AuctionResultScreen({ route, navigation }) {
  const { auctionId } = route.params;
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAuctionResults(auctionId)
      .then(res => setResults(res.data.data))
      .catch(() => Toast.show({ type: 'error', text1: 'Failed to load results' }))
      .finally(() => setLoading(false));
  }, [auctionId]);

  if (loading) return <LoadingSpinner message="Loading auction results..." />;
  if (!results) return null;

  const teams = results.teams || [];
  const confettiColors = [colors.teamAlpha, colors.teamBeta, colors.teamGamma, colors.secondary, '#FFD700'];

  return (
    <View style={styles.container}>
      {/* Confetti */}
      {confettiColors.map((c, i) => (
        <ConfettiDot key={i} color={c} delay={i * 100} />
      ))}

      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.trophy}>🏆</Text>
          <Text style={styles.headerTitle}>Auction Complete!</Text>
          <Text style={styles.headerSeason}>Season {results.season}</Text>
        </View>

        {/* Summary Stats */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryValue}>{results.total_sold || 0}</Text>
            <Text style={styles.summaryLabel}>Players Sold</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryValue}>₹{results.total_spent || 0}</Text>
            <Text style={styles.summaryLabel}>Total Spent</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryValue}>{results.total_unsold || 0}</Text>
            <Text style={styles.summaryLabel}>Unsold</Text>
          </View>
        </View>

        {/* Team Squads */}
        {teams.map((team, idx) => {
          const color = TEAM_COLORS[idx % TEAM_COLORS.length];
          const players = team.players || [];
          const totalSpent = players.reduce((s, p) => s + (p.bid_amount || 0), 0);
          return (
            <Card key={team.id} style={styles.teamCard}>
              <View style={[styles.teamBanner, { backgroundColor: color }]}>
                <Text style={styles.teamBannerName}>{team.name}</Text>
                <Text style={styles.teamBannerBudget}>Spent: ₹{totalSpent} / ₹{team.total_budget}</Text>
              </View>
              {players.length === 0 ? (
                <Text style={styles.noPlayers}>No players acquired</Text>
              ) : (
                players.map((player, pidx) => (
                  <View key={player.id} style={[styles.playerRow, pidx < players.length - 1 && styles.playerRowBorder]}>
                    <Text style={styles.playerRowNum}>{pidx + 1}</Text>
                    <View style={styles.playerRowInfo}>
                      <Text style={styles.playerRowName}>{player.name}</Text>
                      <Text style={styles.playerRowPos}>{player.cricket_position}</Text>
                    </View>
                    <View style={[styles.bidTag, { backgroundColor: color + '22', borderColor: color }]}>
                      <Text style={[styles.bidTagText, { color }]}>₹{player.bid_amount}</Text>
                    </View>
                  </View>
                ))
              )}
            </Card>
          );
        })}

        {/* View Teams Button */}
        <View style={styles.actions}>
          <Button
            title="View Teams"
            onPress={() => navigation.navigate('Teams')}
            style={styles.actionBtn}
          />
          <Button
            title="Back to Home"
            onPress={() => navigation.navigate('Home')}
            variant="secondary"
            style={styles.actionBtn}
          />
        </View>

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  confettiDot: { position: 'absolute', top: 0, width: 10, height: 10, borderRadius: 5, zIndex: 10 },
  header: { backgroundColor: colors.primaryDark, padding: spacing.xl, alignItems: 'center' },
  trophy: { fontSize: 64, marginBottom: spacing.sm },
  headerTitle: { fontSize: typography.sizes.xxxl, fontWeight: typography.weights.extrabold, color: colors.textLight },
  headerSeason: { fontSize: typography.sizes.base, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: colors.surface, paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.divider },
  summaryBox: { alignItems: 'center' },
  summaryValue: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.primary },
  summaryLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  teamCard: { margin: spacing.base, marginBottom: spacing.sm, padding: 0, overflow: 'hidden' },
  teamBanner: { padding: spacing.md, paddingVertical: spacing.sm },
  teamBannerName: { fontSize: typography.sizes.lg, fontWeight: typography.weights.extrabold, color: colors.textLight },
  teamBannerBudget: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  noPlayers: { padding: spacing.md, color: colors.textSecondary, fontStyle: 'italic' },
  playerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  playerRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  playerRowNum: { width: 24, fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: typography.weights.bold },
  playerRowInfo: { flex: 1 },
  playerRowName: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  playerRowPos: { fontSize: typography.sizes.xs, color: colors.textSecondary },
  bidTag: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  bidTagText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold },
  actions: { padding: spacing.base, gap: spacing.sm },
  actionBtn: { marginBottom: spacing.sm },
});
