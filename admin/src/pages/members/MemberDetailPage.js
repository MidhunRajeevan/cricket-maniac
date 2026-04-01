import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import {
  getMemberById,
  getMemberStats,
  approveMember,
  rejectMember,
  suspendMember,
} from '../../api/members.api';
import { formatDate } from '../../utils/formatters';

export default function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [memberRes, statsRes] = await Promise.allSettled([
        getMemberById(id),
        getMemberStats(id),
      ]);

      if (memberRes.status === 'fulfilled') {
        const m = memberRes.value.data.data?.member || memberRes.value.data.data;
        setMember(m);
      } else {
        toast.error('Could not load member details.');
      }

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data.data);
      }
    } catch (err) {
      toast.error('Failed to load member.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApprove = async () => {
    setActionLoading('approve');
    try {
      await approveMember(id);
      toast.success('Member approved.');
      navigate(-1);
    } catch (err) {
      toast.error('Failed to approve.');
    } finally {
      setActionLoading('');
    }
  };

  const handleReject = async () => {
    setActionLoading('reject');
    try {
      await rejectMember(id);
      toast.success('Member rejected.');
      navigate(-1);
    } catch (err) {
      toast.error('Failed to reject.');
    } finally {
      setActionLoading('');
    }
  };

  const handleSuspend = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to suspend ${member?.name || 'this member'}?`
    );
    if (!confirmed) return;
    setActionLoading('suspend');
    try {
      await suspendMember(id);
      toast.success('Member suspended.');
      navigate(-1);
    } catch (err) {
      toast.error('Failed to suspend.');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) {
    return (
      <Layout title="Member Details">
        <div className="flex items-center justify-center h-96">
          <Spinner size="lg" text="Loading member..." />
        </div>
      </Layout>
    );
  }

  if (!member) {
    return (
      <Layout title="Member Details">
        <div className="text-center py-20 text-gray-500">Member not found.</div>
      </Layout>
    );
  }

  return (
    <Layout title="Member Details">
      {/* Back button */}
      <div className="mb-5">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <span>←</span>
          Back
        </button>
      </div>

      {/* Profile header */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-5">
        <div className="flex items-center gap-5">
          <Avatar src={member.photo_url} name={member.name} size="xl" />
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-gray-900">{member.name}</h2>
            <p className="text-sm text-gray-500 mt-0.5">{member.phone}</p>
            {member.email && (
              <p className="text-sm text-gray-500">{member.email}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <Badge status={member.role} label={member.role} />
              <Badge status={member.status} label={member.status} />
              {member.team_name && (
                <span className="inline-flex items-center text-xs bg-blue-50 text-blue-700 rounded-full px-2.5 py-0.5 font-medium">
                  🏏 {member.team_name}
                </span>
              )}
            </div>
          </div>

          {/* Jersey number */}
          {member.jersey_number && (
            <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-green-800 flex items-center justify-center">
              <span className="text-xl font-extrabold text-white">
                #{member.jersey_number}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Info sections grid */}
      <div className="grid grid-cols-2 gap-5 mb-5">
        {/* Personal Info */}
        <InfoCard title="Personal Information">
          <InfoRow label="Address" value={member.address || '—'} />
          <InfoRow
            label="Date of Birth"
            value={formatDate(member.dob) || '—'}
          />
          <InfoRow
            label="Emergency Contact"
            value={member.emergency_contact || '—'}
          />
        </InfoCard>

        {/* Cricket Profile */}
        <InfoCard title="Cricket Profile">
          <InfoRow label="Position" value={member.position || '—'} />
          <InfoRow
            label="Batting Style"
            value={member.batting_style || '—'}
          />
          <InfoRow
            label="Bowling Style"
            value={member.bowling_style || '—'}
          />
          <InfoRow
            label="Jersey Number"
            value={member.jersey_number ? `#${member.jersey_number}` : '—'}
          />
          <InfoRow label="Team" value={member.team_name || '—'} />
        </InfoCard>
      </div>

      {/* Account info */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">
          Account Information
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <InfoRow label="Joined" value={formatDate(member.created_at) || '—'} />
          <InfoRow
            label="Approved At"
            value={formatDate(member.approved_at) || '—'}
          />
          <InfoRow
            label="Approved By"
            value={member.approved_by_name || member.approved_by || '—'}
          />
        </div>
      </div>

      {/* Career Stats */}
      {stats && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Career Statistics
          </h3>
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Matches', value: stats.matches_played ?? stats.total_matches ?? 0 },
              { label: 'Runs', value: stats.total_runs ?? stats.runs ?? 0 },
              { label: 'Wickets', value: stats.total_wickets ?? stats.wickets ?? 0 },
              { label: 'Catches', value: stats.total_catches ?? stats.catches ?? 0 },
            ].map((s) => (
              <div
                key={s.label}
                className="text-center bg-gray-50 rounded-xl py-4 px-3"
              >
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500 font-medium mt-1">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dues placeholder */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Dues Status
        </h3>
        <p className="text-sm text-gray-400 italic">
          Due status available in payments section.
        </p>
      </div>

      {/* Admin actions */}
      {(member.status === 'pending' || member.status === 'active') && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">
            Admin Actions
          </h3>
          <div className="flex items-center gap-3">
            {member.status === 'pending' && (
              <Button
                variant="primary"
                size="md"
                loading={actionLoading === 'approve'}
                disabled={!!actionLoading}
                onClick={handleApprove}
              >
                ✓ Approve Member
              </Button>
            )}
            {(member.status === 'pending' || member.status === 'active') && (
              <Button
                variant="danger"
                size="md"
                loading={actionLoading === 'reject'}
                disabled={!!actionLoading}
                onClick={handleReject}
              >
                ✗ Reject Member
              </Button>
            )}
            {member.status === 'active' && (
              <Button
                variant="secondary"
                size="md"
                loading={actionLoading === 'suspend'}
                disabled={!!actionLoading}
                onClick={handleSuspend}
              >
                ⏸ Suspend Member
              </Button>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-xs text-gray-500 flex-shrink-0 pt-0.5 w-32">
        {label}
      </span>
      <span className="text-sm text-gray-800 font-medium text-right break-words">
        {value}
      </span>
    </div>
  );
}
