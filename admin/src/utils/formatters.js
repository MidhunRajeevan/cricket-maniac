import { format, parseISO, isValid } from 'date-fns';

export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (date) => {
  if (!date) return '';
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  if (!isValid(d)) return '';
  return format(d, 'd MMM yyyy');
};

export const formatDateTime = (date) => {
  if (!date) return '';
  const d = typeof date === 'string' ? parseISO(date) : new Date(date);
  if (!isValid(d)) return '';
  return format(d, 'd MMM yyyy, hh:mm aa');
};

export const getStatusColor = (status) => {
  const map = {
    active: 'text-green-700 bg-green-100',
    pending: 'text-yellow-700 bg-yellow-100',
    rejected: 'text-red-700 bg-red-100',
    suspended: 'text-gray-700 bg-gray-100',
    completed: 'text-blue-700 bg-blue-100',
    in_progress: 'text-orange-700 bg-orange-100',
  };
  return map[status] || 'text-gray-700 bg-gray-100';
};

export const getInitials = (name) => {
  if (!name) return '';
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0].toUpperCase())
    .join('');
};

export const formatNumber = (n) => {
  if (n == null) return '0';
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
};
