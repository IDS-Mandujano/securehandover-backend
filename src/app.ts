import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler } from './middleware/error.middleware.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'securehandover-backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use(errorHandler);

export { app };