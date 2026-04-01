const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./modules/auth/auth.routes');
const membersRoutes = require('./modules/members/members.routes');
const teamsRoutes = require('./modules/teams/teams.routes');
const biddingRoutes = require('./modules/bidding/bidding.routes');
const matchesRoutes = require('./modules/matches/matches.routes');
const tournamentsRoutes = require('./modules/tournaments/tournaments.routes');
const paymentsRoutes = require('./modules/payments/payments.routes');
const charityRoutes = require('./modules/charity/charity.routes');
const eventsRoutes = require('./modules/events/events.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const reportsRouter = require('./modules/notifications/reports.routes');
const errorMiddleware = require('./shared/middleware/error.middleware');

const app = express();

app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/members', membersRoutes);
app.use('/api/v1/teams', teamsRoutes);
app.use('/api/v1/bidding', biddingRoutes);
app.use('/api/v1/matches', matchesRoutes);
app.use('/api/v1/tournaments', tournamentsRoutes);
app.use('/api/v1/payments', paymentsRoutes);
app.use('/api/v1/charity', charityRoutes);
app.use('/api/v1/events', eventsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/reports', reportsRouter);

app.use(errorMiddleware);

module.exports = app;
