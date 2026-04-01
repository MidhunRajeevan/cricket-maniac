import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { StatCard } from '../../components/common/StatCard';
import { Select } from '../../components/common/Select';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Button } from '../../components/common/Button';
import PaymentPieChart from '../../components/charts/PaymentPieChart';
import { getFinancialReport } from '../../api/reports.api';
import { formatCurrency, formatDate } from '../../utils/formatters';

const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const YEAR_OPTIONS = [2024, 2025, 2026, 2027].map((y) => ({
  value: String(y),
  label: String(y),
}));

export default function FinancialReportPage() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getFinancialReport({ month: Number(month), year: Number(year) });
      setReport(res.data?.data || res.data || null);
    } catch (err) {
      toast.error('Failed to load financial report');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    const members = report?.member_payments || report?.members || [];
    if (members.length === 0) {
      toast.error('No data to export');
      return;
    }

    const headers = ['Member Name', 'Dues Paid', 'Dues Pending', 'Last Payment'];
    const rows = members.map((m) => [
      `"${m.full_name || m.member_name || m.name || ''}"`,
      m.dues_paid ?? m.paid_amount ?? 0,
      m.dues_pending ?? m.pending_amount ?? 0,
      m.last_payment ? `"${formatDate(m.last_payment)}"` : '""',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `financial-report-${month}-${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('CSV exported successfully');
  };

  // Derived values from report
  const totalDues = Number(report?.total_dues || report?.dues_total || 0);
  const collected = Number(report?.dues_collected || report?.collected || 0);
  const pending = Number(report?.dues_pending || report?.pending || 0);
  const overdue = Number(report?.overdue || 0);
  const tournamentFees = Number(report?.tournament_fees || 0);
  const charityCollected = Number(report?.charity_collected || 0);
  const totalRevenue = Number(report?.total_revenue || collected + tournamentFees + charityCollected);

  const pieData = [
    { name: 'Dues', value: collected },
    { name: 'Tournament', value: tournamentFees },
    { name: 'Charity', value: charityCollected },
  ].filter((d) => d.value > 0);

  const memberPayments = report?.member_payments || report?.members || [];

  return (
    <Layout title="Financial Report">
      <div className="space-y-6">
        {/* Header + month/year selectors */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Financial Report</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Monthly financial overview for the club
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select
              options={MONTH_OPTIONS}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-36"
            />
            <Select
              options={YEAR_OPTIONS}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-28"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-32">
            <Spinner size="lg" text="Loading report..." />
          </div>
        ) : (
          <>
            {/* Primary stats row — 4 cards */}
            <div className="grid grid-cols-4 gap-4">
              <StatCard
                title="Total Dues"
                value={formatCurrency(totalDues)}
                icon="📋"
                color="blue"
              />
              <StatCard
                title="Collected"
                value={formatCurrency(collected)}
                icon="✅"
                color="green"
              />
              <StatCard
                title="Pending"
                value={formatCurrency(pending)}
                icon="⏳"
                color="yellow"
              />
              <StatCard
                title="Overdue"
                value={formatCurrency(overdue)}
                icon="⚠️"
                color="red"
              />
            </div>

            {/* Secondary stats row — 3 cards */}
            <div className="grid grid-cols-3 gap-4">
              <StatCard
                title="Tournament Fees"
                value={formatCurrency(tournamentFees)}
                icon="🏆"
                color="purple"
              />
              <StatCard
                title="Charity Collected"
                value={formatCurrency(charityCollected)}
                icon="❤️"
                color="orange"
              />
              <StatCard
                title="Total Revenue"
                value={formatCurrency(totalRevenue)}
                icon="💰"
                color="green"
              />
            </div>

            {/* Revenue Breakdown chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4">Revenue Breakdown</h2>
              {pieData.length === 0 ? (
                <EmptyState
                  icon="📊"
                  title="No revenue data"
                  message="No revenue recorded for this period."
                />
              ) : (
                <PaymentPieChart data={pieData} />
              )}
            </div>

            {/* Member Payment Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-semibold text-gray-900">
                  Member-wise Payments
                  <span className="ml-2 text-sm text-gray-400 font-normal">
                    ({memberPayments.length})
                  </span>
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleExportCSV}
                  disabled={memberPayments.length === 0}
                >
                  ⬇ Export CSV
                </Button>
              </div>

              {memberPayments.length === 0 ? (
                <EmptyState
                  icon="💳"
                  title="No payment data"
                  message="No member payment records for this period."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Member Name</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Dues Paid</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Dues Pending</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Last Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {memberPayments.map((m, idx) => {
                        const name = m.full_name || m.member_name || m.name || '—';
                        const paid = m.dues_paid ?? m.paid_amount ?? 0;
                        const pendingAmt = m.dues_pending ?? m.pending_amount ?? 0;
                        const lastPayment = m.last_payment;
                        return (
                          <tr key={m.id || m.member_id || idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-3 font-medium text-gray-900">{name}</td>
                            <td className="px-6 py-3 text-green-700 font-medium">
                              {formatCurrency(paid)}
                            </td>
                            <td className="px-6 py-3">
                              <span className={Number(pendingAmt) > 0 ? 'text-orange-600 font-medium' : 'text-gray-400'}>
                                {formatCurrency(pendingAmt)}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-gray-500">
                              {lastPayment ? formatDate(lastPayment) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
