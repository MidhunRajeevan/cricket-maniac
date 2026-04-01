import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Avatar } from '../../components/common/Avatar';
import { Spinner } from '../../components/common/Spinner';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { getEventById, getAttendance, checkInMember } from '../../api/events.api';
import { getAllMembers } from '../../api/members.api';
import { formatDateTime } from '../../utils/formatters';

const RSVP_STATUS_ORDER = { going: 0, maybe: 1, not_going: 2 };

export default function EventAttendancePage() {
  const { id: eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);
  const [checkInLoading, setCheckInLoading] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [eventRes, attendanceRes, membersRes] = await Promise.all([
        getEventById(eventId),
        getAttendance(eventId),
        getAllMembers(),
      ]);
      setEvent(eventRes.data?.data || eventRes.data);
      setAttendees(attendanceRes.data?.data?.rsvps || []);
      setAllMembers(membersRes.data?.data?.members || []);
    } catch (err) {
      toast.error('Failed to load event data');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const refreshAttendance = async () => {
    try {
      const res = await getAttendance(eventId);
      setAttendees(res.data?.data?.rsvps || []);
    } catch (err) {
      // silent
    }
  };

  const handleCheckIn = async (memberId) => {
    try {
      setCheckInLoading(memberId);
      await checkInMember(eventId, memberId);
      toast.success('Member checked in successfully');
      await refreshAttendance();
      if (selectedMember?.id === memberId) {
        setSelectedMember(null);
        setMemberSearch('');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Check-in failed');
    } finally {
      setCheckInLoading(null);
    }
  };

  const filteredMembers = memberSearch.trim()
    ? allMembers
        .filter((m) =>
          (m.full_name || m.name || '')
            .toLowerCase()
            .includes(memberSearch.toLowerCase())
        )
        .slice(0, 5)
    : [];

  // Sort: checked in first, then by RSVP order
  const sortedAttendees = [...attendees].sort((a, b) => {
    if (a.checked_in && !b.checked_in) return -1;
    if (!a.checked_in && b.checked_in) return 1;
    const aOrder = RSVP_STATUS_ORDER[a.status] ?? 99;
    const bOrder = RSVP_STATUS_ORDER[b.rsvp_status] ?? 99;
    return aOrder - bOrder;
  });

  const goingCount = attendees.filter((a) => a.status === 'going').length;
  const maybeCount = attendees.filter((a) => a.status === 'maybe').length;
  const notGoingCount = attendees.filter((a) => a.status === 'not_going').length;
  const checkedInCount = attendees.filter((a) => a.checked_in).length;

  if (loading) {
    return (
      <Layout title="Event Attendance">
        <div className="flex items-center justify-center py-32">
          <Spinner size="lg" text="Loading attendance..." />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Event Attendance">
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        {/* Event header card */}
        {event && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-gray-900">{event.title}</h1>
                <div className="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
                  {event.scheduled_at && (
                    <span>📅 {formatDateTime(event.scheduled_at)}</span>
                  )}
                  {event.venue && (
                    <span>📍 {event.venue}</span>
                  )}
                </div>
              </div>
              <Badge status={event.status} label={event.status} />
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4">
          <StatCard title="Going" value={goingCount} icon="✅" color="green" />
          <StatCard title="Maybe" value={maybeCount} icon="🤔" color="yellow" />
          <StatCard title="Not Going" value={notGoingCount} icon="❌" color="red" />
          <StatCard title="Checked In" value={checkedInCount} icon="📍" color="blue" />
        </div>

        {/* Manual check-in */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">Manual Check-In</h2>
          <div className="relative">
            <input
              type="text"
              placeholder="Search member by name..."
              value={memberSearch}
              onChange={(e) => {
                setMemberSearch(e.target.value);
                setSelectedMember(null);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent"
            />

            {/* Dropdown */}
            {dropdownOpen && filteredMembers.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
                {filteredMembers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedMember(m);
                      setMemberSearch(m.full_name || m.name || '');
                      setDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left hover:bg-gray-50 transition-colors first:rounded-t-lg last:rounded-b-lg"
                  >
                    <Avatar name={m.full_name || m.name || ''} size="sm" />
                    <div>
                      <p className="font-medium text-gray-900">{m.full_name || m.name}</p>
                      {m.phone && <p className="text-xs text-gray-400">{m.phone}</p>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedMember && (
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-3">
                <Avatar name={selectedMember.full_name || selectedMember.name || ''} size="sm" />
                <span className="text-sm font-medium text-gray-900">
                  {selectedMember.full_name || selectedMember.name}
                </span>
              </div>
              <Button
                size="sm"
                onClick={() => handleCheckIn(selectedMember.id)}
                loading={checkInLoading === selectedMember.id}
                disabled={!!checkInLoading}
              >
                Check In
              </Button>
            </div>
          )}
        </div>

        {/* Attendees table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">
              Attendees
              <span className="ml-2 text-sm text-gray-400 font-normal">
                ({attendees.length})
              </span>
            </h2>
          </div>

          {sortedAttendees.length === 0 ? (
            <EmptyState
              icon="👥"
              title="No RSVPs yet"
              message="Members who RSVP will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">RSVP Status</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Checked In</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Check-in Time</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sortedAttendees.map((a) => {
                    const name = a.full_name || a.member_name || a.name || '';
                    return (
                      <tr key={a.id || a.member_id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={name} size="sm" src={a.avatar_url} />
                            <span className="font-medium text-gray-900">{name || '—'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3">
                          <Badge
                            status={
                              a.status === 'going'
                                ? 'active'
                                : a.status === 'not_going'
                                ? 'rejected'
                                : 'pending'
                            }
                            label={a.status?.replace('_', ' ') || '—'}
                          />
                        </td>
                        <td className="px-6 py-3">
                          {a.checked_in ? (
                            <span className="text-green-600 font-semibold">✓</span>
                          ) : (
                            <span className="text-gray-300 font-semibold">✗</span>
                          )}
                        </td>
                        <td className="px-6 py-3 text-gray-500">
                          {a.checked_in_at ? formatDateTime(a.checked_in_at) : '—'}
                        </td>
                        <td className="px-6 py-3">
                          {!a.checked_in && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCheckIn(a.member_id || a.id)}
                              loading={checkInLoading === (a.member_id || a.id)}
                              disabled={!!checkInLoading}
                            >
                              Check In
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
