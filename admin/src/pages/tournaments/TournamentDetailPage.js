import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Spinner } from '../../components/common/Spinner';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import {
  getTournamentSummary,
  publishTournament,
  approveTeam,
  rejectTeam,
  generateFixtures,
  addSponsor,
  addTournamentPlayers,
  getTournamentTeamPlayers,
} from '../../api/tournaments.api';
import { formatDate, formatCurrency } from '../../utils/formatters';

const TIER_CONFIG = {
  title: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  gold: { bg: 'bg-amber-100', text: 'text-amber-700' },
  silver: { bg: 'bg-gray-100', text: 'text-gray-700' },
  bronze: { bg: 'bg-orange-100', text: 'text-orange-700' },
};

const TIER_OPTIONS = [
  { value: 'title', label: 'Title' },
  { value: 'gold', label: 'Gold' },
  { value: 'silver', label: 'Silver' },
  { value: 'bronze', label: 'Bronze' },
];

export default function TournamentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  // Sponsor modal
  const [sponsorModal, setSponsorModal] = useState(false);
  const [sponsorForm, setSponsorForm] = useState({ name: '', amount: '', tier: 'gold' });
  const [sponsorLoading, setSponsorLoading] = useState(false);

  // Players modal
  const [playersModal, setPlayersModal] = useState(false);
  const [playersTargetTeam, setPlayersTargetTeam] = useState(null);
  const [teamPlayers, setTeamPlayers] = useState({});
  const [playerRows, setPlayerRows] = useState([{ name: '', phone: '', cricket_position: '', jersey_number: '', is_captain: false }]);
  const [savingPlayers, setSavingPlayers] = useState(false);

  const fetchTournament = async () => {
    try {
      setLoading(true);
      const res = await getTournamentSummary(id);
      const summary = res.data?.data || res.data;
      setTournament({
        ...(summary.tournament || summary),
        teams: summary.teams || [],
        fixtures: summary.fixtures || [],
        sponsors: summary.sponsors || [],
        stats: summary.stats || {},
      });
    } catch (err) {
      toast.error('Failed to load tournament');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournament();
  }, [id]);

  const handlePublish = async () => {
    try {
      setActionLoading('publish');
      await publishTournament(id);
      toast.success('Tournament published');
      fetchTournament();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to publish tournament');
    } finally {
      setActionLoading('');
    }
  };

  const handleApproveTeam = async (teamId) => {
    try {
      setActionLoading(`approve-${teamId}`);
      await approveTeam(id, teamId);
      toast.success('Team approved');
      fetchTournament();
    } catch (err) {
      toast.error('Failed to approve team');
    } finally {
      setActionLoading('');
    }
  };

  const handleRejectTeam = async (teamId) => {
    try {
      setActionLoading(`reject-${teamId}`);
      await rejectTeam(id, teamId);
      toast.success('Team rejected');
      fetchTournament();
    } catch (err) {
      toast.error('Failed to reject team');
    } finally {
      setActionLoading('');
    }
  };

  const handleGenerateFixtures = async () => {
    try {
      setActionLoading('fixtures');
      await generateFixtures(id, { format: 'round_robin' });
      toast.success('Fixtures generated successfully');
      fetchTournament();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to generate fixtures');
    } finally {
      setActionLoading('');
    }
  };

  const handleOpenPlayersModal = async (team) => {
    setPlayersTargetTeam(team);
    setPlayerRows([{ name: '', phone: '', cricket_position: '', jersey_number: '', is_captain: false }]);
    setPlayersModal(true);
    try {
      const res = await getTournamentTeamPlayers(team.id);
      setTeamPlayers(prev => ({ ...prev, [team.id]: res.data?.data || [] }));
    } catch {}
  };

  const handleAddPlayerRow = () => {
    setPlayerRows(rows => [...rows, { name: '', phone: '', cricket_position: '', jersey_number: '', is_captain: false }]);
  };

  const handlePlayerRowChange = (idx, field, val) => {
    setPlayerRows(rows => rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
  };

  const handleSavePlayers = async () => {
    const valid = playerRows.filter(r => r.name.trim());
    if (valid.length === 0) {
      toast.error('Add at least one player with a name');
      return;
    }
    setSavingPlayers(true);
    try {
      await addTournamentPlayers(playersTargetTeam.id, valid);
      toast.success(`${valid.length} players saved`);
      setPlayersModal(false);
      const res = await getTournamentTeamPlayers(playersTargetTeam.id);
      setTeamPlayers(prev => ({ ...prev, [playersTargetTeam.id]: res.data?.data || [] }));
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save players');
    } finally {
      setSavingPlayers(false);
    }
  };

  const handleAddSponsor = async () => {
    if (!sponsorForm.name.trim() || !sponsorForm.amount) {
      toast.error('Name and amount are required');
      return;
    }
    try {
      setSponsorLoading(true);
      await addSponsor(id, {
        name: sponsorForm.name,
        amount: Number(sponsorForm.amount),
        tier: sponsorForm.tier,
      });
      toast.success('Sponsor added');
      setSponsorModal(false);
      setSponsorForm({ name: '', amount: '', tier: 'gold' });
      fetchTournament();
    } catch (err) {
      toast.error('Failed to add sponsor');
    } finally {
      setSponsorLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Tournament Details">
        <div className="flex items-center justify-center py-32">
          <Spinner size="lg" text="Loading tournament..." />
        </div>
      </Layout>
    );
  }

  if (!tournament) {
    return (
      <Layout title="Tournament Details">
        <EmptyState icon="🏆" title="Tournament not found" />
      </Layout>
    );
  }

  const registeredTeams = tournament.registered_teams || tournament.teams || [];
  const fixtures = tournament.fixtures || [];
  const sponsors = tournament.sponsors || [];
  const approvedTeamCount = registeredTeams.filter(
    (t) => t.status === 'approved'
  ).length;
  const entryFeeTotal = registeredTeams
    .filter((t) => t.fee_paid)
    .reduce((acc) => acc + Number(tournament.entry_fee || 0), 0);

  return (
    <Layout title="Tournament Details">
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        {/* Tournament Header Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-gray-900">{tournament.name}</h1>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge status={tournament.status} label={tournament.status} />
                {tournament.format && (
                  <span className="inline-flex items-center rounded-full bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 uppercase tracking-wide">
                    {tournament.format.replace('_', ' ')}
                  </span>
                )}
              </div>
            </div>
            {tournament.status === 'draft' && (
              <Button
                onClick={handlePublish}
                loading={actionLoading === 'publish'}
                disabled={!!actionLoading}
              >
                Publish Tournament
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-gray-100">
            <InfoBlock label="Start Date" value={formatDate(tournament.start_date) || '—'} />
            <InfoBlock label="End Date" value={formatDate(tournament.end_date) || '—'} />
            <InfoBlock label="Venue" value={tournament.venue || '—'} />
            <InfoBlock label="Max Teams" value={tournament.max_teams ?? '—'} />
            <InfoBlock
              label="Entry Fee"
              value={Number(tournament.entry_fee) > 0 ? formatCurrency(tournament.entry_fee) : 'Free'}
            />
            {tournament.registration_deadline && (
              <InfoBlock
                label="Reg. Deadline"
                value={formatDate(tournament.registration_deadline)}
              />
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            title="Registered Teams"
            value={registeredTeams.length}
            icon="👥"
            color="blue"
          />
          <StatCard
            title="Fixtures"
            value={fixtures.length}
            icon="📋"
            color="orange"
          />
          <StatCard
            title="Entry Fee Total"
            value={formatCurrency(entryFeeTotal)}
            icon="💰"
            color="green"
          />
        </div>

        {/* Registered Teams */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-gray-900">Registered Teams</h2>
              <span className="bg-gray-100 text-gray-600 text-xs font-medium rounded-full px-2 py-0.5">
                {registeredTeams.length}
              </span>
            </div>
            {approvedTeamCount >= 2 && (
              <Button
                size="sm"
                onClick={handleGenerateFixtures}
                loading={actionLoading === 'fixtures'}
                disabled={!!actionLoading}
              >
                Generate Fixtures
              </Button>
            )}
          </div>

          {registeredTeams.length === 0 ? (
            <EmptyState icon="👥" title="No teams registered yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Team Name</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Fee Paid</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {registeredTeams.map((team) => (
                    <tr key={team.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 font-medium text-gray-900">{team.name || team.team_name}</td>
                      <td className="px-6 py-3 text-gray-600">{team.contact_name || '—'}</td>
                      <td className="px-6 py-3 text-gray-600">{team.phone || '—'}</td>
                      <td className="px-6 py-3">
                        {team.fee_paid ? (
                          <span className="text-green-700 font-medium">✓ Paid</span>
                        ) : (
                          <span className="text-gray-400">Unpaid</span>
                        )}
                      </td>
                      <td className="px-6 py-3">
                        <Badge status={team.status} label={team.status} />
                      </td>
                      <td className="px-6 py-3">
                        {team.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleApproveTeam(team.id)}
                              loading={actionLoading === `approve-${team.id}`}
                              disabled={!!actionLoading}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => handleRejectTeam(team.id)}
                              loading={actionLoading === `reject-${team.id}`}
                              disabled={!!actionLoading}
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Fixtures */}
        {fixtures.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Fixtures</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Round</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Match</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fixtures.map((fix) => (
                    <tr key={fix.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 text-gray-600">Round {fix.round}</td>
                      <td className="px-6 py-3 font-medium text-gray-900">
                        {fix.team1_name || fix.home_team} vs {fix.team2_name || fix.away_team}
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        {fix.scheduled_date ? formatDate(fix.scheduled_date) : '—'}
                      </td>
                      <td className="px-6 py-3">
                        <Badge status={fix.status} label={fix.status} />
                      </td>
                      <td className="px-6 py-3 text-gray-600">{fix.result || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tournament Players per Team */}
        {registeredTeams.filter(t => t.status === 'approved').length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Team Players</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {registeredTeams.filter(t => t.status === 'approved').map((team) => {
                const players = teamPlayers[team.id] || [];
                return (
                  <div key={team.id} className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{team.name || team.team_name}</h3>
                        <p className="text-xs text-gray-400">{players.length} player{players.length !== 1 ? 's' : ''} registered</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleOpenPlayersModal(team)}>
                        + Add Players
                      </Button>
                    </div>
                    {players.length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Name</th>
                              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Position</th>
                              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Phone</th>
                              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Captain</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {players.map((p) => (
                              <tr key={p.id}>
                                <td className="px-3 py-2 text-gray-500">{p.jersey_number ?? '—'}</td>
                                <td className="px-3 py-2 font-medium text-gray-900">{p.name}</td>
                                <td className="px-3 py-2 text-gray-500 capitalize">{p.cricket_position?.replace(/_/g, ' ') || '—'}</td>
                                <td className="px-3 py-2 text-gray-500">{p.phone || '—'}</td>
                                <td className="px-3 py-2">{p.is_captain ? <span className="text-yellow-600 font-semibold">★ Captain</span> : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sponsors */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Sponsors</h2>
            <Button size="sm" variant="outline" onClick={() => setSponsorModal(true)}>
              + Add Sponsor
            </Button>
          </div>

          {sponsors.length === 0 ? (
            <EmptyState icon="🤝" title="No sponsors yet" message="Add a sponsor to this tournament." />
          ) : (
            <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-3">
              {sponsors.map((s) => {
                const cfg = TIER_CONFIG[s.tier] || TIER_CONFIG.bronze;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${cfg.bg} ${cfg.text}`}
                      >
                        {s.tier}
                      </span>
                      <span className="text-sm font-medium text-gray-900">{s.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-700">
                      {formatCurrency(s.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Players Modal */}
      <Modal
        isOpen={playersModal}
        onClose={() => setPlayersModal(false)}
        title={`Add Players — ${playersTargetTeam?.name || playersTargetTeam?.team_name || ''}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Name *</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Phone</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Position</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Jersey #</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Captain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {playerRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => handlePlayerRowChange(idx, 'name', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="Full name"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={row.phone}
                        onChange={(e) => handlePlayerRowChange(idx, 'phone', e.target.value)}
                        className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="Phone"
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <select
                        value={row.cricket_position}
                        onChange={(e) => handlePlayerRowChange(idx, 'cricket_position', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">—</option>
                        <option value="batter">Batter</option>
                        <option value="bowler">Bowler</option>
                        <option value="all_rounder">All Rounder</option>
                        <option value="batting_all_rounder">Batting AR</option>
                        <option value="bowling_all_rounder">Bowling AR</option>
                        <option value="wicket_keeper">Wicket Keeper</option>
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number" min={1} max={99}
                        value={row.jersey_number}
                        onChange={(e) => handlePlayerRowChange(idx, 'jersey_number', e.target.value)}
                        className="w-16 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="#"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={row.is_captain}
                        onChange={(e) => handlePlayerRowChange(idx, 'is_captain', e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={handleAddPlayerRow}
            className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
          >
            + Add another player
          </button>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button variant="outline" onClick={() => setPlayersModal(false)} disabled={savingPlayers}>Cancel</Button>
            <Button onClick={handleSavePlayers} loading={savingPlayers}>Save Players</Button>
          </div>
        </div>
      </Modal>

      {/* Add Sponsor Modal */}
      <Modal
        isOpen={sponsorModal}
        onClose={() => {
          setSponsorModal(false);
          setSponsorForm({ name: '', amount: '', tier: 'gold' });
        }}
        title="Add Sponsor"
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label="Sponsor Name"
            type="text"
            placeholder="e.g. SportZone India"
            value={sponsorForm.name}
            onChange={(e) => setSponsorForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              Amount (₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₹</span>
              <input
                type="number"
                min={0}
                value={sponsorForm.amount}
                onChange={(e) => setSponsorForm((p) => ({ ...p, amount: e.target.value }))}
                className="w-full pl-7 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent"
                placeholder="50000"
              />
            </div>
          </div>
          <Select
            label="Tier"
            options={TIER_OPTIONS}
            value={sponsorForm.tier}
            onChange={(e) => setSponsorForm((p) => ({ ...p, tier: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              variant="outline"
              onClick={() => {
                setSponsorModal(false);
                setSponsorForm({ name: '', amount: '', tier: 'gold' });
              }}
              disabled={sponsorLoading}
            >
              Cancel
            </Button>
            <Button onClick={handleAddSponsor} loading={sponsorLoading}>
              Add Sponsor
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}

function InfoBlock({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-sm font-semibold text-gray-800 mt-0.5">{value}</p>
    </div>
  );
}
