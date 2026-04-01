import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import {
  getPendingMembers,
  approveMember,
  rejectMember,
} from '../../api/members.api';
import { formatDate } from '../../utils/formatters';

export default function PendingApprovalsPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [actionLoading, setActionLoading] = useState({});
  const [bulkLoading, setBulkLoading] = useState('');

  const fetchPending = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await getPendingMembers();
      const list = res.data.data?.members || res.data.data || [];
      setMembers(Array.isArray(list) ? list : []);
      setSelected(new Set());
    } catch (err) {
      toast.error('Failed to load pending members.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const allSelected =
    members.length > 0 && selected.size === members.length;
  const someSelected = selected.size > 0;

  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(members.map((m) => m.id)));
    }
  };

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const removeFromList = (ids) => {
    setMembers((prev) => prev.filter((m) => !ids.includes(m.id)));
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const handleApprove = async (id) => {
    setActionLoading((prev) => ({ ...prev, [id]: 'approve' }));
    try {
      await approveMember(id);
      toast.success('Member approved.');
      removeFromList([id]);
    } catch (err) {
      toast.error('Failed to approve member.');
    } finally {
      setActionLoading((prev) => {
        const n = { ...prev };
        delete n[id];
        return n;
      });
    }
  };

  const handleReject = async (id, name) => {
    const confirmed = window.confirm(
      `Are you sure you want to reject ${name || 'this member'}?`
    );
    if (!confirmed) return;
    setActionLoading((prev) => ({ ...prev, [id]: 'reject' }));
    try {
      await rejectMember(id);
      toast.success('Member rejected.');
      removeFromList([id]);
    } catch (err) {
      toast.error('Failed to reject member.');
    } finally {
      setActionLoading((prev) => {
        const n = { ...prev };
        delete n[id];
        return n;
      });
    }
  };

  const handleBulkApprove = async () => {
    const ids = Array.from(selected);
    setBulkLoading('approve');
    try {
      await Promise.all(ids.map((id) => approveMember(id)));
      toast.success(`${ids.length} member${ids.length > 1 ? 's' : ''} approved.`);
      removeFromList(ids);
    } catch (err) {
      toast.error('Some approvals failed. Please try again.');
    } finally {
      setBulkLoading('');
    }
  };

  const handleBulkReject = async () => {
    const ids = Array.from(selected);
    const confirmed = window.confirm(
      `Reject ${ids.length} selected member${ids.length > 1 ? 's' : ''}?`
    );
    if (!confirmed) return;
    setBulkLoading('reject');
    try {
      await Promise.all(ids.map((id) => rejectMember(id)));
      toast.success(`${ids.length} member${ids.length > 1 ? 's' : ''} rejected.`);
      removeFromList(ids);
    } catch (err) {
      toast.error('Some rejections failed. Please try again.');
    } finally {
      setBulkLoading('');
    }
  };

  return (
    <Layout title="Pending Approvals">
      {/* Header row */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-gray-700">
            Pending Members
          </h2>
          {!loading && (
            <span className="bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full px-2.5 py-0.5">
              {members.length} pending
            </span>
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={refreshing}
          onClick={() => fetchPending(true)}
        >
          🔄 Refresh
        </Button>
      </div>

      {/* Bulk action bar */}
      {someSelected && (
        <div className="mb-4 flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-5 py-3">
          <span className="text-sm font-medium text-green-800">
            {selected.size} selected
          </span>
          <Button
            variant="primary"
            size="sm"
            loading={bulkLoading === 'approve'}
            disabled={bulkLoading === 'reject'}
            onClick={handleBulkApprove}
          >
            Approve Selected
          </Button>
          <Button
            variant="danger"
            size="sm"
            loading={bulkLoading === 'reject'}
            disabled={bulkLoading === 'approve'}
            onClick={handleBulkReject}
          >
            Reject Selected
          </Button>
          <button
            className="ml-auto text-xs text-gray-500 hover:text-gray-700 underline"
            onClick={() => setSelected(new Set())}
          >
            Clear selection
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner size="md" text="Loading pending approvals..." />
          </div>
        ) : members.length === 0 ? (
          <EmptyState
            icon="✅"
            title="All caught up!"
            message="No pending approvals. Everyone is processed."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {/* Select all */}
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="w-4 h-4 rounded border-gray-300 text-green-700 focus:ring-green-600 cursor-pointer"
                    />
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Member
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Phone
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Position
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Address
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Registered
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {members.map((m) => (
                  <tr
                    key={m.id}
                    className={`transition-colors ${
                      selected.has(m.id) ? 'bg-green-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(m.id)}
                        onChange={() => toggleOne(m.id)}
                        className="w-4 h-4 rounded border-gray-300 text-green-700 focus:ring-green-600 cursor-pointer"
                      />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={m.photo_url} name={m.name} size="sm" />
                        <div>
                          <p className="font-medium text-gray-800">{m.name}</p>
                          {m.email && (
                            <p className="text-xs text-gray-400">{m.email}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{m.phone}</td>
                    <td className="px-5 py-3 text-gray-600 capitalize">
                      {m.position || '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-[180px] truncate">
                      {m.address || '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {formatDate(m.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          loading={actionLoading[m.id] === 'approve'}
                          disabled={!!actionLoading[m.id]}
                          onClick={() => handleApprove(m.id)}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={actionLoading[m.id] === 'reject'}
                          disabled={!!actionLoading[m.id]}
                          onClick={() => handleReject(m.id, m.name)}
                        >
                          Reject
                        </Button>
                      </div>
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
