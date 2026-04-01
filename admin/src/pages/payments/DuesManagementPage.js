import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { getAllDues, createBulkDues, waiveDue } from '../../api/payments.api';
import { formatCurrency, formatDate } from '../../utils/formatters';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const STATUS_STYLES = {
  paid: 'text-green-700 bg-green-100',
  pending: 'text-yellow-700 bg-yellow-100',
  overdue: 'text-red-700 bg-red-100',
  waived: 'text-gray-600 bg-gray-100',
};

const STATUS_FILTERS = ['All', 'Paid', 'Pending', 'Overdue', 'Waived'];

const currentYear = new Date().getFullYear();
const currentMonthIdx = new Date().getMonth(); // 0-indexed

export default function DuesManagementPage() {
  const [dues, setDues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [waivingId, setWaivingId] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('');

  // Create modal
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({
    month: MONTHS[currentMonthIdx],
    year: String(currentYear),
    amount: '',
    description: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);

  const fetchDues = async () => {
    try {
      setLoading(true);
      const res = await getAllDues({ limit: 200 });
      setDues(res.data?.data || res.data || []);
    } catch {
      toast.error('Failed to load dues');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDues();
  }, []);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const errs = {};
    if (!form.month) errs.month = 'Month is required';
    if (!form.year || isNaN(Number(form.year))) errs.year = 'Valid year is required';
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0)
      errs.amount = 'Enter a valid amount';
    if (!form.description.trim()) errs.description = 'Description is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateBulkDues = async () => {
    if (!validateForm()) return;
    try {
      setCreating(true);
      const monthIndex = MONTHS.indexOf(form.month) + 1;
      const due_date = `${form.year}-${String(monthIndex).padStart(2, '0')}-01`;
      await createBulkDues({
        amount: Number(form.amount),
        description: form.description.trim(),
        due_date,
        month: `${form.year}-${String(monthIndex).padStart(2, '0')}`,
      });
      toast.success('Bulk dues created for all active members!');
      setCreateModal(false);
      setForm({
        month: MONTHS[currentMonthIdx],
        year: String(currentYear),
        amount: '',
        description: '',
      });
      fetchDues();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create dues');
    } finally {
      setCreating(false);
    }
  };

  const handleWaive = async (due) => {
    try {
      setWaivingId(due.id);
      await waiveDue(due.id, 'Admin waiver');
      toast.success(`Due waived for ${due.member_name}`);
      fetchDues();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to waive due');
    } finally {
      setWaivingId('');
    }
  };

  // Filtered dues
  const filteredDues = dues.filter((due) => {
    const matchStatus =
      statusFilter === 'All' || due.status?.toLowerCase() === statusFilter.toLowerCase();
    const matchMonth = !monthFilter || due.month === monthFilter;
    return matchStatus && matchMonth;
  });

  // Unique months for filter
  const uniqueMonths = [...new Set(dues.map((d) => d.month).filter(Boolean))].sort().reverse();

  // Summary stats
  const stats = {
    total: dues.length,
    paid: dues.filter((d) => d.status === 'paid').length,
    pending: dues.filter((d) => d.status === 'pending').length,
    overdue: dues.filter((d) => d.status === 'overdue').length,
    waived: dues.filter((d) => d.status === 'waived').length,
    totalAmount: dues.reduce((s, d) => s + (Number(d.amount) || 0), 0),
    collectedAmount: dues
      .filter((d) => d.status === 'paid')
      .reduce((s, d) => s + (Number(d.amount) || 0), 0),
  };

  return (
    <Layout title="Dues Management">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dues Management</h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage monthly membership dues</p>
        </div>
        <Button onClick={() => setCreateModal(true)}>+ Create Bulk Dues</Button>
      </div>

      {/* Summary stats */}
      {!loading && dues.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            {
              label: 'Total Dues',
              value: stats.total,
              sub: formatCurrency(stats.totalAmount),
              color: 'bg-gray-50 border-gray-200',
            },
            {
              label: 'Paid',
              value: stats.paid,
              sub: formatCurrency(stats.collectedAmount),
              color: 'bg-green-50 border-green-200',
              textColor: 'text-green-700',
            },
            {
              label: 'Pending',
              value: stats.pending,
              sub: '',
              color: 'bg-yellow-50 border-yellow-200',
              textColor: 'text-yellow-700',
            },
            {
              label: 'Overdue',
              value: stats.overdue,
              sub: '',
              color: 'bg-red-50 border-red-200',
              textColor: 'text-red-700',
            },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl border p-4 ${s.color}`}>
              <p className={`text-2xl font-black ${s.textColor || 'text-gray-900'}`}>{s.value}</p>
              <p className="text-sm text-gray-600 font-medium mt-0.5">{s.label}</p>
              {s.sub && <p className="text-xs text-gray-400 mt-1">{s.sub}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        {/* Status filter */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                statusFilter === s
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Month filter */}
        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Months</option>
          {uniqueMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        {(statusFilter !== 'All' || monthFilter) && (
          <button
            onClick={() => { setStatusFilter('All'); setMonthFilter(''); }}
            className="text-xs text-indigo-600 hover:text-indigo-800 underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : filteredDues.length === 0 ? (
        <EmptyState
          title="No Dues Found"
          message={
            statusFilter !== 'All' || monthFilter
              ? 'No dues match your filters.'
              : 'No dues have been created yet.'
          }
          action={
            dues.length === 0 ? (
              <Button onClick={() => setCreateModal(true)}>Create Bulk Dues</Button>
            ) : null
          }
        />
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-500 font-medium">
              Showing {filteredDues.length} of {dues.length} dues
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-6 py-3 text-left font-medium">Member</th>
                  <th className="px-6 py-3 text-left font-medium">Month</th>
                  <th className="px-6 py-3 text-left font-medium">Amount</th>
                  <th className="px-6 py-3 text-left font-medium">Due Date</th>
                  <th className="px-6 py-3 text-left font-medium">Status</th>
                  <th className="px-6 py-3 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDues.map((due) => {
                  const canWaive =
                    due.status !== 'paid' && due.status !== 'waived';
                  return (
                    <tr key={due.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-gray-900">
                          {due.member_name}
                        </p>
                        <p className="text-xs text-gray-400">{due.member_phone}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {due.month || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(due.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {due.due_date ? formatDate(due.due_date) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                            STATUS_STYLES[due.status] || 'text-gray-600 bg-gray-100'
                          }`}
                        >
                          {due.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {canWaive ? (
                          <button
                            onClick={() => handleWaive(due)}
                            disabled={waivingId === due.id}
                            className="text-xs text-orange-600 hover:text-orange-800 font-medium underline disabled:opacity-50 disabled:no-underline"
                          >
                            {waivingId === due.id ? 'Waiving...' : 'Waive'}
                          </button>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Bulk Dues Modal */}
      <Modal
        isOpen={createModal}
        onClose={() => setCreateModal(false)}
        title="Create Bulk Dues"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            This will create dues for all active members for the selected month.
          </p>

          <div className="grid grid-cols-2 gap-4">
            {/* Month */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Month <span className="text-red-500">*</span>
              </label>
              <select
                value={form.month}
                onChange={(e) => setField('month', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${
                  formErrors.month ? 'border-red-400' : 'border-gray-300'
                }`}
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {formErrors.month && (
                <p className="mt-1 text-xs text-red-500">{formErrors.month}</p>
              )}
            </div>

            {/* Year */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Year <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="2020"
                max="2099"
                value={form.year}
                onChange={(e) => setField('year', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  formErrors.year ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {formErrors.year && (
                <p className="mt-1 text-xs text-red-500">{formErrors.year}</p>
              )}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount (₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                ₹
              </span>
              <input
                type="number"
                min="1"
                placeholder="500"
                value={form.amount}
                onChange={(e) => setField('amount', e.target.value)}
                className={`w-full pl-7 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  formErrors.amount ? 'border-red-400' : 'border-gray-300'
                }`}
              />
            </div>
            {formErrors.amount && (
              <p className="mt-1 text-xs text-red-500">{formErrors.amount}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder={`Monthly dues for ${form.month} ${form.year}`}
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                formErrors.description ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            {formErrors.description && (
              <p className="mt-1 text-xs text-red-500">{formErrors.description}</p>
            )}
          </div>

          {/* Preview */}
          {form.amount && !isNaN(Number(form.amount)) && Number(form.amount) > 0 && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-4 py-3 text-sm">
              <p className="text-indigo-700 font-medium">Preview</p>
              <p className="text-indigo-600 mt-0.5">
                Creates a due of{' '}
                <strong>{formatCurrency(Number(form.amount))}</strong> for{' '}
                <strong>
                  {form.month} {form.year}
                </strong>{' '}
                for all active members.
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setCreateModal(false)}
            >
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleCreateBulkDues} disabled={creating}>
              {creating ? 'Creating...' : 'Create Dues'}
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
