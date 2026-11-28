import express from 'express';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const REVIEWS_FILE = path.resolve(DATA_DIR, 'reviews.json');
const RESERVATIONS_FILE = path.resolve(DATA_DIR, 'reservations.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin.json');
const ACTIVITY_FILE = path.resolve(DATA_DIR, 'activity.json');
const MAX_STORED_REVIEWS = 200;
const MAX_RETURNED_REVIEWS = 50;
const MAX_STORED_RESERVATIONS = 500;
const MAX_STORED_ACTIVITY = 250;
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ADMIN_REMEMBER_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export interface StoredReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  createdAt: string;
  dish?: string;
}

export type SeatingPreference = 'Any' | 'Indoor' | 'Backyard Patio';

export interface StoredReservation {
  id: string;
  referenceCode: string;
  manageTokenHash: string;
  date: string;
  time: string;
  partySize: number;
  name: string;
  phone: string;
  seating: SeatingPreference;
  notes: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

function isStoredReview(value: unknown): value is StoredReview {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.name === 'string' &&
    typeof r.comment === 'string' &&
    typeof r.date === 'string' &&
    typeof r.rating === 'number' &&
    Number.isInteger(r.rating) &&
    r.rating >= 1 &&
    r.rating <= 5 &&
    (r.dish === undefined || typeof r.dish === 'string')
  );
}

function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

let writeQueue: Promise<void> = Promise.resolve();

function withReviewLock<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function ensureDataDir(): Promise<void> {
  if (!REVIEWS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path configuration');
  }
  await fs.mkdir(DATA_DIR, {recursive: true});
}

