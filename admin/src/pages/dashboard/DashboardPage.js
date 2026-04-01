import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { StatCard } from '../../components/common/StatCard';
import { Spinner } from '../../components/common/Spinner';
import RevenueChart from '../../components/charts/RevenueChart';
import MemberGrowthChart from '../../components/charts/MemberGrowthChart';
import { getDashboard } from '../../api/reports.api';
import { formatCurrency } from '../../utils/formatters';

const REFRESH_INTERVAL = 60 * 1000; // 60 seconds

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const dashRes = await getDashboard();
      setData(dashRes.data.data);
    } catch (err) {
      toast.error('Failed to load dashboard data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <Layout title="Dashboard">
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" text="Loading dashboard..." />
        </div>
      </Layout>
    );
  }

  if (!data) return null;

  const members = data.members || {};
  const finances = data.finances || {};
  const matchStats = data.matches || {};
  const teams = data.teams || [];

  const tournamentTeamsCount = data.tournaments?.total_registered_teams ?? 0;

  return (
    <Layout title="Dashboard">
      {/* Pending approval alert */}
      {members.pending > 0 && (
        <div className="mb-5 flex items-center justify-between bg-yellow-50 border border-yellow-200 rounded-xl px-5 py-3.5">
          <span className="text-sm font-medium text-yellow-800">
            ⚠️ {members.pending} member{members.pending > 1 ? 's' : ''} waiting
            for approval
          </span>
          <button
            onClick={() => navigate('/members/pending')}
            className="ml-4 text-sm font-semibold text-yellow-700 underline underline-offset-2 hover:text-yellow-900 transition-colors"
          >
            Review Now
          </button>
        </div>
      )}

      {/* Row 1 — 4 stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        <StatCard
          title="Total Members"
          value={members.total ?? 0}
          subtitle={
            members.pending > 0 ? `${members.pending} pending` : undefined
          }
          icon="👥"
          color="green"
        />
        <StatCard
          title="This Month Revenue"
          value={formatCurrency(finances.total_collected_this_month ?? 0)}
          icon="💰"
          color="orange"
        />
        <StatCard
          title="Pending Approvals"
          value={members.pending ?? 0}
          icon="⏳"
          color={members.pending > 0 ? 'red' : 'green'}
        />
        <StatCard
          title="Pending Dues"
          value={formatCurrency(finances.pending_dues_amount ?? 0)}
          icon="⏳"
          color="yellow"
        />
      </div>

      {/* Row 2 — 3 stat cards */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <StatCard
          title="Total Matches"
          value={matchStats.total_matches ?? 0}
          icon="🏏"
          color="blue"
        />
        <StatCard
          title="Teams in Tournaments"
          value={tournamentTeamsCount}
          icon="🏆"
          color="purple"
        />
        <StatCard
          title="This Year Revenue"
          value={formatCurrency(finances.total_collected_this_year ?? 0)}
          icon="📊"
          color="green"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-5 mb-5">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">
            Monthly Revenue
          </h2>
          <RevenueChart data={finances.monthly_revenue || []} />
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">
            Member Growth
          </h2>
          <MemberGrowthChart data={members.monthly_growth || []} />
        </div>
      </div>

      {/* Teams overview */}
      {teams.length > 0 && (
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            Teams Overview
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {teams.map((team) => (
              <TeamOverviewCard key={team.id} team={team} />
            ))}
          </div>
        </div>
      )}

      {/* Recent payments */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-700">
            Recent Payments
          </h2>
        </div>
        <div className="py-12 text-center text-sm text-gray-400">
          View full transaction history in{' '}
          <button
            onClick={() => navigate('/payments')}
            className="text-green-700 underline hover:text-green-900"
          >
            Payments
          </button>
        </div>
      </div>
    </Layout>
  );
}

const TEAM_COLOR_MAP = {
  alpha: 'bg-red-600',
  beta: 'bg-teal-600',
  gamma: 'bg-blue-600',
};

function TeamOverviewCard({ team }) {
  const teamName = team.team_name || team.name || '';
  const colorKey = (team.short_name || teamName).toLowerCase();
  const bannerColor =
    TEAM_COLOR_MAP[colorKey] ||
    Object.values(TEAM_COLOR_MAP)[
      Math.abs(
        teamName.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
      ) % 3
    ];

  const budgetTotal = team.budget_total ?? 1000;
  const budgetSpent = team.budget_spent ?? 0;
  const pct = budgetTotal > 0 ? Math.round((budgetSpent / budgetTotal) * 100) : 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className={`h-2 ${bannerColor}`} />
      <div className="p-4">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h3 className="font-bold text-gray-900 text-base leading-tight">
              {teamName}
            </h3>
            {team.short_name && (
              <span className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                {team.short_name}
              </span>
            )}
          </div>
          <span className="text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5 font-medium ml-2 flex-shrink-0">
            {team.member_count ?? 0} players
          </span>
        </div>

        <p className="text-xs text-gray-500 mt-2 mb-3">
          <span className="font-medium text-gray-700">Owner: </span>
          {team.owner_name || team.owner?.name || (
            <span className="italic text-gray-400">No owner assigned</span>
          )}
        </p>

        {/* Budget */}
        <div className="mb-1">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Budget</span>
            <span>
              ₹{budgetSpent} spent of ₹{budgetTotal}
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${bannerColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* W/L */}
        {(team.wins !== undefined || team.losses !== undefined) && (
          <p className="text-xs text-gray-500 mt-2">
            Record:{' '}
            <span className="font-semibold text-green-700">{team.wins ?? 0}W</span>{' '}
            /{' '}
            <span className="font-semibold text-red-500">{team.losses ?? 0}L</span>
          </p>
        )}
      </div>
    </div>
  );
}
