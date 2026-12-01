import React from 'react';

const PRIORITY_STYLES = {
  HIGH: 'bg-red-50 text-red-700 border-red-200',
  MEDIUM: 'bg-orange-50 text-orange-700 border-orange-200',
  LOW: 'bg-green-50 text-green-700 border-green-200',
};

export default function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || 'bg-gray-100 text-gray-700 border-gray-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {priority}
    </span>
  );
}
