import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
// import Button removed
import Avatar from '../../components/common/Avatar';
import ProgressBar from '../../components/common/ProgressBar';
import Spinner from '../../components/common/Spinner';
import { getAuctionById, sellPlayer, markUnsold } from '../../api/reports.api';
import { getToken } from '../../store/authStore';
import { formatCurrency } from '../../utils/formatters';
import { TEAM_COLORS } from '../../utils/constants';

function timeAgo(isoString) {
  if (!isoString) return '';
  const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function LiveAuctionPage() {
  const { id: auctionId } = useParams();
  const navigate = useNavigate();
  const socketRef = useRef(null);
  const bannerTimerRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [auction, setAuction] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [currentBid, setCurrentBid] = useState(0);
  const [winningTeam, setWinningTeam] = useState(null);
  const [bidHistory, setBidHistory] = useState([]);
  const [playerQueue, setPlayerQueue] = useState([]);
  const [teams, setTeams] = useState([]);
  const [bidCount, setBidCount] = useState(0);

  // SOLD / UNSOLD banner
  const [banner, setBanner] = useState(null); // 'sold' | 'unsold' | null

  const [actionLoading, setActionLoading] = useState('');

  const showBanner = (type) => {
    setBanner(type);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setBanner(null), 2000);
  };

  const fetchAuction = async () => {
    try {
      setLoading(true);
      const res = await getAuctionById(auctionId);
      const data = res.data?.data || res.data;
      setAuction(data.auction || data);
      setCurrentPlayer(data.currentPlayer || null);
      const winningBid = data.currentBids?.[0] || null;
      setCurrentBid(winningBid?.amount || data.currentPlayer?.base_price || 0);
      setWinningTeam(winningBid ? { name: winningBid.team_name, id: winningBid.team_id } : null);
      setPlayerQueue(data.playerQueue || []);
      setTeams(data.teams || []);
      setBidHistory((data.currentBids || []).map(b => ({ ...b, placed_at: b.created_at })));
      setBidCount(data.currentBids?.length || 0);
    } catch {
      toast.error('Failed to load auction');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuction();
  }, [auctionId]); // eslint-disable-line

  // Socket.io
  useEffect(() => {
    const token = getToken();
    socketRef.current = io('http://localhost:3000', { auth: { token } });

    socketRef.current.emit('auction:join', auctionId);

    socketRef.current.on('auction:bid_placed', (data) => {
      setCurrentBid(data.amount);
      setWinningTeam({ name: data.teamName, id: data.teamId });
      setBidCount((c) => c + 1);
      setBidHistory((prev) => [
        { team_name: data.teamName, amount: data.amount, placed_at: new Date().toISOString() },
        ...prev,
      ]);
    });

    socketRef.current.on('auction:player_sold', (data) => {
      showBanner('sold');
      toast.success(`${data.playerName || 'Player'} SOLD for ${formatCurrency(data.amount)}!`);
      setTimeout(() => {
        setCurrentPlayer(data.nextPlayer || null);
        setCurrentBid(data.nextPlayer?.base_price || 0);
        setWinningTeam(null);
        setBidCount(0);
        setBidHistory([]);
        setPlayerQueue((prev) => prev.filter((p) => p.id !== data.playerId));
        setTeams(data.teams || teams);
      }, 2200);
    });

    socketRef.current.on('auction:player_unsold', (data) => {
      showBanner('unsold');
      setTimeout(() => {
        setCurrentPlayer(data.nextPlayer || null);
        setCurrentBid(data.nextPlayer?.base_price || 0);
        setWinningTeam(null);
        setBidCount(0);
        setBidHistory([]);
        setPlayerQueue((prev) => prev.filter((p) => p.id !== data.playerId));
      }, 2200);
    });

    socketRef.current.on('auction:completed', () => {
      toast.success('Auction completed!');
      navigate('/bidding');
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('auction:leave', auctionId);
        socketRef.current.disconnect();
      }
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [auctionId]); // eslint-disable-line

  const handleSell = async () => {
    if (!currentPlayer) return;
    try {
      setActionLoading('sell');
      await sellPlayer(auctionId, { auctionPlayerId: currentPlayer.id });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to mark as sold');
    } finally {
      setActionLoading('');
    }
  };

  const handleUnsold = async () => {
    if (!currentPlayer) return;
    try {
      setActionLoading('unsold');
      await markUnsold(auctionId, { auctionPlayerId: currentPlayer.id });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to mark as unsold');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) {
    return (
      <Layout title="Live Auction">
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Live Auction">
      {/* SOLD / UNSOLD Banner Overlay */}
      {banner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div
            className={`px-16 py-10 rounded-3xl shadow-2xl transform animate-bounce ${
              banner === 'sold'
                ? 'bg-green-500 text-white'
                : 'bg-red-500 text-white'
            }`}
          >
            <p className="text-6xl font-black text-center tracking-widest">
              {banner === 'sold' ? '✓ SOLD!' : '✗ UNSOLD'}
            </p>
          </div>
        </div>
      )}

      {/* Page title */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Live Auction</h1>
          <p className="text-sm text-gray-500">Season {auction?.season}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
          <span className="text-sm text-green-600 font-semibold">LIVE</span>
        </div>
      </div>

      {/* 3-column grid */}
      <div className="grid grid-cols-4 gap-4 min-h-[70vh]">

        {/* LEFT: Player queue */}
        <div className="col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-700 text-sm">Players Remaining</h2>
            <p className="text-2xl font-black text-gray-900 mt-0.5">{playerQueue.length}</p>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
            {playerQueue.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-8">Queue empty</p>
            ) : (
              playerQueue.map((player, idx) => (
                <div key={player.id || idx} className="px-4 py-3">
                  <p className="text-sm font-semibold text-gray-800 truncate">{player.name}</p>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-xs text-gray-400 capitalize">{player.position}</span>
                    <span className="text-xs font-medium text-indigo-600">
                      {formatCurrency(player.base_price)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* CENTER: Main auction display */}
        <div className="col-span-2 flex flex-col gap-4">

          {/* Current player card */}
          <div className="bg-gray-900 rounded-xl shadow-lg p-8 flex flex-col items-center text-center relative overflow-hidden">
            {/* Background gradient accent */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 to-purple-900/40 pointer-events-none" />

            {currentPlayer ? (
              <>
                <Avatar
                  name={currentPlayer.name}
                  src={currentPlayer.avatar_url}
                  size="xl"
                  className="w-20 h-20 text-2xl mb-4 ring-4 ring-indigo-400 ring-offset-2 ring-offset-gray-900"
                />
                <h2 className="text-2xl font-black text-white mb-2">{currentPlayer.name}</h2>
                <span className="px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-semibold uppercase tracking-wide mb-3">
                  {currentPlayer.position?.replace(/_/g, ' ')}
                </span>
                <p className="text-gray-400 text-sm">
                  Base Price:{' '}
                  <span className="text-yellow-400 font-bold text-base">
                    {formatCurrency(currentPlayer.base_price)}
                  </span>
                </p>
              </>
            ) : (
              <div className="py-8">
                <p className="text-gray-400 text-lg">Waiting for next player...</p>
              </div>
            )}
          </div>

          {/* Current bid display */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
            <p className="text-xs text-gray-400 uppercase tracking-widest mb-2 font-medium">
              Current Bid
            </p>
            <p className="text-5xl font-black text-gray-900 tabular-nums">
              {formatCurrency(currentBid)}
            </p>

            {winningTeam && (
              <div className="flex items-center justify-center gap-2 mt-3">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: TEAM_COLORS[winningTeam.name] || '#6366f1' }}
                />
                <span className="font-bold text-base text-gray-800">{winningTeam.name}</span>
                <span className="text-xs text-gray-400">leading</span>
              </div>
            )}

            <p className="text-sm text-gray-400 mt-2">
              <span className="font-semibold text-gray-600">{bidCount}</span>{' '}
              {bidCount === 1 ? 'bid' : 'bids'} placed
            </p>
          </div>

          {/* Admin controls */}
          {currentPlayer && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleSell}
                disabled={actionLoading === 'sell'}
                className="w-full py-5 rounded-xl text-white font-black text-xl bg-green-500 hover:bg-green-600 active:scale-95 transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === 'sell' ? (
                  <Spinner className="w-5 h-5" />
                ) : (
                  <>✓ SOLD</>
                )}
              </button>
              <button
                onClick={handleUnsold}
                disabled={actionLoading === 'unsold'}
                className="w-full py-5 rounded-xl text-white font-black text-xl bg-red-500 hover:bg-red-600 active:scale-95 transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === 'unsold' ? (
                  <Spinner className="w-5 h-5" />
                ) : (
                  <>✗ UNSOLD</>
                )}
              </button>
            </div>
          )}
        </div>

        {/* RIGHT: Team budgets + Bid history */}
        <div className="col-span-1 flex flex-col gap-4">

          {/* Team budgets */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-700 text-sm mb-3">Team Budgets</h2>
            <div className="space-y-4">
              {teams.map((team) => {
                const color = TEAM_COLORS[team.name] || '#6366f1';
                const total = team.total_budget || 1;
                const remaining = team.remaining_budget ?? total;
                const used = total - remaining;
                const pct = Math.round((used / total) * 100);
                const isWinning = winningTeam?.id === team.id || winningTeam?.name === team.name;

                return (
                  <div
                    key={team.id}
                    className={`rounded-lg p-3 border-2 transition-all ${
                      isWinning ? 'border-green-400 bg-green-50' : 'border-gray-100 bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-semibold text-gray-800 truncate">
                        {team.name}
                      </span>
                      {isWinning && (
                        <span className="ml-auto text-xs bg-green-200 text-green-800 px-1.5 py-0.5 rounded-full font-medium">
                          Winning
                        </span>
                      )}
                    </div>
                    <p className="text-base font-black text-gray-900 mb-1.5">
                      {formatCurrency(remaining)}
                    </p>
                    <ProgressBar
                      value={pct}
                      className="h-1.5"
                      color={pct > 80 ? 'red' : pct > 50 ? 'yellow' : 'green'}
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      of {formatCurrency(total)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bid history feed */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-col">
            <h2 className="font-semibold text-gray-700 text-sm mb-3">Bid History</h2>
            <div className="max-h-64 overflow-y-auto space-y-2 flex-1">
              {bidHistory.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No bids yet</p>
              ) : (
                bidHistory.map((bid, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                      idx === 0 ? 'bg-green-50 border border-green-200' : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor: TEAM_COLORS[bid.team_name] || '#6366f1',
                        }}
                      />
                      <span className="text-xs font-semibold text-gray-700 truncate max-w-[80px]">
                        {bid.team_name}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-gray-900">
                        {formatCurrency(bid.amount)}
                      </p>
                      <p className="text-xs text-gray-400">{timeAgo(bid.placed_at)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
