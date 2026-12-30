import { io } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, '');

let socketInstance = null;
let socketToken = null;

/**
 * Return a shared authenticated Socket.io client connected to the ServeEase backend.
 * Automatically reconnects with a fresh instance if the JWT token changes.
 */
export function getSocket() {
  const token = localStorage.getItem('serveease_token') || '';

  if (socketInstance && socketToken === token) {
    if (!socketInstance.connected) {
      socketInstance.auth = { token };
      socketInstance.connect();
    }
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  socketToken = token;
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: Boolean(token),
  });

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    socketToken = null;
  }
}

export { SOCKET_URL };
