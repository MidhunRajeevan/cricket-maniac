const logger = require('../../shared/utils/logger');

const registerBiddingSocketHandlers = (io, socket) => {
  // Join an auction room to receive real-time updates
  socket.on('auction:join', (auctionId) => {
    socket.join(`auction:${auctionId}`);
    logger.info(`Socket ${socket.id} joined auction room: auction:${auctionId}`);
    socket.emit('auction:joined', { auctionId, message: 'Joined auction room' });
  });

  // Leave an auction room
  socket.on('auction:leave', (auctionId) => {
    socket.leave(`auction:${auctionId}`);
    logger.info(`Socket ${socket.id} left auction room: auction:${auctionId}`);
  });
};

module.exports = { registerBiddingSocketHandlers };
