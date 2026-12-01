import React from 'react';
import { Check, Clock, XCircle } from 'lucide-react';

const STEPS = [
  { key: 'SUBMITTED', label: 'Complaint Submitted' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'ASSIGNED', label: 'Assigned to Department' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

export default function ProgressTracker({ currentStatus, statusHistory = [] }) {
  const isRejected = currentStatus === 'REJECTED';
  const currentIndex = STEPS.findIndex((s) => s.key === currentStatus);

  function getStepTimestamp(stepKey) {
    const match = statusHistory.find((h) => h.status === stepKey);
    if (!match?.updatedAt) return null;
    return new Date(match.updatedAt).toLocaleString();
  }

  return (
    <div className="w-full">
      {isRejected && (
        <div className="mb-4 flex items-center gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
          <XCircle className="w-5 h-5 shrink-0" />
          <div>
            <span className="font-semibold">Complaint Rejected:</span>{' '}
            {getStepTimestamp('REJECTED') && <span>Updated on {getStepTimestamp('REJECTED')}</span>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {STEPS.map((step, idx) => {
          const timestamp = getStepTimestamp(step.key);
          const completed = !isRejected && (idx <= currentIndex || Boolean(timestamp));
          const isCurrent = !isRejected && step.key === currentStatus;

          return (
            <div
              key={step.key}
              className={`relative p-3.5 rounded-xl border transition-colors ${
                completed
                  ? 'bg-[#EFF6FF] border-[#1E3A8A]/30'
                  : 'bg-white border-[#E5E7EB]'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                    step.key === 'RESOLVED' && completed
                      ? 'bg-green-600 text-white'
                      : completed
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-gray-100 text-gray-500 border border-[#E5E7EB]'
                  }`}
                >
                  {completed ? <Check className="w-4 h-4" /> : idx + 1}
                </div>
                <span className={`text-sm font-semibold ${completed ? 'text-[#1E3A8A]' : 'text-gray-500'}`}>
                  {step.label}
                </span>
              </div>

              <div className="pl-9 text-xs text-gray-600 flex items-center gap-1">
                {timestamp ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                    <span>{timestamp}</span>
                  </>
                ) : (
                  <span className="text-gray-400">{isCurrent ? 'Current Stage' : 'Pending'}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