async function readReviewsFromDisk(): Promise<StoredReview[]> {
  await ensureDataDir();
  try {
    const raw = await fs.readFile(REVIEWS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredReview);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      await fs.writeFile(REVIEWS_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read reviews file:', err);
    return [];
  }
}

async function writeReviewsToDisk(reviews: StoredReview[]): Promise<void> {
  await ensureDataDir();
  const tempFile = path.resolve(
    DATA_DIR,
    `reviews.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(reviews, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, REVIEWS_FILE);
}

let reservationWriteQueue: Promise<void> = Promise.resolve();

function withReservationLock<T>(task: () => Promise<T>): Promise<T> {
  const next = reservationWriteQueue.then(task, task);
  reservationWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isStoredReservation(value: unknown): value is StoredReservation {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.referenceCode === 'string' &&
    typeof r.manageTokenHash === 'string' &&
    typeof r.date === 'string' &&
    typeof r.time === 'string' &&
    typeof r.partySize === 'number' &&
    typeof r.name === 'string' &&
    typeof r.phone === 'string' &&
    typeof r.seating === 'string' &&
    typeof r.notes === 'string' &&
    (r.status === 'confirmed' || r.status === 'cancelled') &&
    typeof r.createdAt === 'string'
  );
}

async function readReservationsFromDisk(): Promise<StoredReservation[]> {
  await ensureDataDir();
  if (!RESERVATIONS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid reservations storage path');
  }
  try {
    const raw = await fs.readFile(RESERVATIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredReservation);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      await fs.writeFile(RESERVATIONS_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read reservations file:', err);
    return [];
  }
}

async function writeReservationsToDisk(reservations: StoredReservation[]): Promise<void> {
  await ensureDataDir();
  if (!RESERVATIONS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid reservations storage path');
  }
  const tempFile = path.resolve(
    DATA_DIR,
    `reservations.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(reservations, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, RESERVATIONS_FILE);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function getTodayManilaIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const VALID_TIME_SLOTS = new Set([
  '10:30 AM',
  '11:30 AM',
  '12:30 PM',
  '1:30 PM',
  '2:30 PM',
  '4:00 PM',
  '5:30 PM',
  '6:30 PM',
  '7:30 PM',
  '8:30 PM',
  '9:30 PM',
  '10:30 PM',
]);

const VALID_SEATING = new Set<SeatingPreference>(['Any', 'Indoor', 'Backyard Patio']);

export type StaffAccountStatus = 'approved' | 'pending';

interface StaffAccountRecord {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'staff';
  status: StaffAccountStatus;
  salt: string;
  hash: string;
  createdAt: string;
  pendingPasswordSalt?: string;
  pendingPasswordHash?: string;
  resetRequestedAt?: string;
}

interface StoredAdminStore {
  accounts: StaffAccountRecord[];
}

export interface StaffSessionInfo {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'staff';
}

let adminWriteQueue: Promise<void> = Promise.resolve();

function withAdminLock<T>(task: () => Promise<T>): Promise<T> {
  const next = adminWriteQueue.then(task, task);
  adminWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export type ActivityCategory = 'reservation' | 'review' | 'team';

export interface StoredActivityEntry {
  id: string;
  category: ActivityCategory;
  action: string;
  detail: string;
  actor: string;
  createdAt: string;
}

let activityWriteQueue: Promise<void> = Promise.resolve();

function withActivityLock<T>(task: () => Promise<T>): Promise<T> {
  const next = activityWriteQueue.then(task, task);
  activityWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isStoredActivityEntry(value: unknown): value is StoredActivityEntry {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    (r.category === 'reservation' || r.category === 'review' || r.category === 'team') &&
    typeof r.action === 'string' &&
    typeof r.detail === 'string' &&
    typeof r.actor === 'string' &&
    typeof r.createdAt === 'string'
  );
}

async function readActivityFromDisk(): Promise<StoredActivityEntry[]> {
  await ensureDataDir();
  if (!ACTIVITY_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid activity storage path');
  }
  try {
    const raw = await fs.readFile(ACTIVITY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredActivityEntry);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      await fs.writeFile(ACTIVITY_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read activity file:', err);
    return [];
  }
}

async function writeActivityToDisk(entries: StoredActivityEntry[]): Promise<void> {
  await ensureDataDir();
  if (!ACTIVITY_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid activity storage path');
  }
  const tempFile = path.resolve(
    DATA_DIR,
    `activity.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(entries, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, ACTIVITY_FILE);
}

async function recordActivity(
  category: ActivityCategory,
  action: string,
  detail: string,
  actor: string,
): Promise<void> {
  try {
    const entry: StoredActivityEntry = {
      id: crypto.randomUUID(),
      category,
      action: sanitizeText(action, 80),
      detail: sanitizeText(detail, 200),
      actor: sanitizeText(actor, 60) || 'System',
      createdAt: new Date().toISOString(),
    };
    await withActivityLock(async () => {
      const existing = await readActivityFromDisk();
      const updated = [entry, ...existing].slice(0, MAX_STORED_ACTIVITY);
      await writeActivityToDisk(updated);
    });
  } catch (err) {
    console.error('Failed to record activity:', err);
  }
}

function createRateLimiter(options: {windowMs: number; max: number; message: string}) {
  const hits = new Map<string, number[]>();
  const timer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [ip, timestamps] of hits.entries()) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) hits.delete(ip);
      else hits.set(ip, active);
    }
  }, Math.min(options.windowMs, 5 * 60 * 1000));
  timer.unref();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : '') ||
      req.ip ||
      req.socket.remoteAddress ||
      'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const recent = (hits.get(clientIp) ?? []).filter((t) => t > cutoff);
    if (recent.length >= options.max) {
      res.status(429).json({ok: false, error: options.message});
      return;
    }
    recent.push(now);
    hits.set(clientIp, recent);
    next();
  };
}

function isStaffAccountRecord(value: unknown): value is StaffAccountRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    typeof r.username === 'string' &&
    (r.role === 'admin' || r.role === 'owner' || r.role === 'staff') &&
    (r.status === undefined || r.status === 'approved' || r.status === 'pending') &&
    typeof r.salt === 'string' &&
    typeof r.hash === 'string' &&
    typeof r.createdAt === 'string' &&
    (r.pendingPasswordSalt === undefined || typeof r.pendingPasswordSalt === 'string') &&
    (r.pendingPasswordHash === undefined || typeof r.pendingPasswordHash === 'string') &&
    (r.resetRequestedAt === undefined || typeof r.resetRequestedAt === 'string')
  );
}

function normalizeStaffAccountRecord(record: StaffAccountRecord): StaffAccountRecord {
  const normalizedRole: 'admin' | 'staff' =
    record.role === 'admin' || (record.role as string) === 'owner' ? 'admin' : 'staff';
  const normalized: StaffAccountRecord = {
    id: record.id,
    name: record.name,
    username: record.username,
    role: normalizedRole,
    status: record.status === 'pending' ? 'pending' : 'approved',
    salt: record.salt,
    hash: record.hash,
    createdAt: record.createdAt,
  };
  if (record.pendingPasswordSalt && record.pendingPasswordHash) {
    normalized.pendingPasswordSalt = record.pendingPasswordSalt;
    normalized.pendingPasswordHash = record.pendingPasswordHash;
    if (record.resetRequestedAt) {
      normalized.resetRequestedAt = record.resetRequestedAt;
    }
  }
  return normalized;
}

async function readAdminStoreFromDisk(): Promise<StoredAdminStore> {
  await ensureDataDir();
  if (!ADMIN_AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid admin storage path');
  }
  try {
    const raw = await fs.readFile(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && Array.isArray(parsed.accounts)) {
      return {
        accounts: parsed.accounts
          .filter(isStaffAccountRecord)
          .map(normalizeStaffAccountRecord),
      };
    }
    // Migrate legacy single-passcode structure cleanly if present
    if (
      parsed &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      typeof parsed.createdAt === 'string'
    ) {
      return {
        accounts: [
          {
            id: 'admin-default',
            name: 'Admin',
            username: 'admin',
            role: 'admin',
            status: 'approved',
            salt: parsed.salt,
            hash: parsed.hash,
            createdAt: parsed.createdAt,
          },
        ],
      };
    }
    return {accounts: []};
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') return {accounts: []};
    console.error('Failed to read admin store:', err);
    return {accounts: []};
  }
}

async function writeAdminStoreToDisk(store: StoredAdminStore): Promise<void> {
  await ensureDataDir();
  if (!ADMIN_AUTH_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid admin storage path');
  }
  const tempFile = path.resolve(
    DATA_DIR,
    `admin.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, ADMIN_AUTH_FILE);
}

function getConfiguredEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function scryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

function verifyEnvPasscode(candidate: string): boolean {
  const envPasscode = getConfiguredEnvPasscode();
  if (envPasscode.length === 0) return false;
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

async function verifyScryptPassword(
  candidate: string,
  salt: string,
  expectedHexHash: string,
): Promise<boolean> {
  const derived = await scryptAsync(candidate, salt);
  const storedBuf = Buffer.from(expectedHexHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function issueAdminSessionToken(
  staff: StaffSessionInfo,
  ttlMs: number = ADMIN_SESSION_TTL_MS,
): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: staff.id,
      name: staff.name,
      username: staff.username,
      role: staff.role,
      exp: Date.now() + ttlMs,
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): StaffSessionInfo | null {
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      name?: string;
      username?: string;
      role?: string;
      exp?: number;
    };
    if (
      (decoded.role === 'admin' || decoded.role === 'owner' || decoded.role === 'staff') &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    ) {
      return {
        id: typeof decoded.sub === 'string' ? decoded.sub : 'staff',
        name: typeof decoded.name === 'string' ? decoded.name : 'Staff',
        username: typeof decoded.username === 'string' ? decoded.username : 'staff',
        role: decoded.role === 'staff' ? 'staff' : 'admin',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function extractBearerSession(req: express.Request): StaffSessionInfo | null {
  const authHeader = req.headers.authorization ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  const token = match?.[1]?.trim() ?? '';
  if (!token) return null;
  return verifyAdminSessionToken(token);
}

async function resolveApprovedSession(
  session: StaffSessionInfo | null,
): Promise<StaffSessionInfo | null> {
  if (!session) return null;
  if (session.id === 'env-owner' || session.id === 'env-admin') {
    return getConfiguredEnvPasscode().length > 0 ? session : null;
  }
  const store = await readAdminStoreFromDisk();
  const account = store.accounts.find((acc) => acc.id === session.id);
  if (!account || account.status !== 'approved') return null;
  return {
    id: account.id,
    name: account.name,
    username: account.username,
    role: account.role,
  };
}

async function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  try {
    const rawSession = extractBearerSession(req);
    const session = await resolveApprovedSession(rawSession);
    if (!session) {
      res.status(401).json({ok: false, error: 'Unauthorized. Please sign in as approved staff.'});
      return;
    }
    (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession = session;
    next();
  } catch (err) {
    console.error('requireAdminAuth error:', err);
    res.status(500).json({ok: false, error: 'Unable to verify staff session.'});
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Too many staff authentication attempts. Please wait a few minutes and try again.',
  });

  const publicWriteRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 40,
    message: 'Too many requests in a short time. Please wait a moment before trying again.',
  });

  app.use(
    express.json({
      limit: '16kb',
      type: ['application/json', 'text/plain', 'text/plain;charset=utf-8'],
    }),
  );

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    const bodyErr = err as {type?: string; status?: number} | null;
    if (bodyErr?.type === 'entity.too.large' || bodyErr?.status === 413) {
      res.status(413).json({ok: false, error: 'Request payload is too large.'});
      return;
    }
    if (err instanceof SyntaxError || bodyErr?.type === 'entity.parse.failed') {
      res.status(400).json({ok: false, error: 'Invalid request payload.'});
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/reviews', async (_req, res) => {
    try {
      const reviews = await readReviewsFromDisk();
      const publicReviews = reviews.slice(0, MAX_RETURNED_REVIEWS).map((r) => ({
        id: r.id,
        name: r.name,
        rating: r.rating,
        comment: r.comment,
        date: r.date,
        ...(r.dish ? {dish: r.dish} : {}),
      }));
      res.json({ok: true, reviews: publicReviews, total: reviews.length});
    } catch (err) {
      console.error('GET /api/reviews error:', err);
      res.status(500).json({ok: false, error: 'Unable to load guest ratings right now.'});
    }
  });

  app.post('/api/reviews', publicWriteRateLimiter, async (req, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ok: false, error: 'Invalid review payload.'});
        return;
      }

      const payload = body as Record<string, unknown>;
      const honeypot = sanitizeText(payload.website, 100);
      if (honeypot.length > 0) {
        // Silently accept honeypot submission without storing spam
        res.json({
          ok: true,
          review: {
            id: crypto.randomUUID(),
            name: 'Guest',
            rating: 5,
            comment: '',
            date: new Date().toLocaleDateString('en-PH', {
              timeZone: 'Asia/Manila',
              month: 'short',
              year: 'numeric',
            }),
          },
        });
        return;
      }

      const rawRating = payload.rating;
      const rating =
        typeof rawRating === 'number'
          ? rawRating
          : typeof rawRating === 'string'
            ? Number(rawRating)
            : NaN;

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        res.status(400).json({ok: false, error: 'Please provide a valid star rating (1 to 5).'});
        return;
      }

      const name = sanitizeText(payload.name, 60) || 'Guest';
      const dish = sanitizeText(payload.dish, 80);
      const comment = sanitizeText(payload.comment, 400);

      const now = new Date();
      const formattedDate = now.toLocaleDateString('en-PH', {
        timeZone: 'Asia/Manila',
        month: 'short',
        year: 'numeric',
      });

      const newReview: StoredReview = {
        id: crypto.randomUUID(),
        name,
        rating,
        comment,
        date: formattedDate,
        createdAt: now.toISOString(),
        ...(dish ? {dish} : {}),
      };

      await withReviewLock(async () => {
        const existing = await readReviewsFromDisk();
        const updated = [newReview, ...existing].slice(0, MAX_STORED_REVIEWS);
        await writeReviewsToDisk(updated);
      });

      void recordActivity(
        'review',
        'Guest review submitted',
        `${newReview.rating}/5 rating by ${newReview.name}${newReview.dish ? ` on ${newReview.dish}` : ''}`,
        newReview.name,
      );

      res.status(201).json({
        ok: true,
        review: {
          id: newReview.id,
          name: newReview.name,
          rating: newReview.rating,
          comment: newReview.comment,
          date: newReview.date,
          ...(newReview.dish ? {dish: newReview.dish} : {}),
        },
      });
    } catch (err) {
      console.error('POST /api/reviews error:', err);
      res.status(500).json({ok: false, error: 'Unable to save rating right now.'});
    }
  });

  app.post('/api/reservations', publicWriteRateLimiter, async (req, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ok: false, error: 'Invalid reservation payload.'});
        return;
      }

      const payload = body as Record<string, unknown>;
      const honeypot = sanitizeText(payload.website, 100);
      if (honeypot.length > 0) {
        res.status(201).json({
          ok: true,
          reservation: {
            referenceCode: 'BG-0000',
            date: getTodayManilaIso(),
            time: '6:30 PM',
            partySize: 2,
            name: 'Guest',
            phone: '0920 797 5069',
            seating: 'Any',
            notes: '',
            status: 'confirmed',
            createdAt: new Date().toISOString(),
          },
          manageToken: 'ignored',
        });
        return;
      }

      const date = sanitizeText(payload.date, 12);
      if (!isValidIsoDate(date)) {
        res.status(400).json({ok: false, error: 'Please select a valid reservation date.'});
        return;
      }

      const todayIso = getTodayManilaIso();
      const maxDate = new Date(Date.parse(`${todayIso}T00:00:00Z`) + 60 * 86400 * 1000)
        .toISOString()
        .slice(0, 10);
      if (date < todayIso || date > maxDate) {
        res.status(400).json({
          ok: false,
          error: 'Reservations can be booked from today up to 60 days in advance.',
        });
        return;
      }

      const time = sanitizeText(payload.time, 16);
      if (!VALID_TIME_SLOTS.has(time)) {
        res.status(400).json({ok: false, error: 'Please select an available dining time.'});
        return;
      }

      if (date === todayIso) {
        const manilaParts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Manila',
          hour: 'numeric',
          minute: '2-digit',
          hourCycle: 'h23',
        }).formatToParts(new Date());
        const pickPart = (t: string) => manilaParts.find((p) => p.type === t)?.value ?? '0';
        const nowMinutes =
          (parseInt(pickPart('hour'), 10) % 24) * 60 + parseInt(pickPart('minute'), 10);
        const slotMatch = /^(\d{1,2}):(\d{2})\s+(AM|PM)$/.exec(time);
        if (slotMatch) {
          let h = parseInt(slotMatch[1], 10) % 12;
          if (slotMatch[3] === 'PM') h += 12;
          const slotMinutes = h * 60 + parseInt(slotMatch[2], 10);
          if (slotMinutes < nowMinutes) {
            res.status(400).json({
              ok: false,
              error: 'That dining time has already passed today. Please pick a later slot.',
            });
            return;
          }
        }
      }

      const rawPartySize =
        typeof payload.partySize === 'number'
          ? payload.partySize
          : typeof payload.partySize === 'string'
            ? Number(payload.partySize)
            : NaN;
      if (!Number.isInteger(rawPartySize) || rawPartySize < 1) {
        res.status(400).json({ok: false, error: 'Party size must be at least 1 guest.'});
        return;
      }

      const name = sanitizeText(payload.name, 60);
      if (name.length < 2) {
        res.status(400).json({ok: false, error: 'Please enter your name (at least 2 characters).'});
        return;
      }

      const phone = sanitizeText(payload.phone, 24);
      const digitCount = phone.replace(/\D/g, '').length;
      if (digitCount < 7 || digitCount > 15) {
        res.status(400).json({ok: false, error: 'Please enter a valid phone number.'});
        return;
      }

      const rawSeating = sanitizeText(payload.seating, 24) as SeatingPreference;
      const seating: SeatingPreference = VALID_SEATING.has(rawSeating) ? rawSeating : 'Any';
      const notes = sanitizeText(payload.notes, 240);

      const manageToken = crypto.randomBytes(24).toString('hex');

      const created: StoredReservation = await withReservationLock(async () => {
        const existing = await readReservationsFromDisk();
        const usedCodes = new Set(existing.map((r) => r.referenceCode));
        let referenceCode = `BG-${crypto.randomInt(1000, 10000)}`;
        for (let attempt = 0; attempt < 20 && usedCodes.has(referenceCode); attempt += 1) {
          referenceCode = `BG-${crypto.randomInt(1000, 10000)}`;
        }

        const record: StoredReservation = {
          id: crypto.randomUUID(),
          referenceCode,
          manageTokenHash: hashToken(manageToken),
          date,
          time,
          partySize: rawPartySize,
          name,
          phone,
          seating,
          notes,
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        };

        const updated = [record, ...existing].slice(0, MAX_STORED_RESERVATIONS);
        await writeReservationsToDisk(updated);
        return record;
      });

      void recordActivity(
        'reservation',
        'Reservation booked',
        `${created.referenceCode} · ${created.name} (${created.partySize} guests, ${created.date} ${created.time})`,
        created.name,
      );

      res.status(201).json({
        ok: true,
        manageToken,
        reservation: {
          referenceCode: created.referenceCode,
          date: created.date,
          time: created.time,
          partySize: created.partySize,
          name: created.name,
          phone: created.phone,
          seating: created.seating,
          notes: created.notes,
          status: created.status,
          createdAt: created.createdAt,
        },
      });
    } catch (err) {
      console.error('POST /api/reservations error:', err);
      res.status(500).json({ok: false, error: 'Unable to save reservation right now.'});
    }
  });

  app.post('/api/reservations/lookup', publicWriteRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const referenceCode = sanitizeText(body?.referenceCode, 16);
      const manageToken = sanitizeText(body?.manageToken, 80);

      if (!/^BG-\d{4}$/.test(referenceCode) || !manageToken) {
        res.status(400).json({ok: false, error: 'Invalid reservation lookup credentials.'});
        return;
      }

      const providedHash = Buffer.from(hashToken(manageToken), 'hex');
      const existing = await readReservationsFromDisk();
      const matched = existing.find((r) => r.referenceCode === referenceCode);
      if (!matched) {
        res.status(404).json({ok: false, error: 'Reservation not found.'});
        return;
      }

      const storedHash = Buffer.from(matched.manageTokenHash, 'hex');
      if (
        storedHash.length !== providedHash.length ||
        !crypto.timingSafeEqual(storedHash, providedHash)
      ) {
        res.status(403).json({ok: false, error: 'Reservation verification failed.'});
        return;
      }

      res.json({
        ok: true,
        reservation: {
          referenceCode: matched.referenceCode,
          date: matched.date,
          time: matched.time,
          partySize: matched.partySize,
          name: matched.name,
          phone: matched.phone,
          seating: matched.seating,
          notes: matched.notes,
          status: matched.status,
          createdAt: matched.createdAt,
        },
      });
    } catch (err) {
      console.error('POST /api/reservations/lookup error:', err);
      res.status(500).json({ok: false, error: 'Unable to check reservation status.'});
    }
  });

  app.patch('/api/reservations/:referenceCode/cancel', publicWriteRateLimiter, async (req, res) => {
    try {
      const referenceCode = sanitizeText(req.params.referenceCode, 16);
      if (!/^BG-\d{4}$/.test(referenceCode)) {
        res.status(400).json({ok: false, error: 'Invalid reservation reference code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const manageToken = sanitizeText(body?.manageToken, 80);
      if (!manageToken) {
        res.status(401).json({ok: false, error: 'Missing reservation verification token.'});
        return;
      }

      const providedHash = Buffer.from(hashToken(manageToken), 'hex');
      let updatedStatus: 'cancelled' | null = null;
      let guestName = 'Guest';

      await withReservationLock(async () => {
        const existing = await readReservationsFromDisk();
        const idx = existing.findIndex((r) => r.referenceCode === referenceCode);
        if (idx === -1) return;

        const storedHash = Buffer.from(existing[idx].manageTokenHash, 'hex');
        if (
          storedHash.length !== providedHash.length ||
          !crypto.timingSafeEqual(storedHash, providedHash)
        ) {
          return;
        }

        guestName = existing[idx].name;
        existing[idx] = {...existing[idx], status: 'cancelled'};
        await writeReservationsToDisk(existing);
        updatedStatus = 'cancelled';
      });

      if (!updatedStatus) {
        res.status(404).json({ok: false, error: 'Reservation not found or could not be verified.'});
        return;
      }

      void recordActivity(
        'reservation',
        'Reservation cancelled by guest',
        `${referenceCode} · ${guestName}`,
        guestName,
      );

      res.json({ok: true, status: updatedStatus});
    } catch (err) {
      console.error('PATCH /api/reservations/cancel error:', err);
      res.status(500).json({ok: false, error: 'Unable to update reservation right now.'});
    }
  });

  app.get('/api/admin/status', async (_req, res) => {
    try {
      const envConfigured = getConfiguredEnvPasscode().length > 0;
      const store = await readAdminStoreFromDisk();
      const hasAccounts = store.accounts.some((acc) => acc.status === 'approved');
      const configured = envConfigured || hasAccounts;
      res.json({
        ok: true,
        configured,
        needsSetup: !configured && store.accounts.length === 0,
        usingEnvSecret: envConfigured,
        hasAccounts,
      });
    } catch (err) {
      console.error('GET /api/admin/status error:', err);
      res.status(500).json({ok: false, error: 'Unable to check staff portal status.'});
    }
  });

  app.post('/api/admin/setup', authRateLimiter, async (req, res) => {
    try {
      if (getConfiguredEnvPasscode().length > 0) {
        res.status(409).json({
          ok: false,
          error: 'Staff passcode is already configured via environment settings.',
        });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const rawPassword = typeof body?.passcode === 'string' ? body.passcode.trim() : '';
      if (rawPassword.length < 8 || rawPassword.length > 72) {
        res.status(400).json({
          ok: false,
          error: 'Passcode must be between 8 and 72 characters.',
        });
        return;
      }

      const setupOutcome = await withAdminLock(async (): Promise<
        {ok: true; account: StaffAccountRecord} | {ok: false}
      > => {
        const store = await readAdminStoreFromDisk();
        if (store.accounts.length > 0) {
          return {ok: false};
        }
        const salt = crypto.randomBytes(16).toString('hex');
        const derived = await scryptAsync(rawPassword, salt);
        const account: StaffAccountRecord = {
          id: crypto.randomUUID(),
          name: 'Admin',
          username: 'admin',
          role: 'admin',
          status: 'approved',
          salt,
          hash: derived.toString('hex'),
          createdAt: new Date().toISOString(),
        };
        await writeAdminStoreToDisk({accounts: [account]});
        return {ok: true, account};
      });

      if (!setupOutcome.ok) {
        res.status(409).json({
          ok: false,
          error: 'Staff access has already been set up. Please sign in or register with admin approval.',
        });
        return;
      }

      const staff: StaffSessionInfo = {
        id: setupOutcome.account.id,
        name: setupOutcome.account.name,
        username: setupOutcome.account.username,
        role: setupOutcome.account.role,
      };
      const token = issueAdminSessionToken(staff);
      res.status(201).json({ok: true, token, staff});
    } catch (err) {
      console.error('POST /api/admin/setup error:', err);
      res.status(500).json({ok: false, error: 'Unable to save staff passcode.'});
    }
  });

  app.post('/api/admin/register', authRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ok: false, error: 'Invalid registration payload.'});
        return;
      }

      const name = sanitizeText(body.name, 60);
      if (name.length < 2) {
        res.status(400).json({ok: false, error: 'Please enter the staff member’s full name.'});
        return;
      }

      const username =
        typeof body.username === 'string'
          ? body.username.trim().replace(/^@+/, '').toLowerCase()
          : '';
      if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
        res.status(400).json({
          ok: false,
          error:
            'Username must be 3 to 32 characters (letters, numbers, dots, underscores, or hyphens).',
        });
        return;
      }

      const password = typeof body.password === 'string' ? body.password.trim() : '';
      if (password.length < 8 || password.length > 72) {
        res.status(400).json({
          ok: false,
          error: 'Password must be between 8 and 72 characters.',
        });
        return;
      }

      const authHeader = req.headers.authorization;
      const rawSession = extractBearerSession(req);
      const envConfigured = getConfiguredEnvPasscode().length > 0;
      let authenticatedAdminSession: StaffSessionInfo | null = null;

      if (typeof authHeader === 'string' && authHeader.trim().length > 0) {
        const verifiedSession = await resolveApprovedSession(rawSession);
        if (!verifiedSession) {
          res.status(401).json({
            ok: false,
            error: 'Your staff session has expired. Please sign in again.',
          });
          return;
        }
        if (verifiedSession.role !== 'admin') {
          res.status(403).json({
            ok: false,
            error: 'Only an admin or manager can create pre-approved staff accounts.',
          });
          return;
        }
        authenticatedAdminSession = verifiedSession;
      }

      const registerOutcome = await withAdminLock(async (): Promise<
        | {status: 'ok'; account: StaffAccountRecord; issueToken: boolean; actorName: string}
        | {status: 'limit' | 'pending_limit' | 'duplicate'}
      > => {
        const store = await readAdminStoreFromDisk();
        if (store.accounts.length >= 30) {
          return {status: 'limit'};
        }
        if (store.accounts.some((acc) => acc.username === username)) {
          return {status: 'duplicate'};
        }

        const isFirstAdminBootstrap = store.accounts.length === 0 && !envConfigured;
        const isAuthenticatedAdmin = authenticatedAdminSession !== null;

        const accountStatus: StaffAccountStatus =
          isFirstAdminBootstrap || isAuthenticatedAdmin ? 'approved' : 'pending';

        if (
          accountStatus === 'pending' &&
          store.accounts.filter((acc) => acc.status === 'pending').length >= 15
        ) {
          return {status: 'pending_limit'};
        }

        const salt = crypto.randomBytes(16).toString('hex');
        const derived = await scryptAsync(password, salt);
        const account: StaffAccountRecord = {
          id: crypto.randomUUID(),
          name,
          username,
          role: isFirstAdminBootstrap ? 'admin' : 'staff',
          status: accountStatus,
          salt,
          hash: derived.toString('hex'),
          createdAt: new Date().toISOString(),
        };

        await writeAdminStoreToDisk({
          accounts: [...store.accounts, account],
        });
        return {
          status: 'ok',
          account,
          issueToken: isFirstAdminBootstrap,
          actorName: authenticatedAdminSession ? authenticatedAdminSession.name : name,
        };
      });

      if (registerOutcome.status !== 'ok') {
        if (registerOutcome.status === 'limit') {
          res.status(400).json({ok: false, error: 'Maximum number of staff accounts reached.'});
          return;
        }
        if (registerOutcome.status === 'pending_limit') {
          res.status(429).json({
            ok: false,
            error:
              'Too many pending approval requests right now. Please ask an admin or manager to review existing requests.',
          });
          return;
        }
        res.status(409).json({
          ok: false,
          error: 'That username is already registered. Please choose another.',
        });
        return;
      }

      const createdAccount = registerOutcome.account;
      void recordActivity(
        'team',
        createdAccount.status === 'pending' ? 'Staff registration requested' : 'Staff account registered',
        `${createdAccount.name} (@${createdAccount.username})`,
        registerOutcome.actorName,
      );

      const safeAccount = {
        id: createdAccount.id,
        name: createdAccount.name,
        username: createdAccount.username,
        role: createdAccount.role,
        status: createdAccount.status,
        createdAt: createdAccount.createdAt,
      };

      const token = registerOutcome.issueToken
        ? issueAdminSessionToken({
            id: safeAccount.id,
            name: safeAccount.name,
            username: safeAccount.username,
            role: safeAccount.role,
          })
        : null;

      res.status(201).json({
        ok: true,
        pendingApproval: createdAccount.status === 'pending',
        token,
        staff: token
          ? {
              id: safeAccount.id,
              name: safeAccount.name,
              username: safeAccount.username,
              role: safeAccount.role,
            }
          : null,
        account: safeAccount,
      });
    } catch (err) {
      console.error('POST /api/admin/register error:', err);
      res.status(500).json({ok: false, error: 'Unable to register staff account right now.'});
    }
  });

  app.post('/api/admin/login', authRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const username =
        typeof body?.username === 'string'
          ? body.username.trim().replace(/^@+/, '').toLowerCase()
          : '';
      const rawPassword = typeof body?.passcode === 'string' ? body.passcode.trim() : '';
      const rememberMe = body?.rememberMe === true;
      const sessionTtlMs = rememberMe ? ADMIN_REMEMBER_TTL_MS : ADMIN_SESSION_TTL_MS;

      if (!rawPassword) {
        res.status(400).json({ok: false, error: 'Please enter your password.'});
        return;
      }

      const envConfigured = getConfiguredEnvPasscode().length > 0;
      const store = await readAdminStoreFromDisk();

      if (!envConfigured && store.accounts.length === 0) {
        res.status(409).json({
          ok: false,
          error: 'No staff account has been registered yet. Please register first.',
        });
        return;
      }

      // 1. Check username + password against registered staff accounts (and ADMIN_PASSCODE for 'admin')
      if (username.length > 0) {
        if (username === 'admin' && verifyEnvPasscode(rawPassword)) {
          const staff: StaffSessionInfo = {
            id: 'env-admin',
            name: 'Admin',
            username: 'admin',
            role: 'admin',
          };
          const token = issueAdminSessionToken(staff, sessionTtlMs);
          res.json({ok: true, token, staff});
          return;
        }

        const account = store.accounts.find((acc) => acc.username === username);
        if (!account) {
          await scryptAsync(rawPassword, 'backyard-grill-timing-guard');
          res.status(401).json({ok: false, error: 'Incorrect username or password.'});
          return;
        }
        if (await verifyScryptPassword(rawPassword, account.salt, account.hash)) {
          if (account.status !== 'approved') {
            res.status(403).json({
              ok: false,
              error: 'Your account is pending admin or manager approval before you can sign in.',
            });
            return;
          }
          const staff: StaffSessionInfo = {
            id: account.id,
            name: account.name,
            username: account.username,
            role: account.role,
          };
          const token = issueAdminSessionToken(staff, sessionTtlMs);
          res.json({ok: true, token, staff});
          return;
        }
        res.status(401).json({ok: false, error: 'Incorrect username or password.'});
        return;
      }

      // 2. Fallback when signing in with Master Passcode only (env or single approved account)
      if (verifyEnvPasscode(rawPassword)) {
        const staff: StaffSessionInfo = {
          id: 'env-admin',
          name: 'Admin',
          username: 'admin',
          role: 'admin',
        };
        const token = issueAdminSessionToken(staff, sessionTtlMs);
        res.json({ok: true, token, staff});
        return;
      }

      const approvedAccounts = store.accounts.filter((acc) => acc.status === 'approved');
      if (approvedAccounts.length === 1) {
        const onlyAccount = approvedAccounts[0];
        if (await verifyScryptPassword(rawPassword, onlyAccount.salt, onlyAccount.hash)) {
          const staff: StaffSessionInfo = {
            id: onlyAccount.id,
            name: onlyAccount.name,
            username: onlyAccount.username,
            role: onlyAccount.role,
          };
          const token = issueAdminSessionToken(staff, sessionTtlMs);
          res.json({ok: true, token, staff});
          return;
        }
      }

      res.status(401).json({
        ok: false,
        error:
          approvedAccounts.length > 1
            ? 'Please enter your staff username and password.'
            : 'Incorrect username or password.',
      });
    } catch (err) {
      console.error('POST /api/admin/login error:', err);
      res.status(500).json({ok: false, error: 'Unable to verify staff credentials.'});
    }
  });

  app.post('/api/admin/forgot-password', authRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ok: false, error: 'Invalid password reset request.'});
        return;
      }

      const username =
        typeof body.username === 'string'
          ? body.username.trim().replace(/^@+/, '').toLowerCase()
          : '';
      if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
        res.status(400).json({
          ok: false,
          error: 'Please enter a valid staff username.',
        });
        return;
      }

      const newPassword =
        typeof body.newPassword === 'string' ? body.newPassword.trim() : '';
      if (newPassword.length < 8 || newPassword.length > 72) {
        res.status(400).json({
          ok: false,
          error: 'New password must be between 8 and 72 characters.',
        });
        return;
      }

      const envConfigured = getConfiguredEnvPasscode().length > 0;
      const outcome = await withAdminLock(async (): Promise<
        'requested' | 'not_found' | 'not_approved' | 'sole_admin'
      > => {
        const store = await readAdminStoreFromDisk();
        const idx = store.accounts.findIndex((acc) => acc.username === username);
        if (idx === -1) return 'not_found';

        const target = store.accounts[idx];
        if (target.status !== 'approved') return 'not_approved';

        if (
          target.role === 'admin' &&
          !envConfigured &&
          !store.accounts.some(
            (acc) => acc.id !== target.id && acc.role === 'admin' && acc.status === 'approved',
          )
        ) {
          return 'sole_admin';
        }

        const salt = crypto.randomBytes(16).toString('hex');
        const derived = await scryptAsync(newPassword, salt);
        const updated: StaffAccountRecord = {
          ...target,
          pendingPasswordSalt: salt,
          pendingPasswordHash: derived.toString('hex'),
          resetRequestedAt: new Date().toISOString(),
        };

        const nextAccounts = [...store.accounts];
        nextAccounts[idx] = updated;
        await writeAdminStoreToDisk({accounts: nextAccounts});
        return 'requested';
      });

      if (outcome === 'not_found') {
        res.status(404).json({
          ok: false,
          error: 'No staff account found with that username.',
        });
        return;
      }
      if (outcome === 'not_approved') {
        res.status(403).json({
          ok: false,
          error:
            'Your registration is still pending approval. Ask an admin or manager to approve your account first.',
        });
        return;
      }
      if (outcome === 'sole_admin') {
        res.status(400).json({
          ok: false,
          error:
            'No other admin account is available to approve this reset. Sign in with your current password or configure ADMIN_PASSCODE in environment settings.',
        });
        return;
      }

      void recordActivity(
        'team',
        'Password reset requested',
        `@${username} requested a password reset`,
        username,
      );

      res.json({
        ok: true,
        username,
        requiresOwnerApproval: true,
      });
    } catch (err) {
      console.error('POST /api/admin/forgot-password error:', err);
      res.status(500).json({ok: false, error: 'Unable to submit password reset request.'});
    }
  });

  app.post('/api/admin/change-password', authRateLimiter, requireAdminAuth, async (req, res) => {
    try {
      const currentStaff =
        (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession;
      if (!currentStaff) {
        res.status(401).json({ok: false, error: 'Unauthorized.'});
        return;
      }
      if (currentStaff.id === 'env-admin' || currentStaff.id === 'env-owner') {
        res.status(400).json({
          ok: false,
          error: 'Environment passcode sessions are managed in project environment settings.',
        });
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const currentPassword =
        typeof body?.currentPassword === 'string' ? body.currentPassword.trim() : '';
      const newPassword =
        typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';

      if (!currentPassword) {
        res.status(400).json({ok: false, error: 'Please enter your current password.'});
        return;
      }
      if (newPassword.length < 8 || newPassword.length > 72) {
        res.status(400).json({
          ok: false,
          error: 'New password must be between 8 and 72 characters.',
        });
        return;
      }
      if (newPassword === currentPassword) {
        res.status(400).json({
          ok: false,
          error: 'New password must be different from your current password.',
        });
        return;
      }

      const outcome = await withAdminLock(async (): Promise<'updated' | 'wrong_password' | 'not_found'> => {
        const store = await readAdminStoreFromDisk();
        const idx = store.accounts.findIndex((acc) => acc.id === currentStaff.id);
        if (idx === -1) return 'not_found';

        const target = store.accounts[idx];
        const ok = await verifyScryptPassword(currentPassword, target.salt, target.hash);
        if (!ok) return 'wrong_password';

        const salt = crypto.randomBytes(16).toString('hex');
        const derived = await scryptAsync(newPassword, salt);
        const updated: StaffAccountRecord = {
          id: target.id,
          name: target.name,
          username: target.username,
          role: target.role,
          status: target.status,
          salt,
          hash: derived.toString('hex'),
          createdAt: target.createdAt,
        };
        const nextAccounts = [...store.accounts];
        nextAccounts[idx] = updated;
        await writeAdminStoreToDisk({accounts: nextAccounts});
        return 'updated';
      });

      if (outcome === 'not_found') {
        res.status(404).json({ok: false, error: 'Staff account not found.'});
        return;
      }
      if (outcome === 'wrong_password') {
        res.status(401).json({ok: false, error: 'Current password is incorrect.'});
        return;
      }

      void recordActivity(
        'team',
        'Password updated',
        `${currentStaff.name} (@${currentStaff.username}) changed their password`,
        currentStaff.name,
      );

      res.json({ok: true});
    } catch (err) {
      console.error('POST /api/admin/change-password error:', err);
      res.status(500).json({ok: false, error: 'Unable to update password right now.'});
    }
  });

  app.get('/api/admin/overview', requireAdminAuth, async (req, res) => {
    try {
      const [reservations, reviews, store, activity] = await Promise.all([
        readReservationsFromDisk(),
        readReviewsFromDisk(),
        readAdminStoreFromDisk(),
        readActivityFromDisk(),
      ]);

      const safeReservations = reservations.map((r) => ({
        referenceCode: r.referenceCode,
        date: r.date,
        time: r.time,
        partySize: r.partySize,
        name: r.name,
        phone: r.phone,
        seating: r.seating,
        notes: r.notes,
        status: r.status,
        createdAt: r.createdAt,
      }));

      const safeReviews = reviews.map((r) => ({
        id: r.id,
        name: r.name,
        rating: r.rating,
        comment: r.comment,
        date: r.date,
        ...(r.dish ? {dish: r.dish} : {}),
      }));

      const safeAccounts = store.accounts.map((acc) => ({
        id: acc.id,
        name: acc.name,
        username: acc.username,
        role: acc.role,
        status: acc.status,
        hasPendingReset: Boolean(acc.pendingPasswordHash && acc.pendingPasswordSalt),
        resetRequestedAt: acc.resetRequestedAt ?? null,
        createdAt: acc.createdAt,
      }));

      const currentStaff =
        (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession ?? null;

      res.json({
        ok: true,
        currentStaff,
        staffAccounts: safeAccounts,
        reservations: safeReservations,
        reviews: safeReviews,
        activity: activity.slice(0, 150),
      });
    } catch (err) {
      console.error('GET /api/admin/overview error:', err);
      res.status(500).json({ok: false, error: 'Unable to load staff overview.'});
    }
  });

  app.patch('/api/admin/staff/:id', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff =
        (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession;
      if (!currentStaff || currentStaff.role !== 'admin') {
        res.status(403).json({
          ok: false,
          error: 'Only an admin or manager can manage staff approvals and password resets.',
        });
        return;
      }

      const accountId = sanitizeText(req.params.id, 80);
      if (!accountId) {
        res.status(400).json({ok: false, error: 'Invalid staff account identifier.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const action = body?.action;
      if (
        action !== 'approve' &&
        action !== 'reject' &&
        action !== 'approve-reset' &&
        action !== 'reject-reset' &&
        action !== 'set-password'
      ) {
        res.status(400).json({ok: false, error: 'Invalid staff management action.'});
        return;
      }

      let directNewPassword = '';
      if (action === 'set-password') {
        directNewPassword =
          typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';
        if (directNewPassword.length < 8 || directNewPassword.length > 72) {
          res.status(400).json({
            ok: false,
            error: 'New password must be between 8 and 72 characters.',
          });
          return;
        }
      }

      const outcome = await withAdminLock(async (): Promise<
        | {status: 'updated'; account: StaffAccountRecord; skipAudit?: boolean}
        | {status: 'rejected'; targetLabel: string}
        | {status: 'not_found' | 'not_pending' | 'not_approved' | 'no_pending_reset'}
      > => {
        const store = await readAdminStoreFromDisk();
        const idx = store.accounts.findIndex((acc) => acc.id === accountId);
        if (idx === -1) return {status: 'not_found'};

        const target = store.accounts[idx];

        if (action === 'approve') {
          if (target.status === 'approved') {
            return {status: 'updated', account: target, skipAudit: true};
          }
          const updated: StaffAccountRecord = {...target, status: 'approved'};
          const nextAccounts = [...store.accounts];
          nextAccounts[idx] = updated;
          await writeAdminStoreToDisk({accounts: nextAccounts});
          return {status: 'updated', account: updated};
        }

        if (action === 'approve-reset') {
          if (!target.pendingPasswordSalt || !target.pendingPasswordHash) {
            return {status: 'no_pending_reset'};
          }
          const updated: StaffAccountRecord = {
            id: target.id,
            name: target.name,
            username: target.username,
            role: target.role,
            status: target.status,
            salt: target.pendingPasswordSalt,
            hash: target.pendingPasswordHash,
            createdAt: target.createdAt,
          };
          const nextAccounts = [...store.accounts];
          nextAccounts[idx] = updated;
          await writeAdminStoreToDisk({accounts: nextAccounts});
          return {status: 'updated', account: updated};
        }

        if (action === 'reject-reset') {
          if (!target.pendingPasswordSalt || !target.pendingPasswordHash) {
            return {status: 'no_pending_reset'};
          }
          const updated: StaffAccountRecord = {
            id: target.id,
            name: target.name,
            username: target.username,
            role: target.role,
            status: target.status,
            salt: target.salt,
            hash: target.hash,
            createdAt: target.createdAt,
          };
          const nextAccounts = [...store.accounts];
          nextAccounts[idx] = updated;
          await writeAdminStoreToDisk({accounts: nextAccounts});
          return {status: 'updated', account: updated};
        }

        if (action === 'set-password') {
          if (target.status !== 'approved') {
            return {status: 'not_approved'};
          }
          const salt = crypto.randomBytes(16).toString('hex');
          const derived = await scryptAsync(directNewPassword, salt);
          const updated: StaffAccountRecord = {
            id: target.id,
            name: target.name,
            username: target.username,
            role: target.role,
            status: target.status,
            salt,
            hash: derived.toString('hex'),
            createdAt: target.createdAt,
          };
          const nextAccounts = [...store.accounts];
          nextAccounts[idx] = updated;
          await writeAdminStoreToDisk({accounts: nextAccounts});
          return {status: 'updated', account: updated};
        }

        if (target.status !== 'pending') {
          return {status: 'not_pending'};
        }

        const targetLabel = `${target.name} (@${target.username})`;
        const remaining = store.accounts.filter((acc) => acc.id !== accountId);
        await writeAdminStoreToDisk({accounts: remaining});
        return {status: 'rejected', targetLabel};
      });

      if (outcome.status === 'not_found') {
        res.status(404).json({ok: false, error: 'Staff account not found.'});
        return;
      }
      if (outcome.status === 'not_pending') {
        res.status(400).json({
          ok: false,
          error: 'Only pending registration requests can be declined here.',
        });
        return;
      }
      if (outcome.status === 'not_approved') {
        res.status(400).json({
          ok: false,
          error: 'Approve the staff account before setting a new password.',
        });
        return;
      }
      if (outcome.status === 'no_pending_reset') {
        res.status(400).json({
          ok: false,
          error: 'No pending password reset request found for this account.',
        });
        return;
      }

      if (outcome.status === 'updated') {
        if (!outcome.skipAudit) {
          const actionLabels: Record<string, string> = {
            approve: 'Staff account approved',
            'approve-reset': 'Password reset approved',
            'reject-reset': 'Password reset declined',
            'set-password': 'Staff password reset',
          };
          void recordActivity(
            'team',
            actionLabels[action] ?? 'Staff account updated',
            `${outcome.account.name} (@${outcome.account.username})`,
            currentStaff.name,
          );
        }
        res.json({
          ok: true,
          account: {
            id: outcome.account.id,
            name: outcome.account.name,
            username: outcome.account.username,
            role: outcome.account.role,
            status: outcome.account.status,
            hasPendingReset: Boolean(
              outcome.account.pendingPasswordHash && outcome.account.pendingPasswordSalt,
            ),
            resetRequestedAt: outcome.account.resetRequestedAt ?? null,
            createdAt: outcome.account.createdAt,
          },
        });
        return;
      }

      void recordActivity(
        'team',
        'Staff registration declined',
        outcome.status === 'rejected' ? outcome.targetLabel : accountId,
        currentStaff.name,
      );
      res.json({ok: true, removed: true});
    } catch (err) {
      console.error('PATCH /api/admin/staff error:', err);
      res.status(500).json({ok: false, error: 'Unable to update staff approval status.'});
    }
  });

  app.delete('/api/admin/staff/:id', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff =
        (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession;
      if (!currentStaff || currentStaff.role !== 'admin') {
        res.status(403).json({
          ok: false,
          error: 'Only an admin or manager can remove staff accounts.',
        });
        return;
      }

      const accountId = sanitizeText(req.params.id, 80);
      if (!accountId) {
        res.status(400).json({ok: false, error: 'Invalid staff account identifier.'});
        return;
      }
      if (accountId === currentStaff.id) {
        res.status(400).json({ok: false, error: 'You cannot remove your own signed-in account.'});
        return;
      }

      const envConfigured = getConfiguredEnvPasscode().length > 0;
      let removedLabel = accountId;
      const outcome = await withAdminLock(
        async (): Promise<'deleted' | 'not_found' | 'last_admin'> => {
          const store = await readAdminStoreFromDisk();
          const target = store.accounts.find((acc) => acc.id === accountId);
          if (!target) return 'not_found';

          const remaining = store.accounts.filter((acc) => acc.id !== accountId);
          if (
            target.role === 'admin' &&
            !envConfigured &&
            !remaining.some((acc) => acc.role === 'admin' && acc.status === 'approved')
          ) {
            return 'last_admin';
          }

          removedLabel = `${target.name} (@${target.username})`;
          await writeAdminStoreToDisk({accounts: remaining});
          return 'deleted';
        },
      );

      if (outcome === 'last_admin') {
        res.status(400).json({
          ok: false,
          error: 'Cannot remove the only admin account unless ADMIN_PASSCODE is configured.',
        });
        return;
      }
      if (outcome === 'not_found') {
        res.status(404).json({ok: false, error: 'Staff account not found.'});
        return;
      }

      void recordActivity('team', 'Staff account removed', removedLabel, currentStaff.name);
      res.json({ok: true});
    } catch (err) {
      console.error('DELETE /api/admin/staff error:', err);
      res.status(500).json({ok: false, error: 'Unable to remove staff account.'});
    }
  });

  app.patch('/api/admin/reservations/:referenceCode', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff =
        (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession;
      const referenceCode = sanitizeText(req.params.referenceCode, 16);
      if (!/^BG-\d{4}$/.test(referenceCode)) {
        res.status(400).json({ok: false, error: 'Invalid reservation reference code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const nextStatus = body?.status;
      if (nextStatus !== 'confirmed' && nextStatus !== 'cancelled') {
        res.status(400).json({ok: false, error: 'Invalid reservation status.'});
        return;
      }

      let found = false;
      let guestName = '';
      await withReservationLock(async () => {
        const existing = await readReservationsFromDisk();
        const idx = existing.findIndex((r) => r.referenceCode === referenceCode);
        if (idx === -1) return;
        guestName = existing[idx].name;
        existing[idx] = {...existing[idx], status: nextStatus};
        await writeReservationsToDisk(existing);
        found = true;
      });

      if (!found) {
        res.status(404).json({ok: false, error: 'Reservation not found.'});
        return;
      }

      void recordActivity(
        'reservation',
        nextStatus === 'cancelled' ? 'Reservation cancelled by staff' : 'Reservation restored',
        `${referenceCode} · ${guestName}`,
        currentStaff?.name ?? 'Staff',
      );

      res.json({ok: true, status: nextStatus});
    } catch (err) {
      console.error('PATCH /api/admin/reservations error:', err);
      res.status(500).json({ok: false, error: 'Unable to update reservation status.'});
    }
  });

  app.delete('/api/admin/reviews/:id', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff =
        (req as express.Request & {staffSession?: StaffSessionInfo}).staffSession;
      const reviewId = sanitizeText(req.params.id, 80);
      if (!reviewId) {
        res.status(400).json({ok: false, error: 'Invalid review identifier.'});
        return;
      }

      let deleted = false;
      let reviewDetail = reviewId;
      await withReviewLock(async () => {
        const existing = await readReviewsFromDisk();
        const target = existing.find((r) => r.id === reviewId);
        if (!target) return;
        reviewDetail = `${target.rating}/5 by ${target.name}`;
        const filtered = existing.filter((r) => r.id !== reviewId);
        await writeReviewsToDisk(filtered);
        deleted = true;
      });

      if (!deleted) {
        res.status(404).json({ok: false, error: 'Review not found.'});
        return;
      }

      void recordActivity(
        'review',
        'Guest review deleted',
        reviewDetail,
        currentStaff?.name ?? 'Staff',
      );

      res.json({ok: true});
    } catch (err) {
      console.error('DELETE /api/admin/reviews error:', err);
      res.status(500).json({ok: false, error: 'Unable to delete review.'});
    }
  });

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: isHmrDisabled
        ? [
            {
              name: 'disable-hmr-ws-client',
              enforce: 'post',
              transform(code, id) {
                if (id.split('?')[0].endsWith('/dist/client/client.mjs')) {
                  return code.replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR disabled: WebSocket connection skipped */',
                  );
                }
              },
            },
          ]
        : [],
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: isHmrDisabled ? false : {server: httpServer},
        ws: isHmrDisabled ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Backyard Grill server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
