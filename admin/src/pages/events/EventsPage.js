import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { getAllEvents } from '../../api/events.api';
import { formatDateTime, formatCurrency } from '../../utils/formatters';

const FILTER_TABS = ['All', 'Upcoming', 'Active', 'Completed'];

export default function EventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const res = await getAllEvents();
        setEvents(res.data?.data?.events || []);
      } catch (err) {
        toast.error('Failed to load events');
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const filteredEvents = events.filter((e) => {
    if (activeTab === 'All') return true;
    return e.status?.toLowerCase() === activeTab.toLowerCase();
  });

  return (
    <Layout title="Events">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Events</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage club events, socials, and training sessions
            </p>
          </div>
          <Button onClick={() => navigate('/events/create')}>
            + Create Event
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={[
                'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px',
                activeTab === tab
                  ? 'border-green-700 text-green-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
              ].join(' ')}
            >
              {tab}
              {tab !== 'All' && (
                <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 rounded-full px-1.5 py-0.5">
                  {events.filter((e) => e.status?.toLowerCase() === tab.toLowerCase()).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Spinner size="lg" text="Loading events..." />
          </div>
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon="🎉"
            title="No events found"
            message={
              activeTab === 'All'
                ? 'Create your first event to get started.'
                : `No ${activeTab.toLowerCase()} events yet.`
            }
            action={
              <Button onClick={() => navigate('/events/create')}>
                Create Event
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onViewAttendance={() => navigate(`/events/${event.id}/attendance`)}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

function EventCard({ event: e, onViewAttendance }) {
  const goingCount = e.rsvp_count ?? e.going_count ?? 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-bold text-gray-900 leading-tight">{e.title}</h2>
        <Badge status={e.status} label={e.status} />
      </div>

      {/* Event type badge */}
      {e.event_type && (
        <span className="inline-flex w-fit items-center rounded-full bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 capitalize">
          {e.event_type}
        </span>
      )}

      {/* Details */}
      <div className="space-y-1.5 text-sm text-gray-600">
        {e.scheduled_at && (
          <p>
            <span className="mr-1">📅</span>
            {formatDateTime(e.scheduled_at)}
          </p>
        )}
        {e.venue && (
          <p>
            <span className="mr-1">📍</span>
            {e.venue}
          </p>
        )}
        <div className="flex items-center gap-3">
          <p>
            <span className="mr-1">👥</span>
            {goingCount} going
          </p>
          {e.max_capacity && (
            <p className="text-gray-400">Max: {e.max_capacity}</p>
          )}
        </div>
        {e.is_paid && Number(e.ticket_price) > 0 && (
          <p>
            <span className="mr-1">💰</span>
            Paid event {formatCurrency(e.ticket_price)}
          </p>
        )}
      </div>

      {/* Button row */}
      <div className="flex items-center gap-2 pt-1 border-t border-gray-100 mt-auto">
        <Button size="sm" onClick={onViewAttendance}>
          View Attendance
        </Button>
        <Button size="sm" variant="outline">
          Edit
        </Button>
      </div>
    </div>
  );
}
