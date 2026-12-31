import express, {type NextFunction, type Request, type Response} from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import dotenv from 'dotenv';
import {z} from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Session signing key (env var preferred; ephemeral CSPRNG fallback in memory)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

type MetalKey = 'gold24k' | 'gold22k' | 'silver';
type BookingStatus = 'Pending' | 'Confirmed' | 'Cancelled';

interface MetalRate {
  base: number;
  purchase: number;
}

interface RatesSnapshot {
  gold24k: MetalRate;
  gold22k: MetalRate;
  silver: MetalRate;
  updatedAt: string;
  updatedBy: string;
}

interface BookingRecord {
  id: string;
  bookingCode: string;
  metal: MetalKey;
  purity: string;
  unitGrams: number;
  weightGrams: number;
  baseRateAtBooking: number;
  perGramRate: number;
  estimatedTotal: number;
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  phoneVerified: boolean;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

interface AdminAuthRecord {
  ownerEmail: string | null;
  salt: string | null;
  passwordHash: string | null;
  createdAt: string | null;
}

interface PersistedStore {
  rates: RatesSnapshot;
  bookings: BookingRecord[];
  bookingSeq: number;
  adminAuth: AdminAuthRecord;
}

const METAL_META: Record<MetalKey, {purity: string; unitGrams: number}> = {
  gold24k: {purity: '99.50%', unitGrams: 10},
  gold22k: {purity: '91.6%', unitGrams: 10},
  silver: {purity: '99.9%', unitGrams: 1000},
};

function createDefaultStore(): PersistedStore {
  return {
    rates: {
      gold24k: {base: 87500, purchase: 85800},
      gold22k: {base: 80200, purchase: 78400},
      silver: {base: 98500, purchase: 95500},
      updatedAt: new Date().toISOString(),
      updatedBy: 'Ashok Jade & Sons',
    },
    bookings: [],
    bookingSeq: 1001,
    adminAuth: {
      ownerEmail: null,
      salt: null,
      passwordHash: null,
      createdAt: null,
    },
  };
}

function loadStore(): PersistedStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createDefaultStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const fallback = createDefaultStore();
    return {
      rates: parsed.rates ?? fallback.rates,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      bookingSeq:
        typeof parsed.bookingSeq === 'number' && Number.isFinite(parsed.bookingSeq)
          ? parsed.bookingSeq
          : fallback.bookingSeq,
      adminAuth: parsed.adminAuth ?? fallback.adminAuth,
    };
  } catch (err) {
    console.error('Failed to read store.json, initializing fresh state:', err);
    return createDefaultStore();
  }
}

let store: PersistedStore = loadStore();

function saveStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

// Connected Server-Sent Events clients for instant live rate updates
const sseClients = new Set<Response>();

function broadcastRates(rates: RatesSnapshot): void {
  const payload = `event: rates\ndata: ${JSON.stringify(rates)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

// Simple password hashing with Node scrypt
function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualUtf8(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// HMAC-signed Bearer tokens (24h expiry for admin; 10m expiry for OTP verification)
interface TokenPayload {
  typ: 'admin' | 'otp';
  sub: string;
  exp: number;
}

function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string, expectedType: 'admin' | 'otp'): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  if (!safeEqualUtf8(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as TokenPayload;
    if (parsed.typ !== expectedType) return null;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    if (typeof parsed.sub !== 'string' || !parsed.sub) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isEnvPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function isAdminConfigured(): boolean {
  return (
    isEnvPasswordConfigured() ||
    Boolean(store.adminAuth.passwordHash && store.adminAuth.salt)
  );
}

// In-memory rate limiter for auth & OTP endpoints
const rateBuckets = new Map<string, {count: number; resetAt: number}>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, {count: 1, resetAt: now + windowMs});
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.socket.remoteAddress || 'unknown';
}

// In-memory OTP store (TTL 5 minutes, max 5 attempts)
interface OtpEntry {
  code: string;
  expiresAt: number;
  attempts: number;
}
const otpStore = new Map<string, OtpEntry>();

// Validation schemas
const rateNumberSchema = z.number().finite().positive().max(10_000_000);
const updateRatesSchema = z.object({
  gold24k: z.object({
    base: rateNumberSchema,
    purchase: rateNumberSchema,
  }),
  gold22k: z.object({
    base: rateNumberSchema,
    purchase: rateNumberSchema,
  }),
  silver: z.object({
    base: rateNumberSchema,
    purchase: rateNumberSchema,
  }),
});

const mobileSchema = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.');

const sendOtpSchema = z.object({
  mobile: mobileSchema,
});

const verifyOtpSchema = z.object({
  mobile: mobileSchema,
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
});

const createBookingSchema = z.object({
  metal: z.enum(['gold24k', 'gold22k', 'silver']),
  weightGrams: z.number().finite().positive().max(50000),
  customerName: z.string().trim().min(2, 'Enter your full name.').max(120),
  customerMobile: mobileSchema,
  customerAddress: z.string().trim().min(5, 'Enter your address.').max(320),
  otpToken: z.string().min(10).max(512),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(['Pending', 'Confirmed', 'Cancelled']),
  notes: z.string().trim().max(300).optional(),
});

const setupAdminSchema = z.object({
  email: z.string().trim().email('Enter a valid owner email.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

const loginAdminSchema = z.object({
  email: z.string().trim().max(160).optional(),
  password: z.string().min(1, 'Enter your password.').max(128),
});

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({error: 'Owner sign-in required.'});
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token, 'admin');
  if (!payload) {
    res.status(401).json({error: 'Session expired. Please sign in again.'});
    return;
  }
  next();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({limit: '64kb'}));

// Basic security headers (no X-Frame-Options so AI Studio preview iframe works)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public health check
app.get('/api/health', (_req, res) => {
  res.json({ok: true, now: new Date().toISOString()});
});

// Public live rates fetch
app.get('/api/rates', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(store.rates);
});

// Public real-time Server-Sent Events stream for rates (updates without refresh)
app.get('/api/rates/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  // Send immediate snapshot
  res.write(`event: rates\ndata: ${JSON.stringify(store.rates)}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Customer OTP verification (in-app fallback because Firebase/SMS provider was not enabled)
app.post('/api/bookings/send-otp', (req, res) => {
  const ip = clientIp(req);
  if (!checkRateLimit(`otp:${ip}`, 15, 10 * 60 * 1000)) {
    res.status(429).json({error: 'Too many OTP requests. Please wait a few minutes.'});
    return;
  }

  const parsed = sendOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid mobile number.'});
    return;
  }

  const {mobile} = parsed.data;
  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = Date.now() + 5 * 60 * 1000;
  otpStore.set(mobile, {code, expiresAt, attempts: 0});

  res.json({
    ok: true,
    expiresInSeconds: 300,
    demoMode: true,
    demoOtp: code,
  });
});

