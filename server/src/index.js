import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import express from 'express';
import cors from 'cors';
import { deploymentConfigurationIssue, mongoEnabled } from './config/environment.js';
import { connectDatabase } from './config/database.js';
import { initializeMongoStore, mongoStoreMiddleware } from './services/mongoStore.js';
import api, { bootstrapAdmin } from './routes/api.js';

const app = express();
app.disable('x-powered-by');
app.use((_, res, next) => { res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('X-Frame-Options','DENY'); res.setHeader('Referrer-Policy','strict-origin-when-cross-origin'); next(); });
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));
const rateState = new Map();
app.use('/api', (req,res,next) => {
  const now=Date.now(), key=`${req.socket.remoteAddress}:${req.method==='POST'&&req.path.startsWith('/auth/')?'auth':'api'}`;
  const limit=req.path.startsWith('/auth/')?20:180, span=60_000;
  let entry=rateState.get(key);
  if(!entry||now-entry.start>span){entry={start:now,count:0};rateState.set(key,entry);}
  entry.count++;
  if(entry.count>limit)return res.status(429).json({error:'Too many requests. Please try again shortly.'});
  next();
});

let storage = 'starting';
let statusMessage = 'Checking the MongoDB connection.';
let storeMiddleware;

async function startStorage() {
  const configurationIssue = deploymentConfigurationIssue();
  if (configurationIssue) {
    storage = 'configuration-error';
    statusMessage = configurationIssue;
    console.error(statusMessage);
    return;
  }
  if (!mongoEnabled) {
    storage = 'file';
    return;
  }
  try {
    const collection = await connectDatabase(process.env.MONGODB_URI);
    await initializeMongoStore(collection, bootstrapAdmin);
    storeMiddleware = mongoStoreMiddleware(collection);
    storage = 'mongodb';
  } catch (error) {
    storage = 'mongodb-unavailable';
    statusMessage = 'MongoDB connection or initialization failed. Check Atlas credentials, database permissions, and network access.';
    console.error(statusMessage, error.name);
  }
}

app.use('/api', (req, res, next) => {
  if (storage === 'file') return next();
  if (storage === 'mongodb') return storeMiddleware(req, res, next);
  res.set('Cache-Control', 'no-store');
  res.status(503).json({ status: 'unavailable', service: 'pixelsnove-api', storage, error: statusMessage });
});
app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ status: 'ok', service: 'pixelsnove-api', storage });
});
app.use('/api', api);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Route not found' }));

const webRoot = fileURLToPath(new URL('../../client/dist/', import.meta.url));
const indexPage = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url));
if (existsSync(indexPage)) {
  app.use(express.static(webRoot, { dotfiles: 'ignore', index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.includes('.') || !req.accepts('html')) return next();
    res.sendFile(indexPage);
  });
}

app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('API request failed', error.name);
  res.status(500).json({ error: 'Internal server error' });
});

const port = process.env.PORT || '4000';
const listener = app.listen(/^\d+$/.test(port) ? Number(port) : port, () => {
  const address = listener.address();
  console.log(`Pixelsnove API listening on ${typeof address === 'string' ? 'local socket' : address?.port ?? 'hosting socket'}`);
});
void startStorage();
