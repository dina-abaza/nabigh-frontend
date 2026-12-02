import { io, type Socket } from 'socket.io-client';

// NEXT_PUBLIC_API_BASE_URL points at .../api/v1; Socket.IO listens on the
// same origin with no extra path, so strip everything after the host.
function apiOrigin() {
  return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? '').origin;
}

export function createNotificationSocket(token: string): Socket {
  return io(apiOrigin(), {
    auth: { token },
    autoConnect: false,
  });
}
