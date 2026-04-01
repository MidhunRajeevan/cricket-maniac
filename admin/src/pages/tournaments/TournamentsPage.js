import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { getAllTournaments, publishTournament } from '../../api/tournaments.api';
import { formatDate, formatCurrency } from '../../utils/formatters';

const FILTER_TABS = ['All', 'Draft', 'Active', 'Completed'];

export default function TournamentsPage() {
  const navigate = useNavigate();
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [publishingId, setPublishingId] = useState(null);

  const fetchTournaments = async () => {
    try {
      setLoading(true);
      const res = await getAllTournaments();
      setTournaments(res.data?.data?.tournaments || []);
    } catch (err) {
      toast.error('Failed to load tournaments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  const filteredTournaments = tournaments.filter((t) => {
    if (activeTab === 'All') return true;
    return t.status?.toLowerCase() === activeTab.toLowerCase();
  });

  const handlePublish = async (e, id) => {
    e.stopPropagation();
    try {
      setPublishingId(id);
      await publishTournament(id);
      toast.success('Tournament published successfully');
      await fetchTournaments();
    } catch (err) {
      toast.error('Failed to publish tournament');
    } finally {
      setPublishingId(null);
    }
  };

  return (
    <Layout title="Tournaments">
      <div className="space-y-6">
        {/* Header row */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tournaments</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage club tournaments and external competitions
            </p>
          </div>
          <Button onClick={() => navigate('/tournaments/create')}>
            + Create Tournament
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={[
                'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px',
                activeTab === tab
                  ? 'border-green-700 text-green-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
              ].join(' ')}
            >
              {tab}
              {tab !== 'All' && (
                <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 rounded-full px-1.5 py-0.5">
                  {tournaments.filter((t) => t.status?.toLowerCase() === tab.toLowerCase()).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Spinner size="lg" text="Loading tournaments..." />
          </div>
        ) : filteredTournaments.length === 0 ? (
          <EmptyState
            icon="🏆"
            title="No tournaments found"
            message={
              activeTab === 'All'
                ? 'Create your first tournament to get started.'
                : `No ${activeTab.toLowerCase()} tournaments yet.`
            }
            action={
              <Button onClick={() => navigate('/tournaments/create')}>
                Create Tournament
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredTournaments.map((t) => (
              <TournamentCard
                key={t.id}
                tournament={t}
                onViewDetails={() => navigate(`/tournaments/${t.id}`)}
                onPublish={(e) => handlePublish(e, t.id)}
                publishing={publishingId === t.id}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

function TournamentCard({ tournament: t, onViewDetails, onPublish, publishing }) {
  const approvedTeams = t.registered_teams ?? t.teams_count ?? 0;
  const maxTeams = t.max_teams ?? 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      {/* Top row: name + status */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-xl font-bold text-gray-900 leading-tight">{t.name}</h2>
        <Badge status={t.status} label={t.status} />
      </div>

      {/* Format badge */}
      {t.format && (
        <span className="inline-flex w-fit items-center rounded-full bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 uppercase tracking-wide">
          {t.format.replace('_', ' ')}
        </span>
      )}

      {/* Details */}
      <div className="space-y-1.5 text-sm text-gray-600">
        {(t.start_date || t.end_date) && (
          <p>
            <span className="mr-1">📅</span>
            {formatDate(t.start_date)} – {formatDate(t.end_date)}
          </p>
        )}
        {t.venue && (
          <p>
            <span className="mr-1">📍</span>
            {t.venue}
          </p>
        )}
        <p>
          <span className="mr-1">👥</span>
          {approvedTeams} / {maxTeams} teams
        </p>
        {Number(t.entry_fee) > 0 && (
          <p>
            <span className="mr-1">💰</span>
            {formatCurrency(t.entry_fee)} entry fee
          </p>
        )}
      </div>

      {/* Button row */}
      <div className="flex items-center gap-2 pt-1 border-t border-gray-100 mt-auto">
        <Button variant="outline" size="sm" onClick={onViewDetails}>
          View Details
        </Button>
        {t.status === 'draft' && (
          <Button
            size="sm"
            onClick={onPublish}
            loading={publishing}
            disabled={publishing}
          >
            Publish
          </Button>
        )}
      </div>
    </div>
  );
}
