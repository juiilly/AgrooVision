import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import chatbotRoutes from './routes/chatbot.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import farmRoutes from './routes/farm.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import marketRoutes from './routes/market.routes.js';
import supplyChainRoutes from './routes/supplyChain.routes.js';
import weatherRoutes from './routes/weather.routes.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';
import { rateLimit } from './middleware/rate-limit.middleware.js';

export const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true
    })
  );
  app.use(helmet());
  app.use(express.json());
  app.use(morgan('dev'));
  app.use(rateLimit({ windowMs: 60 * 1000, max: 120, keyPrefix: 'global' }));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'AgroVision API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/weather', weatherRoutes);
  app.use('/api/market', marketRoutes);
  app.use('/api/farms', farmRoutes);
  app.use('/api/supply-chain', supplyChainRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/chatbot', chatbotRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
