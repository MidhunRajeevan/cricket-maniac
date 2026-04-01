import React from 'react';

export function EmptyState({ icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {icon && (
        <div className="text-5xl mb-4 select-none" aria-hidden="true">
          {icon}
        </div>
      )}

      {title && (
        <h3 className="text-lg font-semibold text-gray-800 mb-2">{title}</h3>
      )}

      {message && (
        <p className="text-sm text-gray-500 max-w-sm leading-relaxed">{message}</p>
      )}

      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
export default EmptyState;
