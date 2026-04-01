import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { clearAuth, getUser } from '../../store/authStore';
import { getPendingMembers } from '../../api/members.api';

const NAV_ITEMS = [
  { icon: '🏠', label: 'Dashboard', path: '/', exact: true },
  {
    icon: '👥',
    label: 'Members',
    expandable: true,
    children: [
      { label: 'All Members', path: '/members' },
      { label: 'Pending', path: '/members/pending', badge: true },
    ],
  },
  { icon: '🛡️', label: 'Teams', path: '/teams' },
  { icon: '🏏', label: 'Matches', path: '/matches' },
  { icon: '🔨', label: 'Bidding', path: '/bidding' },
  {
    icon: '💳',
    label: 'Payments',
    expandable: true,
    children: [
      { label: 'Overview', path: '/payments' },
      { label: 'Dues', path: '/payments/dues' },
      { label: 'Report', path: '/payments/report' },
    ],
  },
  { icon: '🏆', label: 'Tournaments', path: '/tournaments' },
  { icon: '📅', label: 'Events', path: '/events' },
  { icon: '❤️', label: 'Charity', path: '/charity' },
];

export function Sidebar({ pendingCount: pendingCountProp }) {
  const navigate = useNavigate();
  const [expandedMenus, setExpandedMenus] = useState({});
  const [pendingCount, setPendingCount] = useState(pendingCountProp ?? 0);

  useEffect(() => {
    getPendingMembers()
      .then((res) => {
        const data = res?.data ?? res;
        const count = Array.isArray(data)
          ? data.length
          : data?.total ?? data?.count ?? 0;
        setPendingCount(count);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (pendingCountProp !== undefined) setPendingCount(pendingCountProp);
  }, [pendingCountProp]);

  const toggleMenu = (label) => {
    setExpandedMenus((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const user = getUser();

  const getInitials = (name = '') =>
    name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-gray-900 text-gray-100 flex flex-col z-30">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-700">
        <span className="text-2xl">🏏</span>
        <div>
          <div className="font-bold text-green-400 text-base leading-tight">
            Cricket Maniac
          </div>
          <div className="text-gray-400 text-xs">Admin Panel</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {NAV_ITEMS.map((item) => {
          if (item.expandable) {
            const isOpen = expandedMenus[item.label];
            return (
              <div key={item.label}>
                <button
                  onClick={() => toggleMenu(item.label)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white transition-colors mb-0.5"
                >
                  <span className="flex items-center gap-3">
                    <span className="text-base">{item.icon}</span>
                    {item.label}
                  </span>
                  <svg
                    className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
                {isOpen && (
                  <div className="ml-7 mb-1 border-l border-gray-700 pl-3">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.path}
                        to={child.path}
                        end={child.path === '/members'}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors ${
                            isActive
                              ? 'bg-green-700 text-white font-medium'
                              : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                          }`
                        }
                      >
                        <span>{child.label}</span>
                        {child.badge && pendingCount > 0 && (
                          <span className="bg-red-500 text-white text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[20px] text-center leading-none">
                            {pendingCount > 99 ? '99+' : pendingCount}
                          </span>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium mb-0.5 transition-colors ${
                  isActive
                    ? 'bg-green-700 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="border-t border-gray-700 px-4 py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-green-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
            {getInitials(user?.name || 'Admin')}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-gray-100 truncate">
              {user?.name || 'Admin'}
            </div>
            <div className="text-xs text-gray-400 truncate">
              {user?.email || ''}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-red-900 hover:text-red-200 transition-colors"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          Logout
        </button>
      </div>
    </div>
  );
}
export default Sidebar;
