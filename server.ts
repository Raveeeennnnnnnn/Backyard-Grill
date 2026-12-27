import express from 'express';
import http from 'node:http';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliFlag(name: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === `--${name}` && i + 1 < args.length) {
      return args[i + 1];
    }
    if (arg.startsWith(`--${name}=`)) {
      return arg.slice(name.length + 3);
    }
  }
  return undefined;
}

const rawPort = Number(readCliFlag('port') ?? process.env.PORT);
const PORT = Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 3000;
const HOST = (readCliFlag('host') ?? process.env.HOST ?? '0.0.0.0').trim() || '0.0.0.0';
const DIST_DIR = path.resolve(__dirname, 'dist');
const IS_DEV_RUNTIME =
  process.env.npm_lifecycle_event === 'dev' ||
  process.execArgv.some((arg) => arg.includes('tsx'));
const IS_PROD = process.env.NODE_ENV === 'production' || !IS_DEV_RUNTIME;

const CONFIGURED_DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
let DATA_DIR = CONFIGURED_DATA_DIR;
let REVIEWS_FILE = path.resolve(DATA_DIR, 'reviews.json');
let RESERVATIONS_FILE = path.resolve(DATA_DIR, 'reservations.json');
let CATERING_RESERVATIONS_FILE = path.resolve(DATA_DIR, 'catering-reservations.json');
let ORDERS_FILE = path.resolve(DATA_DIR, 'orders.json');
let ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin.json');
let ACTIVITY_FILE = path.resolve(DATA_DIR, 'activity.json');
let SETTINGS_FILE = path.resolve(DATA_DIR, 'settings.json');
let INVENTORY_FILE = path.resolve(DATA_DIR, 'inventory.json');
let PRODUCTS_FILE = path.resolve(DATA_DIR, 'products.json');
let SALES_FILE = path.resolve(DATA_DIR, 'sales.json');
let ATTENDANCE_FILE = path.resolve(DATA_DIR, 'attendance.json');
let ANNOUNCEMENTS_FILE = path.resolve(DATA_DIR, 'announcements.json');

function bindDataFiles(dir: string): void {
  DATA_DIR = dir;
  REVIEWS_FILE = path.resolve(dir, 'reviews.json');
  RESERVATIONS_FILE = path.resolve(dir, 'reservations.json');
  CATERING_RESERVATIONS_FILE = path.resolve(dir, 'catering-reservations.json');
  ORDERS_FILE = path.resolve(dir, 'orders.json');
  ADMIN_AUTH_FILE = path.resolve(dir, 'admin.json');
  ACTIVITY_FILE = path.resolve(dir, 'activity.json');
  SETTINGS_FILE = path.resolve(dir, 'settings.json');
  INVENTORY_FILE = path.resolve(dir, 'inventory.json');
  PRODUCTS_FILE = path.resolve(dir, 'products.json');
  SALES_FILE = path.resolve(dir, 'sales.json');
  ATTENDANCE_FILE = path.resolve(dir, 'attendance.json');
  ANNOUNCEMENTS_FILE = path.resolve(dir, 'announcements.json');
}

async function isDirectoryWritable(dir: string): Promise<boolean> {
  try {
    await fs.mkdir(dir, {recursive: true});
    const probe = path.resolve(dir, `.write-probe.${process.pid}.${crypto.randomUUID()}`);
    if (!probe.startsWith(dir + path.sep)) return false;
    await fs.writeFile(probe, 'ok', 'utf8');
    await fs.unlink(probe);
    return true;
  } catch {
    return false;
  }
}

async function initializeDataDirectory(): Promise<void> {
  if (await isDirectoryWritable(CONFIGURED_DATA_DIR)) {
    bindDataFiles(CONFIGURED_DATA_DIR);
    return;
  }
  const fallbackDir = path.resolve(os.tmpdir(), 'backyard-grill-data');
  await fs.mkdir(fallbackDir, {recursive: true});
  try {
    const entries = await fs.readdir(CONFIGURED_DATA_DIR);
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      const srcFile = path.resolve(CONFIGURED_DATA_DIR, entry);
      const dstFile = path.resolve(fallbackDir, entry);
      if (
        !srcFile.startsWith(CONFIGURED_DATA_DIR + path.sep) ||
        !dstFile.startsWith(fallbackDir + path.sep)
      ) {
        continue;
      }
      if (!fsSync.existsSync(dstFile)) {
        try {
          await fs.copyFile(srcFile, dstFile);
        } catch {
          // Ignore unreadable seed files
        }
      }
    }
  } catch {
    // Ignore if source data dir does not exist
  }
  console.warn(
    `Configured data directory (${CONFIGURED_DATA_DIR}) is not writable; using ${fallbackDir}.`,
  );
  bindDataFiles(fallbackDir);
}
const MAX_STORED_REVIEWS = 200;
const MAX_RETURNED_REVIEWS = 50;
const MAX_STORED_RESERVATIONS = 500;
const MAX_STORED_ORDERS = 500;
const MAX_STORED_ACTIVITY = 250;
const DEFAULT_MAX_TABLES_PER_SLOT = 9;
const MIN_TABLES_PER_SLOT = 1;
const MAX_TABLES_PER_SLOT = 50;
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
  email?: string;
  seating: SeatingPreference;
  notes: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export type CateringVenueArrangement = 'at-backyard-grill' | 'within-lucban' | 'outside-lucban';
export type CateringReservationStatus = 'pending' | 'confirmed' | 'cancelled';

export interface StoredCateringReservation {
  id: string;
  referenceCode: string;
  manageTokenHash: string;
  packageId: 'classic' | 'select' | 'prime' | 'breakfast';
  packageName: string;
  breakfastSpread?: 'sunrise-feast' | 'morning-table';
  pax: number;
  totalPrice: number;
  eventDate: string;
  serviceWindow: string;
  eventType: string;
  venueArrangement: CateringVenueArrangement;
  venueAddress: string;
  menuSelections: Record<string, string>;
  name: string;
  phone: string;
  email?: string;
  notes: string;
  status: CateringReservationStatus;
  createdAt: string;
}

export interface GCashPaymentSettings {
  enabled: boolean;
  accountName: string;
  mobileNumber: string;
  qrDataUrl: string;
}

export interface ReservationSettings {
  maxTablesPerSlot: number;
  gcash?: GCashPaymentSettings;
}

const DEFAULT_GCASH_SETTINGS: GCashPaymentSettings = {
  enabled: true,
  accountName: 'Backyard Grill Lucban',
  mobileNumber: '0920 797 5069',
  qrDataUrl: '',
};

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
    (r.email === undefined || typeof r.email === 'string') &&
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

let cateringWriteQueue: Promise<void> = Promise.resolve();

function withCateringLock<T>(task: () => Promise<T>): Promise<T> {
  const next = cateringWriteQueue.then(task, task);
  cateringWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isStoredCateringReservation(value: unknown): value is StoredCateringReservation {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.referenceCode === 'string' &&
    typeof r.manageTokenHash === 'string' &&
    typeof r.packageId === 'string' &&
    typeof r.packageName === 'string' &&
    typeof r.pax === 'number' &&
    typeof r.totalPrice === 'number' &&
    typeof r.eventDate === 'string' &&
    typeof r.serviceWindow === 'string' &&
    typeof r.eventType === 'string' &&
    typeof r.venueArrangement === 'string' &&
    typeof r.venueAddress === 'string' &&
    typeof r.name === 'string' &&
    typeof r.phone === 'string' &&
    typeof r.notes === 'string' &&
    (r.status === 'pending' || r.status === 'confirmed' || r.status === 'cancelled') &&
    typeof r.createdAt === 'string'
  );
}

async function readCateringReservationsFromDisk(): Promise<StoredCateringReservation[]> {
  await ensureDataDir();
  if (!CATERING_RESERVATIONS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid catering storage path');
  }
  try {
    const raw = await fs.readFile(CATERING_RESERVATIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredCateringReservation);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      await fs.writeFile(CATERING_RESERVATIONS_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read catering reservations file:', err);
    return [];
  }
}

async function writeCateringReservationsToDisk(
  reservations: StoredCateringReservation[],
): Promise<void> {
  await ensureDataDir();
  if (!CATERING_RESERVATIONS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid catering storage path');
  }
  const tempFile = path.resolve(
    DATA_DIR,
    `catering-reservations.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(reservations, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, CATERING_RESERVATIONS_FILE);
}

let settingsWriteQueue: Promise<void> = Promise.resolve();

function withSettingsLock<T>(task: () => Promise<T>): Promise<T> {
  const next = settingsWriteQueue.then(task, task);
  settingsWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function normalizeSlotLimit(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return DEFAULT_MAX_TABLES_PER_SLOT;
  }
  return Math.min(MAX_TABLES_PER_SLOT, Math.max(MIN_TABLES_PER_SLOT, value));
}

function normalizeSafeQrDataUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  // Strict allowlist for raster PNG/JPEG/WEBP data URLs only (blocks SVG/HTML/JS XSS vectors)
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(trimmed);
  if (!match) {
    return '';
  }
  if (trimmed.length > 480_000) {
    return '';
  }
  const declared = match[1].toLowerCase();
  let bytes: Buffer;
  try {
    bytes = Buffer.from(match[2], 'base64');
  } catch {
    return '';
  }
  if (bytes.length < 12 || bytes.length > 360_000) {
    return '';
  }
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP';

  if (declared === 'png' && !isPng) return '';
  if ((declared === 'jpeg' || declared === 'jpg') && !isJpeg) return '';
  if (declared === 'webp' && !isWebp) return '';
  if (!isPng && !isJpeg && !isWebp) return '';

  return trimmed;
}

function normalizeGcashMobile(value: unknown): string {
  const cleaned = sanitizeText(value, 24);
  if (!cleaned) return DEFAULT_GCASH_SETTINGS.mobileNumber;
  const digits = cleaned.replace(/\D/g, '');
  if (/^09\d{9}$/.test(digits)) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (/^639\d{9}$/.test(digits)) {
    const local = `0${digits.slice(2)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  if (/^9\d{9}$/.test(digits)) {
    const local = `0${digits}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return DEFAULT_GCASH_SETTINGS.mobileNumber;
}

function normalizeGcashSettings(raw: unknown): GCashPaymentSettings {
  if (!raw || typeof raw !== 'object') {
    return {...DEFAULT_GCASH_SETTINGS};
  }
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_GCASH_SETTINGS.enabled;
  const accountName =
    sanitizeText(obj.accountName, 60) || DEFAULT_GCASH_SETTINGS.accountName;
  const mobileNumber = normalizeGcashMobile(obj.mobileNumber);
  const qrDataUrl = normalizeSafeQrDataUrl(obj.qrDataUrl);
  return {enabled, accountName, mobileNumber, qrDataUrl};
}

async function readSettingsFromDisk(): Promise<ReservationSettings & {gcash: GCashPaymentSettings}> {
  await ensureDataDir();
  if (!SETTINGS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid settings storage path');
  }
  try {
    const raw = await fs.readFile(SETTINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    return {
      maxTablesPerSlot: normalizeSlotLimit(parsed?.maxTablesPerSlot),
      gcash: normalizeGcashSettings(parsed?.gcash),
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      const defaults: ReservationSettings & {gcash: GCashPaymentSettings} = {
        maxTablesPerSlot: DEFAULT_MAX_TABLES_PER_SLOT,
        gcash: {...DEFAULT_GCASH_SETTINGS},
      };
      await fs.writeFile(SETTINGS_FILE, JSON.stringify(defaults, null, 2) + '\n', 'utf8');
      return defaults;
    }
    console.error('Failed to read settings file:', err);
    return {
      maxTablesPerSlot: DEFAULT_MAX_TABLES_PER_SLOT,
      gcash: {...DEFAULT_GCASH_SETTINGS},
    };
  }
}

async function writeSettingsToDisk(settings: ReservationSettings): Promise<void> {
  await ensureDataDir();
  if (!SETTINGS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid settings storage path');
  }
  const tempFile = path.resolve(
    DATA_DIR,
    `settings.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(settings, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, SETTINGS_FILE);
}

export type FulfillmentType = 'pickup' | 'dine-in';
export type PickupOrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled';

export interface StoredOrderItem {
  dishId: string;
  dishName: string;
  category: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export type PaymentChannel = 'counter' | 'gcash';
export type PaymentVerificationStatus =
  | 'pay_at_counter'
  | 'pending_verification'
  | 'verified'
  | 'unverified';

export interface StoredOrder {
  id: string;
  orderCode: string;
  manageTokenHash: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  pickupDate: string;
  pickupTime: string;
  items: StoredOrderItem[];
  subtotal: number;
  vatRate?: number;
  vatAmount?: number;
  totalAmount: number;
  notes: string;
  paymentMethod: string;
  paymentChannel?: PaymentChannel;
  paymentStatus?: PaymentVerificationStatus;
  gcashReference?: string;
  gcashSenderName?: string;
  gcashReceiptDataUrl?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  status: PickupOrderStatus;
  createdAt: string;
  updatedAt: string;
}

const ORDER_VAT_RATE = 0.12;

function calculateOrderVat(subtotal: number): {
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
} {
  const cleanSubtotal = Math.round(subtotal * 100) / 100;
  const vatAmount = Math.round(cleanSubtotal * ORDER_VAT_RATE * 100) / 100;
  const totalAmount = Math.round((cleanSubtotal + vatAmount) * 100) / 100;
  return {vatRate: ORDER_VAT_RATE, vatAmount, totalAmount};
}

function formatServerPeso(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  if (Number.isInteger(rounded)) {
    return `₱${rounded.toLocaleString('en-PH')}`;
  }
  return `₱${rounded.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface CatalogDish {
  id: string;
  name: string;
  category: string;
  options: Array<{label: string; price: number; priceText?: string}>;
}

let DISH_BY_ID = new Map<string, CatalogDish>();

async function loadDishCatalog(preferredDistDir: string = DIST_DIR): Promise<Map<string, CatalogDish>> {
  const catalogCandidates = [
    path.join(preferredDistDir, 'menu-catalog.json'),
    path.join(DIST_DIR, 'menu-catalog.json'),
  ];
  if (IS_PROD) {
    for (const catalogPath of catalogCandidates) {
      if (fsSync.existsSync(catalogPath)) {
        const raw = await fs.readFile(catalogPath, 'utf8');
        const parsed = JSON.parse(raw) as CatalogDish[];
        return new Map(parsed.map((dish) => [dish.id, dish]));
      }
    }
  }
  const srcMenuPath = path.resolve(__dirname, 'src/data/menu.ts');
  if (fsSync.existsSync(srcMenuPath)) {
    const mod = (await import('./src/data/menu.ts')) as {ALL_DISHES: CatalogDish[]};
    return new Map(mod.ALL_DISHES.map((dish) => [dish.id, dish]));
  }
  for (const catalogPath of catalogCandidates) {
    if (fsSync.existsSync(catalogPath)) {
      const raw = await fs.readFile(catalogPath, 'utf8');
      const parsed = JSON.parse(raw) as CatalogDish[];
      return new Map(parsed.map((dish) => [dish.id, dish]));
    }
  }
  throw new Error('Menu catalog not found in src/data/menu.ts or dist/menu-catalog.json');
}

const ASAP_PICKUP_LABEL = 'ASAP (25–35 mins)';
const VALID_ORDER_STATUSES = new Set<PickupOrderStatus>([
  'pending',
  'preparing',
  'ready',
  'completed',
  'cancelled',
]);

let orderWriteQueue: Promise<void> = Promise.resolve();

function withOrderLock<T>(task: () => Promise<T>): Promise<T> {
  const next = orderWriteQueue.then(task, task);
  orderWriteQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function isStoredOrderItem(value: unknown): value is StoredOrderItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.dishId === 'string' &&
    typeof item.dishName === 'string' &&
    typeof item.category === 'string' &&
    typeof item.optionLabel === 'string' &&
    typeof item.unitPrice === 'number' &&
    typeof item.quantity === 'number' &&
    typeof item.lineTotal === 'number'
  );
}

function isStoredOrder(value: unknown): value is StoredOrder {
  if (!value || typeof value !== 'object') return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.orderCode === 'string' &&
    typeof o.manageTokenHash === 'string' &&
    typeof o.customerName === 'string' &&
    typeof o.customerPhone === 'string' &&
    (o.fulfillmentType === 'pickup' || o.fulfillmentType === 'dine-in') &&
    typeof o.pickupDate === 'string' &&
    typeof o.pickupTime === 'string' &&
    Array.isArray(o.items) &&
    o.items.every(isStoredOrderItem) &&
    typeof o.subtotal === 'number' &&
    (o.vatRate === undefined || typeof o.vatRate === 'number') &&
    (o.vatAmount === undefined || typeof o.vatAmount === 'number') &&
    typeof o.totalAmount === 'number' &&
    typeof o.notes === 'string' &&
    typeof o.paymentMethod === 'string' &&
    (o.paymentChannel === undefined ||
      o.paymentChannel === 'counter' ||
      o.paymentChannel === 'gcash') &&
    (o.paymentStatus === undefined ||
      o.paymentStatus === 'pay_at_counter' ||
      o.paymentStatus === 'pending_verification' ||
      o.paymentStatus === 'verified' ||
      o.paymentStatus === 'unverified') &&
    (o.gcashReference === undefined || typeof o.gcashReference === 'string') &&
    (o.gcashSenderName === undefined || typeof o.gcashSenderName === 'string') &&
    (o.gcashReceiptDataUrl === undefined || typeof o.gcashReceiptDataUrl === 'string') &&
    (o.paymentVerifiedAt === undefined || typeof o.paymentVerifiedAt === 'string') &&
    (o.paymentVerifiedBy === undefined || typeof o.paymentVerifiedBy === 'string') &&
    VALID_ORDER_STATUSES.has(o.status as PickupOrderStatus) &&
    typeof o.createdAt === 'string' &&
    typeof o.updatedAt === 'string'
  );
}

function serializeOrderForClient(o: StoredOrder) {
  const inferredChannel: PaymentChannel =
    o.paymentChannel ?? (o.paymentMethod.toLowerCase().includes('gcash') && (o.gcashReference || o.gcashReceiptDataUrl) ? 'gcash' : 'counter');
  const inferredStatus: PaymentVerificationStatus =
    o.paymentStatus ?? (inferredChannel === 'gcash' ? 'pending_verification' : 'pay_at_counter');
  const safeReceipt = normalizeSafeQrDataUrl(o.gcashReceiptDataUrl);
  return {
    orderCode: o.orderCode,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    fulfillmentType: o.fulfillmentType,
    pickupDate: o.pickupDate,
    pickupTime: o.pickupTime,
    items: o.items,
    subtotal: o.subtotal,
    vatRate: o.vatRate ?? ORDER_VAT_RATE,
    vatAmount: o.vatAmount ?? Math.max(0, Math.round((o.totalAmount - o.subtotal) * 100) / 100),
    totalAmount: o.totalAmount,
    notes: o.notes,
    paymentMethod: o.paymentMethod,
    paymentChannel: inferredChannel,
    paymentStatus: inferredStatus,
    ...(o.gcashReference ? {gcashReference: o.gcashReference} : {}),
    ...(o.gcashSenderName ? {gcashSenderName: o.gcashSenderName} : {}),
    ...(safeReceipt ? {gcashReceiptDataUrl: safeReceipt} : {}),
    ...(o.paymentVerifiedAt ? {paymentVerifiedAt: o.paymentVerifiedAt} : {}),
    ...(o.paymentVerifiedBy ? {paymentVerifiedBy: o.paymentVerifiedBy} : {}),
    status: o.status,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

async function readOrdersFromDisk(): Promise<StoredOrder[]> {
  await ensureDataDir();
  if (!ORDERS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid orders storage path');
  }
  try {
    const raw = await fs.readFile(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredOrder);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      await fs.writeFile(ORDERS_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read orders file:', err);
    return [];
  }
}

async function writeOrdersToDisk(orders: StoredOrder[]): Promise<void> {
  await ensureDataDir();
  if (!ORDERS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid orders storage path');
  }
  const tempFile = path.resolve(
    DATA_DIR,
    `orders.${process.pid}.${crypto.randomUUID()}.tmp.json`,
  );
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(orders, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, ORDERS_FILE);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function normalizePhoneForMatch(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

function phonesMatchTimingSafe(phoneA: string, phoneB: string): boolean {
  const normA = normalizePhoneForMatch(phoneA);
  const normB = normalizePhoneForMatch(phoneB);
  if (normA.length < 7 || normB.length < 7) return false;
  const hashA = crypto.createHash('sha256').update(normA).digest();
  const hashB = crypto.createHash('sha256').update(normB).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"']+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function isValidEmailAddress(email: string): boolean {
  return email.length <= 120 && EMAIL_PATTERN.test(email);
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendReservationConfirmationEmail(reservation: StoredReservation): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL ?? '').trim();
  if (!apiKey || !fromEmail || !reservation.email) {
    return false;
  }

  const safeName = escapeHtmlText(reservation.name);
  const safeCode = escapeHtmlText(reservation.referenceCode);
  const safeDate = escapeHtmlText(reservation.date);
  const safeTime = escapeHtmlText(reservation.time);
  const safeSeating = escapeHtmlText(
    reservation.seating === 'Any' ? 'Best available' : reservation.seating,
  );
  const safeNotes = reservation.notes ? escapeHtmlText(reservation.notes) : '';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [reservation.email],
        subject: `Backyard Grill Reservation Confirmed (${reservation.referenceCode})`,
        html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#1c1917;">
          <h2 style="color:#7c530e;">Table Confirmed &mdash; ${safeCode}</h2>
          <p>Hi ${safeName}, thank you for reserving a table at <strong>Backyard Grill</strong> (Astoria Heights Subd., Brgy. Abang, Lucban, Quezon).</p>
          <ul>
            <li><strong>Reference Code:</strong> ${safeCode}</li>
            <li><strong>Date:</strong> ${safeDate}</li>
            <li><strong>Time:</strong> ${safeTime} (PH Time)</li>
            <li><strong>Party Size:</strong> ${reservation.partySize} ${reservation.partySize === 1 ? 'guest' : 'guests'}</li>
            <li><strong>Seating:</strong> ${safeSeating}</li>
            ${safeNotes ? `<li><strong>Notes:</strong> ${safeNotes}</li>` : ''}
          </ul>
          <p style="font-size:13px;color:#57534e;">Tables are held for 15 minutes. Keep your reference code and mobile number handy if you need to check or cancel your booking online from any device, or call 0920 797 5069.</p>
        </div>`,
      }),
      signal: AbortSignal.timeout(6000),
    });
    return response.ok;
  } catch (err) {
    console.error('Reservation confirmation email failed:', err);
    return false;
  }
}

