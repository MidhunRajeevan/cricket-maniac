import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/layout/Layout';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { createEvent } from '../../api/events.api';
import { EVENT_TYPES } from '../../utils/constants';

const initialForm = {
  title: '',
  description: '',
  event_type: 'social',
  venue: '',
  scheduled_at: '',
  max_capacity: '',
  is_paid: false,
  ticket_price: '',
};

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Event title is required';
    if (!form.venue.trim()) errs.venue = 'Venue is required';
    if (!form.scheduled_at) errs.scheduled_at = 'Date and time are required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    try {
      setLoading(true);
      const payload = {
        title: form.title,
        description: form.description,
        event_type: form.event_type,
        venue: form.venue,
        scheduled_at: form.scheduled_at,
        is_paid: form.is_paid,
      };
      if (form.max_capacity) payload.max_capacity = Number(form.max_capacity);
      if (form.is_paid && form.ticket_price) payload.ticket_price = Number(form.ticket_price);

      await createEvent(payload);
      toast.success('Event created successfully');
      navigate('/events');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Create Event">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Event</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Schedule a new club event, training session or social gathering
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">

            {/* Title */}
            <Input
              label="Event Title"
              name="title"
              type="text"
              placeholder="e.g. End of Season Dinner"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              error={errors.title}
              required
            />

            {/* Description */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Description</label>
              <textarea
                rows={3}
                placeholder="Tell members what to expect at this event..."
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent hover:border-gray-400 transition-colors resize-none"
              />
            </div>

            {/* Event Type selector */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">Event Type</label>
              <div className="flex gap-2 flex-wrap">
                {EVENT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => set('event_type', type)}
                    className={[
                      'px-4 py-2 rounded-full text-sm font-medium border transition-colors capitalize',
                      form.event_type === type
                        ? 'bg-green-700 text-white border-green-700'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-green-600 hover:text-green-700',
                    ].join(' ')}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Venue */}
            <Input
              label="Venue"
              name="venue"
              type="text"
              placeholder="e.g. The Grand Hotel, Bandra"
              value={form.venue}
              onChange={(e) => set('venue', e.target.value)}
              error={errors.venue}
              required
            />

            {/* Scheduled Date & Time */}
            <Input
              label="Scheduled Date & Time"
              name="scheduled_at"
              type="datetime-local"
              value={form.scheduled_at}
              onChange={(e) => set('scheduled_at', e.target.value)}
              error={errors.scheduled_at}
              required
            />

            {/* Max Attendees */}
            <Input
              label="Max Attendees"
              name="max_capacity"
              type="number"
              min={1}
              placeholder="Leave blank for unlimited"
              value={form.max_capacity}
              onChange={(e) => set('max_capacity', e.target.value)}
              hint="Leave blank if there is no attendance limit"
            />

            {/* Is Paid toggle */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.is_paid}
                onClick={() => set('is_paid', !form.is_paid)}
                className={[
                  'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2',
                  form.is_paid ? 'bg-green-700' : 'bg-gray-200',
                ].join(' ')}
              >
                <span
                  className={[
                    'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                    form.is_paid ? 'translate-x-5' : 'translate-x-0',
                  ].join(' ')}
                />
              </button>
              <label className="text-sm font-medium text-gray-700 cursor-pointer" onClick={() => set('is_paid', !form.is_paid)}>
                Paid Event
              </label>
            </div>

            {/* Ticket Price (only if is_paid) */}
            {form.is_paid && (
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">
                  Ticket Price (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">₹</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={form.ticket_price}
                    onChange={(e) => set('ticket_price', e.target.value)}
                    className="w-full pl-7 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent hover:border-gray-400 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" loading={loading}>
                Create Event
              </Button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
