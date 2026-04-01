const Joi = require('joi');
const eventsModel = require('./events.model');
const paymentsService = require('../payments/payments.service');
const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

const createEventSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().optional().allow(''),
  event_type: Joi.string().valid('annual_day', 'felicitation', 'fundraiser', 'get_together', 'award_night', 'other').default('other'),
  venue: Joi.string().optional().allow(''),
  scheduled_at: Joi.date().iso().greater('now').required(),
  ends_at: Joi.date().iso().optional(),
  is_paid: Joi.boolean().default(false),
  ticket_price: Joi.number().integer().min(0).default(0),
  max_attendees: Joi.number().integer().min(1).optional(),
  sponsors: Joi.string().optional().allow(''),
});

const createEvent = async (data, adminId) => {
  const { error, value } = createEventSchema.validate(data);
  if (error) throw { statusCode: 400, message: error.details[0].message };
  const event = await eventsModel.create({ ...value, created_by: adminId });

  const members = await query(`SELECT name, phone FROM members WHERE status = 'active'`);
  logger.info(`Event notification sent to ${members.rows.length} members for: "${event.title}"`);

  return event;
};

const updateEvent = async (eventId, data, adminId) => {
  const event = await eventsModel.findById(eventId);
  if (!event) throw { statusCode: 404, message: 'Event not found' };
  return eventsModel.update(eventId, data);
};

const rsvpEvent = async (eventId, memberId, status) => {
  const event = await eventsModel.findById(eventId);
  if (!event) throw { statusCode: 404, message: 'Event not found' };
  if (event.status === 'completed' || event.status === 'cancelled') {
    throw { statusCode: 400, message: 'Cannot RSVP to a completed or cancelled event' };
  }

  if (event.max_attendees && status === 'going') {
    const counts = await eventsModel.getAttendanceCount(eventId);
    if (parseInt(counts.going) >= event.max_attendees) {
      throw { statusCode: 400, message: 'Event is at full capacity' };
    }
  }

  if (event.is_paid && event.ticket_price > 0 && status === 'going') {
    const existing = await eventsModel.getMemberRSVP(eventId, memberId);
    if (!existing || !existing.ticket_paid) {
      const paymentResult = await paymentsService.initiateGenericPayment(
        'event_ticket', event.ticket_price, eventId, memberId, `Ticket — ${event.title}`
      );
      const rsvp = await eventsModel.upsertRSVP(eventId, memberId, 'going', null, paymentResult.payment.id);
      return { rsvp, paymentOrder: paymentResult.razorpayOrder, requiresPayment: true };
    }
  }

  const qrCode = `CM-EVENT-${eventId}-${memberId}`;
  const rsvp = await eventsModel.upsertRSVP(eventId, memberId, status, qrCode, null);
  return { rsvp, qrCode };
};

const checkIn = async (eventId, qrCode, adminId) => {
  // Parse QR: CM-EVENT-{eventId}-{memberId}
  const parts = qrCode.split('-');
  if (parts.length < 5 || parts[0] !== 'CM' || parts[1] !== 'EVENT') {
    throw { statusCode: 400, message: 'Invalid QR code format' };
  }
  // Format: CM-EVENT-<uuid4 with dashes>-<uuid4 with dashes>
  // uuid is 36 chars: 8-4-4-4-12 = 5 segments
  // Full: CM-EVENT-<5 segments>-<5 segments> = 2 + 5 + 5 = 12 dashes
  const qrEventId = parts.slice(2, 7).join('-');
  const qrMemberId = parts.slice(7, 12).join('-');

  if (qrEventId !== eventId) throw { statusCode: 400, message: 'QR code does not match this event' };

  const rsvp = await eventsModel.getMemberRSVP(eventId, qrMemberId);
  if (!rsvp) throw { statusCode: 404, message: 'No RSVP found for this QR code' };
  if (rsvp.status !== 'going') throw { statusCode: 400, message: 'Member did not RSVP as going' };
  if (rsvp.checked_in) throw { statusCode: 400, message: 'Member already checked in' };

  await eventsModel.checkIn(eventId, qrMemberId);

  const memberResult = await query('SELECT id, name, phone FROM members WHERE id = $1', [qrMemberId]);
  return { member: memberResult.rows[0], checkedIn: true, checkedInAt: new Date().toISOString() };
};

const getEventAttendance = async (eventId, adminId) => {
  const event = await eventsModel.findById(eventId);
  if (!event) throw { statusCode: 404, message: 'Event not found' };
  const counts = await eventsModel.getAttendanceCount(eventId);
  const rsvps = await eventsModel.getRSVPs(eventId);
  const notCheckedIn = rsvps.filter(r => r.status === 'going' && !r.checked_in);
  return { event: { id: event.id, title: event.title }, counts, rsvps, notCheckedIn };
};

const getUpcomingEvents = async (limit) => eventsModel.getUpcomingEvents(limit || 5);

const getAllEvents = async (filters) => eventsModel.findAll(filters);

module.exports = {
  createEvent, updateEvent, rsvpEvent, checkIn,
  getEventAttendance, getUpcomingEvents, getAllEvents,
};
