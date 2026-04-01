import React from 'react';

const COLOR_CLASSES = {
  green: 'bg-green-600',
  orange: 'bg-orange-500',
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  yellow: 'bg-yellow-500',
  purple: 'bg-purple-500',
};

const TRACK_COLORS = {
  green: 'bg-green-100',
  orange: 'bg-orange-100',
  red: 'bg-red-100',
  blue: 'bg-blue-100',
  yellow: 'bg-yellow-100',
  purple: 'bg-purple-100',
};

const HEIGHT_CLASSES = {
  1: 'h-1',
  2: 'h-2',
  3: 'h-3',
  4: 'h-4',
};

export function ProgressBar({
  value = 0,
  color = 'green',
  showLabel = false,
  height = 2,
  label,
}) {
  const clampedValue = Math.min(100, Math.max(0, value));
  const fillClass = COLOR_CLASSES[color] || COLOR_CLASSES.green;
  const trackClass = TRACK_COLORS[color] || TRACK_COLORS.green;
  const heightClass = HEIGHT_CLASSES[height] || HEIGHT_CLASSES[2];

  return (
    <div className="w-full">
      {(label || showLabel) && (
        <div className="flex items-center justify-between mb-1">
          {label && (
            <span className="text-xs font-medium text-gray-600">{label}</span>
          )}
          {showLabel && (
            <span className="text-xs font-semibold text-gray-700 ml-auto">
              {clampedValue}%
            </span>
          )}
        </div>
      )}
      <div
        className={`w-full rounded-full overflow-hidden ${trackClass} ${heightClass}`}
        role="progressbar"
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`${heightClass} rounded-full transition-all duration-500 ease-out ${fillClass}`}
          style={{ width: `${clampedValue}%` }}
        />
      </div>
    </div>
  );
}
export default ProgressBar;
