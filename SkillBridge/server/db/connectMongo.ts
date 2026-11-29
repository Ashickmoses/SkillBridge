import dotenv from 'dotenv';
import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';

const DEFAULT_DB_NAME = 'skillbridge';
let envLoaded = false;
let listenersAttached = false;
let hasConnectedOnce = false;

export interface MongoConnectionResult {
  connected: boolean;
  dbName: string;
  reason?: string;
}

export interface ConnectMongoOptions {
  fallbackOnError?: boolean;
}

export function loadBackendEnv(): void {
  if (envLoaded) return;
  envLoaded = true;

  const rootEnv = path.resolve(process.cwd(), '.env');
  const backendEnv = path.resolve(process.cwd(), 'backend/.env');

  if (fs.existsSync(rootEnv)) {
    dotenv.config({ path: rootEnv });
  }
  if (fs.existsSync(backendEnv)) {
    dotenv.config({ path: backendEnv });
  }
}

function hasPlaceholderCredentials(uri: string): boolean {
  return (
    uri.includes('YOUR_USERNAME') ||
    uri.includes('YOUR_PASSWORD') ||
    uri.includes('<db_username>') ||
    uri.includes('<db_password>')
  );
}

function resolveTargetDbName(uri: string): { hasExplicitPath: boolean; dbName: string } {
  const withoutQuery = uri.split('?')[0];
  const afterHost = withoutQuery.replace(/^mongodb(\+srv)?:\/\/[^/]+/, '');
  const pathDb = afterHost.replace(/^\/+/, '').trim();
  const envDb = process.env.MONGODB_DB_NAME?.trim();
  return {
    hasExplicitPath: pathDb.length > 0,
    dbName: pathDb || envDb || DEFAULT_DB_NAME,
  };
}

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    hasConnectedOnce = true;
    const dbName = mongoose.connection.name || DEFAULT_DB_NAME;
    const host = mongoose.connection.host || 'mongodb';
    console.log(`[MongoDB] Connected successfully to database "${dbName}" (${host}).`);
  });

  mongoose.connection.on('error', (err) => {
    if (!hasConnectedOnce) return;
    console.warn('[MongoDB] Connection error:', err instanceof Error ? err.message : String(err));
  });

  mongoose.connection.on('disconnected', () => {
    if (!hasConnectedOnce) return;
    console.warn('[MongoDB] Disconnected from MongoDB.');
  });

  mongoose.connection.on('reconnected', () => {
    const dbName = mongoose.connection.name || DEFAULT_DB_NAME;
    console.log(`[MongoDB] Reconnected to database "${dbName}".`);
  });
}

export async function connectMongo(
  options: ConnectMongoOptions = {}
): Promise<MongoConnectionResult> {
  loadBackendEnv();
  attachConnectionListeners();

  const rawUri = process.env.MONGODB_URI?.trim();
  const uri = rawUri ? rawUri.replace(/^["']|["']$/g, '').trim() : '';
  if (!uri) {
    const reason = 'MONGODB_URI environment variable is not set.';
    console.warn(`[MongoDB] ${reason}`);
    return { connected: false, dbName: DEFAULT_DB_NAME, reason };
  }

  if (hasPlaceholderCredentials(uri)) {
    const reason = 'MONGODB_URI contains placeholder credentials.';
    console.warn(`[MongoDB] Connection skipped: ${reason}`);
    return { connected: false, dbName: DEFAULT_DB_NAME, reason };
  }

  const { hasExplicitPath, dbName } = resolveTargetDbName(uri);

  if (mongoose.connection.readyState === 1) {
    return { connected: true, dbName: mongoose.connection.name || dbName };
  }

  try {
    await mongoose.connect(uri, {
      ...(hasExplicitPath ? {} : { dbName }),
      family: 4,
      serverSelectionTimeoutMS: 8000,
    });
    return {
      connected: true,
      dbName: mongoose.connection.name || dbName,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const logFn = options.fallbackOnError ? console.warn : console.error;
    logFn(
      `[MongoDB] Connection unavailable for database "${dbName}": ${message}. Verify Atlas Database Access credentials and Network Access (0.0.0.0/0).`
    );
    await mongoose.disconnect().catch(() => {});
    return {
      connected: false,
      dbName,
      reason: message,
    };
  }
}

export async function disconnectMongo(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  try {
    await mongoose.connection.close();
    console.log('[MongoDB] Connection closed gracefully.');
  } catch (err) {
    console.error(
      '[MongoDB] Error while closing connection:',
      err instanceof Error ? err.message : String(err)
    );
  }
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
