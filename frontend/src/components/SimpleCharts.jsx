import React from 'react';

export function HorizontalBarChart({ data = [], labelKey, valueKey, color = '#1E3A8A' }) {
  const max = Math.max(...data.map((d) => d[valueKey] || 0), 1);

  if (data.length === 0) {
    return <p className="text-sm text-gray-500 py-4">No chart data available yet.</p>;
  }

  return (
    <div className="space-y-3">
      {data.map((item, idx) => {
        const value = item[valueKey] || 0;
        const pct = Math.round((value / max) * 100);
        return (
          <div key={idx}>
            <div className="flex justify-between text-xs font-medium text-[#1F2937] mb-1">
              <span className="truncate pr-2">{item[labelKey]}</span>
              <span className="font-semibold text-[#1E3A8A]">{value}</span>
            </div>
            <div className="w-full h-3 bg-[#EFF6FF] rounded-full overflow-hidden border border-[#E5E7EB]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ResolvedVsPendingChart({ resolved = 0, pending = 0, rejected = 0 }) {
  const total = resolved + pending + rejected;
  const pctResolved = total ? Math.round((resolved / total) * 100) : 0;
  const pctPending = total ? Math.round((pending / total) * 100) : 0;
  const pctRejected = total ? Math.max(0, 100 - pctResolved - pctPending) : 0;

  return (
    <div className="space-y-4">
      <div className="w-full h-6 rounded-full overflow-hidden bg-gray-100 border border-[#E5E7EB] flex">
        {pctResolved > 0 && (
          <div className="bg-green-600 h-full" style={{ width: `${pctResolved}%` }} title={`Resolved: ${resolved}`} />
        )}
        {pctPending > 0 && (
          <div className="bg-orange-500 h-full" style={{ width: `${pctPending}%` }} title={`Pending: ${pending}`} />
        )}
        {pctRejected > 0 && (
          <div className="bg-red-600 h-full" style={{ width: `${pctRejected}%` }} title={`Rejected: ${rejected}`} />
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-3 rounded-lg bg-green-50 border border-green-200">
          <div className="text-lg font-bold text-green-700">{resolved}</div>
          <div className="text-xs text-green-800">Resolved ({pctResolved}%)</div>
        </div>
        <div className="p-3 rounded-lg bg-orange-50 border border-orange-200">
          <div className="text-lg font-bold text-orange-700">{pending}</div>
          <div className="text-xs text-orange-800">Pending ({pctPending}%)</div>
        </div>
        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
          <div className="text-lg font-bold text-red-700">{rejected}</div>
          <div className="text-xs text-red-800">Rejected ({pctRejected}%)</div>
        </div>
      </div>
    </div>
  );
}
