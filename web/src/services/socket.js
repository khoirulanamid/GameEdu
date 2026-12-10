import { io } from 'socket.io-client';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let socket = null;

export function sambungkanSocket(token) {
  if (socket?.connected) return socket;
  socket = io(BASE, {
    autoConnect: false,
    auth: token ? { token } : undefined,
  });
  socket.connect();
  return socket;
}

export function putuskanSocket() {
  socket?.disconnect();
  socket = null;
}
