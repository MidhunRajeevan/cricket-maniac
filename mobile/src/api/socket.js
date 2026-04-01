import { io } from 'socket.io-client';
import { API_URL } from '../config';
import { getToken } from '../store/authStore';

let socket = null;

export const connectSocket = async () => {
  const token = await getToken();
  socket = io(API_URL, {
    auth: { token },
    transports: ['websocket'],
  });
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
