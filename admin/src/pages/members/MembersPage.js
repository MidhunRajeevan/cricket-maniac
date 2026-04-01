import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { getAllMembers, approveMember, rejectMember } from '../../api/members.api';
import { formatDate } from '../../utils/formatters';

const PAGE_SIZE = 20;
const STATUS_TABS = ['All', 'Active', 'Pending', 'Rejected'];

export default function MembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [page, setPage] = useState(1);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllMembers({ limit: 100 });
      const list = res.data.data?.members || res.data.data || [];
      setMembers(Array.isArray(list) ? list : []);
    } catch (err) {
      toast.error('Failed to load members.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, activeTab]);

  const stats = useMemo(() => {
    return {
      total: members.length,
      active: members.filter((m) => m.status === 'active').length,
      pending: members.filter((m) => m.status === 'pending').length,
      rejected: members.filter((m) => m.status === 'rejected').length,
    };
  }, [members]);

  const filtered = useMemo(() => {
    let list = members;
    if (activeTab !== 'All') {
      list = list.filter(
        (m) => m.status?.toLowerCase() === activeTab.toLowerCase()
      );
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          (m.name || '').toLowerCase().includes(q) ||
          (m.phone || '').includes(q)
      );
    }
    return list;
  }, [members, activeTab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleApprove = async (id) => {
    setActionLoading((prev) => ({ ...prev, [id]: 'approve' }));
    try {
      await approveMember(id);
      toast.success('Member approved.');
      await fetchMembers();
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

  const handleReject = async (id) => {
    setActionLoading((prev) => ({ ...prev, [id]: 'reject' }));
    try {
      await rejectMember(id);
      toast.success('Member rejected.');
      await fetchMembers();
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

  const handleExportCSV = () => {
    const headers = [
      'Name',
      'Phone',
      'Email',
      'Position',
      'Role',
      'Status',
      'Joined',
    ];
    const rows = filtered.map((m) => [
      m.name || '',
      m.phone || '',
      m.email || '',
      m.position || '',
      m.role || '',
      m.status || '',
      formatDate(m.created_at),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `members_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout title="Members">
      {/* Top mini-stats */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Total', value: stats.total, color: 'text-gray-800' },
          { label: 'Active', value: stats.active, color: 'text-green-700' },
          { label: 'Pending', value: stats.pending, color: 'text-yellow-600' },
          { label: 'Rejected', value: stats.rejected, color: 'text-red-600' },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-4"
          >
            <div>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 font-medium mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm mb-5">
        <div className="px-5 pt-4 pb-0 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search */}
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or phone..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-colors"
            />
          </div>
          {/* Export */}
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            ⬇ Export CSV
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-5 pt-3 pb-0 border-b border-gray-100">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={[
                'px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px',
                activeTab === tab
                  ? 'border-green-700 text-green-800'
                  : 'border-transparent text-gray-500 hover:text-gray-700',
              ].join(' ')}
            >
              {tab}
              {tab === 'Pending' && stats.pending > 0 && (
                <span className="ml-1.5 bg-yellow-100 text-yellow-700 text-xs rounded-full px-1.5 py-0.5 font-semibold">
                  {stats.pending}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size="md" text="Loading members..." />
          </div>
        ) : paginated.length === 0 ? (
          <EmptyState
            icon="👤"
            title="No members found"
            message="Try adjusting your search or filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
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
                    Role
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Status
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Joined
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginated.map((m) => (
                  <tr
                    key={m.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={m.photo_url}
                          name={m.name}
                          size="sm"
                        />
                        <span className="font-medium text-gray-800">
                          {m.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{m.phone}</td>
                    <td className="px-5 py-3 text-gray-600 capitalize">
                      {m.position || '—'}
                    </td>
                    <td className="px-5 py-3">
                      <Badge status={m.role} label={m.role} />
                    </td>
                    <td className="px-5 py-3">
                      <Badge status={m.status} label={m.status} />
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {formatDate(m.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/members/${m.id}`)}
                        >
                          View
                        </Button>
                        {m.status === 'pending' && (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              loading={actionLoading[m.id] === 'approve'}
                              onClick={() => handleApprove(m.id)}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              loading={actionLoading[m.id] === 'reject'}
                              onClick={() => handleReject(m.id)}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && filtered.length > PAGE_SIZE && (
          <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-500">
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Prev
              </Button>
              <span className="px-3 py-1.5 text-sm text-gray-600">
                {page} / {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
