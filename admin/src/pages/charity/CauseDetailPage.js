import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { differenceInDays, parseISO, isValid } from 'date-fns';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { ProgressBar } from '../../components/common/ProgressBar';
import { getCauseById, getCauseSummary, completeCause } from '../../api/charity.api';
import { formatCurrency, formatDate } from '../../utils/formatters';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function CauseDetailPage() {
  const { id: causeId } = useParams();
  const navigate = useNavigate();

  const [cause, setCause] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [causeRes, summaryRes] = await Promise.all([
        getCauseById(causeId),
        getCauseSummary(causeId),
      ]);
      setCause(causeRes.data?.data || causeRes.data);
      setSummary(summaryRes.data?.data || summaryRes.data || null);
    } catch (err) {
      toast.error('Failed to load cause details');
    } finally {
      setLoading(false);
    }
  }, [causeId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleComplete = async () => {
    if (!window.confirm('Mark this cause as complete?')) return;
    try {
      setCompleting(true);
      await completeCause(causeId);
      toast.success('Cause marked as completed');
      fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to complete cause');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Cause Details">
        <div className="flex items-center justify-center py-32">
          <Spinner size="lg" text="Loading cause..." />
        </div>
      </Layout>
    );
  }

  if (!cause) {
    return (
      <Layout title="Cause Details">
        <EmptyState icon="❤️" title="Cause not found" />
      </Layout>
    );
  }

  const collected = Number(cause.collected_amount || 0);
  const target = Number(cause.target_amount || 1);
  const progress = Math.min(100, Math.round((collected / target) * 100));

  let daysInfo = '';
  if (cause.status === 'completed') {
    daysInfo = 'Completed';
  } else if (cause.end_date) {
    const parsed = typeof cause.end_date === 'string' ? parseISO(cause.end_date) : new Date(cause.end_date);
    if (isValid(parsed)) {
      const days = differenceInDays(parsed, new Date());
      daysInfo = days > 0 ? `${days} days remaining` : 'Ended';
    }
  }

  // Contributors — try summary first, fall back to cause
  const contributions =
    summary?.contributions ||
    summary?.top_contributions ||
    cause.contributions ||
    [];

  // Top 3 donors from summary or contributions
  const topContributors =
    summary?.top_contributors ||
    [...contributions]
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .slice(0, 3);

  // Full list sorted by amount desc
  const sortedContributions = [...contributions].sort(
    (a, b) => Number(b.amount) - Number(a.amount)
  );

  return (
    <Layout title="Cause Details">
      <div className="space-y-6 max-w-4xl mx-auto">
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

        {/* Cause header card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-gray-900">{cause.title}</h1>
              <Badge status={cause.status} label={cause.status} />
            </div>
            {cause.status === 'active' && (
              <Button
                onClick={handleComplete}
                loading={completing}
                disabled={completing}
              >
                Complete Cause
              </Button>
            )}
          </div>

          {cause.description && (
            <p className="text-sm text-gray-600 leading-relaxed">{cause.description}</p>
          )}

          {/* Large progress bar */}
          <ProgressBar value={progress} color="green" height={4} />

          {/* Amount + % */}
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-bold text-gray-900">
              {formatCurrency(collected)} raised
            </span>
            <span className="text-sm text-gray-500">
              of {formatCurrency(target)} · <span className="font-semibold text-green-700">{progress}% funded</span>
            </span>
          </div>

          {/* Days info + end date */}
          <div className="flex items-center gap-4 text-sm text-gray-500">
            {daysInfo && (
              <span className={cause.status === 'completed' ? 'text-blue-600 font-medium' : ''}>
                {daysInfo}
              </span>
            )}
            {cause.end_date && (
              <span>Ends {formatDate(cause.end_date)}</span>
            )}
          </div>
        </div>

        {/* Top 3 donors */}
        {topContributors.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            {topContributors.slice(0, 3).map((donor, idx) => {
              const donorName =
                donor.is_anonymous || donor.anonymous
                  ? 'Anonymous'
                  : donor.full_name || donor.member_name || donor.name || 'Unknown';
              return (
                <div
                  key={donor.id || idx}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col items-center gap-2 text-center"
                >
                  <span className="text-3xl">{MEDALS[idx]}</span>
                  <p className="font-semibold text-gray-900 text-sm">{donorName}</p>
                  <p className="text-lg font-bold text-green-700">{formatCurrency(donor.amount)}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Contributors table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">
              All Contributors
              <span className="ml-2 text-sm text-gray-400 font-normal">
                ({sortedContributions.length})
              </span>
            </h2>
          </div>

          {sortedContributions.length === 0 ? (
            <EmptyState
              icon="💝"
              title="No contributions yet"
              message="Contributors will appear here once members donate."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">#</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Contributor</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sortedContributions.map((contrib, idx) => {
                    const name =
                      contrib.is_anonymous || contrib.anonymous
                        ? 'Anonymous'
                        : contrib.full_name || contrib.member_name || contrib.name || 'Unknown';
                    return (
                      <tr key={contrib.id || idx} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3 text-gray-400 font-medium">{idx + 1}</td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={name === 'Anonymous' ? '?' : name} size="sm" />
                            <span className="font-medium text-gray-900">{name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 font-semibold text-green-700">
                          {formatCurrency(contrib.amount)}
                        </td>
                        <td className="px-6 py-3 text-gray-500">
                          {contrib.created_at || contrib.date
                            ? formatDate(contrib.created_at || contrib.date)
                            : '—'}
                        </td>
                        <td className="px-6 py-3 text-gray-500 max-w-xs truncate">
                          {contrib.note || contrib.message || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
