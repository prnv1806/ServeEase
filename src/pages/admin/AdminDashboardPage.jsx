import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarCheck,
  FolderKanban,
  MessageSquareWarning,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import { PageSkeleton } from '../../components/ui/Skeletons.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

const BAR_COLORS = {
  REQUESTED: 'bg-[#F59E0B]',
  ACCEPTED: 'bg-[#C2410C]',
  IN_PROGRESS: 'bg-[#EA580C]',
  COMPLETED: 'bg-[#065F46] dark:bg-[#6EE7B7]',
  REJECTED: 'bg-[#991B1B] dark:bg-[#FCA5A5]',
  CANCELLED: 'bg-[#57534E] dark:bg-[#A8A29E]',
};

export default function AdminDashboardPage() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => (await axiosClient.get('/admin/stats')).data.data,
  });

  if (isLoading) return <PageSkeleton />;

  const byStatus = stats?.bookings?.byStatus || {};
  const maxCount = Math.max(1, ...Object.values(byStatus));

  return (
    <TransitionWrapper className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">Admin Overview</h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Monitor platform activity, approve providers, track revenue, and resolve complaints.
        </p>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load platform stats.')} />}

      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard icon={Users} label="Total Users" value={stats.users.total} to="/admin/users" />
            <StatCard
              icon={UserCheck}
              label="Pending Approvals"
              value={stats.providers.pending}
              highlight={stats.providers.pending > 0}
              to="/admin/providers"
            />
            <StatCard
              icon={FolderKanban}
              label="Active Categories"
              value={stats.categories.active}
              to="/admin/categories"
            />
            <StatCard
              icon={CalendarCheck}
              label="Total Bookings"
              value={stats.bookings.total}
              to="/admin/bookings"
            />
            <StatCard
              icon={Wallet}
              label="Completed Volume"
              value={`₹${stats.bookings.completedRevenue || 0}`}
              to="/admin/bookings"
            />
            <StatCard
              icon={MessageSquareWarning}
              label="Open Complaints"
              value={stats.complaints.open}
              highlight={stats.complaints.open > 0}
              to="/admin/complaints"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">
                Bookings by Status
              </h2>
              <div className="space-y-3">
                {Object.entries(byStatus).map(([status, count]) => (
                  <div key={status} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#57534E] dark:text-[#A8A29E]">
                        {status.replace(/_/g, ' ')}
                      </span>
                      <span className="font-bold text-[#292524] dark:text-[#FAFAF9]">{count}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F3A36] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${BAR_COLORS[status] || 'bg-[#C2410C]'}`}
                        style={{ width: `${Math.round((count / maxCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#292524] dark:text-[#FAFAF9]">
                Provider Verification Pipeline
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Pending', value: stats.providers.pending, color: 'text-[#92400E] dark:text-[#FCD34D]' },
                  { label: 'Approved', value: stats.providers.approved, color: 'text-[#065F46] dark:text-[#6EE7B7]' },
                  { label: 'Rejected', value: stats.providers.rejected, color: 'text-[#991B1B] dark:text-[#FCA5A5]' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#FFFBEB] dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-[#44403C] p-4 text-center"
                  >
                    <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">{item.label}</p>
                    <p className={`text-3xl font-bold mt-1 ${item.color}`}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </TransitionWrapper>
  );
}

function StatCard({ icon: Icon, label, value, highlight, to }) {
  return (
    <Link
      to={to}
      className={`glass-card rounded-xl p-4 transition-all hover:shadow-md hover:-translate-y-0.5 ${
        highlight ? 'border-[#F59E0B] dark:border-[#FBBF24] ring-1 ring-[#FEF3C7] dark:ring-[#451A03]' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">{label}</span>
        <Icon className={`w-4 h-4 ${highlight ? 'text-[#F59E0B] dark:text-[#FBBF24]' : 'text-[#C2410C] dark:text-[#FB923C]'}`} />
      </div>
      <p className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9] mt-2">{value}</p>
    </Link>
  );
}
