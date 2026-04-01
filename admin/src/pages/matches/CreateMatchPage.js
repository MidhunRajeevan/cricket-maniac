import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Spinner from '../../components/common/Spinner';
import { createMatch } from '../../api/matches.api';
import { getAllTeams } from '../../api/teams.api';
import { MATCH_FORMATS, MATCH_TYPES } from '../../utils/constants';

const MATCH_TYPE_LABELS = {
  internal: 'Internal',
  internal_flexible: 'Flexible',
  tournament: 'Tournament',
};

const defaultForm = {
  title: '',
  match_type: 'internal',
  format: 'T20',
  venue: '',
  scheduled_at: '',
  team_a_id: '',
  team_b_id: '',
};

export default function CreateMatchPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm);
  const [teams, setTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const res = await getAllTeams();
        setTeams(res.data?.data || res.data || []);
      } catch {
        toast.error('Failed to load teams');
      } finally {
        setTeamsLoading(false);
      }
    };
    fetchTeams();
  }, []);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Title is required';
    if (!form.venue.trim()) errs.venue = 'Venue is required';
    if (!form.scheduled_at) errs.scheduled_at = 'Date & time is required';
    if (!form.team_a_id) errs.team_a_id = 'Team A is required';
    if (!form.team_b_id) errs.team_b_id = 'Team B is required';
    if (form.team_a_id && form.team_b_id && form.team_a_id === form.team_b_id) {
      errs.team_b_id = 'Team B must be different from Team A';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSubmitting(true);
      await createMatch(form);
      toast.success('Match created successfully!');
      navigate('/matches');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create match');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="Create Match">
      <div className="max-w-2xl mx-auto">
        {/* Page header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Create Match</h1>
          <p className="text-sm text-gray-500 mt-1">Schedule a new match for the club</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">

            {/* Basic Info */}
            <div className="p-6 space-y-5">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Match Details</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Match Title <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g. Alpha vs Beta — Round 3"
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                  className={errors.title ? 'border-red-400' : ''}
                />
                {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
              </div>

              {/* Match Type pill selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Match Type <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {MATCH_TYPES.map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => set('match_type', type)}
                      className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-all ${
                        form.match_type === type
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {MATCH_TYPE_LABELS[type] || type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Format pill selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Format <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  {MATCH_FORMATS.map((fmt) => (
                    <button
                      type="button"
                      key={fmt}
                      onClick={() => set('format', fmt)}
                      className={`px-5 py-2 rounded-full text-sm font-semibold border-2 transition-all ${
                        form.format === fmt
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Location & Time */}
            <div className="p-6 space-y-5">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Location & Time</h2>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Venue <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g. City Cricket Ground, Block A"
                  value={form.venue}
                  onChange={(e) => set('venue', e.target.value)}
                  className={errors.venue ? 'border-red-400' : ''}
                />
                {errors.venue && <p className="mt-1 text-xs text-red-500">{errors.venue}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={form.scheduled_at}
                  onChange={(e) => set('scheduled_at', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    errors.scheduled_at ? 'border-red-400' : 'border-gray-300'
                  }`}
                />
                {errors.scheduled_at && (
                  <p className="mt-1 text-xs text-red-500">{errors.scheduled_at}</p>
                )}
              </div>
            </div>

            {/* Teams */}
            <div className="p-6 space-y-5">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Teams</h2>

              {teamsLoading ? (
                <div className="flex justify-center py-6">
                  <Spinner />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Team A <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.team_a_id}
                      onChange={(e) => set('team_a_id', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${
                        errors.team_a_id ? 'border-red-400' : 'border-gray-300'
                      }`}
                    >
                      <option value="">Select Team A</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    {errors.team_a_id && (
                      <p className="mt-1 text-xs text-red-500">{errors.team_a_id}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Team B <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.team_b_id}
                      onChange={(e) => set('team_b_id', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${
                        errors.team_b_id ? 'border-red-400' : 'border-gray-300'
                      }`}
                    >
                      <option value="">Select Team B</option>
                      {teams
                        .filter((t) => t.id !== form.team_a_id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                    </select>
                    {errors.team_b_id && (
                      <p className="mt-1 text-xs text-red-500">{errors.team_b_id}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Teams preview */}
              {form.team_a_id && form.team_b_id && form.team_a_id !== form.team_b_id && (
                <div className="flex items-center justify-center gap-4 bg-indigo-50 rounded-lg py-3 px-4">
                  <span className="font-semibold text-indigo-800">
                    {teams.find((t) => t.id === form.team_a_id)?.name}
                  </span>
                  <span className="text-indigo-400 font-light text-lg">vs</span>
                  <span className="font-semibold text-indigo-800">
                    {teams.find((t) => t.id === form.team_b_id)?.name}
                  </span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-6 flex gap-3">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => navigate(-1)}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Match'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
