import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const { accessToken } = useAuthStore.getState();

    socket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000', {
      auth: { token: accessToken },
      withCredentials: true,
      autoConnect: false,
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
    });
  }

  return socket;
}

export function connectSocket(): void {
  const s = getSocket();
  if (!s.connected) s.connect();
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
    socket = null;
  }
}

export function joinProjectRoom(projectId: string): void {
  getSocket().emit('join:project', projectId);
}

export function leaveProjectRoom(projectId: string): void {
  getSocket().emit('leave:project', projectId);
}

export function joinTaskRoom(taskId: string): void {
  getSocket().emit('join:task', taskId);
}

export function leaveTaskRoom(taskId: string): void {
  getSocket().emit('leave:task', taskId);
}
