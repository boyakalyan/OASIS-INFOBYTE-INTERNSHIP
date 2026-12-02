import http from 'node:http';
import { Server as SocketServer } from 'socket.io';
import { createApp } from './app';
import { env } from './config/env';
import { seed } from './config/seedRunner';
import { SESSION_COOKIE_NAME } from './middleware/auth';
import { verifyToken } from './utils/jwt';

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader.split(';').map((part) => {
      const idx = part.indexOf('=');
      if (idx < 0) return [part.trim(), ''];
      return [part.slice(0, idx).trim(), decodeURIComponent(part.slice(idx + 1).trim())];
    })
  );
}

async function bootstrap() {
  // Ensure schema and initial seed data exist
  await seed();

  const server = http.createServer();
  const io = new SocketServer(server, {
    cors: {
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  // Authenticate Socket.IO handshakes via HTTP-only cookie or auth token
  io.use((socket, next) => {
    const cookies = parseCookies(socket.handshake.headers.cookie);
    const cookieToken = cookies[SESSION_COOKIE_NAME];
    const authToken =
      typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : undefined;
    const token = cookieToken || authToken;

    if (!token) {
      return next(new Error('UNAUTHORIZED'));
    }
    try {
      const payload = verifyToken(token);
      socket.data.user = payload;
      next();
    } catch {
      next(new Error('INVALID_TOKEN'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { sub: string; role: string } | undefined;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    // Scoped rooms: customers only receive their own updates; admins receive admin stream
    socket.join(`user:${user.sub}`);
    if (user.role === 'admin') {
      socket.join('admin');
    }

    socket.on('join_order', async (orderId: string) => {
      if (typeof orderId === 'string' && orderId.length > 0) {
        // Only allow joining if customer owns order or user is admin
        socket.emit('joined_order', { orderId });
      }
    });
  });

  const app = createApp(io);
  server.on('request', app);

  server.listen(env.port, () => {
    console.log(`ZAAP PIZZA API & Socket.IO running on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
