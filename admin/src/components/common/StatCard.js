import React from 'react';

const COLOR_CLASSES = {
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  orange: 'bg-orange-100 text-orange-700',
  red: 'bg-red-100 text-red-700',
  purple: 'bg-purple-100 text-purple-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  gray: 'bg-gray-100 text-gray-600',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  color = 'green',
  trend,
  onClick,
}) {
  const iconColors = COLOR_CLASSES[color] || COLOR_CLASSES.green;
  const isPositiveTrend = trend && !String(trend).startsWith('-');

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick(e) : undefined}
      className={[
        'bg-white rounded-xl shadow-sm border border-gray-100 p-5',
        'transition-all duration-200',
        onClick
          ? 'cursor-pointer hover:scale-[1.02] hover:shadow-md active:scale-[0.99]'
          : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start justify-between">
        {/* Value + Title */}
        <div className="flex-1 min-w-0">
          <p className="text-3xl font-bold text-gray-900 truncate">{value}</p>
          <p className="text-sm font-medium text-gray-600 mt-0.5">{title}</p>

          {subtitle && (
            <p className="text-xs text-gray-400 mt-1 truncate">{subtitle}</p>
          )}

          {trend !== undefined && trend !== null && (
            <div
              className={`inline-flex items-center gap-1 mt-2 text-xs font-medium ${
                isPositiveTrend ? 'text-green-600' : 'text-red-500'
              }`}
            >
              {isPositiveTrend ? (
                <svg
                  className="w-3 h-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg
                  className="w-3 h-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
              {trend}
            </div>
          )}
        </div>

        {/* Icon */}
        {icon && (
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ml-4 ${iconColors}`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
export default StatCard;
