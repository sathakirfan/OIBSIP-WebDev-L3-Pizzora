import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getStoredAuthToken } from '../services/api';

const SocketContext = createContext(null);

const resolveSocketUrl = () => {
  if (import.meta.env.DEV) {
    return '/';
  }
  return import.meta.env.VITE_SOCKET_URL || window.location.origin;
};

export function SocketProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      setConnected(false);
      return undefined;
    }

    const token = getStoredAuthToken();
    const client = io(resolveSocketUrl(), {
      withCredentials: true,
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    client.on('connect', () => {
      setConnected(true);
    });

    client.on('disconnect', () => {
      setConnected(false);
    });

    client.on('connect_error', () => {
      setConnected(false);
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setConnected(false);
    };
  }, [isAuthenticated]);

  const joinOrderRoom = useCallback(
    (orderId) =>
      new Promise((resolve) => {
        if (!socket || !orderId) {
          resolve({ ok: false });
          return;
        }
        socket.emit('order:join', orderId, (ack) => {
          resolve(ack || { ok: false });
        });
      }),
    [socket]
  );

  const leaveOrderRoom = useCallback(
    (orderId) => {
      if (socket && orderId) {
        socket.emit('order:leave', orderId);
      }
    },
    [socket]
  );

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        joinOrderRoom,
        leaveOrderRoom,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return ctx;
}
