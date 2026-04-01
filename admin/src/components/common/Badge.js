import React from 'react';

const STATUS_CONFIG = {
  active: { bg: 'bg-green-100', text: 'text-green-800', dot: 'bg-green-500' },
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-500' },
  rejected: { bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-red-500' },
  cancelled: { bg: 'bg-red-100', text: 'text-red-800', dot: 'bg-red-500' },
  suspended: { bg: 'bg-gray-100', text: 'text-gray-700', dot: 'bg-gray-400' },
  completed: { bg: 'bg-blue-100', text: 'text-blue-800', dot: 'bg-blue-500' },
  in_progress: { bg: 'bg-orange-100', text: 'text-orange-800', dot: 'bg-orange-500' },
};

const DEFAULT_CONFIG = {
  bg: 'bg-gray-100',
  text: 'text-gray-700',
  dot: 'bg-gray-400',
};

const SIZE_CLASSES = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
};

export function Badge({ status, label, size = 'sm' }) {
  const config = STATUS_CONFIG[status?.toLowerCase()] || DEFAULT_CONFIG;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const displayLabel = label || status || '';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${config.bg} ${config.text} ${sizeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config.dot}`} />
      {displayLabel}
    </span>
  );
}
export default Badge;
