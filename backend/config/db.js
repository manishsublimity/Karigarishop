import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const PORT = 27018;
const LOCAL_URI = `mongodb://127.0.0.1:${PORT}/karigari`;

/** Is an embedded mongod from an earlier run still up on our port? Then just reuse it. */
async function alreadyRunning() {
  try {
    const c = await mongoose.createConnection(LOCAL_URI, { serverSelectionTimeoutMS: 1500 }).asPromise();
    await c.close();
    return true;
  } catch {
    return false;
  }
}

// Local dev without MongoDB installed: run an embedded mongod whose data persists in backend/.data/db.
// After an unclean shutdown (PC sleep, killed terminal) mongod first replays its journal, which can take
// longer than the library's default 10s — so allow up to a minute and retry once before giving up.
async function embeddedUri() {
  if (await alreadyRunning()) {
    console.log(`Reusing the embedded MongoDB already running on port ${PORT}`);
    return LOCAL_URI;
  }
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.data/db');
  fs.mkdirSync(dbPath, { recursive: true });
  const start = () => MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger', port: PORT, launchTimeout: 60000 } });
  let server;
  try {
    server = await start();
  } catch (err) {
    console.warn(`Embedded MongoDB didn't start (${err.message}) — retrying once…`);
    if (await alreadyRunning()) return LOCAL_URI;
    server = await start();
  }
  console.log(`Using embedded MongoDB (data in ${dbPath})`);
  return server.getUri('karigari');
}

export default async function connectDB() {
  try {
    let uri = process.env.MONGO_URI;
    if (!uri) {
      if (process.env.NODE_ENV === 'production') throw new Error('MONGO_URI is required in production');
      uri = await embeddedUri();
    }
    // dbName: the database (default "karigari") is created on first write — even if the URI has no name in it.
    const hasDbInUri = /^mongodb(\+srv)?:\/\/[^/]+\/[^?/]+/.test(uri);
    const conn = await mongoose.connect(uri, {
      ...(!hasDbInUri && { dbName: process.env.MONGO_DB || 'karigari' }),
      autoIndex: true, // create indexes (unique slugs, emails…) automatically
      serverSelectionTimeoutMS: 15000,
    });
    // make sure every collection & index exists, so a brand-new database works straight away
    await Promise.all(Object.values(mongoose.models).map((m) => m.createCollection().then(() => m.syncIndexes()).catch(() => {})));
    console.log(`MongoDB connected: ${conn.connection.host} / ${conn.connection.name}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}
