import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ProgressBar from '../../components/common/ProgressBar';
import {
  getBidding,
  createAuction,
  startAuction,
  getAuctionResults,
  getAuctionFees,
  configureAuctionFees,
  setMemberDiscount,
  removeMemberDiscount,
  openEnrollment,
  closeEnrollment,
  getEnrollments,
} from '../../api/reports.api';
import { formatCurrency } from '../../utils/formatters';
import { TEAM_COLORS } from '../../utils/constants';

const STATUS_STYLES = {
  pending: 'text-yellow-700 bg-yellow-100',
  active: 'text-green-700 bg-green-100',
  completed: 'text-blue-700 bg-blue-100',
};

export default function AuctionPage() {
  const navigate = useNavigate();
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create auction modal
  const [createModal, setCreateModal] = useState(false);
  const [season, setSeason] = useState('');
  const [creating, setCreating] = useState(false);

  // Starting auction
  const [starting, setStarting] = useState(false);

  // Results modal
  const [resultsModal, setResultsModal] = useState(false);
  const [results, setResults] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(false);

  // Fee config
  const [feeConfig, setFeeConfig] = useState(null);
  const [discounts, setDiscounts] = useState([]);
  const [feeModal, setFeeModal] = useState(false);
  const [feeForm, setFeeForm] = useState({ member_base_fee: '', guest_base_fee: '', enrollment_deadline: '' });
  const [savingFees, setSavingFees] = useState(false);

  // Discount modal
  const [discountModal, setDiscountModal] = useState(false);
  const [discountForm, setDiscountForm] = useState({ member_id: '', member_name: '', discounted_fee: '', reason: '' });
  const [savingDiscount, setSavingDiscount] = useState(false);

  // Enrollments
  const [enrollments, setEnrollments] = useState([]);
  const [enrollStats, setEnrollStats] = useState(null);
  const [enrollLoading, setEnrollLoading] = useState(false);
  const [togglingEnroll, setTogglingEnroll] = useState(false);

  const fetchAuction = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getBidding();
      setAuction(res.data?.data || res.data || null);
    } catch (err) {
      if (err?.response?.status === 404) {
        setAuction(null);
      } else {
        setError('Failed to load auction data');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchFeeConfig = async (auctionId) => {
    try {
      const res = await getAuctionFees(auctionId);
      const data = res.data?.data;
      setFeeConfig(data?.config || null);
      setDiscounts(data?.discounts || []);
      if (data?.config) {
        setFeeForm({
          member_base_fee: data.config.member_base_fee ?? '',
          guest_base_fee: data.config.guest_base_fee ?? '',
          enrollment_deadline: data.config.enrollment_deadline
            ? data.config.enrollment_deadline.substring(0, 16)
            : '',
        });
      }
    } catch {}
  };

  const fetchEnrollments = async (auctionId) => {
    setEnrollLoading(true);
    try {
      const res = await getEnrollments(auctionId);
      const data = res.data?.data;
      setEnrollments(data?.enrollments || []);
      setEnrollStats(data?.stats || null);
    } catch {} finally {
      setEnrollLoading(false);
    }
  };

  useEffect(() => {
    fetchAuction();
  }, []);

  useEffect(() => {
    if (auction?.id) {
      fetchFeeConfig(auction.id);
      fetchEnrollments(auction.id);
    }
  }, [auction?.id]);

  const handleCreateAuction = async () => {
    if (!season.trim()) {
      toast.error('Please enter a season');
      return;
    }
    try {
      setCreating(true);
      await createAuction({ season: season.trim() });
      toast.success('Auction created!');
      setCreateModal(false);
      setSeason('');
      fetchAuction();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create auction');
    } finally {
      setCreating(false);
    }
  };

  const handleStartAuction = async () => {
    try {
      setStarting(true);
      await startAuction(auction.id);
      toast.success('Auction started!');
      navigate(`/bidding/live/${auction.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to start auction');
    } finally {
      setStarting(false);
    }
  };

  const handleViewResults = async () => {
    try {
      setResultsModal(true);
      setResultsLoading(true);
      const res = await getAuctionResults(auction.id);
      setResults(res.data?.data || res.data || []);
    } catch {
      toast.error('Failed to load results');
    } finally {
      setResultsLoading(false);
    }
  };

  const handleSaveFees = async () => {
    if (!feeForm.member_base_fee || !feeForm.guest_base_fee) {
      toast.error('Both fees are required');
      return;
    }
    setSavingFees(true);
    try {
      await configureAuctionFees(auction.id, {
        member_base_fee: Number(feeForm.member_base_fee),
        guest_base_fee: Number(feeForm.guest_base_fee),
        enrollment_deadline: feeForm.enrollment_deadline || undefined,
      });
      toast.success('Fee configuration saved');
      setFeeModal(false);
      fetchFeeConfig(auction.id);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save fees');
    } finally {
      setSavingFees(false);
    }
  };

  const handleSaveDiscount = async () => {
    if (!discountForm.member_id || discountForm.discounted_fee === '') {
      toast.error('Member ID and discounted fee are required');
      return;
    }
    setSavingDiscount(true);
    try {
      await setMemberDiscount(auction.id, {
        member_id: discountForm.member_id,
        discounted_fee: Number(discountForm.discounted_fee),
        reason: discountForm.reason || undefined,
      });
      toast.success('Discount saved');
      setDiscountModal(false);
      setDiscountForm({ member_id: '', member_name: '', discounted_fee: '', reason: '' });
      fetchFeeConfig(auction.id);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save discount');
    } finally {
      setSavingDiscount(false);
    }
  };

  const handleRemoveDiscount = async (memberId) => {
    if (!window.confirm('Remove this discount?')) return;
    try {
      await removeMemberDiscount(auction.id, memberId);
      toast.success('Discount removed');
      fetchFeeConfig(auction.id);
    } catch {
      toast.error('Failed to remove discount');
    }
  };

  const handleToggleEnrollment = async () => {
    setTogglingEnroll(true);
    try {
      if (!feeConfig?.enrollment_open) {
        if (!feeConfig) {
          toast.error('Configure fees first before opening enrollment');
          setTogglingEnroll(false);
          return;
        }
        await openEnrollment(auction.id, {
          member_base_fee: feeConfig.member_base_fee,
          guest_base_fee: feeConfig.guest_base_fee,
          enrollment_deadline: feeConfig.enrollment_deadline,
        });
        toast.success('Enrollment opened');
      } else {
        const summary = await closeEnrollment(auction.id);
        const d = summary?.data?.data;
        toast.success(`Enrollment closed — ${d?.total_players ?? 0} players in pool`);
      }
      fetchAuction();
      fetchFeeConfig(auction.id);
      fetchEnrollments(auction.id);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to toggle enrollment');
    } finally {
      setTogglingEnroll(false);
    }
  };

  if (loading) {
    return (
      <Layout title="IPL Auction">
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="IPL Auction">
        <div className="text-center py-20">
          <p className="text-red-500 mb-4">{error}</p>
          <Button onClick={fetchAuction}>Retry</Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="IPL Auction">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">IPL Auction</h1>
          <p className="text-sm text-gray-500 mt-1">Manage player auctions for team squads</p>
        </div>
        {!auction && (
          <Button onClick={() => setCreateModal(true)}>+ Create New Auction</Button>
        )}
      </div>

      {!auction ? (
        <EmptyState
          title="No Active Auction"
          message="There is no active auction. Create one to start the IPL-style bidding process."
          action={
            <Button onClick={() => setCreateModal(true)}>Create New Auction</Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Auction header card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Season</p>
                <h2 className="text-3xl font-black text-gray-900">{auction.season}</h2>
              </div>
              <span
                className={`px-3 py-1.5 rounded-full text-sm font-semibold ${
                  STATUS_STYLES[auction.status] || 'text-gray-600 bg-gray-100'
                }`}
              >
                {auction.status?.charAt(0).toUpperCase() + auction.status?.slice(1)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-6">
              {[
                { label: 'Total Players', value: auction.total_players ?? 0, color: 'text-gray-900', bg: 'bg-gray-50' },
                { label: 'Sold', value: auction.sold_count ?? 0, color: 'text-green-700', bg: 'bg-green-50' },
                { label: 'Unsold', value: auction.unsold_count ?? 0, color: 'text-red-600', bg: 'bg-red-50' },
              ].map((stat) => (
                <div key={stat.label} className={`${stat.bg} rounded-lg p-4 text-center`}>
                  <p className={`text-3xl font-black ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-gray-500 mt-1 font-medium">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Team budget cards */}
          {auction.teams && auction.teams.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {auction.teams.map((team) => {
                const total = team.total_budget || 1;
                const remaining = team.remaining_budget ?? total;
                const used = total - remaining;
                const pct = Math.round((used / total) * 100);
                const color = TEAM_COLORS[team.name] || '#6366f1';
                return (
                  <div key={team.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                      <h3 className="font-bold text-gray-800">{team.name}</h3>
                    </div>
                    <div className="mb-3">
                      <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                        <span>Remaining</span>
                        <span className="font-semibold text-gray-800">{formatCurrency(remaining)}</span>
                      </div>
                      <ProgressBar value={pct} className="h-2" color={pct > 80 ? 'red' : pct > 50 ? 'yellow' : 'green'} />
                      <div className="flex justify-between text-xs text-gray-400 mt-1">
                        <span>Used: {formatCurrency(used)}</span>
                        <span>Total: {formatCurrency(total)}</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">{team.player_count ?? 0} players acquired</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Fee Configuration */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-900">Fee Configuration</h2>
              <Button size="sm" onClick={() => setFeeModal(true)}>Configure Fees</Button>
            </div>
            {feeConfig ? (
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xl font-black text-gray-900">{formatCurrency(feeConfig.member_base_fee)}</p>
                  <p className="text-xs text-gray-500 mt-1">Member Base Fee</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-xl font-black text-gray-900">{formatCurrency(feeConfig.guest_base_fee)}</p>
                  <p className="text-xs text-gray-500 mt-1">Guest Base Fee</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <p className="text-sm font-semibold text-gray-900">
                    {feeConfig.enrollment_deadline
                      ? new Date(feeConfig.enrollment_deadline).toLocaleDateString()
                      : '—'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Enrollment Deadline</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">No fee configuration yet. Click "Configure Fees" to set up.</p>
            )}
          </div>

          {/* Member Discounts */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Member Discounts</h2>
              <Button size="sm" variant="outline" onClick={() => setDiscountModal(true)}>+ Add Discount</Button>
            </div>
            {discounts.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No discounts configured</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Member</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Original Fee</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Discounted Fee</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Reason</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {discounts.map((d) => (
                      <tr key={d.id} className="hover:bg-gray-50">
                        <td className="px-6 py-3 font-medium text-gray-900">{d.member_name}</td>
                        <td className="px-6 py-3 text-gray-500 line-through">{formatCurrency(feeConfig?.member_base_fee || 0)}</td>
                        <td className="px-6 py-3 font-semibold text-green-700">{formatCurrency(d.discounted_fee)}</td>
                        <td className="px-6 py-3 text-gray-500">{d.reason || '—'}</td>
                        <td className="px-6 py-3">
                          <button
                            onClick={() => handleRemoveDiscount(d.member_id)}
                            className="text-red-500 hover:text-red-700 text-xs font-medium"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Enrollment Management */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-semibold text-gray-900">Enrollment Management</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${feeConfig?.enrollment_open ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {feeConfig?.enrollment_open ? 'Open' : 'Closed'}
                </span>
              </div>
              <Button
                size="sm"
                variant={feeConfig?.enrollment_open ? 'danger' : 'primary'}
                onClick={handleToggleEnrollment}
                disabled={togglingEnroll}
              >
                {togglingEnroll ? '...' : feeConfig?.enrollment_open ? 'Close Enrollment' : 'Open Enrollment'}
              </Button>
            </div>

            {/* Enrollment Stats */}
            {enrollStats && (
              <div className="px-6 py-4 border-b border-gray-100 grid grid-cols-5 gap-3 text-center text-sm">
                {[
                  { label: 'Total', value: enrollStats.total, color: 'text-gray-900' },
                  { label: 'Paid', value: enrollStats.paid, color: 'text-green-700' },
                  { label: 'Unpaid', value: enrollStats.unpaid, color: 'text-red-600' },
                  { label: 'Members', value: enrollStats.members, color: 'text-blue-700' },
                  { label: 'Guests', value: enrollStats.guests, color: 'text-purple-700' },
                ].map((s) => (
                  <div key={s.label} className="bg-gray-50 rounded-lg p-2">
                    <p className={`text-lg font-black ${s.color}`}>{s.value}</p>
                    <p className="text-xs text-gray-400">{s.label}</p>
                  </div>
                ))}
              </div>
            )}

            {enrollLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : enrollments.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No enrollments yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Original Fee</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Final Fee</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Discount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {enrollments.map((e) => (
                      <tr key={e.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {e.member_name || e.guest_name}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${e.player_type === 'member' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                            {e.player_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{formatCurrency(e.original_fee)}</td>
                        <td className="px-4 py-3 font-semibold text-gray-900">{formatCurrency(e.enrollment_fee)}</td>
                        <td className="px-4 py-3">
                          {e.discount_amount > 0
                            ? <span className="text-green-600 text-xs">-{formatCurrency(e.discount_amount)}</span>
                            : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          {e.fee_paid
                            ? <span className="text-green-700 font-medium">✓ Paid</span>
                            : <span className="text-amber-600 font-medium">Pending</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Auction Controls */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Auction Controls</h2>
            {auction.status === 'pending' && (
              <Button className="w-full sm:w-auto" onClick={handleStartAuction} disabled={starting}>
                {starting ? 'Starting...' : 'Start Auction →'}
              </Button>
            )}
            {auction.status === 'active' && (
              <Button className="w-full sm:w-auto" onClick={() => navigate(`/bidding/live/${auction.id}`)}>
                Join Live Auction →
              </Button>
            )}
            {auction.status === 'completed' && (
              <Button variant="secondary" className="w-full sm:w-auto" onClick={handleViewResults}>
                View Results
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Create Auction Modal */}
      <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title="Create New Auction">
        <div className="space-y-5">
          <p className="text-sm text-gray-600">Create a new IPL-style player auction for a season.</p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Season <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. 2025-26"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateAuction()}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setCreateModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleCreateAuction} disabled={creating}>
              {creating ? 'Creating...' : 'Create Auction'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Fee Config Modal */}
      <Modal isOpen={feeModal} onClose={() => setFeeModal(false)} title="Configure Enrollment Fees">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Member Base Fee (₹)</label>
            <input
              type="number" min={0}
              value={feeForm.member_base_fee}
              onChange={(e) => setFeeForm(f => ({ ...f, member_base_fee: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. 100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Guest Base Fee (₹)</label>
            <input
              type="number" min={0}
              value={feeForm.guest_base_fee}
              onChange={(e) => setFeeForm(f => ({ ...f, guest_base_fee: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. 200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Enrollment Deadline</label>
            <input
              type="datetime-local"
              value={feeForm.enrollment_deadline}
              onChange={(e) => setFeeForm(f => ({ ...f, enrollment_deadline: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setFeeModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleSaveFees} disabled={savingFees}>
              {savingFees ? 'Saving...' : 'Save Configuration'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Discount Modal */}
      <Modal isOpen={discountModal} onClose={() => setDiscountModal(false)} title="Add Member Discount">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Member ID</label>
            <input
              type="text"
              value={discountForm.member_id}
              onChange={(e) => setDiscountForm(f => ({ ...f, member_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Member UUID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Discounted Fee (₹)</label>
            <input
              type="number" min={0}
              value={discountForm.discounted_fee}
              onChange={(e) => setDiscountForm(f => ({ ...f, discounted_fee: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. 50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
            <input
              type="text"
              value={discountForm.reason}
              onChange={(e) => setDiscountForm(f => ({ ...f, reason: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. Founding member discount"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setDiscountModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleSaveDiscount} disabled={savingDiscount}>
              {savingDiscount ? 'Saving...' : 'Save Discount'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Results Modal */}
      <Modal isOpen={resultsModal} onClose={() => setResultsModal(false)} title={`Auction Results — ${auction?.season || ''}`}>
        {resultsLoading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : results.length === 0 ? (
          <p className="text-center text-gray-500 py-8 text-sm">No results available</p>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {results.map((teamResult) => (
              <div key={teamResult.team_id} className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 flex items-center gap-2" style={{ backgroundColor: (TEAM_COLORS[teamResult.team_name] || '#6366f1') + '20' }}>
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: TEAM_COLORS[teamResult.team_name] || '#6366f1' }} />
                  <p className="font-bold text-gray-800">{teamResult.team_name}</p>
                  <span className="ml-auto text-xs text-gray-500">{teamResult.players?.length || 0} players</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {(teamResult.players || []).map((p) => (
                    <div key={p.member_id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-800">{p.player_name}</span>
                      <span className="text-green-600 font-semibold">{formatCurrency(p.sold_price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4">
          <Button className="w-full" variant="secondary" onClick={() => setResultsModal(false)}>Close</Button>
        </div>
      </Modal>
    </Layout>
  );
}
