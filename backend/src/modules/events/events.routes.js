const express = require('express');
const router = express.Router();
const eventsController = require('./events.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

// Public
router.get('/upcoming', eventsController.getUpcomingEvents);

// Auth required
router.get('/', authenticate, eventsController.getAllEvents);
router.get('/:id', authenticate, eventsController.getEventById);
router.post('/:id/rsvp', authenticate, eventsController.rsvpEvent);

// Admin only
router.post('/', authenticate, requireRole(['admin', 'owner']), eventsController.createEvent);
router.put('/:id', authenticate, requireRole(['admin', 'owner']), eventsController.updateEvent);
router.post('/:id/checkin', authenticate, requireRole(['admin', 'owner']), eventsController.checkIn);
router.get('/:id/attendance', authenticate, requireRole(['admin', 'owner']), eventsController.getEventAttendance);

module.exports = router;
