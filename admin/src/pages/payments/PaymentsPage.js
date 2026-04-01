import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import Button from '../../components/common/Button';
import StatCard from '../../components/common/StatCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import PaymentPieChart from '../../components/charts/PaymentPieChart';
import { getPaymentReport } from '../../api/payments.api';
import { formatCurrency, formatDate, getStatusColor } from '../../utils/formatters';

const TABS = ['Overview', 'Dues', 'Transactions'];

export default function PaymentsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Overview');
  const [report, setReport] = useState(null);
  // dues state removed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');
        const reportRes = await getPaymentReport();
        setReport(reportRes.data?.data || reportRes.data || {});
      } catch (err) {
        setError('Failed to load payment data');
        toast.error('Failed to load payment data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const summaryCards = [
    {
      title: 'Total Collected (Month)',
      value: formatCurrency(report?.monthly_collected ?? 0),
      icon: '💰',
      trend: report?.monthly_trend,
      color: 'green',
    },
    {
      title: 'Total Pending Dues',
      value: formatCurrency(report?.total_pending_amount ?? 0),
      icon: '⏳',
      color: 'yellow',
    },
    {
      title: 'Overdue Count',
      value: report?.overdue_count ?? 0,
      icon: '🚨',
      color: 'red',
    },
    {
      title: 'Total This Year',
      value: formatCurrency(report?.yearly_collected ?? 0),
      icon: '📊',
      color: 'blue',
    },
  ];

  const pieData = report?.breakdown
    ? Object.entries(report.breakdown).map(([type, amount]) => ({
        name: type.charAt(0).toUpperCase() + type.slice(1),
        value: Number(amount) || 0,
      }))
    : [];

  const transactions = report?.recent_transactions || [];

  if (loading) {
    return (
      <Layout title="Payments">
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Payments">
        <div className="text-center py-20">
          <p className="text-red-500 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Payments">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <p className="text-sm text-gray-500 mt-1">Track dues, transactions, and financials</p>
        </div>
        <Button onClick={() => navigate('/payments/dues')}>Manage Dues</Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {summaryCards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            icon={card.icon}
            color={card.color}
          />
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === tab
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
              Payment Breakdown
            </h2>
            {pieData.length > 0 ? (
              <PaymentPieChart data={pieData} />
            ) : (
              <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
                No breakdown data
              </div>
            )}
          </div>

          {/* Monthly summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
              This Month
            </h2>
            <div className="space-y-3">
              {[
                { label: 'Dues Collected', value: report?.monthly_dues ?? 0 },
                { label: 'Event Payments', value: report?.monthly_events ?? 0 },
                { label: 'Charity Donations', value: report?.monthly_charity ?? 0 },
                { label: 'Other', value: report?.monthly_other ?? 0 },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <span className="text-sm text-gray-600">{item.label}</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatCurrency(item.value)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm font-bold text-gray-800">Total</span>
                <span className="text-base font-black text-indigo-700">
                  {formatCurrency(report?.monthly_collected ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dues Tab */}
      {activeTab === 'Dues' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
          <div className="mb-4">
            <div className="w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Dues Management</h3>
            <p className="text-sm text-gray-500">
              Create bulk dues, track payments, waive dues, and more.
            </p>
          </div>
          <Button onClick={() => navigate('/payments/dues')}>
            Go to Dues Management →
          </Button>
        </div>
      )}

      {/* Transactions Tab */}
      {activeTab === 'Transactions' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Recent Transactions</h2>
          </div>
          {transactions.length === 0 ? (
            <EmptyState title="No Transactions" message="No transactions found." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="px-6 py-3 text-left font-medium">Member</th>
                    <th className="px-6 py-3 text-left font-medium">Amount</th>
                    <th className="px-6 py-3 text-left font-medium">Type</th>
                    <th className="px-6 py-3 text-left font-medium">Date</th>
                    <th className="px-6 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-900">{tx.member_name}</p>
                        <p className="text-xs text-gray-400">{tx.member_phone}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(tx.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700 capitalize">
                          {tx.type?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(tx.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            tx.status
                          )}`}
                        >
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}
