import React from 'react';

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
};

// Deterministic color from name hash
const COLORS = [
  'bg-green-600',
  'bg-blue-600',
  'bg-purple-600',
  'bg-orange-600',
  'bg-red-600',
  'bg-teal-600',
  'bg-indigo-600',
  'bg-pink-600',
  'bg-amber-600',
  'bg-cyan-600',
];

function getColorFromName(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function getInitials(name = '') {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function Avatar({ src, name = '', size = 'md', className = '' }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const colorClass = getColorFromName(name);
  const initials = getInitials(name);

  const base = `rounded-full flex-shrink-0 overflow-hidden ${sizeClass} ${className}`;

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={`${base} object-cover`}
        onError={(e) => {
          // Fallback to initials on broken image
          e.currentTarget.style.display = 'none';
          e.currentTarget.nextSibling?.removeAttribute('style');
        }}
      />
    );
  }

  return (
    <div
      className={`${base} ${colorClass} flex items-center justify-center text-white font-semibold select-none`}
      aria-label={name}
      title={name}
    >
      {initials || '?'}
    </div>
  );
}
export default Avatar;
