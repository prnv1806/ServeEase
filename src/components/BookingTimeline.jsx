import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { Dialog, DialogContent } from './ui/Dialog.jsx';
import { cn } from '../lib/utils.js';

export default function BookingTimeline({ history = [] }) {
  const [selectedStep, setSelectedStep] = useState(null);

  if (!history.length) {
    return (
      <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
        No status history recorded yet.
      </p>
    );
  }

  return (
    <>
      <ol className="relative border-l-2 border-[#E7E5E4] dark:border-[#44403C] ml-3 space-y-5">
        {history.map((entry, idx) => {
          const isLast = idx === history.length - 1;
          const isNegative = entry.toStatus === 'REJECTED' || entry.toStatus === 'CANCELLED';

          return (
            <li key={entry.id} className="ml-6 relative">
              <span
                className={cn(
                  'absolute -left-[35px] flex items-center justify-center w-6 h-6 rounded-full ring-4 ring-white dark:ring-[#292524]',
                  isLast && !isNegative
                    ? 'bg-[#C2410C] text-white'
                    : isNegative
                      ? 'bg-[#991B1B] text-white'
                      : 'bg-[#FEF3C7] dark:bg-[#3F3A36] text-[#92400E] dark:text-[#FCD34D]'
                )}
              >
                {isNegative ? (
                  <XCircle className="w-3.5 h-3.5" />
                ) : isLast ? (
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
              </span>

              <button
                type="button"
                onClick={() => setSelectedStep(entry)}
                className="w-full text-left rounded-xl p-2.5 -ml-2 hover:bg-[#FEF3C7]/70 dark:hover:bg-[#3F3A36] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={entry.toStatus} />
                  <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                </div>
                {entry.note && (
                  <p className="text-sm text-[#292524] dark:text-[#FAFAF9] mt-1.5">{entry.note}</p>
                )}
                {entry.changedByUser && (
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                    By {entry.changedByUser.name} ({entry.changedByUser.role}) • Click for details
                  </p>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      <Dialog open={Boolean(selectedStep)} onOpenChange={(open) => !open && setSelectedStep(null)}>
        <DialogContent
          size="sm"
          title="Status Step Details"
          description="Audit trail for this booking transition"
        >
          {selectedStep && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#57534E] dark:text-[#A8A29E]">Transition</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                    {selectedStep.fromStatus || 'NEW'}
                  </span>
                  <span>&rarr;</span>
                  <StatusBadge status={selectedStep.toStatus} />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#57534E] dark:text-[#A8A29E]">Timestamp</span>
                <span className="font-medium text-[#292524] dark:text-[#FAFAF9]">
                  {new Date(selectedStep.createdAt).toLocaleString()}
                </span>
              </div>
              {selectedStep.changedByUser && (
                <div className="flex items-center justify-between">
                  <span className="text-[#57534E] dark:text-[#A8A29E]">Actor</span>
                  <span className="font-medium text-[#292524] dark:text-[#FAFAF9]">
                    {selectedStep.changedByUser.name} ({selectedStep.changedByUser.role})
                  </span>
                </div>
              )}
              {selectedStep.note && (
                <div className="rounded-lg bg-[#FEF3C7]/60 dark:bg-[#3F3A36] p-3">
                  <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] mb-1">Note</p>
                  <p className="text-[#292524] dark:text-[#FAFAF9]">{selectedStep.note}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
