import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import Button from '../../components/common/Button';
// import Badge removed
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllMatches, startMatch } from '../../api/matches.api';
import { formatDateTime } from '../../utils/formatters';

const TABS = [
  { label: 'Upcoming', value: 'scheduled' },
  { label: 'Live', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
];

export default function MatchesPage() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('scheduled');
  const [tossModal, setTossModal] = useState({ open: false, match: null });
  const [summaryModal, setSummaryModal] = useState({ open: false, match: null });
  const [tossWinnerId, setTossWinnerId] = useState('');
  const [tossDecision, setTossDecision] = useState('bat');
  const [startingMatch, setStartingMatch] = useState(false);

  const fetchMatches = async () => {
    try {
      setLoading(true);
      const res = await getAllMatches({ limit: 50 });
      setMatches(res.data?.data?.matches || []);
    } catch (err) {
      toast.error('Failed to load matches');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  const filteredMatches = matches.filter((m) => m.status === activeTab);

  const openTossModal = (match) => {
    setTossWinnerId(match.team_a_id || '');
    setTossDecision('bat');
    setTossModal({ open: true, match });
  };

  const handleStartMatch = async () => {
    if (!tossWinnerId) {
      toast.error('Please select a toss winner');
      return;
    }
    try {
      setStartingMatch(true);
      await startMatch(tossModal.match.id, {
        toss_winner_id: tossWinnerId,
        toss_decision: tossDecision,
      });
      toast.success('Match started!');
      setTossModal({ open: false, match: null });
      fetchMatches();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to start match');
    } finally {
      setStartingMatch(false);
    }
  };

  const formatBadgeStatus = (status) => {
    const map = {
      scheduled: 'Upcoming',
      in_progress: 'Live',
      completed: 'Completed',
    };
    return map[status] || status;
  };

  return (
    <Layout title="Matches">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Matches</h1>
          <p className="text-sm text-gray-500 mt-1">Manage all club matches</p>
        </div>
        <Button onClick={() => navigate('/matches/create')}>+ Create Match</Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {TABS.map((tab) => {
          const count = matches.filter((m) => m.status === tab.value).length;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === tab.value
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
              <span
                className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${
                  activeTab === tab.value
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : filteredMatches.length === 0 ? (
        <EmptyState
          title={`No ${TABS.find((t) => t.value === activeTab)?.label} Matches`}
          message="No matches found in this category."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              onStartMatch={() => openTossModal(match)}
              onUpdateScore={() =>
                navigate(`/matches/${match.id}/score`, { state: { match } })
              }
              onViewSummary={() => setSummaryModal({ open: true, match })}
              formatBadgeStatus={formatBadgeStatus}
            />
          ))}
        </div>
      )}

      {/* Toss Modal */}
      <Modal
        isOpen={tossModal.open}
        onClose={() => setTossModal({ open: false, match: null })}
        title="Start Match — Toss"
      >
        {tossModal.match && (
          <div className="space-y-5">
            <p className="text-sm text-gray-600">
              {tossModal.match.title} —{' '}
              <span className="font-medium">
                {tossModal.match.team_a_name} vs {tossModal.match.team_b_name}
              </span>
            </p>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Toss Winner</p>
              <div className="flex gap-3">
                {[
                  { id: tossModal.match.team_a_id, name: tossModal.match.team_a_name },
                  { id: tossModal.match.team_b_id, name: tossModal.match.team_b_name },
                ].map((team) => (
                  <label
                    key={team.id}
                    className={`flex-1 flex items-center gap-2 border-2 rounded-lg px-4 py-3 cursor-pointer transition-all ${
                      tossWinnerId === team.id
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="toss_winner"
                      value={team.id}
                      checked={tossWinnerId === team.id}
                      onChange={() => setTossWinnerId(team.id)}
                      className="accent-indigo-600"
                    />
                    <span className="text-sm font-medium">{team.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Decision</p>
              <div className="flex gap-3">
                {['bat', 'bowl'].map((dec) => (
                  <label
                    key={dec}
                    className={`flex-1 flex items-center gap-2 border-2 rounded-lg px-4 py-3 cursor-pointer transition-all ${
                      tossDecision === dec
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="toss_decision"
                      value={dec}
                      checked={tossDecision === dec}
                      onChange={() => setTossDecision(dec)}
                      className="accent-indigo-600"
                    />
                    <span className="text-sm font-medium capitalize">{dec} First</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setTossModal({ open: false, match: null })}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleStartMatch}
                disabled={startingMatch}
              >
                {startingMatch ? 'Starting...' : 'Start Match'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Summary Modal */}
      <Modal
        isOpen={summaryModal.open}
        onClose={() => setSummaryModal({ open: false, match: null })}
        title="Match Summary"
      >
        {summaryModal.match && (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-bold text-gray-900">{summaryModal.match.title}</h3>
              <p className="text-sm text-gray-500">
                {summaryModal.match.team_a_name} vs {summaryModal.match.team_b_name}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-sm text-gray-500 mb-1">{summaryModal.match.team_a_name}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summaryModal.match.team_a_score ?? '—'}/{summaryModal.match.team_a_wickets ?? '—'}
                </p>
                <p className="text-xs text-gray-500">
                  {summaryModal.match.team_a_overs ?? '—'} overs
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-sm text-gray-500 mb-1">{summaryModal.match.team_b_name}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summaryModal.match.team_b_score ?? '—'}/{summaryModal.match.team_b_wickets ?? '—'}
                </p>
                <p className="text-xs text-gray-500">
                  {summaryModal.match.team_b_overs ?? '—'} overs
                </p>
              </div>
            </div>

            {summaryModal.match.result && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 text-center">
                <p className="text-sm text-indigo-700 font-medium">Result</p>
                <p className="text-base font-bold text-indigo-900 mt-1">
                  {summaryModal.match.result}
                </p>
              </div>
            )}

            {summaryModal.match.man_of_match_name && (
              <div className="flex items-center gap-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <span className="text-xl">🏆</span>
                <div>
                  <p className="text-xs text-yellow-700 font-medium">Man of the Match</p>
                  <p className="text-sm font-bold text-yellow-900">
                    {summaryModal.match.man_of_match_name}
                  </p>
                </div>
              </div>
            )}

            <div className="text-center text-xs text-gray-400">
              {formatDateTime(summaryModal.match.scheduled_at)} · {summaryModal.match.venue}
            </div>

            <Button
              className="w-full"
              onClick={() => setSummaryModal({ open: false, match: null })}
            >
              Close
            </Button>
          </div>
        )}
      </Modal>
    </Layout>
  );
}

function MatchCard({ match, onStartMatch, onUpdateScore, onViewSummary, formatBadgeStatus }) {
  const isLive = match.status === 'in_progress';
  const isCompleted = match.status === 'completed';
  const isScheduled = match.status === 'scheduled';

  const statusColors = {
    scheduled: 'text-blue-700 bg-blue-100',
    in_progress: 'text-green-700 bg-green-100',
    completed: 'text-gray-700 bg-gray-100',
  };

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border transition-shadow hover:shadow-md ${
        isLive ? 'border-green-300 ring-1 ring-green-200' : 'border-gray-200'
      }`}
    >
      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">
              {match.match_type?.replace(/_/g, ' ')}
            </p>
            <h3 className="font-semibold text-gray-900 truncate">{match.title}</h3>
          </div>
          <div className="flex items-center gap-2 ml-3 flex-shrink-0">
            {isLive && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs text-green-600 font-medium">LIVE</span>
              </span>
            )}
            <span
              className={`text-xs font-medium px-2 py-1 rounded-full ${
                statusColors[match.status] || 'text-gray-600 bg-gray-100'
              }`}
            >
              {formatBadgeStatus(match.status)}
            </span>
          </div>
        </div>

        {/* Teams */}
        <div className="flex items-center justify-center gap-3 my-4 py-3 bg-gray-50 rounded-lg">
          <span className="font-semibold text-gray-800 text-sm">{match.team_a_name}</span>
          {isLive || isCompleted ? (
            <div className="flex items-center gap-2 text-center">
              <span className="text-lg font-bold text-gray-900">
                {match.team_a_score ?? 0}/{match.team_a_wickets ?? 0}
              </span>
              <span className="text-gray-400 font-light">vs</span>
              <span className="text-lg font-bold text-gray-900">
                {match.team_b_score ?? 0}/{match.team_b_wickets ?? 0}
              </span>
            </div>
          ) : (
            <span className="text-gray-400 font-light">vs</span>
          )}
          <span className="font-semibold text-gray-800 text-sm">{match.team_b_name}</span>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-2 text-xs text-gray-500 mb-4">
          <span className="flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {formatDateTime(match.scheduled_at)}
          </span>
          {match.venue && (
            <span className="flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              {match.venue}
            </span>
          )}
          <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full font-medium">
            {match.format}
          </span>
        </div>

        {/* Actions */}
        <div className="pt-3 border-t border-gray-100">
          {isScheduled && (
            <Button className="w-full" onClick={onStartMatch}>
              Start Match
            </Button>
          )}
          {isLive && (
            <Button className="w-full" onClick={onUpdateScore}>
              Update Score
            </Button>
          )}
          {isCompleted && (
            <Button variant="secondary" className="w-full" onClick={onViewSummary}>
              View Summary
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
