import { WebSocketServer } from 'ws';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const app = createApp();
const server = app.listen(env.port, () => {
  logger.info('AgroVision API started', { port: env.port });
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (socket) => {
  socket.send(
    JSON.stringify({
      type: 'welcome',
      payload: {
        message: 'Connected to AgroVision live updates',
        timestamp: new Date().toISOString()
      }
    })
  );
});

setInterval(() => {
  const payload = JSON.stringify({
    type: 'alert',
    payload: {
      title: 'Live advisory update',
      description: 'Monitor afternoon temperature spike across Nashik plots.',
      timestamp: new Date().toISOString()
    }
  });

  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}, 30000);
