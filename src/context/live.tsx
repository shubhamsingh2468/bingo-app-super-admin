'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from '@/context/auth';
import type { AdminAlert, Room } from '@/types/admin';

type LiveContextValue = {
  connected: boolean;
  rooms: Room[];
  alerts: AdminAlert[];
  realtimeAvailable: boolean;
};

const LiveContext = createContext<LiveContextValue | null>(null);

export function AdminLiveProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [alerts, setAlerts] = useState<AdminAlert[]>([]);
  const realtimeAvailable = user?.role === 'SUPER_ADMIN' && Boolean(process.env.NEXT_PUBLIC_SOCKET_URL);

  useEffect(() => {
    if (!realtimeAvailable) return;
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
    if (!socketUrl) return;

    const socket: Socket = io(socketUrl, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      auth: (callback) => {
        void fetch('/api/auth/socket-token', { cache: 'no-store' })
          .then(async (response) => {
            const result = await response.json();
            callback(response.ok ? { token: result.token } : { token: '' });
          })
          .catch(() => callback({ token: '' }));
      },
    });
    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    const handleRooms = (event: { rooms: Room[] }) => setRooms(event.rooms);
    const handleRoom = (event: { room: Room }) => setRooms((current) => {
      const exists = current.some((room) => room.id === event.room.id);
      return exists
        ? current.map((room) => room.id === event.room.id ? event.room : room)
        : [...current, event.room].sort((left, right) => left.stake - right.stake);
    });
    const handleAlert = (alert: AdminAlert) => setAlerts((current) => [alert, ...current].slice(0, 20));

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('admin:live', handleRooms);
    socket.on('admin:room', handleRoom);
    socket.on('admin:alert', handleAlert);
    socket.connect();
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('admin:live', handleRooms);
      socket.off('admin:room', handleRoom);
      socket.off('admin:alert', handleAlert);
      socket.disconnect();
    };
  }, [realtimeAvailable]);

  const value = useMemo(() => ({ connected, rooms, alerts, realtimeAvailable }), [connected, rooms, alerts, realtimeAvailable]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export function useAdminLive() {
  const value = useContext(LiveContext);
  if (!value) throw new Error('useAdminLive must be used inside AdminLiveProvider.');
  return value;
}
