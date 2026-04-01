const logger = require('../../shared/utils/logger');

const registerMatchSocketHandlers = (io, socket) => {
  socket.on('match:join', (matchId) => {
    socket.join(`match:${matchId}`);
    logger.info(`Socket ${socket.id} joined match room: match:${matchId}`);
    socket.emit('match:joined', { matchId, message: 'Joined match room' });
  });

  socket.on('match:leave', (matchId) => {
    socket.leave(`match:${matchId}`);
    logger.info(`Socket ${socket.id} left match room: match:${matchId}`);
  });
};

module.exports = { registerMatchSocketHandlers };