app.post('/api/bookings/verify-otp', (req, res) => {
  const ip = clientIp(req);
  if (!checkRateLimit(`verify:${ip}`, 25, 10 * 60 * 1000)) {
    res.status(429).json({error: 'Too many attempts. Please wait a few minutes.'});
    return;
  }

  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid verification input.'});
    return;
  }

  const {mobile, otp} = parsed.data;
  const entry = otpStore.get(mobile);
  if (!entry || Date.now() > entry.expiresAt) {
    otpStore.delete(mobile);
    res.status(400).json({error: 'OTP expired. Please request a new code.'});
    return;
  }
  if (entry.attempts >= 5) {
    otpStore.delete(mobile);
    res.status(429).json({error: 'Maximum OTP attempts reached. Request a new code.'});
    return;
  }
  entry.attempts += 1;
  if (!safeEqualUtf8(entry.code, otp)) {
    res.status(400).json({error: 'Incorrect OTP. Please try again.'});
    return;
  }

  otpStore.delete(mobile);
  const otpToken = signToken({
    typ: 'otp',
    sub: mobile,
    exp: Date.now() + 10 * 60 * 1000,
  });

  res.json({ok: true, otpToken});
});

// Create booking request (computes rate & estimate authoritatively on server)
app.post('/api/bookings', (req, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid booking details.'});
    return;
  }

  const {metal, weightGrams, customerName, customerMobile, customerAddress, otpToken} =
    parsed.data;

  const otpPayload = verifyToken(otpToken, 'otp');
  if (!otpPayload || otpPayload.sub !== customerMobile) {
    res.status(401).json({error: 'Mobile verification expired or invalid. Please verify OTP again.'});
    return;
  }

  const meta = METAL_META[metal];
  const baseRateAtBooking = store.rates[metal].base;
  const perGramRate = Number((baseRateAtBooking / meta.unitGrams).toFixed(2));
  const estimatedTotal = Math.round(perGramRate * weightGrams);

  const now = new Date().toISOString();
  const year = new Date().getFullYear();
  const seq = store.bookingSeq;
  store.bookingSeq += 1;
  const bookingCode = `RJ-${year}-${seq}`;

  const booking: BookingRecord = {
    id: crypto.randomUUID(),
    bookingCode,
    metal,
    purity: meta.purity,
    unitGrams: meta.unitGrams,
    weightGrams: Number(weightGrams.toFixed(3)),
    baseRateAtBooking,
    perGramRate,
    estimatedTotal,
    customerName,
    customerMobile,
    customerAddress,
    phoneVerified: true,
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  };

  store.bookings.unshift(booking);
  if (store.bookings.length > 1000) {
    store.bookings = store.bookings.slice(0, 1000);
  }
  saveStore();

  res.status(201).json(booking);
});

// Admin Auth status
app.get('/api/admin/auth/status', (_req, res) => {
  res.json({
    configured: isAdminConfigured(),
    envManaged: isEnvPasswordConfigured(),
    ownerEmail: isEnvPasswordConfigured() ? 'Owner (env)' : store.adminAuth.ownerEmail,
  });
});

