import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ENV } from './config/env';
import { natsClient } from './services/natsClient';
import { globalRateLimiter, authRateLimiter } from './middleware/rateLimiter';
import { authRouter } from './routes/authRoutes';
import { userRouter } from './routes/userRoutes';
import { notificationRouter } from './routes/notificationRoutes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

// Global Rate Limiting
app.use(globalRateLimiter);

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    service: 'API Gateway',
    timestamp: new Date().toISOString(),
  });
});

// Route Registrations
app.use('/api/auth', authRateLimiter, authRouter);
app.use('/api/users', userRouter);
app.use('/api/notifications', notificationRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Endpoint ${req.method} ${req.path} not found`,
    },
  });
});

async function startServer() {
  try {
    await natsClient.connect();
    
    const port = Number(ENV.PORT);
    app.listen(port, () => {
      console.log(`🚀 [API Gateway] Running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Failed to start API Gateway:', error);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  console.log('\nShutting down API Gateway...');
  await natsClient.close();
  process.exit(0);
});

startServer();
