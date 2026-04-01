const eventsService = require('./events.service');
const eventsModel = require('./events.model');
const { success, error } = require('../../shared/utils/apiResponse');

const createEvent = async (req, res, next) => {
  try {
    const event = await eventsService.createEvent(req.body, req.user.id);
    return success(res, event, 'Event created', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAllEvents = async (req, res, next) => {
  try {
    const result = await eventsService.getAllEvents(req.query);
    return success(res, result, 'Events fetched');
  } catch (err) { next(err); }
};

const getUpcomingEvents = async (req, res, next) => {
  try {
    const events = await eventsService.getUpcomingEvents(req.query.limit);
    return success(res, events, 'Upcoming events fetched');
  } catch (err) { next(err); }
};

const getEventById = async (req, res, next) => {
  try {
    const event = await eventsModel.findById(req.params.id);
    if (!event) return error(res, 'Event not found', 404);
    return success(res, event, 'Event fetched');
  } catch (err) { next(err); }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = await eventsService.updateEvent(req.params.id, req.body, req.user.id);
    return success(res, event, 'Event updated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const rsvpEvent = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) return error(res, 'status is required (going/not_going/maybe)', 400);
    const result = await eventsService.rsvpEvent(req.params.id, req.user.id, status);
    return success(res, result, 'RSVP recorded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const checkIn = async (req, res, next) => {
  try {
    const { qrCode } = req.body;
    if (!qrCode) return error(res, 'qrCode is required', 400);
    const result = await eventsService.checkIn(req.params.id, qrCode, req.user.id);
    return success(res, result, 'Check-in successful');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getEventAttendance = async (req, res, next) => {
  try {
    const result = await eventsService.getEventAttendance(req.params.id, req.user.id);
    return success(res, result, 'Attendance fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

module.exports = {
  createEvent, getAllEvents, getUpcomingEvents, getEventById,
  updateEvent, rsvpEvent, checkIn, getEventAttendance,
};