// First-run one-time owner password claim (only active when no env password & no saved hash)
app.post('/api/admin/auth/setup', (req, res) => {
  if (isAdminConfigured()) {
    res.status(403).json({error: 'Owner account is already configured.'});
    return;
  }

  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid setup input.'});
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(parsed.data.password, salt);
  store.adminAuth = {
    ownerEmail: parsed.data.email.toLowerCase(),
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  saveStore();

  const token = signToken({
    typ: 'admin',
    sub: store.adminAuth.ownerEmail || 'owner',
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });

  res.status(201).json({
    ok: true,
    token,
    ownerEmail: store.adminAuth.ownerEmail,
  });
});

// Owner sign-in
app.post('/api/admin/auth/login', (req, res) => {
  const ip = clientIp(req);
  if (!checkRateLimit(`login:${ip}`, 10, 10 * 60 * 1000)) {
    res.status(429).json({error: 'Too many sign-in attempts. Please wait a few minutes.'});
    return;
  }

  if (!isAdminConfigured()) {
    res.status(400).json({error: 'Owner account not set up yet.'});
    return;
  }

  const parsed = loginAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid login details.'});
    return;
  }

  const {email, password} = parsed.data;
  let valid = false;
  let subject = 'owner';

  if (isEnvPasswordConfigured()) {
    valid = safeEqualUtf8(password, process.env.ADMIN_PASSWORD!.trim());
    subject = email?.trim().toLowerCase() || 'owner';
  } else if (store.adminAuth.salt && store.adminAuth.passwordHash) {
    const candidateHash = hashPassword(password, store.adminAuth.salt);
    const emailMatches =
      !email ||
      !store.adminAuth.ownerEmail ||
      safeEqualUtf8(email.trim().toLowerCase(), store.adminAuth.ownerEmail);
    valid = emailMatches && safeEqualHex(candidateHash, store.adminAuth.passwordHash);
    subject = store.adminAuth.ownerEmail || 'owner';
  }

  if (!valid) {
    res.status(401).json({error: 'Invalid email or password.'});
    return;
  }

  const token = signToken({
    typ: 'admin',
    sub: subject,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });

  res.json({
    ok: true,
    token,
    ownerEmail: subject,
  });
});

// Verify active session
app.get('/api/admin/me', requireAdmin, (req, res) => {
  const token = req.headers.authorization!.slice('Bearer '.length).trim();
  const payload = verifyToken(token, 'admin');
  res.json({ok: true, ownerEmail: payload?.sub || 'owner'});
});

// Protected: Update live rates and broadcast via SSE
app.put('/api/admin/rates', requireAdmin, (req, res) => {
  const parsed = updateRatesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'All rate values must be positive numbers.'});
    return;
  }

  const now = new Date().toISOString();
  store.rates = {
    gold24k: {
      base: Math.round(parsed.data.gold24k.base),
      purchase: Math.round(parsed.data.gold24k.purchase),
    },
    gold22k: {
      base: Math.round(parsed.data.gold22k.base),
      purchase: Math.round(parsed.data.gold22k.purchase),
    },
    silver: {
      base: Math.round(parsed.data.silver.base),
      purchase: Math.round(parsed.data.silver.purchase),
    },
    updatedAt: now,
    updatedBy: store.adminAuth.ownerEmail || 'Owner',
  };
  saveStore();
  broadcastRates(store.rates);

  res.json(store.rates);
});

// Protected: Read all bookings
app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(store.bookings);
});

// Protected: Update booking status (Pending / Confirmed / Cancelled)
app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  if (!id || id.length > 80) {
    res.status(400).json({error: 'Invalid booking id.'});
    return;
  }

  const parsed = updateBookingStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid status update.'});
    return;
  }

  const target = store.bookings.find((b) => b.id === id);
  if (!target) {
    res.status(404).json({error: 'Booking not found.'});
    return;
  }

  target.status = parsed.data.status;
  if (parsed.data.notes !== undefined) {
    target.notes = parsed.data.notes;
  }
  target.updatedAt = new Date().toISOString();
  saveStore();

  res.json(target);
});

async function startServer(): Promise<void> {
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // In Vite 8 middlewareMode without an attached WS server, @vite/client still
    // attempts a WebSocket connection on port 24678, producing an uncaught
    // "WebSocket closed without opened." error behind reverse proxies.
    // Our app uses SSE (/api/rates/stream) for live updates, so skip the HMR connect call.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            /await\s+wsTransport\.connect\(handlers\);/g,
            '/* HMR WebSocket disabled in preview */',
          )
          .replace(
            /await\s+wsTransport\.disconnect\(\);/g,
            '/* HMR WebSocket disabled in preview */',
          )
          .replace(
            /wsTransport\.send\(data\);/g,
            '/* HMR WebSocket disabled in preview */',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({error: 'API route not found.'});
        return;
      }
      const indexFile = path.resolve(distDir, 'index.html');
      if (indexFile.startsWith(distDir + path.sep) && fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rajureshwar Jewellers server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
