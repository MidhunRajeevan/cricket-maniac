import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Animated, Modal, FlatList, Vibration,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getAuctionById, placeBid, sellPlayer, markUnsold } from '../../api/bidding.api';
import { connectSocket, disconnectSocket } from '../../api/socket';
import { getUser } from '../../store/authStore';

const TEAM_COLORS = [colors.teamAlpha, colors.teamBeta, colors.teamGamma];
const SOLD_BANNER_DURATION = 3000;

export default function LiveAuctionScreen({ route, navigation }) {
  const { auctionId } = route.params;

  const [auction, setAuction] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [currentBid, setCurrentBid] = useState(0);
  const [winningTeam, setWinningTeam] = useState(null);
  const [bidCount, setBidCount] = useState(0);
  const [teams, setTeams] = useState([]);
  const [customBid, setCustomBid] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [queueModal, setQueueModal] = useState(false);
  const [playerQueue, setPlayerQueue] = useState([]);
  const [banner, setBanner] = useState(null); // { type: 'sold'|'unsold', text, teamColor }
  const [placing, setPlacing] = useState(false);

  const bannerAnim = useRef(new Animated.Value(0)).current;
  const bidAnim = useRef(new Animated.Value(1)).current;
  const socketRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [u, auctionRes] = await Promise.all([
          getUser(),
          getAuctionById(auctionId),
        ]);
        setUser(u);
        const data = auctionRes.data.data;
        setAuction(data.auction || data);
        setTeams(data.teams || []);
        setCurrentPlayer(data.currentPlayer || null);
        const winningBid = data.currentBids?.[0] || null;
        setCurrentBid(winningBid?.amount || data.currentPlayer?.base_price || 0);
        setWinningTeam(winningBid ? { name: winningBid.team_name, id: winningBid.team_id } : null);
        setPlayerQueue(data.playerQueue || []);

        const socket = await connectSocket();
        socketRef.current = socket;
        socket.emit('auction:join', auctionId);

        socket.on('auction:bid_placed', (data) => {
          setCurrentBid(data.amount);
          setBidCount(prev => prev + 1);
          setWinningTeam({ name: data.teamName, id: data.teamId });
          animateBid();
          Vibration.vibrate(50);
        });

        socket.on('auction:player_sold', (data) => {
          showBanner('sold', `SOLD! ₹${data.amount} → ${data.teamName}`, getTeamColor(data.teamId));
          setPlayerQueue(prev => prev.filter(p => p.id !== data.playerId));
          if (data.teams) setTeams(data.teams);
          setTimeout(() => {
            setCurrentPlayer(data.nextPlayer || null);
            setCurrentBid(data.nextPlayer?.base_price || 0);
            setWinningTeam(null);
            setBidCount(0);
            hideBanner();
          }, SOLD_BANNER_DURATION);
        });

        socket.on('auction:player_unsold', (data) => {
          showBanner('unsold', 'UNSOLD', colors.textSecondary);
          setPlayerQueue(prev => prev.filter(p => p.id !== data.playerId));
          setTimeout(() => {
            setCurrentPlayer(data.nextPlayer || null);
            setCurrentBid(data.nextPlayer?.base_price || 0);
            setWinningTeam(null);
            setBidCount(0);
            hideBanner();
          }, SOLD_BANNER_DURATION);
        });

        socket.on('auction:completed', () => {
          navigation.replace('AuctionResult', { auctionId });
        });
      } catch {
        Toast.show({ type: 'error', text1: 'Failed to connect to auction' });
      } finally {
        setLoading(false);
      }
    };
    init();
    return () => {
      if (socketRef.current) {
        socketRef.current.emit('auction:leave', auctionId);
        disconnectSocket();
      }
    };
  }, [auctionId]);

  const getTeamColor = (teamId) => {
    const idx = teams.findIndex(t => t.id === teamId);
    return TEAM_COLORS[idx % TEAM_COLORS.length] || colors.primary;
  };

  const animateBid = () => {
    bidAnim.setValue(1.3);
    Animated.spring(bidAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const showBanner = (type, text, teamColor) => {
    setBanner({ type, text, teamColor });
    Animated.timing(bannerAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  };

  const hideBanner = () => {
    Animated.timing(bannerAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => setBanner(null));
  };

  const handleBid = async (amount) => {
    if (!currentPlayer) return Toast.show({ type: 'error', text1: 'No active player' });
    const bidAmount = typeof amount === 'number' ? amount : parseInt(customBid);
    if (!bidAmount || bidAmount <= currentBid) {
      return Toast.show({ type: 'error', text1: `Bid must be above ₹${currentBid}` });
    }
    setPlacing(true);
    try {
      const myTeam = teams.find(t => t.owner_id === user?.id);
      await placeBid(auctionId, { auctionPlayerId: currentPlayer.id, teamId: myTeam?.id, amount: bidAmount });
      setCustomBid('');
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to place bid' });
    } finally {
      setPlacing(false);
    }
  };

  const handleSell = async () => {
    if (!currentPlayer) return;
    try {
      await sellPlayer(auctionId, { auctionPlayerId: currentPlayer.id });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to sell player' });
    }
  };

  const handleUnsold = async () => {
    if (!currentPlayer) return;
    try {
      await markUnsold(auctionId, { auctionPlayerId: currentPlayer.id });
    } catch (err) {
      Toast.show({ type: 'error', text1: err.response?.data?.message || 'Failed to mark unsold' });
    }
  };

  if (loading) return <LoadingSpinner message="Joining auction room..." />;

  const isAdmin = user?.role === 'admin';
  const isOwner = user?.role === 'owner';
  const myTeam = teams.find(t => t.owner_id === user?.id);

  const winningTeamColor = winningTeam ? getTeamColor(winningTeam.id) : colors.textSecondary;

  return (
    <View style={styles.container}>
      {/* SOLD/UNSOLD Banner */}
      {banner && (
        <Animated.View style={[
          styles.banner,
          { backgroundColor: banner.teamColor, opacity: bannerAnim, transform: [{ scale: bannerAnim }] }
        ]}>
          <Text style={styles.bannerText}>{banner.text}</Text>
        </Animated.View>
      )}

      <ScrollView>
        {/* Current Player Card */}
        <View style={styles.playerSection}>
          <Avatar uri={currentPlayer?.photo_url} name={currentPlayer?.name || '?'} size={100} style={styles.playerAvatar} />
          {currentPlayer ? (
            <>
              <Text style={styles.playerName}>{currentPlayer.name}</Text>
              <View style={styles.positionBadge}>
                <Text style={styles.positionText}>{currentPlayer.cricket_position || 'Player'}</Text>
              </View>
              <Text style={styles.basePriceLabel}>Base Price: ₹{currentPlayer.base_price}</Text>
            </>
          ) : (
            <Text style={styles.playerName}>Waiting for next player...</Text>
          )}
        </View>

        {/* Current Bid - LARGE */}
        <View style={styles.bidSection}>
          <Animated.Text style={[styles.currentBidAmount, { transform: [{ scale: bidAnim }] }]}>
            ₹{currentBid}
          </Animated.Text>
          {winningTeam && (
            <View style={[styles.winningTeamBadge, { backgroundColor: winningTeamColor }]}>
              <Text style={styles.winningTeamText}>{winningTeam.name}</Text>
            </View>
          )}
          <Text style={styles.bidCountText}>{bidCount} bid{bidCount !== 1 ? 's' : ''} placed</Text>
        </View>

        {/* Team Budget Bars */}
        <View style={styles.teamsRow}>
          {teams.map((team, idx) => {
            const color = TEAM_COLORS[idx % TEAM_COLORS.length];
            const total = team.total_budget || 1000;
            const remaining = team.remaining_budget ?? total;
            const pct = Math.max(0, Math.min(100, ((total - remaining) / total) * 100));
            const isWinning = winningTeam?.id === team.id;
            return (
              <View key={team.id} style={[styles.teamBudgetBox, isWinning && { borderColor: color, borderWidth: 2 }]}>
                <Text style={[styles.teamBudgetName, { color }]} numberOfLines={1}>{team.name}</Text>
                <View style={styles.budgetBar}>
                  <View style={[styles.budgetFill, { width: `${pct}%`, backgroundColor: color }]} />
                </View>
                <Text style={styles.teamBudgetText}>₹{remaining}</Text>
              </View>
            );
          })}
        </View>

        {/* Bid Controls */}
        {isOwner && currentPlayer && (
          <View style={styles.bidControls}>
            <Text style={styles.bidControlsTitle}>Place Bid (as {myTeam?.name || 'your team'})</Text>
            <Text style={styles.currentBidSmall}>Current: ₹{currentBid}</Text>
            <View style={styles.quickBidRow}>
              <TouchableOpacity
                style={styles.quickBidBtn}
                onPress={() => handleBid(currentBid + 50)}
                disabled={placing}
              >
                <Text style={styles.quickBidText}>+₹50</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickBidBtn}
                onPress={() => handleBid(currentBid + 100)}
                disabled={placing}
              >
                <Text style={styles.quickBidText}>+₹100</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.customBidRow}>
              <TextInput
                style={styles.customBidInput}
                value={customBid}
                onChangeText={setCustomBid}
                keyboardType="number-pad"
                placeholder={`Min: ₹${currentBid + 1}`}
                placeholderTextColor={colors.textSecondary}
              />
              <TouchableOpacity
                style={[styles.bidBtn, placing && styles.bidBtnDisabled]}
                onPress={() => handleBid()}
                disabled={placing}
              >
                <Text style={styles.bidBtnText}>{placing ? '...' : 'BID'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Admin Controls */}
        {isAdmin && currentPlayer && (
          <View style={styles.adminControls}>
            <TouchableOpacity style={styles.soldBtn} onPress={handleSell}>
              <Text style={styles.soldBtnText}>✓ SOLD</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.unsoldBtn} onPress={handleUnsold}>
              <Text style={styles.unsoldBtnText}>✗ UNSOLD</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Viewer message */}
        {!isOwner && !isAdmin && (
          <View style={styles.viewerNote}>
            <Text style={styles.viewerNoteText}>👁 You are watching the auction live</Text>
          </View>
        )}

        {/* Players Remaining Button */}
        <TouchableOpacity style={styles.queueBtn} onPress={() => setQueueModal(true)}>
          <Text style={styles.queueBtnText}>📋 Players Remaining ({playerQueue.length})</Text>
        </TouchableOpacity>

        <View style={{ height: spacing.xl }} />
      </ScrollView>

      {/* Player Queue Modal */}
      <Modal visible={queueModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Players Remaining</Text>
              <TouchableOpacity onPress={() => setQueueModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={playerQueue}
              keyExtractor={p => String(p.id)}
              renderItem={({ item }) => (
                <View style={styles.queueItem}>
                  <Text style={styles.queueItemName}>{item.name}</Text>
                  <Text style={styles.queueItemMeta}>{item.cricket_position} · ₹{item.base_price}</Text>
                </View>
              )}
              ListEmptyComponent={<Text style={styles.emptyQueue}>No more players</Text>}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primaryDark },
  banner: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, padding: spacing.xl, alignItems: 'center', justifyContent: 'center' },
  bannerText: { fontSize: typography.sizes.xxxl, fontWeight: typography.weights.extrabold, color: colors.textLight, textAlign: 'center' },
  playerSection: { alignItems: 'center', paddingTop: spacing.xl, paddingBottom: spacing.lg },
  playerAvatar: { marginBottom: spacing.md },
  playerName: { fontSize: typography.sizes.xxl, fontWeight: typography.weights.extrabold, color: colors.textLight, textAlign: 'center' },
  positionBadge: { backgroundColor: colors.secondary, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 20, marginTop: spacing.sm },
  positionText: { color: colors.textLight, fontWeight: typography.weights.bold, fontSize: typography.sizes.sm },
  basePriceLabel: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.7)', marginTop: spacing.sm },
  bidSection: { alignItems: 'center', paddingVertical: spacing.md, backgroundColor: 'rgba(0,0,0,0.3)' },
  currentBidAmount: { fontSize: 56, fontWeight: typography.weights.extrabold, color: colors.textLight },
  winningTeamBadge: { paddingHorizontal: spacing.xl, paddingVertical: spacing.xs, borderRadius: 20, marginTop: spacing.xs },
  winningTeamText: { color: colors.textLight, fontWeight: typography.weights.bold, fontSize: typography.sizes.base },
  bidCountText: { fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.5)', marginTop: spacing.xs },
  teamsRow: { flexDirection: 'row', padding: spacing.md, gap: spacing.sm },
  teamBudgetBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: spacing.sm, borderWidth: 1, borderColor: 'transparent' },
  teamBudgetName: { fontSize: typography.sizes.xs, fontWeight: typography.weights.bold, marginBottom: spacing.xs, textAlign: 'center' },
  budgetBar: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  budgetFill: { height: '100%', borderRadius: 3 },
  teamBudgetText: { fontSize: typography.sizes.xs, color: colors.textLight, textAlign: 'center' },
  bidControls: { backgroundColor: colors.surface, margin: spacing.md, borderRadius: 12, padding: spacing.lg },
  bidControlsTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.text, marginBottom: 4 },
  currentBidSmall: { fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: spacing.md },
  quickBidRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  quickBidBtn: { flex: 1, backgroundColor: colors.primaryLight, borderRadius: 8, padding: spacing.md, alignItems: 'center' },
  quickBidText: { color: colors.textLight, fontWeight: typography.weights.extrabold, fontSize: typography.sizes.lg },
  customBidRow: { flexDirection: 'row', gap: spacing.sm },
  customBidInput: { flex: 1, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: spacing.md, fontSize: typography.sizes.base, color: colors.text },
  bidBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: spacing.xl, alignItems: 'center', justifyContent: 'center' },
  bidBtnDisabled: { opacity: 0.5 },
  bidBtnText: { color: colors.textLight, fontWeight: typography.weights.extrabold, fontSize: typography.sizes.lg },
  adminControls: { flexDirection: 'row', gap: spacing.md, margin: spacing.md },
  soldBtn: { flex: 1, backgroundColor: colors.success, borderRadius: 12, paddingVertical: spacing.lg, alignItems: 'center' },
  soldBtnText: { color: colors.textLight, fontWeight: typography.weights.extrabold, fontSize: typography.sizes.xl },
  unsoldBtn: { flex: 1, backgroundColor: colors.error, borderRadius: 12, paddingVertical: spacing.lg, alignItems: 'center' },
  unsoldBtnText: { color: colors.textLight, fontWeight: typography.weights.extrabold, fontSize: typography.sizes.xl },
  viewerNote: { margin: spacing.md, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: spacing.md, alignItems: 'center' },
  viewerNoteText: { color: 'rgba(255,255,255,0.7)', fontSize: typography.sizes.sm },
  queueBtn: { margin: spacing.md, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: spacing.md, alignItems: 'center' },
  queueBtnText: { color: colors.textLight, fontWeight: typography.weights.semibold, fontSize: typography.sizes.sm },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalBox: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '70%', padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.text },
  modalClose: { fontSize: typography.sizes.xl, color: colors.textSecondary, padding: spacing.sm },
  queueItem: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  queueItemName: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.text },
  queueItemMeta: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  emptyQueue: { textAlign: 'center', color: colors.textSecondary, padding: spacing.xl },
});
