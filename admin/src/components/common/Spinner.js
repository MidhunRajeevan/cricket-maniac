import React from 'react';

const SIZE_CLASSES = {
  sm: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-2',
  lg: 'w-12 h-12 border-4',
};

export function Spinner({ size = 'md', text, fullPage = false }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  const spinner = (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullPage ? 'min-h-screen' : ''
      }`}
      role="status"
      aria-label={text || 'Loading'}
    >
      <div
        className={`${sizeClass} rounded-full border-gray-200 border-t-green-700 animate-spin`}
      />
      {text && (
        <p className="text-sm text-gray-500 animate-pulse">{text}</p>
      )}
    </div>
  );

  if (fullPage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
        {spinner}
      </div>
    );
  }

  return spinner;
}
export default Spinner;
