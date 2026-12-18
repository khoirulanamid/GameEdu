import { io } from 'socket.io-client';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let socket = null;

export function ambilSocket() {
  return socket;
}

export function sambungkanSocket(token) {
  if (socket) {
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(BASE, {
    autoConnect: false,
    reconnectionAttempts: 3,
    auth: token ? { token } : undefined,
  });
  socket.connect();
  return socket;
}

export function putuskanSocket() {
  socket?.disconnect();
  socket = null;
}

export function kirimEvent(event, payload = {}) {
  if (!socket?.connected) return false;
  socket.emit(event, payload);
  return true;
}

export function dengarkanEvent(event, handler) {
  if (!socket) return () => {};
  socket.on(event, handler);
  return () => socket?.off(event, handler);
}
