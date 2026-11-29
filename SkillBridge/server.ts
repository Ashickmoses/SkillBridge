import cors from 'cors';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { disconnectMongo, loadBackendEnv } from './server/db/connectMongo.ts';
import { store } from './server/db/store.ts';
import { authenticateRequired } from './server/middleware/auth.ts';
import { errorHandler, notFoundHandler } from './server/middleware/errorHandler.ts';
import applicationsRouter from './server/routes/applications.ts';
import authRouter from './server/routes/auth.ts';
import jobsRouter from './server/routes/jobs.ts';
import profilesRouter, { resumeDownloadHandler } from './server/routes/profiles.ts';
import workspaceRouter from './server/routes/workspace.ts';

async function bootstrap() {
  loadBackendEnv();
  await store.init();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const appUrl = process.env.APP_URL;
        if (
          origin.includes('localhost') ||
          origin.includes('127.0.0.1') ||
          (appUrl && origin === appUrl) ||
          origin.endsWith('.run.app')
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'SkillBridge Career Portal API',
      database: store.isMongoConnected() ? 'mongodb' : 'local-persistent-store',
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/jobs', jobsRouter);
  app.use('/api/applications', applicationsRouter);
  app.use('/api/profiles', profilesRouter);
  app.get('/api/resumes/:filename', authenticateRequired, resumeDownloadHandler);
  app.use('/api', workspaceRouter);

  app.use('/api', notFoundHandler);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use(errorHandler);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SkillBridge] Server running at http://localhost:${PORT}`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`[SkillBridge] Received ${signal}. Closing HTTP server and database connection...`);
    server.close(async () => {
      await disconnectMongo();
      process.exit(0);
    });
    setTimeout(async () => {
      await disconnectMongo();
      process.exit(1);
    }, 10000).unref();
  };

  process.once('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
}

bootstrap().catch(async (err) => {
  console.error('[SkillBridge] Fatal startup error:', err);
  await disconnectMongo();
  process.exit(1);
});
