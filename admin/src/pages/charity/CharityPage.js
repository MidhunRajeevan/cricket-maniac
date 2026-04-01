import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ProgressBar } from '../../components/common/ProgressBar';
import { getAllCauses, createCause, completeCause, getCharityStats } from '../../api/charity.api';
import { formatCurrency } from '../../utils/formatters';
import { differenceInDays, parseISO, isValid } from 'date-fns';

const FILTER_TABS = ['All', 'Active', 'Completed'];

export default function CharityPage() {
  const navigate = useNavigate();
  const [causes, setCauses] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');

  // Create modal
  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    target_amount: '',
    end_date: '',
  });
  const [createLoading, setCreateLoading] = useState(false);

  const [completingId, setCompletingId] = useState(null);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [causesRes, statsRes] = await Promise.all([
        getAllCauses(),
        getCharityStats(),
      ]);
      setCauses(causesRes.data?.data?.causes || []);
      setStats(statsRes.data?.data || statsRes.data || null);
    } catch (err) {
      toast.error('Failed to load charity data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredCauses = causes.filter((c) => {
    if (activeTab === 'All') return true;
    return c.status?.toLowerCase() === activeTab.toLowerCase();
  });

  const handleCreateCause = async () => {
    if (!createForm.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!createForm.target_amount || Number(createForm.target_amount) <= 0) {
      toast.error('A valid target amount is required');
      return;
    }
    try {
      setCreateLoading(true);
      await createCause({
        title: createForm.title,
        description: createForm.description,
        target_amount: Number(createForm.target_amount),
        end_date: createForm.end_date || undefined,
      });
      toast.success('Cause created successfully');
      setCreateModal(false);
      setCreateForm({ title: '', description: '', target_amount: '', end_date: '' });
      fetchAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create cause');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleComplete = async (causeId) => {
    if (!window.confirm('Mark this cause as complete?')) return;
    try {
      setCompletingId(causeId);
      await completeCause(causeId);
      toast.success('Cause marked as completed');
      fetchAll();
    } catch (err) {
      toast.error('Failed to complete cause');
    } finally {
      setCompletingId(null);
    }
  };

  const totalRaised = stats?.total_raised ?? causes.reduce((sum, c) => sum + Number(c.collected_amount || 0), 0);
  const activeCauses = causes.filter((c) => c.status === 'active').length;
  const completedCauses = causes.filter((c) => c.status === 'completed').length;

  return (
    <Layout title="Charity">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Charity</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage club charitable causes and track contributions
            </p>
          </div>
          <Button onClick={() => setCreateModal(true)}>
            + Create Cause
          </Button>
        </div>

        {/* Stats banner */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-8 flex-wrap">
            <div className="flex items-center gap-3">
              <span className="text-3xl">❤️</span>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Total Raised All Time</p>
                <p className="text-2xl font-bold text-green-700">{formatCurrency(totalRaised)}</p>
              </div>
            </div>
            <div className="h-10 w-px bg-gray-200" />
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{activeCauses}</p>
              <p className="text-sm text-gray-500">Active Causes</p>
            </div>
            <div className="h-10 w-px bg-gray-200" />
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">{completedCauses}</p>
              <p className="text-sm text-gray-500">Completed Causes</p>
            </div>
          </div>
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
                  {causes.filter((c) => c.status?.toLowerCase() === tab.toLowerCase()).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Spinner size="lg" text="Loading causes..." />
          </div>
        ) : filteredCauses.length === 0 ? (
          <EmptyState
            icon="❤️"
            title="No causes found"
            message={
              activeTab === 'All'
                ? 'Create your first charity cause to start raising funds.'
                : `No ${activeTab.toLowerCase()} causes.`
            }
            action={
              <Button onClick={() => setCreateModal(true)}>
                Create Cause
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredCauses.map((cause) => (
              <CauseCard
                key={cause.id}
                cause={cause}
                onViewDetails={() => navigate(`/charity/${cause.id}`)}
                onComplete={() => handleComplete(cause.id)}
                completing={completingId === cause.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Cause Modal */}
      <Modal
        isOpen={createModal}
        onClose={() => {
          setCreateModal(false);
          setCreateForm({ title: '', description: '', target_amount: '', end_date: '' });
        }}
        title="Create Charity Cause"
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Title"
            type="text"
            placeholder="e.g. Flood Relief Fund"
            value={createForm.title}
            onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))}
            required
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Description</label>
            <textarea
              rows={2}
              placeholder="Brief description of the cause..."
              value={createForm.description}
              onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent resize-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              Target Amount (₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₹</span>
              <input
                type="number"
                min={1}
                placeholder="10000"
                value={createForm.target_amount}
                onChange={(e) => setCreateForm((p) => ({ ...p, target_amount: e.target.value }))}
                className="w-full pl-7 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent"
              />
            </div>
          </div>
          <Input
            label="End Date"
            type="date"
            value={createForm.end_date}
            onChange={(e) => setCreateForm((p) => ({ ...p, end_date: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              variant="outline"
              onClick={() => {
                setCreateModal(false);
                setCreateForm({ title: '', description: '', target_amount: '', end_date: '' });
              }}
              disabled={createLoading}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateCause} loading={createLoading}>
              Create Cause
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}

function CauseCard({ cause: c, onViewDetails, onComplete, completing }) {
  const collected = Number(c.collected_amount || 0);
  const target = Number(c.target_amount || 1);
  const progress = Math.min(100, Math.round((collected / target) * 100));
  const contributorsCount = c.contributors_count ?? c.contributions_count ?? 0;

  let daysInfo = '';
  if (c.status === 'completed') {
    daysInfo = 'Completed';
  } else if (c.end_date) {
    const parsed = typeof c.end_date === 'string' ? parseISO(c.end_date) : new Date(c.end_date);
    if (isValid(parsed)) {
      const days = differenceInDays(parsed, new Date());
      daysInfo = days > 0 ? `${days} days remaining` : 'Ended';
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-bold text-gray-900 leading-tight">{c.title}</h2>
        <Badge status={c.status} label={c.status} />
      </div>

      {/* Description */}
      {c.description && (
        <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">{c.description}</p>
      )}

      {/* Progress */}
      <ProgressBar value={progress} color="green" height={2} />

      {/* Amounts */}
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-bold text-gray-900">
          {formatCurrency(collected)} raised
        </span>
        <span className="text-sm text-gray-400">of {formatCurrency(target)}</span>
      </div>

      {/* Meta */}
      <p className="text-xs text-gray-400">
        {contributorsCount} contributor{contributorsCount !== 1 ? 's' : ''}
        {daysInfo && ` · ${daysInfo}`}
      </p>

      {/* Buttons */}
      <div className="flex items-center gap-2 pt-1 border-t border-gray-100 mt-auto">
        <Button size="sm" variant="outline" onClick={onViewDetails}>
          View Details
        </Button>
        {c.status === 'active' && (
          <Button
            size="sm"
            onClick={onComplete}
            loading={completing}
            disabled={completing}
          >
            Complete
          </Button>
        )}
      </div>
    </div>
  );
}
