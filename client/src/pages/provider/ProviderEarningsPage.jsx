import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Wallet } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { PageSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

export default function ProviderEarningsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['provider-earnings'],
    queryFn: async () => (await axiosClient.get('/provider/earnings')).data.data,
  });

  const transactions = data?.transactions || [];
  const maxAmount = Math.max(1, ...transactions.map((t) => t.amount));

  const columns = useMemo(
    () => [
      {
        accessorKey: 'serviceTitle',
        header: 'Service',
        cell: ({ row }) => <span className="font-semibold">{row.original.serviceTitle}</span>,
      },
      {
        accessorKey: 'customerName',
        header: 'Customer',
      },
      {
        accessorKey: 'slotDate',
        header: 'Service Date',
      },
      {
        accessorKey: 'paymentMethod',
        header: 'Payment Mode',
        cell: ({ row }) => (
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FCD34D]">
            {row.original.paymentMethod?.replace(/_/g, ' ')}
          </span>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="font-bold text-[#065F46] dark:text-[#6EE7B7]">
            ₹{row.original.amount}
          </span>
        ),
      },
    ],
    []
  );

  if (isLoading) return <PageSkeleton />;

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Earnings &amp; Payouts</h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Offline pay-after-service revenue tracked from completed bookings.
        </p>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load earnings.')} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            <span>Total Collected</span>
            <Wallet className="w-4 h-4 text-[#065F46] dark:text-[#6EE7B7]" />
          </div>
          <p className="text-3xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-2">
            ₹{data?.totalEarnings || 0}
          </p>
        </div>
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            <span>Projected (Active Jobs)</span>
            <Clock className="w-4 h-4 text-[#C2410C] dark:text-[#FB923C]" />
          </div>
          <p className="text-3xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-2">
            ₹{data?.projectedEarnings || 0}
          </p>
        </div>
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            <span>Completed Services</span>
            <CheckCircle2 className="w-4 h-4 text-[#065F46] dark:text-[#6EE7B7]" />
          </div>
          <p className="text-3xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-2">
            {data?.completedCount || 0}
          </p>
        </div>
      </div>

      {transactions.length > 0 && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#292524] dark:text-[#FAFAF9]">
            Recent Completed Job Amounts
          </h2>
          <div className="space-y-2.5">
            {transactions.slice(0, 6).map((t) => (
              <div key={t.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#57534E] dark:text-[#A8A29E]">
                    {t.serviceTitle} ({t.slotDate})
                  </span>
                  <span className="font-bold">₹{t.amount}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C2410C] to-[#F59E0B]"
                    style={{ width: `${Math.round((t.amount / maxAmount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <DataTable
        data={transactions}
        columns={columns}
        emptyState={
          <EmptyState
            icon={Wallet}
            title="No completed earnings yet"
            description="Once you complete booked appointments, your pay-after-service ledger will appear here."
          />
        }
      />
    </TransitionWrapper>
  );
}
