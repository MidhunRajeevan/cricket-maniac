import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { createTournament } from '../../api/tournaments.api';
import { TOURNAMENT_FORMATS } from '../../utils/constants';

const initialForm = {
  name: '',
  description: '',
  format: 'league',
  venue: '',
  start_date: '',
  end_date: '',
  registration_deadline: '',
  max_teams: 8,
  entry_fee: 0,
  prize_pool_description: '',
  rules: '',
};

export default function CreateTournamentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Tournament name is required';
    if (!form.venue.trim()) errs.venue = 'Venue is required';
    if (!form.start_date) errs.start_date = 'Start date is required';
    if (!form.end_date) errs.end_date = 'End date is required';
    if (!form.max_teams || Number(form.max_teams) < 2)
      errs.max_teams = 'Minimum 2 teams required';
    if (form.start_date && form.end_date && form.end_date < form.start_date)
      errs.end_date = 'End date must be after start date';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    try {
      setLoading(true);
      await createTournament({
        ...form,
        max_teams: Number(form.max_teams),
        entry_fee: Number(form.entry_fee),
      });
      toast.success('Tournament created successfully');
      navigate('/tournaments');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create tournament');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Create Tournament">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Tournament</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Set up a new tournament for club members or external teams
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">

            {/* Name */}
            <Input
              label="Tournament Name"
              name="name"
              type="text"
              placeholder="e.g. Summer Cup 2026"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              error={errors.name}
              required
            />

            {/* Description */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Description</label>
              <textarea
                rows={3}
                placeholder="Brief description of the tournament..."
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent hover:border-gray-400 transition-colors resize-none"
              />
            </div>

            {/* Format selector */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">Format</label>
              <div className="flex gap-2 flex-wrap">
                {TOURNAMENT_FORMATS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => set('format', fmt)}
                    className={[
                      'px-4 py-2 rounded-full text-sm font-medium border transition-colors capitalize',
                      form.format === fmt
                        ? 'bg-green-700 text-white border-green-700'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-green-600 hover:text-green-700',
                    ].join(' ')}
                  >
                    {fmt.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Venue */}
            <Input
              label="Venue"
              name="venue"
              type="text"
              placeholder="e.g. DY Patil Stadium, Mumbai"
              value={form.venue}
              onChange={(e) => set('venue', e.target.value)}
              error={errors.venue}
              required
            />

            {/* Start Date + End Date */}
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Start Date"
                name="start_date"
                type="date"
                value={form.start_date}
                onChange={(e) => set('start_date', e.target.value)}
                error={errors.start_date}
                required
              />
              <Input
                label="End Date"
                name="end_date"
                type="date"
                value={form.end_date}
                onChange={(e) => set('end_date', e.target.value)}
                error={errors.end_date}
                required
              />
            </div>

            {/* Registration Deadline */}
            <Input
              label="Registration Deadline"
              name="registration_deadline"
              type="date"
              value={form.registration_deadline}
              onChange={(e) => set('registration_deadline', e.target.value)}
              hint="Last date for teams to register"
            />

            {/* Max Teams + Entry Fee */}
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Max Teams"
                name="max_teams"
                type="number"
                min={2}
                value={form.max_teams}
                onChange={(e) => set('max_teams', e.target.value)}
                error={errors.max_teams}
                required
              />
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">
                  Entry Fee (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={form.entry_fee}
                    onChange={(e) => set('entry_fee', e.target.value)}
                    className="w-full pl-7 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent hover:border-gray-400 transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Prize Pool Description */}
            <Input
              label="Prize Pool Description"
              name="prize_pool_description"
              type="text"
              placeholder="e.g. Trophy + ₹10,000 for winners"
              value={form.prize_pool_description}
              onChange={(e) => set('prize_pool_description', e.target.value)}
            />

            {/* Rules */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Rules</label>
              <textarea
                rows={4}
                placeholder="Tournament rules and regulations..."
                value={form.rules}
                onChange={(e) => set('rules', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent hover:border-gray-400 transition-colors resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" loading={loading}>
                Create Tournament
              </Button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
