import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { Modal } from '../../components/common/Modal';
import { ProgressBar } from '../../components/common/ProgressBar';
import { getAllTeams, assignOwner } from '../../api/teams.api';
import { getAllMembers } from '../../api/members.api';

const TEAM_COLORS = {
  alpha: {
    banner: 'bg-red-600',
    light: 'bg-red-50',
    text: 'text-red-700',
    bar: 'red',
  },
  beta: {
    banner: 'bg-teal-600',
    light: 'bg-teal-50',
    text: 'text-teal-700',
    bar: 'green',
  },
  gamma: {
    banner: 'bg-blue-600',
    light: 'bg-blue-50',
    text: 'text-blue-700',
    bar: 'blue',
  },
};

function getTeamTheme(team) {
  const key = (team.short_name || team.name || '').toLowerCase();
  return TEAM_COLORS[key] || TEAM_COLORS.gamma;
}

export default function TeamsPage() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [activeMembers, setActiveMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [teamsRes, membersRes] = await Promise.all([
        getAllTeams(),
        getAllMembers({ limit: 200, status: 'active' }),
      ]);

      const teamList = teamsRes.data.data?.teams || teamsRes.data.data || [];
      setTeams(Array.isArray(teamList) ? teamList : []);

      const memberList =
        membersRes.data.data?.members || membersRes.data.data || [];
      setActiveMembers(
        Array.isArray(memberList)
          ? memberList.filter((m) => m.status === 'active')
          : []
      );
    } catch (err) {
      toast.error('Failed to load teams data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openAssignModal = (team) => {
    setSelectedTeam(team);
    setSelectedMemberId(team.owner_id ? String(team.owner_id) : '');
    setModalOpen(true);
  };

  const handleAssignOwner = async () => {
    if (!selectedMemberId) {
      toast.error('Please select a member.');
      return;
    }
    setAssignLoading(true);
    try {
      await assignOwner(selectedTeam.id, selectedMemberId);
      toast.success(
        `Owner assigned to ${selectedTeam.name}.`
      );
      setModalOpen(false);
      await fetchData();
    } catch (err) {
      toast.error('Failed to assign owner.');
    } finally {
      setAssignLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Teams">
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" text="Loading teams..." />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Teams">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {teams.length} team{teams.length !== 1 ? 's' : ''} registered
        </p>
        <Button variant="secondary" size="sm" onClick={fetchData}>
          🔄 Refresh
        </Button>
      </div>

      {teams.length === 0 ? (
        <div className="text-center py-20 text-gray-400 text-sm">
          No teams found.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-5">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              onViewSquad={() => navigate(`/teams/${team.id}`)}
              onAssignOwner={() => openAssignModal(team)}
            />
          ))}
        </div>
      )}

      {/* Assign Owner Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Assign Owner — ${selectedTeam?.name || ''}`}
        size="md"
      >
        <div>
          <p className="text-sm text-gray-500 mb-4">
            Select an active member to assign as team owner.
          </p>

          {activeMembers.length === 0 ? (
            <p className="text-sm text-gray-400 italic">
              No active members available.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {activeMembers.map((m) => (
                <label
                  key={m.id}
                  className={[
                    'flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-colors',
                    selectedMemberId === String(m.id)
                      ? 'border-green-600 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name="owner"
                    value={m.id}
                    checked={selectedMemberId === String(m.id)}
                    onChange={() => setSelectedMemberId(String(m.id))}
                    className="w-4 h-4 text-green-700 border-gray-300 focus:ring-green-600 cursor-pointer"
                  />
                  <Avatar src={m.photo_url} name={m.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {m.name}
                    </p>
                    <p className="text-xs text-gray-400">{m.phone}</p>
                  </div>
                  {m.position && (
                    <span className="text-xs text-gray-400 capitalize flex-shrink-0">
                      {m.position}
                    </span>
                  )}
                </label>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setModalOpen(false)}
              disabled={assignLoading}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={assignLoading}
              onClick={handleAssignOwner}
            >
              Assign Owner
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}

function TeamCard({ team, onViewSquad, onAssignOwner }) {
  const theme = getTeamTheme(team);
  const budgetTotal = team.budget_total ?? 1000;
  const budgetSpent = team.budget_spent ?? 0;
  const budgetRemaining = budgetTotal - budgetSpent;
  const pct =
    budgetTotal > 0 ? Math.round((budgetSpent / budgetTotal) * 100) : 0;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Color banner */}
      <div className={`h-3 ${theme.banner}`} />

      <div className="p-5">
        {/* Team name */}
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900">{team.name}</h3>
          {team.short_name && (
            <span
              className={`text-xs font-bold uppercase tracking-widest ${theme.text}`}
            >
              {team.short_name}
            </span>
          )}
        </div>

        {/* Owner */}
        <div className="flex items-center gap-2 mb-4">
          <Avatar
            src={team.owner_photo}
            name={team.owner_name || '?'}
            size="sm"
          />
          <div>
            <p className="text-xs text-gray-400">Owner</p>
            {team.owner_name ? (
              <p className="text-sm font-medium text-gray-800">
                {team.owner_name}
              </p>
            ) : (
              <p className="text-sm italic text-gray-400">No owner assigned</p>
            )}
          </div>
        </div>

        {/* Member count */}
        <div className="flex items-center justify-between text-sm mb-4">
          <span className="text-gray-500">Players</span>
          <span className="font-semibold text-gray-800">
            {team.member_count ?? 0}
          </span>
        </div>

        {/* Budget */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span>Budget Used</span>
            <span>
              ₹{budgetSpent} of ₹{budgetTotal}{' '}
              <span className="text-gray-400">(₹{budgetRemaining} left)</span>
            </span>
          </div>
          <ProgressBar
            value={pct}
            color={pct > 80 ? 'red' : theme.bar}
            height={2}
          />
        </div>

        {/* W/L */}
        {(team.wins !== undefined || team.losses !== undefined) && (
          <div className="flex gap-4 text-sm mb-4">
            <span>
              <span className="font-bold text-green-700">{team.wins ?? 0}</span>{' '}
              <span className="text-gray-400 text-xs">W</span>
            </span>
            <span>
              <span className="font-bold text-red-500">{team.losses ?? 0}</span>{' '}
              <span className="text-gray-400 text-xs">L</span>
            </span>
            {team.draws !== undefined && (
              <span>
                <span className="font-bold text-gray-500">{team.draws}</span>{' '}
                <span className="text-gray-400 text-xs">D</span>
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-3 border-t border-gray-100">
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={onViewSquad}
          >
            View Squad
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onAssignOwner}
          >
            Assign Owner
          </Button>
        </div>
      </div>
    </div>
  );
}