function serializePublicReservation(r: StoredReservation) {
  return {
    referenceCode: r.referenceCode,
    date: r.date,
    time: r.time,
    partySize: r.partySize,
    name: r.name,
    phone: r.phone,
    ...(r.email ? {email: r.email} : {}),
    seating: r.seating,
    notes: r.notes,
    status: r.status,
    createdAt: r.createdAt,
  };
}

const CATERING_SERVER_CATALOG: Record<
  'classic' | 'select' | 'prime' | 'breakfast',
  {
    name: string;
    tiers: Record<number, number>;
  }
> = {
  classic: {
    name: 'Backyard Classic (Package A)',
    tiers: {25: 24875, 35: 33250, 55: 47750, 75: 71250, 100: 95000},
  },
  select: {
    name: 'Backyard Select (Package B)',
    tiers: {25: 34875, 35: 47250, 55: 67500, 75: 101250, 100: 135000},
  },
  prime: {
    name: 'Backyard Prime (Package C)',
    tiers: {25: 46000, 35: 61250, 55: 87500, 75: 131250, 100: 175000},
  },
  breakfast: {
    name: 'Breakfast Package',
    tiers: {35: 31500, 55: 45000, 75: 67500, 100: 90000},
  },
};

function serializePublicCateringReservation(r: StoredCateringReservation) {
  return {
    referenceCode: r.referenceCode,
    packageId: r.packageId,
    packageName: r.packageName,
    ...(r.breakfastSpread ? {breakfastSpread: r.breakfastSpread} : {}),
    pax: r.pax,
    totalPrice: r.totalPrice,
    eventDate: r.eventDate,
    serviceWindow: r.serviceWindow,
    eventType: r.eventType,
    venueArrangement: r.venueArrangement,
    venueAddress: r.venueAddress,
    menuSelections: r.menuSelections ?? {},
    name: r.name,
    phone: r.phone,
    ...(r.email ? {email: r.email} : {}),
    notes: r.notes,
    status: r.status,
    createdAt: r.createdAt,
  };
}

async function sendCateringConfirmationEmail(
  booking: StoredCateringReservation,
): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL ?? '').trim();
  if (!apiKey || !fromEmail || !booking.email) {
    return false;
  }

  const safeName = escapeHtmlText(booking.name);
  const safeCode = escapeHtmlText(booking.referenceCode);
  const safePkg = escapeHtmlText(booking.packageName);
  const safeDate = escapeHtmlText(booking.eventDate);
  const safeWindow = escapeHtmlText(booking.serviceWindow);
  const safeEvent = escapeHtmlText(booking.eventType);
  const safeVenue = escapeHtmlText(booking.venueAddress || booking.venueArrangement);
  const safeNotes = booking.notes ? escapeHtmlText(booking.notes) : '';

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [booking.email],
        subject: `Backyard Grill Catering Request Received (${booking.referenceCode})`,
        html: `<div style="font-family:sans-serif;max-width:540px;margin:0 auto;color:#1c1917;">
          <h2 style="color:#7c530e;">Catering Request Received &mdash; ${safeCode}</h2>
          <p>Hi ${safeName}, thank you for reserving catering with <strong>Backyard Grill</strong> (Astoria Heights Subd., Brgy. Abang, Lucban, Quezon).</p>
          <ul>
            <li><strong>Reference Code:</strong> ${safeCode}</li>
            <li><strong>Package:</strong> ${safePkg} (${booking.pax} PAX &mdash; &#8369;${booking.totalPrice.toLocaleString('en-PH')}.00)</li>
            <li><strong>Event Date:</strong> ${safeDate}</li>
            <li><strong>Service Time:</strong> ${safeWindow}</li>
            <li><strong>Occasion:</strong> ${safeEvent}</li>
            <li><strong>Venue:</strong> ${safeVenue}</li>
            ${safeNotes ? `<li><strong>Notes:</strong> ${safeNotes}</li>` : ''}
          </ul>
          <p style="font-size:13px;color:#57534e;">Our catering coordinator will reach out at ${escapeHtmlText(booking.phone)} to finalize mobilization and menu details, or call 0920 797 5069.</p>
        </div>`,
      }),
      signal: AbortSignal.timeout(6000),
    });
    return response.ok;
  } catch (err) {
    console.error('Catering confirmation email failed:', err);
    return false;
  }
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

function getManilaIsoFromTimestamp(isoTimestamp: string): string {
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) {
    return getTodayManilaIso();
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(parsed));
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

function getNowManilaMinutes(): number {
  const manilaParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const pickPart = (t: string) => manilaParts.find((p) => p.type === t)?.value ?? '0';
  return (parseInt(pickPart('hour'), 10) % 24) * 60 + parseInt(pickPart('minute'), 10);
}

function getCateringPeriodLabelForMinutes(
  minutes: number,
): 'Morning' | 'Lunch' | 'Afternoon' | 'Dinner' {
  if (minutes < 11 * 60) return 'Morning';
  if (minutes < 14 * 60) return 'Lunch';
  if (minutes < 17 * 60) return 'Afternoon';
  return 'Dinner';
}

function resolveEffectiveOptionPrices(
  options: ReadonlyArray<{price: number}>,
  priceOverride: number | null | undefined,
): number[] {
  if (typeof priceOverride !== 'number' || !Number.isFinite(priceOverride) || priceOverride <= 0) {
    return options.map((opt) => opt.price);
  }
  const roundedOverride = Math.round(priceOverride);
  if (options.length <= 1) {
    return options.map(() => roundedOverride);
  }
  const baseMin = Math.min(...options.map((opt) => opt.price));
  if (baseMin <= 0) {
    return options.map(() => roundedOverride);
  }
  const ratio = roundedOverride / baseMin;
  return options.map((opt) => Math.max(1, Math.round(opt.price * ratio)));
}

