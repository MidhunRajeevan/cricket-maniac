import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Avatar } from '../../components/common/Avatar';
import { Spinner } from '../../components/common/Spinner';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Button } from '../../components/common/Button';
import { getTeamById, getTeamSquad } from '../../api/teams.api';
import { formatCurrency } from '../../utils/formatters';

const TEAM_THEME = {
  alpha: { banner: 'bg-red-600', badge: 'bg-red-100 text-red-700', bar: 'red' },
  beta: { banner: 'bg-teal-600', badge: 'bg-teal-100 text-teal-700', bar: 'green' },
  gamma: { banner: 'bg-blue-600', badge: 'bg-blue-100 text-blue-700', bar: 'blue' },
};

function resolveTheme(team) {
  const key = (team?.short_name || team?.name || '').toLowerCase();
  return TEAM_THEME[key] || TEAM_THEME.gamma;
}

export default function TeamDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState(null);
  const [squad, setSquad] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [teamRes, squadRes] = await Promise.allSettled([
        getTeamById(id),
        getTeamSquad(id),
      ]);

      if (teamRes.status === 'fulfilled') {
        const t = teamRes.value.data.data?.team || teamRes.value.data.data;
        setTeam(t);
      } else {
        toast.error('Failed to load team details.');
      }

      if (squadRes.status === 'fulfilled') {
        const s =
          squadRes.value.data.data?.squad ||
          squadRes.value.data.data?.members ||
          squadRes.value.data.data ||
          [];
        setSquad(Array.isArray(s) ? s : []);
      }
    } catch (err) {
      toast.error('Failed to load team.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <Layout title="Team Details">
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" text="Loading team..." />
        </div>
      </Layout>
    );
  }

  if (!team) {
    return (
      <Layout title="Team Details">
        <div className="text-center py-20 text-gray-500">Team not found.</div>
      </Layout>
    );
  }

  const theme = resolveTheme(team);
  const budgetTotal = Number(team.budget_total ?? 1000);
  const budgetSpent = Number(team.budget_spent ?? 0);
  const budgetRemaining = budgetTotal - budgetSpent;
  const pct =
    budgetTotal > 0 ? Math.round((budgetSpent / budgetTotal) * 100) : 0;

  const matchesPlayed =
    team.matches_played ?? (team.wins ?? 0) + (team.losses ?? 0) + (team.draws ?? 0);

  return (
    <Layout title="Team Details">
      {/* Back */}
      <div className="mb-5">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <span>←</span>
          Back to Teams
        </button>
      </div>

      {/* Team header */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-5">
        <div className={`h-3 ${theme.banner}`} />
        <div className="p-6 flex items-center gap-5">
          {/* Team initial badge */}
          <div
            className={`w-16 h-16 rounded-xl ${theme.banner} flex items-center justify-center flex-shrink-0`}
          >
            <span className="text-2xl font-extrabold text-white">
              {(team.short_name || team.name || '?')[0].toUpperCase()}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold text-gray-900">{team.name}</h2>
              {team.short_name && (
                <span
                  className={`text-xs font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${theme.badge}`}
                >
                  {team.short_name}
                </span>
              )}
            </div>

            {/* Owner info */}
            <div className="flex items-center gap-2 mt-2">
              <Avatar
                src={team.owner_photo}
                name={team.owner_name || '?'}
                size="sm"
              />
              <div>
                <p className="text-xs text-gray-400">Team Owner</p>
                <p className="text-sm font-medium text-gray-700">
                  {team.owner_name || (
                    <span className="italic text-gray-400">Not assigned</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={fetchData}
          >
            🔄 Refresh
          </Button>
        </div>
      </div>

      {/* Budget + Stats row */}
      <div className="grid grid-cols-2 gap-5 mb-5">
        {/* Budget card */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Budget Overview
          </h3>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              {
                label: 'Total',
                value: formatCurrency(budgetTotal),
                color: 'text-gray-800',
              },
              {
                label: 'Spent',
                value: formatCurrency(budgetSpent),
                color: 'text-red-600',
              },
              {
                label: 'Remaining',
                value: formatCurrency(budgetRemaining),
                color: 'text-green-700',
              },
            ].map((b) => (
              <div
                key={b.label}
                className="text-center bg-gray-50 rounded-lg px-3 py-3"
              >
                <p className={`text-base font-bold ${b.color}`}>{b.value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{b.label}</p>
              </div>
            ))}
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Budget used</span>
              <span>{pct}%</span>
            </div>
            <ProgressBar
              value={pct}
              color={pct > 80 ? 'red' : theme.bar}
              height={3}
            />
          </div>
        </div>

        {/* Team stats */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Match Statistics
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: 'Matches Played',
                value: matchesPlayed,
                color: 'text-gray-800',
              },
              {
                label: 'Wins',
                value: team.wins ?? 0,
                color: 'text-green-700',
              },
              {
                label: 'Losses',
                value: team.losses ?? 0,
                color: 'text-red-600',
              },
              {
                label: 'Draws',
                value: team.draws ?? 0,
                color: 'text-gray-500',
              },
            ].map((s) => (
              <div
                key={s.label}
                className="text-center bg-gray-50 rounded-lg px-3 py-3"
              >
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Squad table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-700">
            Squad
          </h3>
          <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-2.5 py-0.5 font-medium">
            {squad.length} player{squad.length !== 1 ? 's' : ''}
          </span>
        </div>

        {squad.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">
            No players in the squad yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Player
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Position
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Bid Price
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Batting
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Bowling
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {squad.map((player, i) => (
                  <tr
                    key={player.id || player.member_id || i}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={player.photo_url}
                          name={player.name || player.member_name}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-gray-800">
                            {player.name || player.member_name || '—'}
                          </p>
                          {player.jersey_number && (
                            <p className="text-xs text-gray-400">
                              #{player.jersey_number}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600 capitalize">
                      {player.position || '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-700 font-medium">
                      {player.bid_price != null
                        ? formatCurrency(player.bid_price)
                        : player.sold_price != null
                        ? formatCurrency(player.sold_price)
                        : '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-600 capitalize">
                      {player.batting_style || '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-600 capitalize">
                      {player.bowling_style || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
