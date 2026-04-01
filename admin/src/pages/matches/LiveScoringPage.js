import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import { getMatchById, updateScore, recordResult } from '../../api/matches.api';
import { getAllMembers } from '../../api/members.api';
import { getToken } from '../../store/authStore';

export default function LiveScoringPage() {
  const { id: matchId } = useParams();
  const location = useLocation();
  const socketRef = useRef(null);

  const [match, setMatch] = useState(location.state?.match || null);
  const [loading, setLoading] = useState(!location.state?.match);

  // Score update state
  const [battingTeamId, setBattingTeamId] = useState('');
  const [scoreForm, setScoreForm] = useState({ runs: '', wickets: '', overs: '' });
  const [scoreErrors, setScoreErrors] = useState({});
  const [updatingScore, setUpdatingScore] = useState(false);

  // Result modal state
  const [resultModal, setResultModal] = useState(false);
  const [winnerType, setWinnerType] = useState('team_a');
  const [motmQuery, setMotmQuery] = useState('');
  const [motmSelected, setMotmSelected] = useState(null);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [submittingResult, setSubmittingResult] = useState(false);

  const filteredMembers = members.filter((m) =>
    m.name?.toLowerCase().includes(motmQuery.toLowerCase())
  );

  // Fetch match if not in state
  useEffect(() => {
    if (!match) {
      const fetch = async () => {
        try {
          const res = await getMatchById(matchId);
          const data = res.data?.data || res.data;
          setMatch(data);
          setBattingTeamId(data.team_a_id || '');
        } catch {
          toast.error('Failed to load match');
        } finally {
          setLoading(false);
        }
      };
      fetch();
    } else {
      setBattingTeamId(match.team_a_id || '');
    }
  }, [matchId]); // eslint-disable-line

  // Socket.io
  useEffect(() => {
    const token = getToken();
    socketRef.current = io('http://localhost:3000', {
      auth: { token },
    });

    socketRef.current.emit('match:join', matchId);

    socketRef.current.on('match:score_updated', (data) => {
      setMatch((prev) => ({ ...prev, ...data }));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [matchId]);

  // Load members for MoTM search
  const openResultModal = async () => {
    setResultModal(true);
    if (members.length === 0) {
      try {
        setMembersLoading(true);
        const res = await getAllMembers({ limit: 200 });
        setMembers(res.data?.data || res.data || []);
      } catch {
        toast.error('Failed to load members');
      } finally {
        setMembersLoading(false);
      }
    }
  };

  const validateScore = () => {
    const errs = {};
    if (scoreForm.runs === '' || isNaN(Number(scoreForm.runs))) errs.runs = 'Enter valid runs';
    if (
      scoreForm.wickets === '' ||
      isNaN(Number(scoreForm.wickets)) ||
      Number(scoreForm.wickets) < 0 ||
      Number(scoreForm.wickets) > 10
    )
      errs.wickets = '0–10';
    if (scoreForm.overs === '' || isNaN(Number(scoreForm.overs))) errs.overs = 'Enter valid overs';
    setScoreErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleUpdateScore = async () => {
    if (!validateScore()) return;
    try {
      setUpdatingScore(true);
      const res = await updateScore(matchId, {
        team_id: battingTeamId,
        runs: Number(scoreForm.runs),
        wickets: Number(scoreForm.wickets),
        overs: Number(scoreForm.overs),
      });
      const updated = res.data?.data || res.data;
      setMatch((prev) => ({ ...prev, ...updated }));
      toast.success('Score updated!');
      setScoreForm({ runs: '', wickets: '', overs: '' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update score');
    } finally {
      setUpdatingScore(false);
    }
  };

  const handleRecordResult = async () => {
    try {
      setSubmittingResult(true);
      const winner_id =
        winnerType === 'team_a'
          ? match.team_a_id
          : winnerType === 'team_b'
          ? match.team_b_id
          : null;

      await recordResult(matchId, {
        winner_id,
        is_draw: winnerType === 'draw',
        man_of_match_id: motmSelected?.id || null,
      });
      toast.success('Result recorded!');
      setResultModal(false);
      const res = await getMatchById(matchId);
      setMatch(res.data?.data || res.data);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to record result');
    } finally {
      setSubmittingResult(false);
    }
  };

  const switchInnings = () => {
    if (!match) return;
    const nextTeam =
      battingTeamId === match.team_a_id ? match.team_b_id : match.team_a_id;
    setBattingTeamId(nextTeam);
    toast.success(
      `Switched innings — ${
        nextTeam === match.team_a_id ? match.team_a_name : match.team_b_name
      } batting`
    );
  };

  if (loading) {
    return (
      <Layout title="Live Scoring">
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </Layout>
    );
  }

  if (!match) {
    return (
      <Layout title="Live Scoring">
        <div className="text-center py-20 text-gray-500">Match not found.</div>
      </Layout>
    );
  }

  const teamABatting = battingTeamId === match.team_a_id;

  return (
    <Layout title="Live Scoring">
      {/* Match header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-gray-900">
              {match.team_a_name} vs {match.team_b_name}
            </h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
              {match.format}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs text-green-600 font-semibold">LIVE</span>
            </span>
          </div>
          {match.venue && (
            <p className="text-sm text-gray-500 flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              {match.venue}
            </p>
          )}
        </div>
        <Button onClick={openResultModal} variant="secondary">
          Record Result
        </Button>
      </div>

      {/* Scoreboard */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {[
          {
            team: match.team_a_name,
            teamId: match.team_a_id,
            score: match.team_a_score,
            wickets: match.team_a_wickets,
            overs: match.team_a_overs,
            batting: teamABatting,
          },
          {
            team: match.team_b_name,
            teamId: match.team_b_id,
            score: match.team_b_score,
            wickets: match.team_b_wickets,
            overs: match.team_b_overs,
            batting: !teamABatting,
          },
        ].map((side) => (
          <div
            key={side.teamId}
            className={`bg-white rounded-xl shadow-sm border-2 p-6 text-center transition-all ${
              side.batting
                ? 'border-green-400 ring-2 ring-green-100'
                : 'border-gray-200'
            }`}
          >
            <div className="flex items-center justify-center gap-2 mb-3">
              {side.batting && (
                <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
              )}
              <p className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                {side.team}
              </p>
              {side.batting && (
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                  Batting
                </span>
              )}
            </div>
            <p className="text-5xl font-black text-gray-900 tabular-nums leading-none">
              {side.score ?? 0}
              <span className="text-3xl text-gray-400 font-semibold">
                /{side.wickets ?? 0}
              </span>
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {side.overs ?? '0.0'} overs
            </p>
          </div>
        ))}
      </div>

      {/* Score update panel + Switch Innings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
            Update Score
          </h2>

          {/* Batting team toggle */}
          <div className="mb-5">
            <p className="text-sm font-medium text-gray-600 mb-2">Batting Team</p>
            <div className="flex gap-2">
              {[
                { id: match.team_a_id, name: match.team_a_name },
                { id: match.team_b_id, name: match.team_b_name },
              ].map((team) => (
                <button
                  key={team.id}
                  onClick={() => setBattingTeamId(team.id)}
                  className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold border-2 transition-all ${
                    battingTeamId === team.id
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {team.name}
                </button>
              ))}
            </div>
          </div>

          {/* Score inputs */}
          <div className="grid grid-cols-3 gap-4 mb-5">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Runs</label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={scoreForm.runs}
                onChange={(e) =>
                  setScoreForm((p) => ({ ...p, runs: e.target.value }))
                }
                className={`w-full px-3 py-2 border rounded-lg text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  scoreErrors.runs ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {scoreErrors.runs && (
                <p className="mt-1 text-xs text-red-500">{scoreErrors.runs}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Wickets (0–10)</label>
              <input
                type="number"
                min="0"
                max="10"
                placeholder="0"
                value={scoreForm.wickets}
                onChange={(e) =>
                  setScoreForm((p) => ({ ...p, wickets: e.target.value }))
                }
                className={`w-full px-3 py-2 border rounded-lg text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  scoreErrors.wickets ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {scoreErrors.wickets && (
                <p className="mt-1 text-xs text-red-500">{scoreErrors.wickets}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Overs (e.g. 10.4)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="0.0"
                value={scoreForm.overs}
                onChange={(e) =>
                  setScoreForm((p) => ({ ...p, overs: e.target.value }))
                }
                className={`w-full px-3 py-2 border rounded-lg text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  scoreErrors.overs ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {scoreErrors.overs && (
                <p className="mt-1 text-xs text-red-500">{scoreErrors.overs}</p>
              )}
            </div>
          </div>

          <Button className="w-full" onClick={handleUpdateScore} disabled={updatingScore}>
            {updatingScore ? 'Updating...' : 'Update Score'}
          </Button>
        </div>

        {/* Switch innings */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col items-center justify-center gap-4">
          <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center">
            <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-700">Switch Innings</p>
            <p className="text-xs text-gray-500 mt-1">Change batting team</p>
          </div>
          <Button variant="secondary" className="w-full" onClick={switchInnings}>
            Switch Innings
          </Button>
        </div>
      </div>

      {/* Result Modal */}
      <Modal
        isOpen={resultModal}
        onClose={() => setResultModal(false)}
        title="Record Match Result"
      >
        <div className="space-y-5">
          {/* Final scores summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-xs text-gray-500">{match.team_a_name}</p>
              <p className="text-xl font-bold text-gray-900">
                {match.team_a_score ?? 0}/{match.team_a_wickets ?? 0}
              </p>
              <p className="text-xs text-gray-400">{match.team_a_overs ?? '0'} ov</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-xs text-gray-500">{match.team_b_name}</p>
              <p className="text-xl font-bold text-gray-900">
                {match.team_b_score ?? 0}/{match.team_b_wickets ?? 0}
              </p>
              <p className="text-xs text-gray-400">{match.team_b_overs ?? '0'} ov</p>
            </div>
          </div>

          {/* Winner selection */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Winner</p>
            <div className="space-y-2">
              {[
                { value: 'team_a', label: match.team_a_name },
                { value: 'team_b', label: match.team_b_name },
                { value: 'draw', label: 'Draw / No Result' },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-center gap-3 border-2 rounded-lg px-4 py-3 cursor-pointer transition-all ${
                    winnerType === opt.value
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="winner"
                    value={opt.value}
                    checked={winnerType === opt.value}
                    onChange={() => setWinnerType(opt.value)}
                    className="accent-indigo-600"
                  />
                  <span className="text-sm font-medium">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Man of the Match */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Man of the Match</p>
            <div className="relative">
              <input
                type="text"
                placeholder="Search player name..."
                value={motmQuery}
                onChange={(e) => {
                  setMotmQuery(e.target.value);
                  setMotmSelected(null);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {motmSelected && (
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <span className="text-xs text-green-600 font-medium">{motmSelected.name}</span>
                  <button
                    type="button"
                    onClick={() => { setMotmSelected(null); setMotmQuery(''); }}
                    className="text-gray-400 hover:text-gray-600 text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
            {membersLoading ? (
              <div className="flex justify-center py-3">
                <Spinner />
              </div>
            ) : motmQuery && !motmSelected && filteredMembers.length > 0 ? (
              <div className="mt-1 max-h-40 overflow-y-auto border border-gray-200 rounded-lg bg-white shadow-sm">
                {filteredMembers.slice(0, 8).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMotmSelected(m);
                      setMotmQuery(m.name);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                  >
                    {m.name}
                    <span className="ml-2 text-xs text-gray-400">{m.position}</span>
                  </button>
                ))}
              </div>
            ) : motmQuery && !motmSelected && filteredMembers.length === 0 ? (
              <p className="mt-1 text-xs text-gray-400 px-1">No players found</p>
            ) : null}
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setResultModal(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={handleRecordResult}
              disabled={submittingResult}
            >
              {submittingResult ? 'Saving...' : 'Confirm Result'}
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
