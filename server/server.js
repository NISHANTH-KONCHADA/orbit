const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

dotenv.config();

const { ping } = require('./db/d1');

const app = express();
const httpServer = http.createServer(app);

// ── Socket.io ────────────────────────────────────────────────────────────────
const PROD_ORIGIN = process.env.CLIENT_URL || '';
const allowedOrigin = (origin, callback) => {
  if (!origin) return callback(null, true); // server-to-server / curl
  if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true); // local dev
  if (PROD_ORIGIN && origin === PROD_ORIGIN) return callback(null, true); // Vercel
  callback(new Error(`CORS: origin ${origin} not allowed`));
};

const io = new Server(httpServer, {
  cors: { origin: allowedOrigin, methods: ['GET', 'POST'], credentials: true },
});

app.use((req, _res, next) => {
  req.io = io;
  next();
});

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/issues', require('./routes/issues'));
app.use('/api/ai', require('./routes/ai'));

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    const dbOk = await ping();
    res.json({ status: 'ok', database: dbOk ? 'cloudflare-d1' : 'error', timestamp: new Date() });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message, timestamp: new Date() });
  }
});

// ── Error Handler ─────────────────────────────────────────────────────────────
app.use(require('./middleware/errorHandler'));

// ── Socket Handler ────────────────────────────────────────────────────────────
require('./socket/socketHandler')(io);

// ── Cloudflare D1 + Server Start ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

ping()
  .then(() => {
    console.log('✅ Cloudflare D1 connected');
    httpServer.listen(PORT, () => {
      console.log(`🚀 Orbit server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Cloudflare D1 connection failed:', err.message);
    process.exit(1);
  });

module.exports = { app, io };
