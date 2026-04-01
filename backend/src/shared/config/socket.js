const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const { registerBiddingSocketHandlers } = require('../../modules/bidding/bidding.socket');
const { registerMatchSocketHandlers } = require('../../modules/matches/matches.socket');
const biddingService = require('../../modules/bidding/bidding.service');
const matchesService = require('../../modules/matches/matches.service');

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error: no token'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      logger.error('Socket auth error', err);
      next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (user: ${socket.user?.id})`);
    registerBiddingSocketHandlers(io, socket);
    registerMatchSocketHandlers(io, socket);
    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  biddingService.setIO(io);
  matchesService.setIO(io);

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

module.exports = { initSocket, getIO };
