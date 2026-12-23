import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageSquareWarning } from 'lucide-react';
import axiosClient, { getApiErrorMessage } from '../../api/axiosClient.js';
import TransitionWrapper from '../../components/TransitionWrapper.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Dialog, DialogContent } from '../../components/ui/Dialog.jsx';
import { BookingCardSkeleton } from '../../components/ui/Skeletons.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorBanner from '../../components/ErrorBanner.jsx';

export default function CustomerComplaintsPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);

  const { data: complaints = [], isLoading, error } = useQuery({
    queryKey: ['my-complaints'],
    queryFn: async () => (await axiosClient.get('/complaints/my')).data.data || [],
  });

  return (
    <TransitionWrapper className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#292524] dark:text-[#FAFAF9]">My Complaints</h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Track issues reported against your bookings and view admin resolutions.
        </p>
      </div>

      {error && <ErrorBanner message={getApiErrorMessage(error, 'Failed to load complaints.')} />}

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No complaints filed"
          description="If you ever experience an issue with a booking, you can report it directly from My Bookings."
          actionLabel="Go to My Bookings"
          onAction={() => navigate('/customer/bookings')}
        />
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c.id} className="glass-card rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-[#292524] dark:text-[#FAFAF9]">{c.subject}</h2>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                    Service: {c.booking?.service?.title} • Provider: {c.booking?.provider?.user?.name} •{' '}
                    {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] line-clamp-2">{c.description}</p>

              <div className="flex items-center justify-between pt-2">
                {c.adminResolution ? (
                  <span className="text-xs font-semibold text-[#065F46] dark:text-[#6EE7B7]">
                    Resolution available
                  </span>
                ) : (
                  <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">Awaiting admin review</span>
                )}
                <Button variant="outline" size="sm" onClick={() => setSelected(c)}>
                  View Details
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent
          size="md"
          title={selected?.subject}
          description={`Filed on ${selected ? new Date(selected.createdAt).toLocaleString() : ''}`}
        >
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#57534E] dark:text-[#A8A29E]">Status</span>
                <StatusBadge status={selected.status} />
              </div>
              <div className="rounded-xl bg-[#FFFBEB] dark:bg-[#1C1917] p-4 border border-[#E7E5E4] dark:border-[#44403C]">
                <p className="text-xs font-semibold uppercase text-[#57534E] dark:text-[#A8A29E] mb-1">Description</p>
                <p className="text-[#292524] dark:text-[#FAFAF9]">{selected.description}</p>
              </div>
              {selected.adminResolution && (
                <div className="rounded-xl bg-[#D1FAE5] dark:bg-[#064E3B] border border-[#A7F3D0] dark:border-[#065F46] p-4">
                  <p className="text-xs font-semibold uppercase text-[#065F46] dark:text-[#6EE7B7] mb-1">
                    Admin Resolution
                  </p>
                  <p className="text-[#065F46] dark:text-[#6EE7B7]">{selected.adminResolution}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </TransitionWrapper>
  );
}