function getClosingMinutesForIsoDate(isoDate: string): number {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const dt = new Date(`${isoDate}T12:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      const day = dt.getUTCDay();
      // Fri (5), Sat (6), Sun (0) close at 12:00 MN (1440); Mon–Thu (1–4) close at 10:00 PM (1320)
      return day === 0 || day === 5 || day === 6 ? 1440 : 1320;
    }
  }
  return 1320;
}

const VALID_TIME_SLOTS = new Set([
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
  '9:30 PM',
  '10:30 PM',
  '11:30 PM',
]);

const VALID_SEATING = new Set<SeatingPreference>(['Any', 'Indoor', 'Backyard Patio']);

export type StaffAccountStatus = 'approved' | 'pending';
export type StaffRole = 'admin' | 'manager' | 'staff';

interface StaffAccountRecord {
  id: string;
  name: string;
  username: string;
  role: StaffRole;
  status: StaffAccountStatus;
  salt: string;
  hash: string;
  createdAt: string;
  sessionVersion?: number;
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
  role: StaffRole;
  sessionVersion?: number;
  expiresAt?: number;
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

export type ActivityCategory =
  | 'reservation'
  | 'review'
  | 'team'
  | 'order'
  | 'inventory'
  | 'product'
  | 'sale'
  | 'attendance'
  | 'announcement'
  | 'settings';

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

const VALID_ACTIVITY_CATEGORIES = new Set<ActivityCategory>([
  'reservation',
  'review',
  'team',
  'order',
  'inventory',
  'product',
  'sale',
  'attendance',
  'announcement',
  'settings',
]);

function isStoredActivityEntry(value: unknown): value is StoredActivityEntry {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    VALID_ACTIVITY_CATEGORIES.has(r.category as ActivityCategory) &&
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
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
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
    (r.role === 'admin' || r.role === 'manager' || r.role === 'owner' || r.role === 'staff') &&
    (r.status === undefined || r.status === 'approved' || r.status === 'pending') &&
    typeof r.salt === 'string' &&
    typeof r.hash === 'string' &&
    typeof r.createdAt === 'string' &&
    (r.sessionVersion === undefined ||
      (typeof r.sessionVersion === 'number' && Number.isInteger(r.sessionVersion) && r.sessionVersion >= 0)) &&
    (r.pendingPasswordSalt === undefined || typeof r.pendingPasswordSalt === 'string') &&
    (r.pendingPasswordHash === undefined || typeof r.pendingPasswordHash === 'string') &&
    (r.resetRequestedAt === undefined || typeof r.resetRequestedAt === 'string')
  );
}

function normalizeStaffAccountRecord(record: StaffAccountRecord): StaffAccountRecord {
  const rawRole = record.role as string;
  const normalizedRole: StaffRole =
    rawRole === 'admin' || rawRole === 'owner'
      ? 'admin'
      : rawRole === 'manager'
        ? 'manager'
        : 'staff';
  const normalized: StaffAccountRecord = {
    id: record.id,
    name: record.name,
    username: record.username,
    role: normalizedRole,
    status: record.status === 'pending' ? 'pending' : 'approved',
    salt: record.salt,
    hash: record.hash,
    createdAt: record.createdAt,
    ...(typeof record.sessionVersion === 'number' ? {sessionVersion: record.sessionVersion} : {}),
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

function issueAdminSessionTokenWithMeta(
  staff: StaffSessionInfo,
  ttlMs: number = ADMIN_SESSION_TTL_MS,
): {token: string; expiresAt: number} {
  const expiresAt = Date.now() + ttlMs;
  const payload = Buffer.from(
    JSON.stringify({
      sub: staff.id,
      name: staff.name,
      username: staff.username,
      role: staff.role,
      sv: staff.sessionVersion ?? 0,
      exp: expiresAt,
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return {token: `${payload}.${sig}`, expiresAt};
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
      sv?: number;
      exp?: number;
    };
    if (
      (decoded.role === 'admin' ||
        decoded.role === 'manager' ||
        decoded.role === 'owner' ||
        decoded.role === 'staff') &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    ) {
      const role: StaffRole =
        decoded.role === 'admin' || decoded.role === 'owner'
          ? 'admin'
          : decoded.role === 'manager'
            ? 'manager'
            : 'staff';
      return {
        id: typeof decoded.sub === 'string' ? decoded.sub : 'staff',
        name: typeof decoded.name === 'string' ? decoded.name : 'Staff',
        username: typeof decoded.username === 'string' ? decoded.username : 'staff',
        role,
        sessionVersion: typeof decoded.sv === 'number' && Number.isInteger(decoded.sv) ? decoded.sv : 0,
        expiresAt: decoded.exp,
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
  if ((account.sessionVersion ?? 0) !== (session.sessionVersion ?? 0)) {
    return null;
  }
  return {
    id: account.id,
    name: account.name,
    username: account.username,
    role: account.role,
    sessionVersion: account.sessionVersion ?? 0,
    expiresAt: session.expiresAt,
  };
}

type AuthenticatedStaffRequest = express.Request & {staffSession?: StaffSessionInfo};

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
    (req as AuthenticatedStaffRequest).staffSession = session;
    next();
  } catch (err) {
    console.error('requireAdminAuth error:', err);
    res.status(500).json({ok: false, error: 'Unable to verify staff session.'});
  }
}

function requireRoles(...allowedRoles: StaffRole[]) {
  const allowed = new Set<StaffRole>(allowedRoles);
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const session = (req as AuthenticatedStaffRequest).staffSession;
    if (!session) {
      res.status(401).json({ok: false, error: 'Unauthorized. Please sign in first.'});
      return;
    }
    if (!allowed.has(session.role)) {
      res.status(403).json({
        ok: false,
        error: `Forbidden. Requires ${allowedRoles.join(' or ')} permissions.`,
      });
      return;
    }
    next();
  };
}

// ---------- Inventory Store ----------
export interface InventoryItemRecord {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  stockQty: number;
  reorderLevel: number;
  unitCost: number;
  supplier: string;
  updatedAt: string;
  updatedBy: string;
}

const DEFAULT_INVENTORY_SEED: Omit<InventoryItemRecord, 'id' | 'updatedAt'>[] = [
  {sku: 'MT-001', name: 'Pork Belly (Liempo Cut)', category: 'Proteins', unit: 'kg', stockQty: 26, reorderLevel: 10, unitCost: 345, supplier: 'Lucban Meat Supply', updatedBy: 'System'},
  {sku: 'MT-002', name: 'Whole Dressed Chicken', category: 'Proteins', unit: 'pcs', stockQty: 18, reorderLevel: 12, unitCost: 230, supplier: 'Quezon Poultry Hub', updatedBy: 'System'},
  {sku: 'MT-003', name: 'Beef Burger Patties (150g)', category: 'Proteins', unit: 'pcs', stockQty: 9, reorderLevel: 15, unitCost: 78, supplier: 'Prime Grill Cuts', updatedBy: 'System'},
  {sku: 'MT-004', name: 'Crispy Pata Knuckles', category: 'Proteins', unit: 'pcs', stockQty: 14, reorderLevel: 8, unitCost: 310, supplier: 'Lucban Meat Supply', updatedBy: 'System'},
  {sku: 'PN-001', name: 'Jasmine Rice (25kg Sack)', category: 'Pantry', unit: 'sacks', stockQty: 6, reorderLevel: 3, unitCost: 1380, supplier: 'Abang Grains Co.', updatedBy: 'System'},
  {sku: 'PN-002', name: 'Cooking Oil (17L Tin)', category: 'Pantry', unit: 'tins', stockQty: 4, reorderLevel: 3, unitCost: 1650, supplier: 'Abang Grains Co.', updatedBy: 'System'},
  {sku: 'PN-003', name: 'Shoestring Fries (2kg)', category: 'Sides & Pantry', unit: 'bags', stockQty: 5, reorderLevel: 6, unitCost: 245, supplier: 'Metro Cold Chain', updatedBy: 'System'},
  {sku: 'BV-001', name: 'Arabica Espresso Beans', category: 'Coffee & Bar', unit: 'kg', stockQty: 7, reorderLevel: 4, unitCost: 920, supplier: 'Mount Banahaw Roasters', updatedBy: 'System'},
  {sku: 'BV-002', name: 'Full Cream Milk (1L)', category: 'Coffee & Bar', unit: 'liters', stockQty: 16, reorderLevel: 10, unitCost: 98, supplier: 'Metro Cold Chain', updatedBy: 'System'},
  {sku: 'BV-003', name: 'Lotus Biscoff Spread (400g)', category: 'Coffee & Bar', unit: 'jars', stockQty: 3, reorderLevel: 5, unitCost: 285, supplier: 'Metro Cold Chain', updatedBy: 'System'},
  {sku: 'PR-001', name: 'Fresh Calamansi & Lemon', category: 'Produce', unit: 'kg', stockQty: 8, reorderLevel: 4, unitCost: 95, supplier: 'Lucban Public Market', updatedBy: 'System'},
  {sku: 'GR-001', name: 'Hardwood Charcoal Briquettes', category: 'Grill Fuel', unit: 'sacks', stockQty: 11, reorderLevel: 5, unitCost: 320, supplier: 'Tayabas Timber Craft', updatedBy: 'System'},
];

let inventoryWriteQueue: Promise<void> = Promise.resolve();
function withInventoryLock<T>(task: () => Promise<T>): Promise<T> {
  const next = inventoryWriteQueue.then(task, task);
  inventoryWriteQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isInventoryItemRecord(v: unknown): v is InventoryItemRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.sku === 'string' &&
    typeof r.name === 'string' &&
    typeof r.category === 'string' &&
    typeof r.unit === 'string' &&
    typeof r.stockQty === 'number' &&
    typeof r.reorderLevel === 'number' &&
    typeof r.unitCost === 'number' &&
    typeof r.supplier === 'string' &&
    typeof r.updatedAt === 'string' &&
    typeof r.updatedBy === 'string'
  );
}

async function readInventoryFromDisk(): Promise<InventoryItemRecord[]> {
  await ensureDataDir();
  if (!INVENTORY_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid inventory storage path');
  }
  try {
    const raw = await fs.readFile(INVENTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isInventoryItemRecord);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      const now = new Date().toISOString();
      const seeded: InventoryItemRecord[] = DEFAULT_INVENTORY_SEED.map((item, idx) => ({
        ...item,
        id: `inv-seed-${idx + 1}`,
        updatedAt: now,
      }));
      await writeInventoryToDisk(seeded);
      return seeded;
    }
    console.error('Failed to read inventory file:', err);
    return [];
  }
}

async function writeInventoryToDisk(items: InventoryItemRecord[]): Promise<void> {
  await ensureDataDir();
  if (!INVENTORY_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid inventory storage path');
  }
  const tempFile = path.resolve(DATA_DIR, `inventory.${process.pid}.${crypto.randomUUID()}.tmp.json`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(items, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, INVENTORY_FILE);
}

// ---------- Product Overrides Store ----------
export type ProductAvailabilityStatus = 'available' | 'low_stock' | 'unavailable';

export interface ProductOverrideRecord {
  status: ProductAvailabilityStatus;
  featured: boolean;
  priceOverride: number | null;
  staffNote: string;
  updatedAt: string;
  updatedBy: string;
}

let productsWriteQueue: Promise<void> = Promise.resolve();
function withProductsLock<T>(task: () => Promise<T>): Promise<T> {
  const next = productsWriteQueue.then(task, task);
  productsWriteQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isProductOverrideRecord(v: unknown): v is ProductOverrideRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    (r.status === 'available' || r.status === 'low_stock' || r.status === 'unavailable') &&
    typeof r.featured === 'boolean' &&
    (r.priceOverride === null || typeof r.priceOverride === 'number') &&
    typeof r.staffNote === 'string' &&
    typeof r.updatedAt === 'string' &&
    typeof r.updatedBy === 'string'
  );
}

async function readProductOverridesFromDisk(): Promise<Record<string, ProductOverrideRecord>> {
  await ensureDataDir();
  if (!PRODUCTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid products storage path');
  }
  try {
    const raw = await fs.readFile(PRODUCTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, ProductOverrideRecord> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (isProductOverrideRecord(v)) out[k] = v;
    }
    return out;
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      await fs.writeFile(PRODUCTS_FILE, '{}\n', 'utf8');
      return {};
    }
    console.error('Failed to read products file:', err);
    return {};
  }
}

async function writeProductOverridesToDisk(map: Record<string, ProductOverrideRecord>): Promise<void> {
  await ensureDataDir();
  if (!PRODUCTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid products storage path');
  }
  const tempFile = path.resolve(DATA_DIR, `products.${process.pid}.${crypto.randomUUID()}.tmp.json`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(map, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, PRODUCTS_FILE);
}

// ---------- Manual / POS Sales Store ----------
export type SaleChannel = 'dine-in' | 'walk-in' | 'delivery';
export type SalePaymentMethod = 'Cash' | 'GCash' | 'Card' | 'Bank Transfer';

export interface ManualSaleRecord {
  id: string;
  receiptNo: string;
  channel: SaleChannel;
  customerLabel: string;
  itemsSummary: string;
  amount: number;
  paymentMethod: SalePaymentMethod;
  status: 'paid' | 'voided';
  saleDate: string;
  recordedBy: string;
  createdAt: string;
}

let salesWriteQueue: Promise<void> = Promise.resolve();
function withSalesLock<T>(task: () => Promise<T>): Promise<T> {
  const next = salesWriteQueue.then(task, task);
  salesWriteQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isManualSaleRecord(v: unknown): v is ManualSaleRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.receiptNo === 'string' &&
    (r.channel === 'dine-in' || r.channel === 'walk-in' || r.channel === 'delivery') &&
    typeof r.customerLabel === 'string' &&
    typeof r.itemsSummary === 'string' &&
    typeof r.amount === 'number' &&
    typeof r.paymentMethod === 'string' &&
    (r.status === 'paid' || r.status === 'voided') &&
    typeof r.saleDate === 'string' &&
    typeof r.recordedBy === 'string' &&
    typeof r.createdAt === 'string'
  );
}

async function readSalesFromDisk(): Promise<ManualSaleRecord[]> {
  await ensureDataDir();
  if (!SALES_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid sales storage path');
  }
  try {
    const raw = await fs.readFile(SALES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isManualSaleRecord);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      await fs.writeFile(SALES_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read sales file:', err);
    return [];
  }
}

async function writeSalesToDisk(sales: ManualSaleRecord[]): Promise<void> {
  await ensureDataDir();
  if (!SALES_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid sales storage path');
  }
  const tempFile = path.resolve(DATA_DIR, `sales.${process.pid}.${crypto.randomUUID()}.tmp.json`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(sales, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, SALES_FILE);
}

function computeDailySalesReport(
  orders: StoredOrder[],
  manualSales: ManualSaleRecord[],
  startDate?: string,
  endDate?: string,
) {
  const dailyMap = new Map<
    string,
    {
      date: string;
      onlineOrdersCount: number;
      onlineRevenue: number;
      posSalesCount: number;
      posRevenue: number;
      totalTransactions: number;
      totalRevenue: number;
    }
  >();

  const paymentTotals = new Map<string, number>();
  const categoryRevenue = new Map<string, {category: string; units: number; revenue: number}>();
  const itemSales = new Map<string, {dishId: string; dishName: string; category: string; units: number; revenue: number}>();

  const ensureDay = (date: string) => {
    let row = dailyMap.get(date);
    if (!row) {
      row = {
        date,
        onlineOrdersCount: 0,
        onlineRevenue: 0,
        posSalesCount: 0,
        posRevenue: 0,
        totalTransactions: 0,
        totalRevenue: 0,
      };
      dailyMap.set(date, row);
    }
    return row;
  };

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const d = order.pickupDate || getManilaIsoFromTimestamp(order.createdAt);
    if (startDate && d < startDate) continue;
    if (endDate && d > endDate) continue;

    const day = ensureDay(d);
    day.onlineOrdersCount += 1;
    day.onlineRevenue += order.totalAmount;
    day.totalTransactions += 1;
    day.totalRevenue += order.totalAmount;

    const pm = order.paymentMethod || 'Pay at counter';
    paymentTotals.set(pm, (paymentTotals.get(pm) ?? 0) + order.totalAmount);

    for (const item of order.items) {
      const cat = categoryRevenue.get(item.category) ?? {category: item.category, units: 0, revenue: 0};
      cat.units += item.quantity;
      cat.revenue += item.lineTotal;
      categoryRevenue.set(item.category, cat);

      const top = itemSales.get(item.dishId) ?? {
        dishId: item.dishId,
        dishName: item.dishName,
        category: item.category,
        units: 0,
        revenue: 0,
      };
      top.units += item.quantity;
      top.revenue += item.lineTotal;
      itemSales.set(item.dishId, top);
    }
  }

  for (const sale of manualSales) {
    if (sale.status === 'voided') continue;
    const d = sale.saleDate;
    if (startDate && d < startDate) continue;
    if (endDate && d > endDate) continue;

    const day = ensureDay(d);
    day.posSalesCount += 1;
    day.posRevenue += sale.amount;
    day.totalTransactions += 1;
    day.totalRevenue += sale.amount;

    paymentTotals.set(sale.paymentMethod, (paymentTotals.get(sale.paymentMethod) ?? 0) + sale.amount);
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const dailyRows = Array.from(dailyMap.values())
    .map((r) => ({
      ...r,
      onlineRevenue: round2(r.onlineRevenue),
      posRevenue: round2(r.posRevenue),
      totalRevenue: round2(r.totalRevenue),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const totalRevenue = round2(dailyRows.reduce((s, r) => s + r.totalRevenue, 0));
  const totalTransactions = dailyRows.reduce((s, r) => s + r.totalTransactions, 0);
  const onlineRevenue = round2(dailyRows.reduce((s, r) => s + r.onlineRevenue, 0));
  const posRevenue = round2(dailyRows.reduce((s, r) => s + r.posRevenue, 0));

  return {
    summary: {
      totalRevenue,
      totalTransactions,
      onlineRevenue,
      posRevenue,
      averageTicket: totalTransactions > 0 ? round2(totalRevenue / totalTransactions) : 0,
    },
    daily: dailyRows,
    byPaymentMethod: Array.from(paymentTotals.entries())
      .map(([method, revenue]) => ({method, revenue: round2(revenue)}))
      .sort((a, b) => b.revenue - a.revenue),
    byCategory: Array.from(categoryRevenue.values())
      .map((c) => ({...c, revenue: round2(c.revenue)}))
      .sort((a, b) => b.revenue - a.revenue),
    topItems: Array.from(itemSales.values())
      .map((i) => ({...i, revenue: round2(i.revenue)}))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 12),
  };
}

// ---------- Attendance Store ----------
export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffUsername: string;
  staffRole: StaffRole;
  date: string;
  clockInAt: string;
  clockOutAt: string | null;
  shiftNote: string;
  status: 'clocked-in' | 'completed' | 'excused';
}

let attendanceWriteQueue: Promise<void> = Promise.resolve();
function withAttendanceLock<T>(task: () => Promise<T>): Promise<T> {
  const next = attendanceWriteQueue.then(task, task);
  attendanceWriteQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isAttendanceRecord(v: unknown): v is AttendanceRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.staffId === 'string' &&
    typeof r.staffName === 'string' &&
    typeof r.staffUsername === 'string' &&
    (r.staffRole === 'admin' || r.staffRole === 'manager' || r.staffRole === 'staff') &&
    typeof r.date === 'string' &&
    typeof r.clockInAt === 'string' &&
    (r.clockOutAt === null || typeof r.clockOutAt === 'string') &&
    typeof r.shiftNote === 'string' &&
    (r.status === 'clocked-in' || r.status === 'completed' || r.status === 'excused')
  );
}

async function readAttendanceFromDisk(): Promise<AttendanceRecord[]> {
  await ensureDataDir();
  if (!ATTENDANCE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid attendance storage path');
  }
  try {
    const raw = await fs.readFile(ATTENDANCE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isAttendanceRecord);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      await fs.writeFile(ATTENDANCE_FILE, '[]\n', 'utf8');
      return [];
    }
    console.error('Failed to read attendance file:', err);
    return [];
  }
}

async function writeAttendanceToDisk(records: AttendanceRecord[]): Promise<void> {
  await ensureDataDir();
  if (!ATTENDANCE_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid attendance storage path');
  }
  const tempFile = path.resolve(DATA_DIR, `attendance.${process.pid}.${crypto.randomUUID()}.tmp.json`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(records, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, ATTENDANCE_FILE);
}

// ---------- Internal Announcements Store ----------
export type AnnouncementPriority = 'normal' | 'important' | 'urgent';

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  pinned: boolean;
  authorName: string;
  authorRole: StaffRole;
  createdAt: string;
}

let announcementsWriteQueue: Promise<void> = Promise.resolve();
function withAnnouncementsLock<T>(task: () => Promise<T>): Promise<T> {
  const next = announcementsWriteQueue.then(task, task);
  announcementsWriteQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isAnnouncementRecord(v: unknown): v is AnnouncementRecord {
  if (!v || typeof v !== 'object') return false;
  const r = v as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.title === 'string' &&
    typeof r.body === 'string' &&
    (r.priority === 'normal' || r.priority === 'important' || r.priority === 'urgent') &&
    typeof r.pinned === 'boolean' &&
    typeof r.authorName === 'string' &&
    (r.authorRole === 'admin' || r.authorRole === 'manager' || r.authorRole === 'staff') &&
    typeof r.createdAt === 'string'
  );
}

async function readAnnouncementsFromDisk(): Promise<AnnouncementRecord[]> {
  await ensureDataDir();
  if (!ANNOUNCEMENTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid announcements storage path');
  }
  try {
    const raw = await fs.readFile(ANNOUNCEMENTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isAnnouncementRecord);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      const seeded: AnnouncementRecord[] = [
        {
          id: 'ann-seed-1',
          title: 'Evening Grill Prep & Patio Checklist',
          body: 'Please verify charcoal stock and beef patty count before the 5:30 PM dinner rush. Update Inventory counts after service.',
          priority: 'important',
          pinned: true,
          authorName: 'Management',
          authorRole: 'admin',
          createdAt: new Date().toISOString(),
        },
      ];
      await writeAnnouncementsToDisk(seeded);
      return seeded;
    }
    console.error('Failed to read announcements file:', err);
    return [];
  }
}

async function writeAnnouncementsToDisk(items: AnnouncementRecord[]): Promise<void> {
  await ensureDataDir();
  if (!ANNOUNCEMENTS_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid announcements storage path');
  }
  const tempFile = path.resolve(DATA_DIR, `announcements.${process.pid}.${crypto.randomUUID()}.tmp.json`);
  if (!tempFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp file path');
  }
  await fs.writeFile(tempFile, JSON.stringify(items, null, 2) + '\n', 'utf8');
  await fs.rename(tempFile, ANNOUNCEMENTS_FILE);
}

async function resolveProductionDistDir(): Promise<{
  distDir: string;
  needsBuild: boolean;
}> {
  if (fsSync.existsSync(path.join(DIST_DIR, 'index.html'))) {
    return {distDir: DIST_DIR, needsBuild: false};
  }
  const fallbackDist = path.resolve(os.tmpdir(), 'backyard-grill-dist');
  if (fsSync.existsSync(path.join(fallbackDist, 'index.html'))) {
    return {distDir: fallbackDist, needsBuild: false};
  }
  if (await isDirectoryWritable(DIST_DIR)) {
    return {distDir: DIST_DIR, needsBuild: true};
  }
  await fs.mkdir(fallbackDist, {recursive: true});
  return {distDir: fallbackDist, needsBuild: true};
}

async function startServer() {
  await initializeDataDirectory();

  let activeDistDir = DIST_DIR;
  if (IS_PROD) {
    const distInfo = await resolveProductionDistDir();
    activeDistDir = distInfo.distDir;
    if (distInfo.needsBuild) {
      console.log(`Production index.html missing; building frontend bundle into ${activeDistDir}...`);
      const {build} = await import('vite');
      const {createAppViteConfig} = await import('./vite.config.ts');
      const cacheDir = (await isDirectoryWritable(path.join(__dirname, 'node_modules')))
        ? undefined
        : path.join(os.tmpdir(), 'backyard-grill-vite-cache');
      const viteConfig = createAppViteConfig({
        outDir: activeDistDir,
        cacheDir,
        mode: 'production',
      });
      await build({
        ...viteConfig,
        configFile: false,
        root: __dirname,
      });
    }
  }

  DISH_BY_ID = await loadDishCatalog(activeDistDir);
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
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

  const reservationLookupRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: 'Too many reservation lookup attempts. Please wait a few minutes and try again.',
  });

  const reservationBurstRateLimiter = createRateLimiter({
    windowMs: 2 * 60 * 1000,
    max: 3,
    message: 'Please wait a couple of minutes before submitting another table reservation.',
  });

  const reservationWindowRateLimiter = createRateLimiter({
    windowMs: 30 * 60 * 1000,
    max: 6,
    message: 'Too many table reservations submitted from this connection. Please wait 30 minutes or call 0920 797 5069.',
  });

  const orderBurstRateLimiter = createRateLimiter({
    windowMs: 2 * 60 * 1000,
    max: 3,
    message: 'Please wait a couple of minutes before submitting another pickup order.',
  });

  const orderWindowRateLimiter = createRateLimiter({
    windowMs: 30 * 60 * 1000,
    max: 8,
    message: 'Too many pickup orders submitted from this connection. Please wait 30 minutes or call 0920 797 5069.',
  });

  const standardJsonParser = express.json({
    limit: '16kb',
    type: ['application/json', 'text/plain', 'text/plain;charset=utf-8'],
  });
  const mediaJsonParser = express.json({
    limit: '520kb',
    type: ['application/json', 'text/plain', 'text/plain;charset=utf-8'],
  });

  app.use((req, res, next) => {
    const isMediaRoute =
      (req.path === '/api/admin/settings' && req.method === 'PATCH') ||
      (req.path === '/api/orders' && req.method === 'POST') ||
      (req.method === 'PATCH' && /^\/api\/orders\/[^/]+\/gcash$/.test(req.path));
    if (isMediaRoute) {
      mediaJsonParser(req, res, next);
      return;
    }
    standardJsonParser(req, res, next);
  });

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

  app.get('/api/products', async (_req, res) => {
    try {
      const overrides = await readProductOverridesFromDisk();
      const publicOverrides: Record<
        string,
        {
          status: ProductAvailabilityStatus;
          featured: boolean;
          priceOverride: number | null;
          staffNote: string;
          updatedAt: string;
        }
      > = {};
      for (const [dishId, record] of Object.entries(overrides)) {
        if (!DISH_BY_ID.has(dishId)) continue;
        publicOverrides[dishId] = {
          status: record.status,
          featured: record.featured,
          priceOverride: record.priceOverride,
          staffNote: record.staffNote,
          updatedAt: record.updatedAt,
        };
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({ok: true, overrides: publicOverrides});
    } catch (err) {
      console.error('GET /api/products error:', err);
      res.status(500).json({ok: false, error: 'Unable to load menu availability right now.'});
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
      const urlSpamPattern = /(https?:\/\/|www\.)/i;
      if (
        urlSpamPattern.test(name) ||
        urlSpamPattern.test(dish) ||
        urlSpamPattern.test(comment)
      ) {
        res.status(400).json({
          ok: false,
          error: 'Website links are not allowed in guest reviews.',
        });
        return;
      }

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

  app.get('/api/reservations/availability', async (req, res) => {
    try {
      const rawDate = sanitizeText(req.query.date, 12);
      const todayIso = getTodayManilaIso();
      const targetDate = rawDate || todayIso;

      if (!isValidIsoDate(targetDate)) {
        res.status(400).json({ok: false, error: 'Invalid date format.'});
        return;
      }

      const maxDate = new Date(Date.parse(`${todayIso}T00:00:00Z`) + 60 * 86400 * 1000)
        .toISOString()
        .slice(0, 10);
      if (targetDate < todayIso || targetDate > maxDate) {
        res.status(400).json({
          ok: false,
          error: 'Availability is only available from today up to 60 days ahead.',
        });
        return;
      }

      const [reservations, settings] = await Promise.all([
        readReservationsFromDisk(),
        readSettingsFromDisk(),
      ]);

      const countsByTime = new Map<string, number>();
      for (const r of reservations) {
        if (r.date === targetDate && r.status === 'confirmed') {
          countsByTime.set(r.time, (countsByTime.get(r.time) ?? 0) + 1);
        }
      }

      const maxTablesPerSlot = settings.maxTablesPerSlot;
      const slots: Record<string, {booked: number; remaining: number; full: boolean}> = {};
      for (const slot of VALID_TIME_SLOTS) {
        const booked = countsByTime.get(slot) ?? 0;
        const remaining = Math.max(0, maxTablesPerSlot - booked);
        slots[slot] = {
          booked,
          remaining,
          full: booked >= maxTablesPerSlot,
        };
      }

      res.json({
        ok: true,
        date: targetDate,
        maxTablesPerSlot,
        slots,
      });
    } catch (err) {
      console.error('GET /api/reservations/availability error:', err);
      res.status(500).json({ok: false, error: 'Unable to check table availability right now.'});
    }
  });

  app.post(
    '/api/reservations',
    reservationBurstRateLimiter,
    reservationWindowRateLimiter,
    async (req, res) => {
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

      const slotMatch = /^(\d{1,2}):(\d{2})\s+(AM|PM)$/.exec(time);
      const closeMinutes = getClosingMinutesForIsoDate(date);
      if (slotMatch) {
        let h = parseInt(slotMatch[1], 10) % 12;
        if (slotMatch[3] === 'PM') h += 12;
        const slotMinutes = h * 60 + parseInt(slotMatch[2], 10);
        if (slotMinutes > closeMinutes - 30) {
          res.status(400).json({
            ok: false,
            error:
              'That time slot is outside operating hours (Mon–Thu 10:00 AM – 10:00 PM · Fri–Sun 10:00 AM – 12:00 MN). Please choose an earlier slot.',
          });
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
      if (rawPartySize > 100) {
        res.status(400).json({
          ok: false,
          error: 'For large groups over 100 guests, please call us directly at 0920 797 5069.',
        });
        return;
      }

      const name = sanitizeText(payload.name, 60);
      if (name.length < 2) {
        res.status(400).json({ok: false, error: 'Please enter your name (at least 2 characters).'});
        return;
      }

      const phone = sanitizeText(payload.phone, 24);
      const phoneDigits = phone.replace(/\D/g, '');
      if (phoneDigits.length < 7 || phoneDigits.length > 15 || /^(\d)\1+$/.test(phoneDigits)) {
        res.status(400).json({ok: false, error: 'Please enter a valid mobile or phone number.'});
        return;
      }

      const email = sanitizeText(payload.email, 120).toLowerCase();
      if (email && !isValidEmailAddress(email)) {
        res.status(400).json({ok: false, error: 'Please enter a valid email address or leave it blank.'});
        return;
      }

      const rawSeating = sanitizeText(payload.seating, 24) as SeatingPreference;
      const seating: SeatingPreference = VALID_SEATING.has(rawSeating) ? rawSeating : 'Any';
      const notes = sanitizeText(payload.notes, 240);

      const urlSpamPattern = /(https?:\/\/|www\.)/i;
      if (urlSpamPattern.test(name) || urlSpamPattern.test(notes)) {
        res.status(400).json({
          ok: false,
          error: 'Website links are not allowed in your name or special requests.',
        });
        return;
      }

      const manageToken = crypto.randomBytes(24).toString('hex');

      const outcome = await withReservationLock(
        async (): Promise<
          | {status: 'slot_full'; maxTablesPerSlot: number}
          | {status: 'duplicate_slot'; existingCode: string}
          | {status: 'daily_phone_limit'}
          | {status: 'active_phone_limit'}
          | {status: 'phone_cooldown'}
          | {status: 'created'; record: StoredReservation}
        > => {
          const [existing, settings] = await Promise.all([
            readReservationsFromDisk(),
            readSettingsFromDisk(),
          ]);

          const nowMs = Date.now();
          const phoneMatches = existing.filter((r) => phonesMatchTimingSafe(phone, r.phone));

          const recentPhoneAttempts = phoneMatches.filter((r) => {
            const createdMs = Date.parse(r.createdAt);
            return Number.isFinite(createdMs) && nowMs - createdMs <= 15 * 60 * 1000;
          }).length;
          if (recentPhoneAttempts >= 3) {
            return {status: 'phone_cooldown'};
          }

          const confirmedForPhone = phoneMatches.filter((r) => r.status === 'confirmed');
          const duplicateSameSlot = confirmedForPhone.find(
            (r) => r.date === date && r.time === time,
          );
          if (duplicateSameSlot) {
            return {status: 'duplicate_slot', existingCode: duplicateSameSlot.referenceCode};
          }

          const sameDayConfirmedCount = confirmedForPhone.filter((r) => r.date === date).length;
          if (sameDayConfirmedCount >= 2) {
            return {status: 'daily_phone_limit'};
          }

          const upcomingConfirmedCount = confirmedForPhone.filter(
            (r) => r.date >= todayIso,
          ).length;
          if (upcomingConfirmedCount >= 3) {
            return {status: 'active_phone_limit'};
          }

          const bookedInSlot = existing.filter(
            (r) => r.date === date && r.time === time && r.status === 'confirmed',
          ).length;

          if (bookedInSlot >= settings.maxTablesPerSlot) {
            return {status: 'slot_full', maxTablesPerSlot: settings.maxTablesPerSlot};
          }

          const usedCodes = new Set(existing.map((r) => r.referenceCode));
          let referenceCode = `BG-${crypto.randomInt(1000, 10000)}`;
          for (let attempt = 0; attempt < 20 && usedCodes.has(referenceCode); attempt += 1) {
            referenceCode = `BG-${crypto.randomInt(1000, 10000)}`;
          }
          if (usedCodes.has(referenceCode)) {
            for (let codeNum = 1000; codeNum <= 9999; codeNum += 1) {
              const candidate = `BG-${codeNum}`;
              if (!usedCodes.has(candidate)) {
                referenceCode = candidate;
                break;
              }
            }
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
            ...(email ? {email} : {}),
            seating,
            notes,
            status: 'confirmed',
            createdAt: new Date().toISOString(),
          };

          const updated = [record, ...existing].slice(0, MAX_STORED_RESERVATIONS);
          await writeReservationsToDisk(updated);
          return {status: 'created', record};
        },
      );

      if (outcome.status === 'phone_cooldown') {
        res.status(429).json({
          ok: false,
          error:
            'Too many reservation attempts for this mobile number. Please wait 15 minutes or call 0920 797 5069.',
        });
        return;
      }

      if (outcome.status === 'duplicate_slot') {
        res.status(409).json({
          ok: false,
          error: `This mobile number already has a confirmed table (${outcome.existingCode}) for ${date} at ${time}. Check or cancel it using your reference code.`,
        });
        return;
      }

      if (outcome.status === 'daily_phone_limit') {
        res.status(409).json({
          ok: false,
          error: `Limit reached: a mobile number can hold up to 2 confirmed bookings on the same date (${date}). Cancel an existing one first or call 0920 797 5069.`,
        });
        return;
      }

      if (outcome.status === 'active_phone_limit') {
        res.status(409).json({
          ok: false,
          error:
            'Limit reached: a mobile number can hold up to 3 active upcoming reservations at a time. Please manage or cancel an existing booking first.',
        });
        return;
      }

      if (outcome.status === 'slot_full') {
        res.status(409).json({
          ok: false,
          error: `All ${outcome.maxTablesPerSlot} online tables for ${time} on this date are already booked. Please choose another time slot or date.`,
        });
        return;
      }

      const created = outcome.record;
      const emailConfirmationSent = await sendReservationConfirmationEmail(created);

      void recordActivity(
        'reservation',
        'Reservation booked',
        `${created.referenceCode} · ${created.name} (${created.partySize} guests, ${created.date} ${created.time})`,
        created.name,
      );

      res.status(201).json({
        ok: true,
        manageToken,
        emailConfirmationSent,
        reservation: serializePublicReservation(created),
      });
    } catch (err) {
      console.error('POST /api/reservations error:', err);
      res.status(500).json({ok: false, error: 'Unable to save reservation right now.'});
    }
  });

  app.post('/api/reservations/lookup', reservationLookupRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const referenceCode = sanitizeText(body?.referenceCode, 16).toUpperCase();
      const manageToken = sanitizeText(body?.manageToken, 80);
      const phone = sanitizeText(body?.phone, 24);

      if (!/^BG-\d{4}$/.test(referenceCode)) {
        res.status(400).json({
          ok: false,
          error: 'Please enter a valid reference code (for example, BG-1234).',
        });
        return;
      }

      if (!manageToken && normalizePhoneForMatch(phone).length < 7) {
        res.status(400).json({
          ok: false,
          error: 'Please enter the mobile number used for your reservation.',
        });
        return;
      }

      const existing = await readReservationsFromDisk();
      const matched = existing.find((r) => r.referenceCode === referenceCode);

      if (manageToken) {
        if (!matched) {
          res.status(404).json({ok: false, error: 'Reservation not found.'});
          return;
        }
        const providedHash = Buffer.from(hashToken(manageToken), 'hex');
        const storedHash = Buffer.from(matched.manageTokenHash, 'hex');
        if (
          storedHash.length !== providedHash.length ||
          !crypto.timingSafeEqual(storedHash, providedHash)
        ) {
          res.status(403).json({ok: false, error: 'Reservation verification failed.'});
          return;
        }
      } else {
        if (!matched || !phonesMatchTimingSafe(phone, matched.phone)) {
          res.status(404).json({
            ok: false,
            error: 'No reservation matched that reference code and mobile number.',
          });
          return;
        }
      }

      res.json({
        ok: true,
        reservation: serializePublicReservation(matched),
      });
    } catch (err) {
      console.error('POST /api/reservations/lookup error:', err);
      res.status(500).json({ok: false, error: 'Unable to check reservation status.'});
    }
  });

  app.patch('/api/reservations/:referenceCode/cancel', reservationLookupRateLimiter, async (req, res) => {
    try {
      const referenceCode = sanitizeText(req.params.referenceCode, 16).toUpperCase();
      if (!/^BG-\d{4}$/.test(referenceCode)) {
        res.status(400).json({ok: false, error: 'Invalid reservation reference code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const manageToken = sanitizeText(body?.manageToken, 80);
      const phone = sanitizeText(body?.phone, 24);
      if (!manageToken && normalizePhoneForMatch(phone).length < 7) {
        res.status(401).json({
          ok: false,
          error: 'Please verify using your booking token or mobile number.',
        });
        return;
      }

      let updatedStatus: 'cancelled' | null = null;
      let statusChanged = false;
      let guestName = 'Guest';

      await withReservationLock(async () => {
        const existing = await readReservationsFromDisk();
        const idx = existing.findIndex((r) => r.referenceCode === referenceCode);
        if (idx === -1) return;

        const target = existing[idx];
        let authorized = false;
        if (manageToken) {
          const providedHash = Buffer.from(hashToken(manageToken), 'hex');
          const storedHash = Buffer.from(target.manageTokenHash, 'hex');
          authorized =
            storedHash.length === providedHash.length &&
            crypto.timingSafeEqual(storedHash, providedHash);
        } else if (phone) {
          authorized = phonesMatchTimingSafe(phone, target.phone);
        }

        if (!authorized) return;

        guestName = target.name;
        if (target.status === 'cancelled') {
          updatedStatus = 'cancelled';
          return;
        }
        existing[idx] = {...target, status: 'cancelled'};
        await writeReservationsToDisk(existing);
        updatedStatus = 'cancelled';
        statusChanged = true;
      });

      if (!updatedStatus) {
        res.status(404).json({ok: false, error: 'Reservation not found or could not be verified.'});
        return;
      }

      if (statusChanged) {
        void recordActivity(
          'reservation',
          'Reservation cancelled by guest',
          `${referenceCode} · ${guestName}`,
          guestName,
        );
      }

      res.json({ok: true, status: updatedStatus});
    } catch (err) {
      console.error('PATCH /api/reservations/cancel error:', err);
      res.status(500).json({ok: false, error: 'Unable to update reservation right now.'});
    }
  });

  app.post(
    '/api/catering-reservations',
    reservationBurstRateLimiter,
    reservationWindowRateLimiter,
    async (req, res) => {
      try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          res.status(400).json({ok: false, error: 'Invalid catering booking payload.'});
          return;
        }

        const payload = body as Record<string, unknown>;
        const honeypot = sanitizeText(payload.website, 100);
        if (honeypot.length > 0) {
          res.status(201).json({
            ok: true,
            manageToken: 'ignored',
            reservation: {
              referenceCode: 'CAT-0000',
              packageId: 'select',
              packageName: 'Backyard Select (Package B)',
              pax: 35,
              totalPrice: 47250,
              eventDate: getTodayManilaIso(),
              serviceWindow: 'Lunch · 11:30 AM',
              eventType: 'Birthday Celebration',
              venueArrangement: 'at-backyard-grill',
              venueAddress: 'Backyard Grill, Astoria Heights Subd., Lucban',
              menuSelections: {},
              name: 'Guest',
              phone: '0920 797 5069',
              notes: '',
              status: 'pending',
              createdAt: new Date().toISOString(),
            },
          });
          return;
        }

        const rawPkgId = sanitizeText(payload.packageId, 20) as
          | 'classic'
          | 'select'
          | 'prime'
          | 'breakfast';
        const catalogPkg = CATERING_SERVER_CATALOG[rawPkgId];
        if (!catalogPkg) {
          res.status(400).json({ok: false, error: 'Please choose a valid catering package.'});
          return;
        }

        const rawPax =
          typeof payload.pax === 'number'
            ? payload.pax
            : typeof payload.pax === 'string'
              ? Number(payload.pax)
              : NaN;
        const authoritativePrice = catalogPkg.tiers[rawPax];
        if (!Number.isInteger(rawPax) || typeof authoritativePrice !== 'number') {
          res.status(400).json({
            ok: false,
            error: 'Please select a valid PAX tier for this catering package.',
          });
          return;
        }

        let breakfastSpread: 'sunrise-feast' | 'morning-table' | undefined;
        let packageName = catalogPkg.name;
        if (rawPkgId === 'breakfast') {
          const rawSpread = sanitizeText(payload.breakfastSpread, 24);
          breakfastSpread = rawSpread === 'morning-table' ? 'morning-table' : 'sunrise-feast';
          packageName =
            breakfastSpread === 'morning-table'
              ? 'Breakfast Package B (Morning Table)'
              : 'Breakfast Package A (Sunrise Feast)';
        }

        const eventDate = sanitizeText(payload.eventDate, 12);
        if (!isValidIsoDate(eventDate)) {
          res.status(400).json({ok: false, error: 'Please select a valid event date.'});
          return;
        }

        const todayIso = getTodayManilaIso();
        const maxCateringDate = new Date(Date.parse(`${todayIso}T00:00:00Z`) + 365 * 86400 * 1000)
          .toISOString()
          .slice(0, 10);
        if (eventDate < todayIso || eventDate > maxCateringDate) {
          res.status(400).json({
            ok: false,
            error: 'Catering events can be scheduled from today up to 12 months in advance.',
          });
          return;
        }

        const serviceWindow = sanitizeText(payload.serviceWindow, 48);
        const serviceWindowMatch = /^(Morning|Lunch|Afternoon|Dinner)\s+·\s+(\d{1,2}:\d{2}\s+(?:AM|PM))$/.exec(
          serviceWindow,
        );
        if (!serviceWindowMatch || !VALID_TIME_SLOTS.has(serviceWindowMatch[2])) {
          res.status(400).json({ok: false, error: 'Please select a valid event service schedule.'});
          return;
        }
        const selectedPeriod = serviceWindowMatch[1] as 'Morning' | 'Lunch' | 'Afternoon' | 'Dinner';
        const selectedTimeLabel = serviceWindowMatch[2];
        const timePartsMatch = /^(\d{1,2}):(\d{2})\s+(AM|PM)$/.exec(selectedTimeLabel);
        if (!timePartsMatch) {
          res.status(400).json({ok: false, error: 'Please select a valid event service schedule.'});
          return;
        }
        let cateringHour = parseInt(timePartsMatch[1], 10) % 12;
        if (timePartsMatch[3] === 'PM') cateringHour += 12;
        const cateringMinutes = cateringHour * 60 + parseInt(timePartsMatch[2], 10);
        if (
          selectedPeriod !== getCateringPeriodLabelForMinutes(cateringMinutes) ||
          cateringMinutes > getClosingMinutesForIsoDate(eventDate) - 30
        ) {
          res.status(400).json({
            ok: false,
            error:
              'That catering service time is outside operating hours (Mon–Thu 10:00 AM – 10:00 PM · Fri–Sun 10:00 AM – 12:00 MN). Please select an available slot.',
          });
          return;
        }
        if (eventDate === todayIso && cateringMinutes < getNowManilaMinutes() + 30) {
          res.status(400).json({
            ok: false,
            error:
              'That catering service schedule has already passed for today. Please choose a later slot or tomorrow.',
          });
          return;
        }

        const eventType = sanitizeText(payload.eventType, 48) || 'Private Celebration';
        const rawVenueArrangement = sanitizeText(payload.venueArrangement, 32);
        const venueArrangement: CateringVenueArrangement =
          rawVenueArrangement === 'within-lucban' || rawVenueArrangement === 'outside-lucban'
            ? rawVenueArrangement
            : 'at-backyard-grill';

        const venueAddress =
          venueArrangement === 'at-backyard-grill'
            ? 'Backyard Grill, Astoria Heights Subd., Brgy. Abang, Lucban'
            : sanitizeText(payload.venueAddress, 180);

        if (venueArrangement !== 'at-backyard-grill' && venueAddress.length < 4) {
          res.status(400).json({
            ok: false,
            error: 'Please enter the event venue name or barangay/street address.',
          });
          return;
        }

        const rawMenu = payload.menuSelections;
        const menuSelections: Record<string, string> = {};
        if (rawMenu && typeof rawMenu === 'object' && !Array.isArray(rawMenu)) {
          for (const [k, v] of Object.entries(rawMenu).slice(0, 14)) {
            const cleanKey = sanitizeText(k, 60);
            const cleanVal = sanitizeText(v, 140);
            if (cleanKey && cleanVal) {
              menuSelections[cleanKey] = cleanVal;
            }
          }
        }

        const name = sanitizeText(payload.name, 60);
        if (name.length < 2) {
          res.status(400).json({ok: false, error: 'Please enter your name (at least 2 characters).'});
          return;
        }

        const phone = sanitizeText(payload.phone, 24);
        const phoneDigits = phone.replace(/\D/g, '');
        if (phoneDigits.length < 7 || phoneDigits.length > 15 || /^(\d)\1+$/.test(phoneDigits)) {
          res.status(400).json({ok: false, error: 'Please enter a valid mobile or phone number.'});
          return;
        }

        const email = sanitizeText(payload.email, 120).toLowerCase();
        if (email && !isValidEmailAddress(email)) {
          res.status(400).json({
            ok: false,
            error: 'Please enter a valid email address or leave it blank.',
          });
          return;
        }

        const notes = sanitizeText(payload.notes, 300);
        const urlSpamPattern = /(https?:\/\/|www\.)/i;
        if (urlSpamPattern.test(name) || urlSpamPattern.test(notes) || urlSpamPattern.test(venueAddress)) {
          res.status(400).json({
            ok: false,
            error: 'Website links are not allowed in catering booking fields.',
          });
          return;
        }

        const manageToken = crypto.randomBytes(24).toString('hex');

        const outcome = await withCateringLock(
          async (): Promise<
            | {status: 'phone_cooldown'}
            | {status: 'active_limit'}
            | {status: 'duplicate_date'; existingCode: string}
            | {status: 'created'; record: StoredCateringReservation}
          > => {
            const existing = await readCateringReservationsFromDisk();
            const nowMs = Date.now();
            const phoneMatches = existing.filter((r) => phonesMatchTimingSafe(phone, r.phone));

            const recentAttempts = phoneMatches.filter((r) => {
              const createdMs = Date.parse(r.createdAt);
              return Number.isFinite(createdMs) && nowMs - createdMs <= 15 * 60 * 1000;
            }).length;
            if (recentAttempts >= 3) {
              return {status: 'phone_cooldown'};
            }

            const activeMatches = phoneMatches.filter((r) => r.status !== 'cancelled');
            const sameDate = activeMatches.find((r) => r.eventDate === eventDate);
            if (sameDate) {
              return {status: 'duplicate_date', existingCode: sameDate.referenceCode};
            }

            const upcomingActive = activeMatches.filter((r) => r.eventDate >= todayIso).length;
            if (upcomingActive >= 3) {
              return {status: 'active_limit'};
            }

            const usedCodes = new Set(existing.map((r) => r.referenceCode));
            let referenceCode = `CAT-${crypto.randomInt(1000, 10000)}`;
            for (let attempt = 0; attempt < 25 && usedCodes.has(referenceCode); attempt += 1) {
              referenceCode = `CAT-${crypto.randomInt(1000, 10000)}`;
            }
            if (usedCodes.has(referenceCode)) {
              for (let codeNum = 1000; codeNum <= 9999; codeNum += 1) {
                const candidate = `CAT-${codeNum}`;
                if (!usedCodes.has(candidate)) {
                  referenceCode = candidate;
                  break;
                }
              }
            }

            const record: StoredCateringReservation = {
              id: crypto.randomUUID(),
              referenceCode,
              manageTokenHash: hashToken(manageToken),
              packageId: rawPkgId,
              packageName,
              ...(breakfastSpread ? {breakfastSpread} : {}),
              pax: rawPax,
              totalPrice: authoritativePrice,
              eventDate,
              serviceWindow,
              eventType,
              venueArrangement,
              venueAddress,
              menuSelections,
              name,
              phone,
              ...(email ? {email} : {}),
              notes,
              status: 'pending',
              createdAt: new Date().toISOString(),
            };

            const updated = [record, ...existing].slice(0, MAX_STORED_RESERVATIONS);
            await writeCateringReservationsToDisk(updated);
            return {status: 'created', record};
          },
        );

        if (outcome.status === 'phone_cooldown') {
          res.status(429).json({
            ok: false,
            error:
              'Too many catering submissions for this mobile number. Please wait 15 minutes or call 0920 797 5069.',
          });
          return;
        }
        if (outcome.status === 'duplicate_date') {
          res.status(409).json({
            ok: false,
            error: `This mobile number already has a catering request (${outcome.existingCode}) on ${eventDate}. Check or cancel it below.`,
          });
          return;
        }
        if (outcome.status === 'active_limit') {
          res.status(409).json({
            ok: false,
            error:
              'Limit reached: up to 3 active catering reservations per mobile number. Call 0920 797 5069 for multi-event coordination.',
          });
          return;
        }

        const created = outcome.record;
        const emailConfirmationSent = await sendCateringConfirmationEmail(created);

        void recordActivity(
          'reservation',
          'Catering reservation received',
          `${created.referenceCode} · ${created.name} (${created.packageName}, ${created.pax} PAX on ${created.eventDate})`,
          created.name,
        );

        res.status(201).json({
          ok: true,
          manageToken,
          emailConfirmationSent,
          reservation: serializePublicCateringReservation(created),
        });
      } catch (err) {
        console.error('POST /api/catering-reservations error:', err);
        res.status(500).json({ok: false, error: 'Unable to save catering reservation right now.'});
      }
    },
  );

  app.post('/api/catering-reservations/lookup', reservationLookupRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const referenceCode = sanitizeText(body?.referenceCode, 16).toUpperCase();
      const manageToken = sanitizeText(body?.manageToken, 80);
      const phone = sanitizeText(body?.phone, 24);

      if (!/^CAT-\d{4}$/.test(referenceCode)) {
        res.status(400).json({
          ok: false,
          error: 'Please enter a valid catering reference code (example: CAT-1234).',
        });
        return;
      }

      if (!manageToken && normalizePhoneForMatch(phone).length < 7) {
        res.status(400).json({
          ok: false,
          error: 'Please enter the mobile number used for your catering booking.',
        });
        return;
      }

      const existing = await readCateringReservationsFromDisk();
      const matched = existing.find((r) => r.referenceCode === referenceCode);

      if (manageToken) {
        if (!matched) {
          res.status(404).json({ok: false, error: 'Catering reservation not found.'});
          return;
        }
        const providedHash = Buffer.from(hashToken(manageToken), 'hex');
        const storedHash = Buffer.from(matched.manageTokenHash, 'hex');
        if (
          storedHash.length !== providedHash.length ||
          !crypto.timingSafeEqual(storedHash, providedHash)
        ) {
          res.status(403).json({ok: false, error: 'Catering reservation verification failed.'});
          return;
        }
      } else {
        if (!matched || !phonesMatchTimingSafe(phone, matched.phone)) {
          res.status(404).json({
            ok: false,
            error: 'No catering booking matched that reference code and mobile number.',
          });
          return;
        }
      }

      res.json({
        ok: true,
        reservation: serializePublicCateringReservation(matched),
      });
    } catch (err) {
      console.error('POST /api/catering-reservations/lookup error:', err);
      res.status(500).json({ok: false, error: 'Unable to look up catering booking.'});
    }
  });

  app.patch(
    '/api/catering-reservations/:referenceCode/cancel',
    reservationLookupRateLimiter,
    async (req, res) => {
      try {
        const referenceCode = sanitizeText(req.params.referenceCode, 16).toUpperCase();
        if (!/^CAT-\d{4}$/.test(referenceCode)) {
          res.status(400).json({ok: false, error: 'Invalid catering reference code.'});
          return;
        }

        const body = req.body as Record<string, unknown> | undefined;
        const manageToken = sanitizeText(body?.manageToken, 80);
        const phone = sanitizeText(body?.phone, 24);
        if (!manageToken && normalizePhoneForMatch(phone).length < 7) {
          res.status(401).json({
            ok: false,
            error: 'Please verify using your booking token or mobile number.',
          });
          return;
        }

        let updatedStatus: 'cancelled' | null = null;
        let statusChanged = false;
        let guestName = 'Guest';

        await withCateringLock(async () => {
          const existing = await readCateringReservationsFromDisk();
          const idx = existing.findIndex((r) => r.referenceCode === referenceCode);
          if (idx === -1) return;

          const target = existing[idx];
          let authorized = false;
          if (manageToken) {
            const providedHash = Buffer.from(hashToken(manageToken), 'hex');
            const storedHash = Buffer.from(target.manageTokenHash, 'hex');
            authorized =
              storedHash.length === providedHash.length &&
              crypto.timingSafeEqual(storedHash, providedHash);
          } else if (phone) {
            authorized = phonesMatchTimingSafe(phone, target.phone);
          }

          if (!authorized) return;

          guestName = target.name;
          if (target.status === 'cancelled') {
            updatedStatus = 'cancelled';
            return;
          }
          existing[idx] = {...target, status: 'cancelled'};
          await writeCateringReservationsToDisk(existing);
          updatedStatus = 'cancelled';
          statusChanged = true;
        });

        if (!updatedStatus) {
          res.status(404).json({
            ok: false,
            error: 'Catering reservation not found or could not be verified.',
          });
          return;
        }

        if (statusChanged) {
          void recordActivity(
            'reservation',
            'Catering reservation cancelled by guest',
            `${referenceCode} · ${guestName}`,
            guestName,
          );
        }

        res.json({ok: true, status: updatedStatus});
      } catch (err) {
        console.error('PATCH /api/catering-reservations/cancel error:', err);
        res.status(500).json({ok: false, error: 'Unable to update catering reservation.'});
      }
    },
  );

  app.post('/api/orders', orderBurstRateLimiter, orderWindowRateLimiter, async (req, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        res.status(400).json({ok: false, error: 'Invalid pickup order payload.'});
        return;
      }

      const payload = body as Record<string, unknown>;
      const honeypot = sanitizeText(payload.website, 100);
      if (honeypot.length > 0) {
        const nowIso = new Date().toISOString();
        res.status(201).json({
          ok: true,
          manageToken: 'ignored',
          order: {
            orderCode: 'BG-P0000',
            customerName: 'Guest',
            customerPhone: '0920 797 5069',
            fulfillmentType: 'pickup',
            pickupDate: getTodayManilaIso(),
            pickupTime: ASAP_PICKUP_LABEL,
            items: [],
            subtotal: 0,
            vatRate: ORDER_VAT_RATE,
            vatAmount: 0,
            totalAmount: 0,
            notes: '',
            paymentMethod: 'Pay at Counter (Cash / GCash)',
            status: 'pending',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        });
        return;
      }

      const customerName = sanitizeText(payload.customerName, 60);
      if (customerName.length < 2) {
        res.status(400).json({ok: false, error: 'Please enter your name (at least 2 characters).'});
        return;
      }

      const customerPhone = sanitizeText(payload.customerPhone, 24);
      const phoneDigits = customerPhone.replace(/\D/g, '');
      if (
        phoneDigits.length < 7 ||
        phoneDigits.length > 15 ||
        /^(\d)\1+$/.test(phoneDigits)
      ) {
        res.status(400).json({ok: false, error: 'Please enter a valid mobile or phone number.'});
        return;
      }

      const fulfillmentType: FulfillmentType =
        payload.fulfillmentType === 'dine-in' ? 'dine-in' : 'pickup';

      const pickupDate = sanitizeText(payload.pickupDate, 12);
      if (!isValidIsoDate(pickupDate)) {
        res.status(400).json({ok: false, error: 'Please select a valid pickup date.'});
        return;
      }

      const todayIso = getTodayManilaIso();
      const maxPickupDate = new Date(Date.parse(`${todayIso}T00:00:00Z`) + 7 * 86400 * 1000)
        .toISOString()
        .slice(0, 10);
      if (pickupDate < todayIso || pickupDate > maxPickupDate) {
        res.status(400).json({
          ok: false,
          error: 'Pickup orders can be scheduled from today up to 7 days ahead.',
        });
        return;
      }

      const pickupTime = sanitizeText(payload.pickupTime, 30);
      const isAsap = pickupTime === ASAP_PICKUP_LABEL;
      if (!isAsap && !VALID_TIME_SLOTS.has(pickupTime)) {
        res.status(400).json({ok: false, error: 'Please select a valid pickup time.'});
        return;
      }

      const closeMinutes = getClosingMinutesForIsoDate(pickupDate);
      if (isAsap) {
        if (pickupDate !== todayIso) {
          res.status(400).json({
            ok: false,
            error: 'ASAP pickup is only available for today. Please choose a specific time slot.',
          });
          return;
        }
        const manilaParts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Manila',
          hour: 'numeric',
          minute: '2-digit',
          hourCycle: 'h23',
        }).formatToParts(new Date());
        const pickPart = (t: string) => manilaParts.find((p) => p.type === t)?.value ?? '0';
        const nowMinutes =
          (parseInt(pickPart('hour'), 10) % 24) * 60 + parseInt(pickPart('minute'), 10);
        if (nowMinutes < 570 || nowMinutes > closeMinutes - 30) {
          res.status(400).json({
            ok: false,
            error:
              'ASAP pickup is available 9:30 AM – 9:30 PM (Mon–Thu) and 9:30 AM – 11:30 PM (Fri–Sun). Please schedule a time slot instead.',
          });
          return;
        }
      } else {
        const slotMatch = /^(\d{1,2}):(\d{2})\s+(AM|PM)$/.exec(pickupTime);
        if (slotMatch) {
          let h = parseInt(slotMatch[1], 10) % 12;
          if (slotMatch[3] === 'PM') h += 12;
          const slotMinutes = h * 60 + parseInt(slotMatch[2], 10);
          if (slotMinutes > closeMinutes - 30) {
            res.status(400).json({
              ok: false,
              error:
                'That pickup time is outside operating hours (Mon–Thu 10:00 AM – 10:00 PM · Fri–Sun 10:00 AM – 12:00 MN). Please choose an earlier slot.',
            });
            return;
          }
          if (pickupDate === todayIso) {
            const manilaParts = new Intl.DateTimeFormat('en-US', {
              timeZone: 'Asia/Manila',
              hour: 'numeric',
              minute: '2-digit',
              hourCycle: 'h23',
            }).formatToParts(new Date());
            const pickPart = (t: string) => manilaParts.find((p) => p.type === t)?.value ?? '0';
            const nowMinutes =
              (parseInt(pickPart('hour'), 10) % 24) * 60 + parseInt(pickPart('minute'), 10);
            if (slotMinutes < nowMinutes + 25) {
              res.status(400).json({
                ok: false,
                error:
                  'Scheduled pickup slots require at least 25 minutes prep time. Choose ASAP or a later slot.',
              });
              return;
            }
          }
        }
      }

      if (!Array.isArray(payload.items) || payload.items.length === 0) {
        res.status(400).json({ok: false, error: 'Your order tray is empty.'});
        return;
      }
      if (payload.items.length > 30) {
        res.status(400).json({ok: false, error: 'Maximum of 30 different menu items per online order.'});
        return;
      }

      const productOverrides = await readProductOverridesFromDisk();
      const aggregated = new Map<string, StoredOrderItem>();
      let totalQuantity = 0;

      for (const rawEntry of payload.items) {
        if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
          res.status(400).json({ok: false, error: 'Invalid item entry in order tray.'});
          return;
        }
        const entry = rawEntry as Record<string, unknown>;
        const dishId = sanitizeText(entry.dishId, 120);
        const optionLabel = sanitizeText(entry.optionLabel, 40);
        const quantity =
          typeof entry.quantity === 'number'
            ? entry.quantity
            : typeof entry.quantity === 'string'
              ? Number(entry.quantity)
              : NaN;

        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 25) {
          res.status(400).json({ok: false, error: 'Each item quantity must be between 1 and 25.'});
          return;
        }

        const catalogDish = DISH_BY_ID.get(dishId);
        if (!catalogDish) {
          res.status(400).json({ok: false, error: 'One of the selected menu items could not be verified.'});
          return;
        }

        const dishOverride = productOverrides[catalogDish.id];
        if (dishOverride?.status === 'unavailable') {
          res.status(409).json({
            ok: false,
            error: `${catalogDish.name} is currently sold out. Please remove it from your tray before placing your order.`,
          });
          return;
        }

        const matchedOptionIndex =
          catalogDish.options.findIndex((opt) => opt.label === optionLabel) !== -1
            ? catalogDish.options.findIndex((opt) => opt.label === optionLabel)
            : catalogDish.options.length === 1
              ? 0
              : -1;
        const matchedOption =
          matchedOptionIndex >= 0 ? catalogDish.options[matchedOptionIndex] : undefined;
        if (!matchedOption) {
          res.status(400).json({
            ok: false,
            error: `Invalid portion/variant selected for ${catalogDish.name}.`,
          });
          return;
        }

        const effectivePrices = resolveEffectiveOptionPrices(
          catalogDish.options,
          dishOverride?.priceOverride,
        );
        const effectiveUnitPrice = effectivePrices[matchedOptionIndex] ?? matchedOption.price;

        totalQuantity += quantity;
        if (totalQuantity > 60) {
          res.status(400).json({
            ok: false,
            error: 'For bulk orders over 60 items, please call us directly at 0920 797 5069.',
          });
          return;
        }

        const key = `${catalogDish.id}::${matchedOption.label}`;
        const existingItem = aggregated.get(key);
        const nextQty = (existingItem?.quantity ?? 0) + quantity;
        if (nextQty > 25) {
          res.status(400).json({
            ok: false,
            error: `Maximum of 25 servings per item (${catalogDish.name}).`,
          });
          return;
        }

        aggregated.set(key, {
          dishId: catalogDish.id,
          dishName: catalogDish.name,
          category: catalogDish.category,
          optionLabel: matchedOption.label,
          unitPrice: effectiveUnitPrice,
          quantity: nextQty,
          lineTotal: effectiveUnitPrice * nextQty,
        });
      }

      const verifiedItems = Array.from(aggregated.values());
      const subtotal = Math.round(verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
      const {vatRate, vatAmount, totalAmount} = calculateOrderVat(subtotal);
      const notes = sanitizeText(payload.notes, 240);
      const urlSpamPattern = /(https?:\/\/|www\.)/i;
      if (urlSpamPattern.test(customerName) || urlSpamPattern.test(notes)) {
        res.status(400).json({
          ok: false,
          error: 'Website links are not allowed in your name or special instructions.',
        });
        return;
      }

      const paymentChannel: PaymentChannel =
        payload.paymentMethodChoice === 'gcash' ? 'gcash' : 'counter';
      const gcashReference = sanitizeText(payload.gcashReference, 24)
        .replace(/\s+/g, '')
        .toUpperCase();
      const gcashSenderName = sanitizeText(payload.gcashSenderName, 60);
      const rawReceipt =
        typeof payload.gcashReceiptDataUrl === 'string'
          ? payload.gcashReceiptDataUrl.trim()
          : '';
      let safeReceiptDataUrl = '';
      if (rawReceipt) {
        safeReceiptDataUrl = normalizeSafeQrDataUrl(rawReceipt);
        if (!safeReceiptDataUrl) {
          res.status(400).json({
            ok: false,
            error: 'GCash receipt must be a valid PNG, JPEG, or WebP screenshot under 350 KB.',
          });
          return;
        }
      }

      if (paymentChannel === 'gcash') {
        const currentSettings = await readSettingsFromDisk();
        if (!currentSettings.gcash.enabled) {
          res.status(400).json({
            ok: false,
            error: 'Pay via GCash is temporarily unavailable. Please select Pay at Counter.',
          });
          return;
        }
        if (gcashReference && !/^[A-Z0-9-]{6,24}$/.test(gcashReference)) {
          res.status(400).json({
            ok: false,
            error: 'Please enter a valid GCash Reference No. (6 to 24 letters/numbers).',
          });
          return;
        }
        if (!gcashReference && !safeReceiptDataUrl) {
          res.status(400).json({
            ok: false,
            error: 'Please enter your GCash Reference No. or upload your GCash receipt screenshot.',
          });
          return;
        }
      }

      const manageToken = crypto.randomBytes(24).toString('hex');
      const nowIso = new Date().toISOString();

      const orderOutcome = await withOrderLock(
        async (): Promise<
          | {status: 'phone_cooldown'}
          | {status: 'active_phone_limit'}
          | {status: 'created'; record: StoredOrder}
        > => {
          const existing = await readOrdersFromDisk();
          const nowMs = Date.now();
          const phoneMatches = existing.filter((o) =>
            phonesMatchTimingSafe(customerPhone, o.customerPhone),
          );

          const recentPhoneAttempts = phoneMatches.filter((o) => {
            const createdMs = Date.parse(o.createdAt);
            return Number.isFinite(createdMs) && nowMs - createdMs <= 15 * 60 * 1000;
          }).length;
          if (recentPhoneAttempts >= 3) {
            return {status: 'phone_cooldown'};
          }

          const activeForPhone = phoneMatches.filter(
            (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready',
          ).length;
          if (activeForPhone >= 3) {
            return {status: 'active_phone_limit'};
          }

          const usedCodes = new Set(existing.map((o) => o.orderCode));
          let orderCode = `BG-P${crypto.randomInt(1000, 10000)}`;
          for (let attempt = 0; attempt < 25 && usedCodes.has(orderCode); attempt += 1) {
            orderCode = `BG-P${crypto.randomInt(1000, 10000)}`;
          }
          if (usedCodes.has(orderCode)) {
            for (let codeNum = 1000; codeNum <= 9999; codeNum += 1) {
              const candidate = `BG-P${codeNum}`;
              if (!usedCodes.has(candidate)) {
                orderCode = candidate;
                break;
              }
            }
          }

          const record: StoredOrder = {
            id: crypto.randomUUID(),
            orderCode,
            manageTokenHash: hashToken(manageToken),
            customerName,
            customerPhone,
            fulfillmentType,
            pickupDate,
            pickupTime,
            items: verifiedItems,
            subtotal,
            vatRate,
            vatAmount,
            totalAmount,
            notes,
            paymentMethod:
              paymentChannel === 'gcash' ? 'GCash' : 'Pay at Counter (Cash / GCash)',
            paymentChannel,
            paymentStatus:
              paymentChannel === 'gcash' ? 'pending_verification' : 'pay_at_counter',
            ...(paymentChannel === 'gcash' && gcashReference ? {gcashReference} : {}),
            ...(paymentChannel === 'gcash' && gcashSenderName ? {gcashSenderName} : {}),
            ...(paymentChannel === 'gcash' && safeReceiptDataUrl
              ? {gcashReceiptDataUrl: safeReceiptDataUrl}
              : {}),
            status: 'pending',
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          const updated = [record, ...existing].slice(0, MAX_STORED_ORDERS);
          await writeOrdersToDisk(updated);
          return {status: 'created', record};
        },
      );

      if (orderOutcome.status === 'phone_cooldown') {
        res.status(429).json({
          ok: false,
          error:
            'Too many pickup order attempts for this mobile number. Please wait 15 minutes or call 0920 797 5069.',
        });
        return;
      }

      if (orderOutcome.status === 'active_phone_limit') {
        res.status(409).json({
          ok: false,
          error:
            'You already have 3 active pickup orders on this mobile number. Please wait for completion or call 0920 797 5069.',
        });
        return;
      }

      const created = orderOutcome.record;

      const gcashLabel =
        created.paymentChannel === 'gcash'
          ? created.gcashReference
            ? ` · GCash Ref #${created.gcashReference}${created.gcashReceiptDataUrl ? ' + Receipt' : ''}`
            : created.gcashReceiptDataUrl
              ? ' · GCash Receipt Attached'
              : ''
          : '';
      void recordActivity(
        'order',
        'Pickup order placed',
        `${created.orderCode} · ${created.customerName} (${totalQuantity} items · ${formatServerPeso(created.totalAmount)} incl. 12% VAT${gcashLabel} · ${created.fulfillmentType === 'dine-in' ? 'Dine-in' : 'Pickup'} ${created.pickupTime})`,
        created.customerName,
      );

      res.status(201).json({
        ok: true,
        manageToken,
        order: serializeOrderForClient(created),
      });
    } catch (err) {
      console.error('POST /api/orders error:', err);
      res.status(500).json({ok: false, error: 'Unable to submit your pickup order right now.'});
    }
  });

  app.get('/api/payment-config', async (_req, res) => {
    try {
      const settings = await readSettingsFromDisk();
      res.json({
        ok: true,
        gcash: settings.gcash,
      });
    } catch (err) {
      console.error('GET /api/payment-config error:', err);
      res.status(500).json({ok: false, error: 'Unable to load payment options.'});
    }
  });

  app.post('/api/orders/lookup', publicWriteRateLimiter, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const orderCode = sanitizeText(body?.orderCode, 20).toUpperCase();
      const manageToken = sanitizeText(body?.manageToken, 80);

      if (!/^BG-P\d{4}$/.test(orderCode) || !manageToken) {
        res.status(400).json({ok: false, error: 'Invalid pickup order lookup credentials.'});
        return;
      }

      const providedHash = Buffer.from(hashToken(manageToken), 'hex');
      const existing = await readOrdersFromDisk();
      const matched = existing.find((o) => o.orderCode === orderCode);
      if (!matched) {
        res.status(404).json({ok: false, error: 'Pickup order not found.'});
        return;
      }

      const storedHash = Buffer.from(matched.manageTokenHash, 'hex');
      if (
        storedHash.length !== providedHash.length ||
        !crypto.timingSafeEqual(storedHash, providedHash)
      ) {
        res.status(403).json({ok: false, error: 'Pickup order verification failed.'});
        return;
      }

      res.json({
        ok: true,
        order: serializeOrderForClient(matched),
      });
    } catch (err) {
      console.error('POST /api/orders/lookup error:', err);
      res.status(500).json({ok: false, error: 'Unable to check pickup order status.'});
    }
  });

  app.patch('/api/orders/:orderCode/gcash', publicWriteRateLimiter, async (req, res) => {
    try {
      const orderCode = sanitizeText(req.params.orderCode, 20).toUpperCase();
      if (!/^BG-P\d{4}$/.test(orderCode)) {
        res.status(400).json({ok: false, error: 'Invalid pickup order code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const manageToken = sanitizeText(body?.manageToken, 80);
      if (!manageToken) {
        res.status(401).json({ok: false, error: 'Missing order verification token.'});
        return;
      }

      const gcashReference = sanitizeText(body?.gcashReference, 24)
        .replace(/\s+/g, '')
        .toUpperCase();
      const gcashSenderName = sanitizeText(body?.gcashSenderName, 60);
      const rawReceipt =
        typeof body?.gcashReceiptDataUrl === 'string'
          ? body.gcashReceiptDataUrl.trim()
          : '';
      let safeReceiptDataUrl = '';
      if (rawReceipt) {
        safeReceiptDataUrl = normalizeSafeQrDataUrl(rawReceipt);
        if (!safeReceiptDataUrl) {
          res.status(400).json({
            ok: false,
            error: 'GCash receipt must be a valid PNG, JPEG, or WebP screenshot under 350 KB.',
          });
          return;
        }
      }

      if (gcashReference && !/^[A-Z0-9-]{6,24}$/.test(gcashReference)) {
        res.status(400).json({
          ok: false,
          error: 'Please enter a valid GCash Reference No. (6 to 24 letters/numbers).',
        });
        return;
      }
      if (!gcashReference && !safeReceiptDataUrl) {
        res.status(400).json({
          ok: false,
          error: 'Please enter your GCash Reference No. or upload your GCash receipt screenshot.',
        });
        return;
      }

      const currentSettings = await readSettingsFromDisk();
      if (!currentSettings.gcash.enabled) {
        res.status(400).json({ok: false, error: 'Pay via GCash is temporarily unavailable.'});
        return;
      }

      const providedHash = Buffer.from(hashToken(manageToken), 'hex');
      type GcashUpdateOutcome =
        | {status: 'not_found'}
        | {status: 'locked'; error: string}
        | {status: 'updated'; order: StoredOrder};
      let outcome = {status: 'not_found'} as GcashUpdateOutcome;

      await withOrderLock(async () => {
        const existing = await readOrdersFromDisk();
        const idx = existing.findIndex((o) => o.orderCode === orderCode);
        if (idx === -1) return;

        const storedHash = Buffer.from(existing[idx].manageTokenHash, 'hex');
        if (
          storedHash.length !== providedHash.length ||
          !crypto.timingSafeEqual(storedHash, providedHash)
        ) {
          return;
        }

        const current = existing[idx];
        if (current.status === 'cancelled' || current.status === 'completed') {
          outcome = {
            status: 'locked',
            error: 'Payment can no longer be updated for completed or cancelled orders.',
          };
          return;
        }
        if (current.paymentStatus === 'verified') {
          outcome = {
            status: 'locked',
            error: 'GCash payment has already been verified by our staff.',
          };
          return;
        }

        const nextOrder: StoredOrder = {
          ...current,
          paymentMethod: 'GCash',
          paymentChannel: 'gcash',
          paymentStatus: 'pending_verification',
          ...(gcashReference ? {gcashReference} : {}),
          ...(gcashSenderName ? {gcashSenderName} : {}),
          ...(safeReceiptDataUrl ? {gcashReceiptDataUrl: safeReceiptDataUrl} : {}),
          updatedAt: new Date().toISOString(),
        };
        existing[idx] = nextOrder;
        await writeOrdersToDisk(existing);
        outcome = {status: 'updated', order: nextOrder};
      });

      if (outcome.status === 'not_found') {
        res.status(404).json({ok: false, error: 'Order not found or could not be verified.'});
        return;
      }
      if (outcome.status === 'locked') {
        res.status(409).json({ok: false, error: outcome.error});
        return;
      }

      void recordActivity(
        'order',
        'GCash payment proof submitted by guest',
        `${orderCode}${gcashReference ? ` · Ref #${gcashReference}` : ''}${safeReceiptDataUrl ? ' · Receipt attached' : ''}`,
        outcome.order.customerName,
      );

      res.json({ok: true, order: serializeOrderForClient(outcome.order)});
    } catch (err) {
      console.error('PATCH /api/orders/:orderCode/gcash error:', err);
      res.status(500).json({ok: false, error: 'Unable to save GCash payment reference.'});
    }
  });

  app.patch('/api/orders/:orderCode/cancel', publicWriteRateLimiter, async (req, res) => {
    try {
      const orderCode = sanitizeText(req.params.orderCode, 20).toUpperCase();
      if (!/^BG-P\d{4}$/.test(orderCode)) {
        res.status(400).json({ok: false, error: 'Invalid pickup order code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const manageToken = sanitizeText(body?.manageToken, 80);
      if (!manageToken) {
        res.status(401).json({ok: false, error: 'Missing order verification token.'});
        return;
      }

      const providedHash = Buffer.from(hashToken(manageToken), 'hex');
      let outcome: 'cancelled' | 'already_cancelled' | 'locked' | 'not_found' = 'not_found';
      let customerName = 'Guest';

      await withOrderLock(async () => {
        const existing = await readOrdersFromDisk();
        const idx = existing.findIndex((o) => o.orderCode === orderCode);
        if (idx === -1) return;

        const storedHash = Buffer.from(existing[idx].manageTokenHash, 'hex');
        if (
          storedHash.length !== providedHash.length ||
          !crypto.timingSafeEqual(storedHash, providedHash)
        ) {
          return;
        }

        customerName = existing[idx].customerName;
        if (existing[idx].status === 'cancelled') {
          outcome = 'already_cancelled';
          return;
        }
        if (existing[idx].status !== 'pending') {
          outcome = 'locked';
          return;
        }
        existing[idx] = {
          ...existing[idx],
          status: 'cancelled',
          updatedAt: new Date().toISOString(),
        };
        await writeOrdersToDisk(existing);
        outcome = 'cancelled';
      });

      if (outcome === 'not_found') {
        res.status(404).json({ok: false, error: 'Order not found or could not be verified.'});
        return;
      }
      if (outcome === 'locked') {
        res.status(409).json({
          ok: false,
          error: 'The kitchen has already started preparing this order. Please call 0920 797 5069.',
        });
        return;
      }

      if (outcome === 'cancelled') {
        void recordActivity(
          'order',
          'Pickup order cancelled by guest',
          `${orderCode} · ${customerName}`,
          customerName,
        );
      }

      res.json({ok: true, status: 'cancelled'});
    } catch (err) {
      console.error('PATCH /api/orders/cancel error:', err);
      res.status(500).json({ok: false, error: 'Unable to cancel order right now.'});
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
      const {token, expiresAt} = issueAdminSessionTokenWithMeta(staff);
      res.status(201).json({ok: true, token, expiresAt, staff: {...staff, expiresAt}});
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

      const requestedRoleRaw = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'staff';
      const requestedRole: StaffRole =
        requestedRoleRaw === 'admin'
          ? 'admin'
          : requestedRoleRaw === 'manager'
            ? 'manager'
            : 'staff';

      const authHeader = req.headers.authorization;
      const rawSession = extractBearerSession(req);
      const envConfigured = getConfiguredEnvPasscode().length > 0;
      if (envConfigured && username === 'admin') {
        res.status(409).json({
          ok: false,
          error: 'The "admin" username is reserved for the environment passcode.',
        });
        return;
      }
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
        if (verifiedSession.role !== 'admin' && verifiedSession.role !== 'manager') {
          res.status(403).json({
            ok: false,
            error: 'Only an admin or manager can create pre-approved staff accounts.',
          });
          return;
        }
        if (verifiedSession.role === 'manager' && requestedRole !== 'staff') {
          res.status(403).json({
            ok: false,
            error: 'Managers can only create staff-level accounts.',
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
        const isAuthenticatedPrivileged = authenticatedAdminSession !== null;

        const accountStatus: StaffAccountStatus =
          isFirstAdminBootstrap || isAuthenticatedPrivileged ? 'approved' : 'pending';

        if (
          accountStatus === 'pending' &&
          store.accounts.filter((acc) => acc.status === 'pending').length >= 15
        ) {
          return {status: 'pending_limit'};
        }

        const assignedRole: StaffRole = isFirstAdminBootstrap
          ? 'admin'
          : authenticatedAdminSession
            ? requestedRole
            : 'staff';

        const salt = crypto.randomBytes(16).toString('hex');
        const derived = await scryptAsync(password, salt);
        const account: StaffAccountRecord = {
          id: crypto.randomUUID(),
          name,
          username,
          role: assignedRole,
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
        `${createdAccount.name} (@${createdAccount.username}, ${createdAccount.role})`,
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

      const issued = registerOutcome.issueToken
        ? issueAdminSessionTokenWithMeta({
            id: safeAccount.id,
            name: safeAccount.name,
            username: safeAccount.username,
            role: safeAccount.role,
          })
        : null;

      res.status(201).json({
        ok: true,
        pendingApproval: createdAccount.status === 'pending',
        token: issued?.token ?? null,
        expiresAt: issued?.expiresAt ?? null,
        staff: issued
          ? {
              id: safeAccount.id,
              name: safeAccount.name,
              username: safeAccount.username,
              role: safeAccount.role,
              expiresAt: issued.expiresAt,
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
      if (rawPassword.length > 128) {
        res.status(400).json({ok: false, error: 'Incorrect username or password.'});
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

      if (username.length > 0) {
        if (username === 'admin' && verifyEnvPasscode(rawPassword)) {
          const staff: StaffSessionInfo = {
            id: 'env-admin',
            name: 'Admin',
            username: 'admin',
            role: 'admin',
          };
          const {token, expiresAt} = issueAdminSessionTokenWithMeta(staff, sessionTtlMs);
          res.json({ok: true, token, expiresAt, staff: {...staff, expiresAt}});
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
            sessionVersion: account.sessionVersion ?? 0,
          };
          const {token, expiresAt} = issueAdminSessionTokenWithMeta(staff, sessionTtlMs);
          res.json({ok: true, token, expiresAt, staff: {...staff, expiresAt}});
          return;
        }
        res.status(401).json({ok: false, error: 'Incorrect username or password.'});
        return;
      }

      if (verifyEnvPasscode(rawPassword)) {
        const staff: StaffSessionInfo = {
          id: 'env-admin',
          name: 'Admin',
          username: 'admin',
          role: 'admin',
        };
        const {token, expiresAt} = issueAdminSessionTokenWithMeta(staff, sessionTtlMs);
        res.json({ok: true, token, expiresAt, staff: {...staff, expiresAt}});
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
            sessionVersion: onlyAccount.sessionVersion ?? 0,
          };
          const {token, expiresAt} = issueAdminSessionTokenWithMeta(staff, sessionTtlMs);
          res.json({ok: true, token, expiresAt, staff: {...staff, expiresAt}});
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

  app.get('/api/admin/me', requireAdminAuth, (req, res) => {
    const currentStaff = (req as AuthenticatedStaffRequest).staffSession ?? null;
    res.json({
      ok: true,
      staff: currentStaff,
      expiresAt: currentStaff?.expiresAt ?? null,
    });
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
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession;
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

      const outcome = await withAdminLock(async (): Promise<
        | {status: 'updated'; account: StaffAccountRecord}
        | {status: 'wrong_password' | 'not_found'}
      > => {
        const store = await readAdminStoreFromDisk();
        const idx = store.accounts.findIndex((acc) => acc.id === currentStaff.id);
        if (idx === -1) return {status: 'not_found'};

        const target = store.accounts[idx];
        const ok = await verifyScryptPassword(currentPassword, target.salt, target.hash);
        if (!ok) return {status: 'wrong_password'};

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
          sessionVersion: (target.sessionVersion ?? 0) + 1,
        };
        const nextAccounts = [...store.accounts];
        nextAccounts[idx] = updated;
        await writeAdminStoreToDisk({accounts: nextAccounts});
        return {status: 'updated', account: updated};
      });

      if (outcome.status !== 'updated') {
        if (outcome.status === 'not_found') {
          res.status(404).json({ok: false, error: 'Staff account not found.'});
          return;
        }
        res.status(401).json({ok: false, error: 'Current password is incorrect.'});
        return;
      }

      const {token: refreshedToken, expiresAt} = issueAdminSessionTokenWithMeta({
        id: outcome.account.id,
        name: outcome.account.name,
        username: outcome.account.username,
        role: outcome.account.role,
        sessionVersion: outcome.account.sessionVersion ?? 0,
      });

      void recordActivity(
        'team',
        'Password updated',
        `${currentStaff.name} (@${currentStaff.username}) changed their password`,
        currentStaff.name,
      );

      res.json({ok: true, token: refreshedToken, expiresAt});
    } catch (err) {
      console.error('POST /api/admin/change-password error:', err);
      res.status(500).json({ok: false, error: 'Unable to update password right now.'});
    }
  });

  app.get('/api/admin/overview', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession ?? null;
      const isPrivileged = currentStaff?.role === 'admin' || currentStaff?.role === 'manager';
      const todayIso = getTodayManilaIso();

      const [
        reservations,
        cateringReservations,
        orders,
        reviews,
        store,
        activity,
        settings,
        inventory,
        productOverrides,
        sales,
        attendance,
        announcements,
      ] = await Promise.all([
        readReservationsFromDisk(),
        readCateringReservationsFromDisk(),
        readOrdersFromDisk(),
        readReviewsFromDisk(),
        readAdminStoreFromDisk(),
        readActivityFromDisk(),
        readSettingsFromDisk(),
        readInventoryFromDisk(),
        readProductOverridesFromDisk(),
        readSalesFromDisk(),
        readAttendanceFromDisk(),
        readAnnouncementsFromDisk(),
      ]);

      const safeReservations = reservations.map((r) => serializePublicReservation(r));
      const safeCateringReservations = cateringReservations.map((r) =>
        serializePublicCateringReservation(r),
      );

      const safeOrders = orders.map((o) => serializeOrderForClient(o));

      const safeReviews = reviews.map((r) => ({
        id: r.id,
        name: r.name,
        rating: r.rating,
        comment: r.comment,
        date: r.date,
        ...(r.dish ? {dish: r.dish} : {}),
      }));

      // Enforce RBAC field-level scoping so regular staff do not receive pending resets/applications
      const safeAccounts = isPrivileged
        ? store.accounts.map((acc) => ({
            id: acc.id,
            name: acc.name,
            username: acc.username,
            role: acc.role,
            status: acc.status,
            hasPendingReset: Boolean(acc.pendingPasswordHash && acc.pendingPasswordSalt),
            resetRequestedAt: acc.resetRequestedAt ?? null,
            createdAt: acc.createdAt,
          }))
        : store.accounts
            .filter((acc) => acc.status === 'approved')
            .map((acc) => ({
              id: acc.id,
              name: acc.name,
              username: acc.username,
              role: acc.role,
              status: acc.status,
              createdAt: acc.createdAt,
            }));

      const visibleSales = isPrivileged
        ? sales
        : sales.filter((s) => s.saleDate === todayIso);

      const visibleAttendance = isPrivileged
        ? attendance
        : attendance.filter((a) => a.staffId === currentStaff?.id);

      const sortedAnnouncements = [...announcements].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });

      const salesReport = isPrivileged ? computeDailySalesReport(orders, sales) : null;

      res.json({
        ok: true,
        currentStaff,
        expiresAt: currentStaff?.expiresAt ?? null,
        staffAccounts: safeAccounts,
        reservations: safeReservations,
        cateringReservations: safeCateringReservations,
        reservationSettings: {maxTablesPerSlot: settings.maxTablesPerSlot},
        gcashSettings: settings.gcash,
        orders: safeOrders,
        reviews: safeReviews,
        inventory,
        productOverrides,
        sales: visibleSales,
        attendance: visibleAttendance,
        announcements: sortedAnnouncements,
        salesReport,
        activity: activity.slice(0, 150),
      });
    } catch (err) {
      console.error('GET /api/admin/overview error:', err);
      res.status(500).json({ok: false, error: 'Unable to load staff overview.'});
    }
  });

  app.patch(
    '/api/admin/settings',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession;
        const body = req.body as Record<string, unknown> | undefined;

        const hasLimit = body && 'maxTablesPerSlot' in body;
        const hasGcash = body && 'gcashSettings' in body;

        if (!hasLimit && !hasGcash) {
          res.status(400).json({ok: false, error: 'No settings update provided.'});
          return;
        }

        let validatedLimit: number | null = null;
        if (hasLimit) {
          const rawLimit =
            typeof body?.maxTablesPerSlot === 'number'
              ? body.maxTablesPerSlot
              : typeof body?.maxTablesPerSlot === 'string'
                ? Number(body.maxTablesPerSlot)
                : NaN;

          if (
            !Number.isInteger(rawLimit) ||
            rawLimit < MIN_TABLES_PER_SLOT ||
            rawLimit > MAX_TABLES_PER_SLOT
          ) {
            res.status(400).json({
              ok: false,
              error: `Tables per slot must be a whole number between ${MIN_TABLES_PER_SLOT} and ${MAX_TABLES_PER_SLOT}.`,
            });
            return;
          }
          validatedLimit = rawLimit;
        }

        let validatedGcash: GCashPaymentSettings | null = null;
        if (hasGcash) {
          const rawGcash = body?.gcashSettings as Record<string, unknown> | undefined;
          if (!rawGcash || typeof rawGcash !== 'object' || Array.isArray(rawGcash)) {
            res.status(400).json({ok: false, error: 'Invalid GCash settings payload.'});
            return;
          }
          const accountName = sanitizeText(rawGcash.accountName, 60);
          if (accountName.length < 2) {
            res.status(400).json({ok: false, error: 'GCash account name is required.'});
            return;
          }
          const rawMobile = sanitizeText(rawGcash.mobileNumber, 24);
          const mobileDigits = rawMobile.replace(/\D/g, '');
          if (!/^(09\d{9}|639\d{9}|9\d{9})$/.test(mobileDigits)) {
            res.status(400).json({
              ok: false,
              error: 'Please enter a valid PH GCash mobile number (e.g. 0920 797 5069).',
            });
            return;
          }
          const rawQr = typeof rawGcash.qrDataUrl === 'string' ? rawGcash.qrDataUrl.trim() : '';
          let safeQr = '';
          if (rawQr) {
            safeQr = normalizeSafeQrDataUrl(rawQr);
            if (!safeQr) {
              res.status(400).json({
                ok: false,
                error: 'GCash QR must be a valid PNG, JPEG, or WebP image under 350 KB.',
              });
              return;
            }
          }
          validatedGcash = {
            enabled: Boolean(rawGcash.enabled),
            accountName,
            mobileNumber: normalizeGcashMobile(rawMobile),
            qrDataUrl: safeQr,
          };
        }

        const updatedSettings = await withSettingsLock(async () => {
          const current = await readSettingsFromDisk();
          const next: ReservationSettings & {gcash: GCashPaymentSettings} = {
            maxTablesPerSlot: validatedLimit ?? current.maxTablesPerSlot,
            gcash: validatedGcash ?? current.gcash,
          };
          await writeSettingsToDisk(next);
          return next;
        });

        if (validatedLimit !== null) {
          void recordActivity(
            'settings',
            'Reservation slot limit updated',
            `${updatedSettings.maxTablesPerSlot} tables per time slot`,
            currentStaff?.name ?? 'Staff',
          );
        }
        if (validatedGcash !== null) {
          void recordActivity(
            'settings',
            'GCash payment settings updated',
            `${updatedSettings.gcash.enabled ? 'Enabled' : 'Disabled'} · ${updatedSettings.gcash.accountName} (${updatedSettings.gcash.mobileNumber})`,
            currentStaff?.name ?? 'Staff',
          );
        }

        res.json({
          ok: true,
          reservationSettings: {maxTablesPerSlot: updatedSettings.maxTablesPerSlot},
          gcashSettings: updatedSettings.gcash,
        });
      } catch (err) {
        console.error('PATCH /api/admin/settings error:', err);
        res.status(500).json({ok: false, error: 'Unable to update settings right now.'});
      }
    },
  );

  app.patch(
    '/api/admin/staff/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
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
          action !== 'set-password' &&
          action !== 'set-role'
        ) {
          res.status(400).json({ok: false, error: 'Invalid staff management action.'});
          return;
        }

        let targetRoleAssign: StaffRole = 'staff';
        if (action === 'set-role') {
          const rawRole = body?.role;
          if (rawRole !== 'admin' && rawRole !== 'manager' && rawRole !== 'staff') {
            res.status(400).json({ok: false, error: 'Invalid staff role.'});
            return;
          }
          if (currentStaff.role !== 'admin') {
            res.status(403).json({
              ok: false,
              error: 'Only Admin accounts can change staff roles.',
            });
            return;
          }
          targetRoleAssign = rawRole;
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

        const envConfigured = getConfiguredEnvPasscode().length > 0;

        const outcome = await withAdminLock(async (): Promise<
          | {status: 'updated'; account: StaffAccountRecord; skipAudit?: boolean}
          | {status: 'rejected'; targetLabel: string}
          | {
              status:
                | 'not_found'
                | 'not_pending'
                | 'not_approved'
                | 'no_pending_reset'
                | 'forbidden_manager'
                | 'last_admin';
            }
        > => {
          const store = await readAdminStoreFromDisk();
          const idx = store.accounts.findIndex((acc) => acc.id === accountId);
          if (idx === -1) return {status: 'not_found'};

          const target = store.accounts[idx];

          // Managers can manage staff-level accounts only; cannot modify admin/manager accounts
          if (currentStaff.role === 'manager' && target.role !== 'staff') {
            return {status: 'forbidden_manager'};
          }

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

          if (action === 'set-role') {
            if (target.role === targetRoleAssign) {
              return {status: 'updated', account: target, skipAudit: true};
            }
            if (
              target.role === 'admin' &&
              targetRoleAssign !== 'admin' &&
              !envConfigured &&
              !store.accounts.some(
                (acc) => acc.id !== target.id && acc.role === 'admin' && acc.status === 'approved',
              )
            ) {
              return {status: 'last_admin'};
            }
            const updated: StaffAccountRecord = {
              ...target,
              role: targetRoleAssign,
              sessionVersion: (target.sessionVersion ?? 0) + 1,
            };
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
              sessionVersion: (target.sessionVersion ?? 0) + 1,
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
              ...(typeof target.sessionVersion === 'number'
                ? {sessionVersion: target.sessionVersion}
                : {}),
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
              sessionVersion: (target.sessionVersion ?? 0) + 1,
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

        if (outcome.status === 'forbidden_manager') {
          res.status(403).json({
            ok: false,
            error: 'Managers cannot modify Admin or Manager accounts.',
          });
          return;
        }
        if (outcome.status === 'last_admin') {
          res.status(400).json({
            ok: false,
            error: 'Cannot demote the only remaining Admin account.',
          });
          return;
        }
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
              'set-role': `Role changed to ${outcome.account.role}`,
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
    },
  );

  app.delete(
    '/api/admin/staff/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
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
          async (): Promise<'deleted' | 'not_found' | 'last_admin' | 'forbidden_manager'> => {
            const store = await readAdminStoreFromDisk();
            const target = store.accounts.find((acc) => acc.id === accountId);
            if (!target) return 'not_found';

            if (currentStaff.role === 'manager' && target.role !== 'staff') {
              return 'forbidden_manager';
            }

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

        if (outcome === 'forbidden_manager') {
          res.status(403).json({
            ok: false,
            error: 'Managers can only remove Staff-tier accounts.',
          });
          return;
        }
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
    },
  );

  app.patch('/api/admin/reservations/:referenceCode', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession;
      const referenceCode = sanitizeText(req.params.referenceCode, 16).toUpperCase();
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
      let statusChanged = false;
      let guestName = '';
      await withReservationLock(async () => {
        const existing = await readReservationsFromDisk();
        const idx = existing.findIndex((r) => r.referenceCode === referenceCode);
        if (idx === -1) return;
        guestName = existing[idx].name;
        found = true;
        if (existing[idx].status === nextStatus) return;
        existing[idx] = {...existing[idx], status: nextStatus};
        await writeReservationsToDisk(existing);
        statusChanged = true;
      });

      if (!found) {
        res.status(404).json({ok: false, error: 'Reservation not found.'});
        return;
      }

      if (statusChanged) {
        void recordActivity(
          'reservation',
          nextStatus === 'cancelled' ? 'Reservation cancelled by staff' : 'Reservation restored',
          `${referenceCode} · ${guestName}`,
          currentStaff?.name ?? 'Staff',
        );
      }

      res.json({ok: true, status: nextStatus});
    } catch (err) {
      console.error('PATCH /api/admin/reservations error:', err);
      res.status(500).json({ok: false, error: 'Unable to update reservation status.'});
    }
  });

  app.patch('/api/admin/catering-reservations/:referenceCode', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession;
      const referenceCode = sanitizeText(req.params.referenceCode, 16).toUpperCase();
      if (!/^CAT-\d{4}$/.test(referenceCode)) {
        res.status(400).json({ok: false, error: 'Invalid catering reference code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const nextStatus = body?.status;
      if (nextStatus !== 'pending' && nextStatus !== 'confirmed' && nextStatus !== 'cancelled') {
        res.status(400).json({ok: false, error: 'Invalid catering reservation status.'});
        return;
      }

      let found = false;
      let statusChanged = false;
      let guestName = '';
      await withCateringLock(async () => {
        const existing = await readCateringReservationsFromDisk();
        const idx = existing.findIndex((r) => r.referenceCode === referenceCode);
        if (idx === -1) return;
        guestName = existing[idx].name;
        found = true;
        if (existing[idx].status === nextStatus) return;
        existing[idx] = {...existing[idx], status: nextStatus};
        await writeCateringReservationsToDisk(existing);
        statusChanged = true;
      });

      if (!found) {
        res.status(404).json({ok: false, error: 'Catering reservation not found.'});
        return;
      }

      if (statusChanged) {
        void recordActivity(
          'reservation',
          nextStatus === 'confirmed'
            ? 'Catering reservation confirmed by staff'
            : nextStatus === 'cancelled'
              ? 'Catering reservation cancelled by staff'
              : 'Catering reservation set to pending',
          `${referenceCode} · ${guestName}`,
          currentStaff?.name ?? 'Staff',
        );
      }

      res.json({ok: true, status: nextStatus});
    } catch (err) {
      console.error('PATCH /api/admin/catering-reservations error:', err);
      res.status(500).json({ok: false, error: 'Unable to update catering reservation status.'});
    }
  });

  app.patch('/api/admin/orders/:orderCode', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession;
      const orderCode = sanitizeText(req.params.orderCode, 20).toUpperCase();
      if (!/^BG-P\d{4}$/.test(orderCode)) {
        res.status(400).json({ok: false, error: 'Invalid pickup order code.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      const hasStatus = body !== undefined && 'status' in body;
      const hasPaymentStatus = body !== undefined && 'paymentStatus' in body;

      if (!hasStatus && !hasPaymentStatus) {
        res.status(400).json({ok: false, error: 'No order update specified.'});
        return;
      }

      const nextStatus = hasStatus ? (body?.status as PickupOrderStatus) : undefined;
      if (hasStatus && (!nextStatus || !VALID_ORDER_STATUSES.has(nextStatus))) {
        res.status(400).json({ok: false, error: 'Invalid pickup order status.'});
        return;
      }

      const VALID_PAYMENT_STATUSES = new Set<PaymentVerificationStatus>([
        'pay_at_counter',
        'pending_verification',
        'verified',
        'unverified',
      ]);
      const nextPaymentStatus = hasPaymentStatus
        ? (body?.paymentStatus as PaymentVerificationStatus)
        : undefined;
      if (hasPaymentStatus && (!nextPaymentStatus || !VALID_PAYMENT_STATUSES.has(nextPaymentStatus))) {
        res.status(400).json({ok: false, error: 'Invalid payment verification status.'});
        return;
      }

      let found = false;
      let statusChanged = false;
      let paymentChanged = false;
      let updatedOrder: StoredOrder | null = null;

      await withOrderLock(async () => {
        const existing = await readOrdersFromDisk();
        const idx = existing.findIndex((o) => o.orderCode === orderCode);
        if (idx === -1) return;
        found = true;
        const prev = existing[idx];
        const nowIso = new Date().toISOString();
        let nextRecord = {...prev};

        if (nextStatus && prev.status !== nextStatus) {
          nextRecord.status = nextStatus;
          statusChanged = true;
        }
        if (nextPaymentStatus && prev.paymentStatus !== nextPaymentStatus) {
          nextRecord.paymentStatus = nextPaymentStatus;
          if (nextPaymentStatus === 'verified') {
            nextRecord.paymentVerifiedAt = nowIso;
            nextRecord.paymentVerifiedBy = currentStaff?.name ?? 'Staff';
          } else if (nextPaymentStatus === 'unverified' || nextPaymentStatus === 'pending_verification') {
            delete nextRecord.paymentVerifiedAt;
            delete nextRecord.paymentVerifiedBy;
          }
          paymentChanged = true;
        }

        if (statusChanged || paymentChanged) {
          nextRecord.updatedAt = nowIso;
          existing[idx] = nextRecord;
          await writeOrdersToDisk(existing);
        }
        updatedOrder = nextRecord;
      });

      if (!found || !updatedOrder) {
        res.status(404).json({ok: false, error: 'Pickup order not found.'});
        return;
      }

      const finalized = updatedOrder as StoredOrder;
      if (statusChanged && nextStatus) {
        const labelMap: Record<PickupOrderStatus, string> = {
          pending: 'Order marked pending',
          preparing: 'Order started on grill',
          ready: 'Order ready for pickup',
          completed: 'Order completed',
          cancelled: 'Order cancelled by staff',
        };
        void recordActivity(
          'order',
          labelMap[nextStatus],
          `${orderCode} · ${finalized.customerName}`,
          currentStaff?.name ?? 'Staff',
        );
      }
      if (paymentChanged && nextPaymentStatus) {
        const payLabel =
          nextPaymentStatus === 'verified'
            ? 'GCash payment verified'
            : nextPaymentStatus === 'unverified'
              ? 'GCash payment flagged unverified'
              : 'Order payment status updated';
        void recordActivity(
          'order',
          payLabel,
          `${orderCode} · ${finalized.customerName}${finalized.gcashReference ? ` · Ref #${finalized.gcashReference}` : ''}`,
          currentStaff?.name ?? 'Staff',
        );
      }

      res.json({
        ok: true,
        status: finalized.status,
        paymentStatus: finalized.paymentStatus ?? 'pay_at_counter',
        paymentVerifiedAt: finalized.paymentVerifiedAt,
        paymentVerifiedBy: finalized.paymentVerifiedBy,
        updatedAt: finalized.updatedAt,
      });
    } catch (err) {
      console.error('PATCH /api/admin/orders error:', err);
      res.status(500).json({ok: false, error: 'Unable to update pickup order.'});
    }
  });

  app.delete(
    '/api/admin/reviews/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession;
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
    },
  );

  // ---------- Inventory Management API ----------
  app.get('/api/admin/inventory', requireAdminAuth, async (_req, res) => {
    try {
      const items = await readInventoryFromDisk();
      res.json({ok: true, items});
    } catch (err) {
      console.error('GET /api/admin/inventory error:', err);
      res.status(500).json({ok: false, error: 'Unable to load inventory.'});
    }
  });

  app.post(
    '/api/admin/inventory',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const body = req.body as Record<string, unknown> | undefined;
        const sku = sanitizeText(body?.sku, 24).toUpperCase();
        const name = sanitizeText(body?.name, 80);
        const category = sanitizeText(body?.category, 40) || 'Pantry';
        const unit = sanitizeText(body?.unit, 20) || 'pcs';
        const supplier = sanitizeText(body?.supplier, 60) || 'Local Supplier';
        const stockQty = Number(body?.stockQty);
        const reorderLevel = Number(body?.reorderLevel);
        const unitCost = Number(body?.unitCost);

        if (!sku || name.length < 2) {
          res.status(400).json({ok: false, error: 'SKU and item name are required.'});
          return;
        }
        if (
          !Number.isFinite(stockQty) ||
          stockQty < 0 ||
          stockQty > 100000 ||
          !Number.isFinite(reorderLevel) ||
          reorderLevel < 0 ||
          reorderLevel > 10000 ||
          !Number.isFinite(unitCost) ||
          unitCost < 0 ||
          unitCost > 1000000
        ) {
          res.status(400).json({ok: false, error: 'Invalid stock quantity, reorder level, or unit cost.'});
          return;
        }

        const outcome = await withInventoryLock(async (): Promise<
          {ok: true; item: InventoryItemRecord} | {ok: false; reason: 'duplicate' | 'limit'}
        > => {
          const items = await readInventoryFromDisk();
          if (items.length >= 200) return {ok: false, reason: 'limit'};
          if (items.some((i) => i.sku.toUpperCase() === sku)) {
            return {ok: false, reason: 'duplicate'};
          }
          const created: InventoryItemRecord = {
            id: `inv-${crypto.randomUUID()}`,
            sku,
            name,
            category,
            unit,
            stockQty: Math.round(stockQty * 100) / 100,
            reorderLevel: Math.round(reorderLevel * 100) / 100,
            unitCost: Math.round(unitCost * 100) / 100,
            supplier,
            updatedAt: new Date().toISOString(),
            updatedBy: currentStaff.name,
          };
          await writeInventoryToDisk([created, ...items]);
          return {ok: true, item: created};
        });

        if (!outcome.ok) {
          res.status(outcome.reason === 'duplicate' ? 409 : 400).json({
            ok: false,
            error:
              outcome.reason === 'duplicate'
                ? 'An inventory item with that SKU already exists.'
                : 'Maximum inventory item limit reached.',
          });
          return;
        }

        void recordActivity(
          'inventory',
          'Inventory item added',
          `${outcome.item.sku} · ${outcome.item.name} (${outcome.item.stockQty} ${outcome.item.unit})`,
          currentStaff.name,
        );
        res.status(201).json({ok: true, item: outcome.item});
      } catch (err) {
        console.error('POST /api/admin/inventory error:', err);
        res.status(500).json({ok: false, error: 'Unable to create inventory item.'});
      }
    },
  );

  app.patch('/api/admin/inventory/:id', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
      const itemId = sanitizeText(req.params.id, 80);
      if (!itemId) {
        res.status(400).json({ok: false, error: 'Invalid inventory ID.'});
        return;
      }
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ok: false, error: 'Invalid update payload.'});
        return;
      }

      const isManagerOrAdmin = currentStaff.role === 'admin' || currentStaff.role === 'manager';
      const hasMetadataChange =
        body.name !== undefined ||
        body.sku !== undefined ||
        body.category !== undefined ||
        body.unit !== undefined ||
        body.reorderLevel !== undefined ||
        body.unitCost !== undefined ||
        body.supplier !== undefined;

      if (!isManagerOrAdmin && hasMetadataChange) {
        res.status(403).json({
          ok: false,
          error: 'Only Admin or Manager accounts can edit SKU pricing or reorder thresholds.',
        });
        return;
      }

      const outcome = await withInventoryLock(async (): Promise<
        {ok: true; item: InventoryItemRecord} | {ok: false; reason: 'not_found' | 'invalid' | 'duplicate'}
      > => {
        const items = await readInventoryFromDisk();
        const idx = items.findIndex((i) => i.id === itemId);
        if (idx === -1) return {ok: false, reason: 'not_found'};

        const current = items[idx];
        let nextSku = current.sku;
        if (isManagerOrAdmin && typeof body.sku === 'string') {
          const cleanedSku = sanitizeText(body.sku, 24).toUpperCase();
          if (!cleanedSku) return {ok: false, reason: 'invalid'};
          if (items.some((i) => i.id !== itemId && i.sku.toUpperCase() === cleanedSku)) {
            return {ok: false, reason: 'duplicate'};
          }
          nextSku = cleanedSku;
        }

        let nextQty = current.stockQty;
        if (typeof body.delta === 'number' && Number.isFinite(body.delta)) {
          nextQty = Math.max(0, Math.min(100000, Math.round((current.stockQty + body.delta) * 100) / 100));
        } else if (typeof body.stockQty === 'number' && Number.isFinite(body.stockQty)) {
          if (body.stockQty < 0 || body.stockQty > 100000) return {ok: false, reason: 'invalid'};
          nextQty = Math.round(body.stockQty * 100) / 100;
        }

        const updated: InventoryItemRecord = {
          ...current,
          sku: nextSku,
          stockQty: nextQty,
          name: isManagerOrAdmin && typeof body.name === 'string' && sanitizeText(body.name, 80)
            ? sanitizeText(body.name, 80)
            : current.name,
          category: isManagerOrAdmin && typeof body.category === 'string' && sanitizeText(body.category, 40)
            ? sanitizeText(body.category, 40)
            : current.category,
          unit: isManagerOrAdmin && typeof body.unit === 'string' && sanitizeText(body.unit, 20)
            ? sanitizeText(body.unit, 20)
            : current.unit,
          supplier: isManagerOrAdmin && typeof body.supplier === 'string'
            ? sanitizeText(body.supplier, 60) || current.supplier
            : current.supplier,
          reorderLevel:
            isManagerOrAdmin && typeof body.reorderLevel === 'number' && body.reorderLevel >= 0 && body.reorderLevel <= 10000
              ? Math.round(body.reorderLevel * 100) / 100
              : current.reorderLevel,
          unitCost:
            isManagerOrAdmin && typeof body.unitCost === 'number' && body.unitCost >= 0 && body.unitCost <= 1000000
              ? Math.round(body.unitCost * 100) / 100
              : current.unitCost,
          updatedAt: new Date().toISOString(),
          updatedBy: currentStaff.name,
        };

        const nextItems = [...items];
        nextItems[idx] = updated;
        await writeInventoryToDisk(nextItems);
        return {ok: true, item: updated};
      });

      if (!outcome.ok) {
        const statusCode =
          outcome.reason === 'not_found' ? 404 : outcome.reason === 'duplicate' ? 409 : 400;
        const message =
          outcome.reason === 'not_found'
            ? 'Inventory item not found.'
            : outcome.reason === 'duplicate'
              ? 'An inventory item with that SKU already exists.'
              : 'Invalid stock value.';
        res.status(statusCode).json({
          ok: false,
          error: message,
        });
        return;
      }

      void recordActivity(
        'inventory',
        'Stock count updated',
        `${outcome.item.name}: ${outcome.item.stockQty} ${outcome.item.unit}`,
        currentStaff.name,
      );
      res.json({ok: true, item: outcome.item});
    } catch (err) {
      console.error('PATCH /api/admin/inventory error:', err);
      res.status(500).json({ok: false, error: 'Unable to update inventory item.'});
    }
  });

  app.delete(
    '/api/admin/inventory/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const itemId = sanitizeText(req.params.id, 80);
        if (!itemId) {
          res.status(400).json({ok: false, error: 'Invalid inventory ID.'});
          return;
        }
        let removedName = '';
        await withInventoryLock(async () => {
          const items = await readInventoryFromDisk();
          const target = items.find((i) => i.id === itemId);
          if (!target) return;
          removedName = `${target.sku} · ${target.name}`;
          await writeInventoryToDisk(items.filter((i) => i.id !== itemId));
        });
        if (!removedName) {
          res.status(404).json({ok: false, error: 'Inventory item not found.'});
          return;
        }
        void recordActivity('inventory', 'Inventory item removed', removedName, currentStaff.name);
        res.json({ok: true});
      } catch (err) {
        console.error('DELETE /api/admin/inventory error:', err);
        res.status(500).json({ok: false, error: 'Unable to remove inventory item.'});
      }
    },
  );

  // ---------- Product Management API ----------
  app.get('/api/admin/products', requireAdminAuth, async (_req, res) => {
    try {
      const overrides = await readProductOverridesFromDisk();
      const catalog = Array.from(DISH_BY_ID.values()).map((dish) => ({
        ...dish,
        override: overrides[dish.id] ?? null,
      }));
      res.json({ok: true, products: catalog, overrides});
    } catch (err) {
      console.error('GET /api/admin/products error:', err);
      res.status(500).json({ok: false, error: 'Unable to load product catalog.'});
    }
  });

  app.patch('/api/admin/products/:dishId', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
      const dishId = sanitizeText(req.params.dishId, 100);
      const dish = DISH_BY_ID.get(dishId);
      if (!dish) {
        res.status(404).json({ok: false, error: 'Menu product not found.'});
        return;
      }

      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ok: false, error: 'Invalid product payload.'});
        return;
      }

      const isManagerOrAdmin = currentStaff.role === 'admin' || currentStaff.role === 'manager';
      if (!isManagerOrAdmin && (body.featured !== undefined || body.priceOverride !== undefined)) {
        res.status(403).json({
          ok: false,
          error: 'Only Admin or Manager accounts can modify pricing or featured product status.',
        });
        return;
      }

      const rawStatus = body.status;
      if (
        rawStatus !== undefined &&
        rawStatus !== 'available' &&
        rawStatus !== 'low_stock' &&
        rawStatus !== 'unavailable'
      ) {
        res.status(400).json({ok: false, error: 'Invalid product availability status.'});
        return;
      }

      let parsedPriceOverride: number | null | undefined = undefined;
      if (body.priceOverride === null) {
        parsedPriceOverride = null;
      } else if (typeof body.priceOverride === 'number') {
        if (!Number.isFinite(body.priceOverride) || body.priceOverride < 1 || body.priceOverride > 50000) {
          res.status(400).json({ok: false, error: 'Price override must be between ₱1 and ₱50,000.'});
          return;
        }
        parsedPriceOverride = Math.round(body.priceOverride);
      }

      const saved = await withProductsLock(async () => {
        const overrides = await readProductOverridesFromDisk();
        const prev = overrides[dishId] ?? {
          status: 'available' as ProductAvailabilityStatus,
          featured: false,
          priceOverride: null,
          staffNote: '',
          updatedAt: new Date().toISOString(),
          updatedBy: currentStaff.name,
        };
        const next: ProductOverrideRecord = {
          status: (rawStatus as ProductAvailabilityStatus | undefined) ?? prev.status,
          featured:
            isManagerOrAdmin && typeof body.featured === 'boolean' ? body.featured : prev.featured,
          priceOverride:
            isManagerOrAdmin && parsedPriceOverride !== undefined
              ? parsedPriceOverride
              : prev.priceOverride,
          staffNote:
            typeof body.staffNote === 'string' ? sanitizeText(body.staffNote, 120) : prev.staffNote,
          updatedAt: new Date().toISOString(),
          updatedBy: currentStaff.name,
        };
        const updatedMap = {...overrides, [dishId]: next};
        await writeProductOverridesToDisk(updatedMap);
        return next;
      });

      void recordActivity(
        'product',
        'Product status updated',
        `${dish.name} → ${saved.status.replace('_', ' ')}`,
        currentStaff.name,
      );
      res.json({ok: true, dishId, override: saved});
    } catch (err) {
      console.error('PATCH /api/admin/products error:', err);
      res.status(500).json({ok: false, error: 'Unable to update product status.'});
    }
  });

  // ---------- Sales & Reports API ----------
  app.get('/api/admin/sales', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
      const sales = await readSalesFromDisk();
      const todayIso = getTodayManilaIso();
      const visible =
        currentStaff.role === 'admin' || currentStaff.role === 'manager'
          ? sales
          : sales.filter((s) => s.saleDate === todayIso);
      res.json({ok: true, sales: visible});
    } catch (err) {
      console.error('GET /api/admin/sales error:', err);
      res.status(500).json({ok: false, error: 'Unable to load sales records.'});
    }
  });

  app.post('/api/admin/sales', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
      const body = req.body as Record<string, unknown> | undefined;
      const channel = body?.channel;
      if (channel !== 'dine-in' && channel !== 'walk-in' && channel !== 'delivery') {
        res.status(400).json({ok: false, error: 'Invalid sale channel.'});
        return;
      }

      const customerLabel = sanitizeText(body?.customerLabel, 60) || 'Walk-in Guest';
      const itemsSummary = sanitizeText(body?.itemsSummary, 160);
      if (itemsSummary.length < 2) {
        res.status(400).json({ok: false, error: 'Please describe the items sold.'});
        return;
      }

      const amount = Number(body?.amount);
      if (!Number.isFinite(amount) || amount < 1 || amount > 500000) {
        res.status(400).json({ok: false, error: 'Sale amount must be between ₱1 and ₱500,000.'});
        return;
      }

      const paymentMethod = body?.paymentMethod;
      if (
        paymentMethod !== 'Cash' &&
        paymentMethod !== 'GCash' &&
        paymentMethod !== 'Card' &&
        paymentMethod !== 'Bank Transfer'
      ) {
        res.status(400).json({ok: false, error: 'Invalid payment method.'});
        return;
      }

      const rawSaleDate = typeof body?.saleDate === 'string' ? body.saleDate.trim() : '';
      const saleDate = isValidIsoDate(rawSaleDate) ? rawSaleDate : getTodayManilaIso();

      const created = await withSalesLock(async () => {
        const existing = await readSalesFromDisk();
        const maxReceiptSuffix = existing.reduce((max, s) => {
          const match = /^BG-S(\d+)$/.exec(s.receiptNo);
          const num = match ? Number.parseInt(match[1], 10) : 0;
          return Number.isFinite(num) && num > max ? num : max;
        }, 1000);
        const receiptNo = `BG-S${String(maxReceiptSuffix + 1)}`;
        const entry: ManualSaleRecord = {
          id: `sale-${crypto.randomUUID()}`,
          receiptNo,
          channel,
          customerLabel,
          itemsSummary,
          amount: Math.round(amount),
          paymentMethod,
          status: 'paid',
          saleDate,
          recordedBy: currentStaff.name,
          createdAt: new Date().toISOString(),
        };
        await writeSalesToDisk([entry, ...existing].slice(0, 500));
        return entry;
      });

      void recordActivity(
        'sale',
        'POS sale recorded',
        `${created.receiptNo} · ${created.customerLabel} (₱${created.amount})`,
        currentStaff.name,
      );
      res.status(201).json({ok: true, sale: created});
    } catch (err) {
      console.error('POST /api/admin/sales error:', err);
      res.status(500).json({ok: false, error: 'Unable to record sale.'});
    }
  });

  app.patch(
    '/api/admin/sales/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const saleId = sanitizeText(req.params.id, 80);
        const status = req.body?.status;
        if (!saleId || (status !== 'paid' && status !== 'voided')) {
          res.status(400).json({ok: false, error: 'Invalid sale status update.'});
          return;
        }

        let updatedSale: ManualSaleRecord | null = null;
        await withSalesLock(async () => {
          const existing = await readSalesFromDisk();
          const idx = existing.findIndex((s) => s.id === saleId);
          if (idx === -1) return;
          updatedSale = {...existing[idx], status};
          const next = [...existing];
          next[idx] = updatedSale;
          await writeSalesToDisk(next);
        });

        if (!updatedSale) {
          res.status(404).json({ok: false, error: 'Sale record not found.'});
          return;
        }

        const finalizedSale = updatedSale as ManualSaleRecord;
        void recordActivity(
          'sale',
          status === 'voided' ? 'POS sale voided' : 'POS sale restored',
          `${finalizedSale.receiptNo} · ₱${finalizedSale.amount}`,
          currentStaff.name,
        );
        res.json({ok: true, sale: finalizedSale});
      } catch (err) {
        console.error('PATCH /api/admin/sales error:', err);
        res.status(500).json({ok: false, error: 'Unable to update sale record.'});
      }
    },
  );

  app.get(
    '/api/admin/reports',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const startDate =
          typeof req.query.startDate === 'string' && isValidIsoDate(req.query.startDate)
            ? req.query.startDate
            : undefined;
        const endDate =
          typeof req.query.endDate === 'string' && isValidIsoDate(req.query.endDate)
            ? req.query.endDate
            : undefined;
        const [orders, sales] = await Promise.all([readOrdersFromDisk(), readSalesFromDisk()]);
        const report = computeDailySalesReport(orders, sales, startDate, endDate);
        res.json({ok: true, report});
      } catch (err) {
        console.error('GET /api/admin/reports error:', err);
        res.status(500).json({ok: false, error: 'Unable to generate daily sales report.'});
      }
    },
  );

  // ---------- Attendance Management API ----------
  app.get('/api/admin/attendance', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
      const records = await readAttendanceFromDisk();
      const visible =
        currentStaff.role === 'admin' || currentStaff.role === 'manager'
          ? records
          : records.filter((r) => r.staffId === currentStaff.id);
      res.json({ok: true, attendance: visible});
    } catch (err) {
      console.error('GET /api/admin/attendance error:', err);
      res.status(500).json({ok: false, error: 'Unable to load attendance logs.'});
    }
  });

  app.post('/api/admin/attendance/clock', requireAdminAuth, async (req, res) => {
    try {
      const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
      const body = req.body as Record<string, unknown> | undefined;
      const action = body?.action;
      if (action !== 'in' && action !== 'out') {
        res.status(400).json({ok: false, error: 'Attendance action must be "in" or "out".'});
        return;
      }
      const shiftNote = sanitizeText(body?.shiftNote, 120);
      const todayIso = getTodayManilaIso();
      const nowIso = new Date().toISOString();

      const outcome = await withAttendanceLock(async (): Promise<
        {ok: true; record: AttendanceRecord} | {ok: false; error: string}
      > => {
        const records = await readAttendanceFromDisk();
        const openIdx = records.findIndex(
          (r) => r.staffId === currentStaff.id && r.status === 'clocked-in',
        );

        if (action === 'in') {
          if (openIdx !== -1) {
            return {ok: false, error: 'You already have an active clocked-in shift.'};
          }
          const created: AttendanceRecord = {
            id: `att-${crypto.randomUUID()}`,
            staffId: currentStaff.id,
            staffName: currentStaff.name,
            staffUsername: currentStaff.username,
            staffRole: currentStaff.role,
            date: todayIso,
            clockInAt: nowIso,
            clockOutAt: null,
            shiftNote,
            status: 'clocked-in',
          };
          await writeAttendanceToDisk([created, ...records].slice(0, 400));
          return {ok: true, record: created};
        }

        if (openIdx === -1) {
          return {ok: false, error: 'No active shift found to clock out.'};
        }
        const closed: AttendanceRecord = {
          ...records[openIdx],
          clockOutAt: nowIso,
          status: 'completed',
          shiftNote: shiftNote || records[openIdx].shiftNote,
        };
        const next = [...records];
        next[openIdx] = closed;
        await writeAttendanceToDisk(next);
        return {ok: true, record: closed};
      });

      if (!outcome.ok) {
        res.status(409).json({ok: false, error: outcome.error});
        return;
      }

      void recordActivity(
        'attendance',
        action === 'in' ? 'Staff clocked in' : 'Staff clocked out',
        `${currentStaff.name} (@${currentStaff.username})`,
        currentStaff.name,
      );
      res.status(action === 'in' ? 201 : 200).json({ok: true, record: outcome.record});
    } catch (err) {
      console.error('POST /api/admin/attendance/clock error:', err);
      res.status(500).json({ok: false, error: 'Unable to record attendance.'});
    }
  });

  app.patch(
    '/api/admin/attendance/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const recordId = sanitizeText(req.params.id, 80);
        const body = req.body as Record<string, unknown> | undefined;
        const status = body?.status;
        if (
          !recordId ||
          (status !== undefined &&
            status !== 'clocked-in' &&
            status !== 'completed' &&
            status !== 'excused')
        ) {
          res.status(400).json({ok: false, error: 'Invalid attendance update.'});
          return;
        }

        let updatedRecord: AttendanceRecord | null = null;
        await withAttendanceLock(async () => {
          const records = await readAttendanceFromDisk();
          const idx = records.findIndex((r) => r.id === recordId);
          if (idx === -1) return;
          const prev = records[idx];
          const nextStatus = (status as AttendanceRecord['status'] | undefined) ?? prev.status;
          const nextClockOut =
            nextStatus === 'completed' && !prev.clockOutAt
              ? new Date().toISOString()
              : prev.clockOutAt;
          updatedRecord = {
            ...prev,
            status: nextStatus,
            clockOutAt: nextClockOut,
            shiftNote:
              typeof body?.shiftNote === 'string'
                ? sanitizeText(body.shiftNote, 120)
                : prev.shiftNote,
          };
          const next = [...records];
          next[idx] = updatedRecord;
          await writeAttendanceToDisk(next);
        });

        if (!updatedRecord) {
          res.status(404).json({ok: false, error: 'Attendance record not found.'});
          return;
        }

        const finalized = updatedRecord as AttendanceRecord;
        void recordActivity(
          'attendance',
          'Attendance log adjusted',
          `${finalized.staffName} (${finalized.date}) → ${finalized.status}`,
          currentStaff.name,
        );
        res.json({ok: true, record: finalized});
      } catch (err) {
        console.error('PATCH /api/admin/attendance error:', err);
        res.status(500).json({ok: false, error: 'Unable to update attendance record.'});
      }
    },
  );

  // ---------- Internal Announcements API ----------
  app.get('/api/admin/announcements', requireAdminAuth, async (_req, res) => {
    try {
      const items = await readAnnouncementsFromDisk();
      const sorted = [...items].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
      res.json({ok: true, announcements: sorted});
    } catch (err) {
      console.error('GET /api/admin/announcements error:', err);
      res.status(500).json({ok: false, error: 'Unable to load internal announcements.'});
    }
  });

  app.post(
    '/api/admin/announcements',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const body = req.body as Record<string, unknown> | undefined;
        const title = sanitizeText(body?.title, 90);
        const content = sanitizeText(body?.body, 600);
        const priority = body?.priority;
        const pinned = Boolean(body?.pinned);

        if (title.length < 3 || content.length < 5) {
          res.status(400).json({ok: false, error: 'Announcement title and message are required.'});
          return;
        }
        if (priority !== 'normal' && priority !== 'important' && priority !== 'urgent') {
          res.status(400).json({ok: false, error: 'Invalid announcement priority.'});
          return;
        }

        const created = await withAnnouncementsLock(async () => {
          const existing = await readAnnouncementsFromDisk();
          const entry: AnnouncementRecord = {
            id: `ann-${crypto.randomUUID()}`,
            title,
            body: content,
            priority,
            pinned,
            authorName: currentStaff.name,
            authorRole: currentStaff.role,
            createdAt: new Date().toISOString(),
          };
          await writeAnnouncementsToDisk([entry, ...existing].slice(0, 60));
          return entry;
        });

        void recordActivity(
          'announcement',
          'Announcement posted',
          `${created.title} (${created.priority})`,
          currentStaff.name,
        );
        res.status(201).json({ok: true, announcement: created});
      } catch (err) {
        console.error('POST /api/admin/announcements error:', err);
        res.status(500).json({ok: false, error: 'Unable to publish announcement.'});
      }
    },
  );

  app.patch(
    '/api/admin/announcements/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const id = sanitizeText(req.params.id, 80);
        const pinned = Boolean(req.body?.pinned);

        let updated: AnnouncementRecord | null = null;
        await withAnnouncementsLock(async () => {
          const existing = await readAnnouncementsFromDisk();
          const idx = existing.findIndex((a) => a.id === id);
          if (idx === -1) return;
          updated = {...existing[idx], pinned};
          const next = [...existing];
          next[idx] = updated;
          await writeAnnouncementsToDisk(next);
        });

        if (!updated) {
          res.status(404).json({ok: false, error: 'Announcement not found.'});
          return;
        }
        const finalized = updated as AnnouncementRecord;
        void recordActivity(
          'announcement',
          pinned ? 'Announcement pinned' : 'Announcement unpinned',
          finalized.title,
          currentStaff.name,
        );
        res.json({ok: true, announcement: finalized});
      } catch (err) {
        console.error('PATCH /api/admin/announcements error:', err);
        res.status(500).json({ok: false, error: 'Unable to update announcement.'});
      }
    },
  );

  app.delete(
    '/api/admin/announcements/:id',
    requireAdminAuth,
    requireRoles('admin', 'manager'),
    async (req, res) => {
      try {
        const currentStaff = (req as AuthenticatedStaffRequest).staffSession!;
        const id = sanitizeText(req.params.id, 80);
        let removedTitle = '';
        await withAnnouncementsLock(async () => {
          const existing = await readAnnouncementsFromDisk();
          const target = existing.find((a) => a.id === id);
          if (!target) return;
          removedTitle = target.title;
          await writeAnnouncementsToDisk(existing.filter((a) => a.id !== id));
        });
        if (!removedTitle) {
          res.status(404).json({ok: false, error: 'Announcement not found.'});
          return;
        }
        void recordActivity('announcement', 'Announcement deleted', removedTitle, currentStaff.name);
        res.json({ok: true});
      } catch (err) {
        console.error('DELETE /api/admin/announcements error:', err);
        res.status(500).json({ok: false, error: 'Unable to delete announcement.'});
      }
    },
  );

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const nodeModulesWritable = await isDirectoryWritable(path.join(__dirname, 'node_modules'));
    const devBaseConfig = nodeModulesWritable
      ? {}
      : (() => {
          return {
            configFile: false as const,
            cacheDir: path.join(os.tmpdir(), 'backyard-grill-vite-cache'),
          };
        })();
    let devPlugins: unknown[] = isHmrDisabled
      ? [
          {
            name: 'disable-hmr-ws-client',
            enforce: 'post',
            transform(code: string, id: string) {
              if (id.split('?')[0].endsWith('/dist/client/client.mjs')) {
                return code.replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* HMR disabled: WebSocket connection skipped */',
                );
              }
            },
          },
        ]
      : [];
    let resolvedDevConfig: Record<string, unknown> = {};
    if (!nodeModulesWritable) {
      const {createAppViteConfig} = await import('./vite.config.ts');
      const baseCfg = createAppViteConfig({
        cacheDir: path.join(os.tmpdir(), 'backyard-grill-vite-cache'),
      });
      devPlugins = [...baseCfg.plugins, ...devPlugins];
      resolvedDevConfig = {
        resolve: baseCfg.resolve,
      };
    }
    const vite = await createViteServer({
      ...devBaseConfig,
      ...resolvedDevConfig,
      plugins: devPlugins as never,
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: isHmrDisabled ? false : {server: httpServer},
        ws: isHmrDisabled ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ok: false, error: 'API endpoint not found.'});
    });
    app.use(vite.middlewares);
  } else {
    const distDir = activeDistDir;
    const hashedAssetsDir = `${path.join(distDir, 'assets')}${path.sep}`;
    const srcAssetsDir = path.join(__dirname, 'src', 'assets');

    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith('.webmanifest') ||
            path.basename(filePath) === 'sw.js'
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.startsWith(hashedAssetsDir)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    if (fsSync.existsSync(srcAssetsDir)) {
      app.use('/src/assets', express.static(srcAssetsDir, {maxAge: '7d'}));
    }
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ok: false, error: 'API endpoint not found.'});
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.on('error', (err) => {
    console.error('HTTP server failed to bind:', err);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; closing Backyard Grill server...`);
    const forceTimer = setTimeout(() => process.exit(0), 5000);
    forceTimer.unref();
    httpServer.close(() => {
      clearTimeout(forceTimer);
      process.exit(0);
    });
    if (typeof httpServer.closeAllConnections === 'function') {
      httpServer.closeAllConnections();
    }
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  httpServer.listen(PORT, HOST, () => {
    console.log(`Backyard Grill server listening on http://${HOST}:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
