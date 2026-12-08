import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Papa from 'papaparse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'km-personalizados-portugal-secret-2026';

// Ensure data and upload directories exist
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(rootDir, 'uploads');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const dbPath = path.join(dataDir, 'db.json');

// Initial database configuration focused on Portugal (€, CTT shipping, etc.)
const defaultDb = {
  settings: {
    storeName: 'KM Personalizados',
    domain: 'kmpersonalisados.art',
    siteUrl: 'https://kmpersonalisados.art',
    country: 'Portugal',
    currency: '€',
    whatsapp: '351965639401', // Official WhatsApp Portugal
    email: 'kmpersonalisados@gmail.com',
    instagram: 'https://www.instagram.com/km_personalisado?jplx=NzlqdWsxdXljcWw=',
    tiktok: 'https://www.tiktok.com/@km_personalizado?_r=1&_t=ZG-9Bcw9tWOna4',
    facebook: 'https://www.facebook.com/share/1CyF72n4wS/',
    productionDays: 2,
    shippingInfoText: 'Envios para todo Portugal Continental e Ilhas via CTT Correio Verde ou CTT Registado com rastreio, ou levantamento em cacifo InPost 24h. Embalagem reforçada anti-impacto para máxima proteção.',
    careInstructions: 'Limpe apenas com um pano macio e seco. Não utilize álcool ou produtos químicos abrasivos. Evite exposição direta e prolongada ao sol intenso.',
    googleSheetsCsvUrl: 'https://docs.google.com/spreadsheets/d/1e4iCyvMsLaz2zGzrW0mqcosvbHDLmhwdpnbuXzeoSxo/export?format=csv',
    stockWebhookUrl: 'https://script.google.com/macros/s/AKfycbzHDz-ph4CPy65wZhTW8wBM6K4bJjhRb1cPl3JAmSOFaI3K77rMn7_G2Mtda8LUNfnx/exec',
    googleAnalyticsId: 'GTM-NLJPFJV8',
    kits: [
      {
        id: 'minimo-2',
        name: 'Pedido Mínimo (2 Bótons)',
        units: 2,
        price: 11.00,
        unitPrice: 5.50,
        originalPrice: 13.00,
        badge: 'Pedido Mínimo',
        highlight: false,
        description: 'Mínimo de 2 unidades por encomenda (5,50 € cada). Ideal para experimentar a qualidade do ateliê.'
      },
      {
        id: 'promo-inauguracao',
        name: 'Promoção de Inauguração (5 + 1 Grátis)',
        units: 6,
        chargeUnits: 5,
        price: 25.00,
        unitPrice: 4.17,
        originalPrice: 33.00,
        badge: '🎉 1 DE BRINDE (Mais Pedido)',
        highlight: true,
        description: 'Pague 5 unidades (25,00 €) e LEVE 1 DE BRINDE! Total de 6 bótons ímãs quadrados (limite de 1 combo por cliente/pedido).'
      },
      {
        id: 'kit-eventos',
        name: 'Kit Eventos (Mínimo 25 un.)',
        units: 25,
        price: 112.50,
        unitPrice: 4.50,
        originalPrice: 137.50,
        badge: 'FESTAS & LEMBRANCINHAS',
        highlight: false,
        description: 'Preços especiais por quantidade a partir de 25 unidades para aniversários, casamentos e empresas.'
      }
    ],
    shippingMethods: [
      { id: 'ctt-verde', name: 'CTT Correio Verde (Almofadada)', fee: 2.70, days: 2, desc: 'Económico e rápido para Portugal Continental e Ilhas' },
      { id: 'ctt-registado', name: 'CTT Correio Registado (Com Rastreio)', fee: 3.20, days: 1, desc: 'Entrega segura em mão com código de rastreio oficial CTT' },
      { id: 'inpost-locker', name: 'InPost (Cacifo Automático 24h)', fee: 3.85, days: 3, desc: 'Levantamento cómodo a qualquer hora num cacifo perto de si' },
      { id: 'levantamento-local', name: 'Levantamento em Mãos', fee: 0.00, days: 1, desc: 'Grátis - Combinar entrega local diretamente no WhatsApp' }
    ],
    upcomingProducts: [
      { id: 'botons-redondos', title: 'Bótons Redondos Clássicos', description: 'O clássico bóton americano com alfinete de segurança e acabamento espelhado.', icon: 'Circle' },
      { id: 'chaveiros-acrilico', title: 'Chaveiros Acrílicos com Foto', description: 'Chaveiros transparentes em acrílico resistente com a sua foto frente e verso.', icon: 'Key' },
      { id: 'imas-polaroid', title: 'Ímãs Estilo Polaroid Vintage', description: 'Ímãs retangulares com borda branca retrô e legenda personalizada.', icon: 'Camera' }
    ],
    addons: []
  },
  admin: {
    username: 'admin',
    passwordHash: bcrypt.hashSync('admin123', 10)
  },
  orders: [],
  contacts: [],
  emailLogs: [],
  reviews: [
    {
      id: 'rev-cleyson',
      name: 'cleyson almeida',
      rating: 5,
      comment: 'Excelente trabalho! Ficamos encantados com tamanho capricho',
      origin: 'google',
      badge: 'Avaliação no Google',
      photoUrl: '/uploads/cleyson-1.jpg',
      photos: [
        '/uploads/cleyson-1.jpg',
        '/uploads/cleyson-2.jpg'
      ],
      status: 'approved',
      createdAt: '2026-11-24T18:00:00Z'
    }
  ]
};

// Reset/Update db.json if needed with Portugal defaults
if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, JSON.stringify(defaultDb, null, 2), 'utf-8');
} else {
  try {
    const existing = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    existing.settings = { ...defaultDb.settings, ...existing.settings };
    if (!Array.isArray(existing.settings.addons)) {
      existing.settings.addons = [];
    }
    if (!Array.isArray(existing.contacts)) {
      existing.contacts = [];
    }
    if (!Array.isArray(existing.emailLogs)) {
      existing.emailLogs = [];
    }
    existing.settings.whatsapp = '351965639401';
    existing.settings.email = 'kmpersonalisados@gmail.com';
    existing.settings.currency = '€';
    existing.settings.googleSheetsCsvUrl = defaultDb.settings.googleSheetsCsvUrl;
    existing.settings.kits = defaultDb.settings.kits;
    existing.settings.shippingMethods = defaultDb.settings.shippingMethods;
    fs.writeFileSync(dbPath, JSON.stringify(existing, null, 2), 'utf-8');
  } catch {}
}

const CLOUD_DB_SECRET = process.env.CLOUD_DB_SECRET || 'km-cloud-db-2026-pt';
let cloudSyncStatus = {
  enabled: false,
  lastLoadAt: null,
  lastSyncAt: null,
  error: 'Aguardando atualização do Apps Script'
};
let cloudLoadPromise = null;
let cloudSyncTimer = null;

function getDb() {
  try {
    const raw = fs.readFileSync(dbPath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading DB:', err);
    return defaultDb;
  }
}

function saveLocalDb(data) {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving local DB:', err);
  }
}

async function syncDbToCloud(data) {
  const webhookUrl = data?.settings?.stockWebhookUrl || defaultDb.settings.stockWebhookUrl;
  if (!webhookUrl) return { success: false, error: 'Webhook URL missing' };
  let timer = null;
  try {
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 25000);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'saveDb',
        key: CLOUD_DB_SECRET,
        db: data
      }),
      redirect: 'follow',
      signal: controller.signal
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      cloudSyncStatus.enabled = false;
      cloudSyncStatus.error = 'Apps Script ainda não atualizado para Banco na Nuvem';
      return { success: false, error: cloudSyncStatus.error };
    }
    if (parsed && parsed.success) {
      cloudSyncStatus.enabled = true;
      cloudSyncStatus.lastSyncAt = new Date().toISOString();
      cloudSyncStatus.error = null;
      return { success: true, savedAt: cloudSyncStatus.lastSyncAt };
    }
    cloudSyncStatus.error = parsed?.error || 'Resposta inesperada do Google Apps Script';
    return { success: false, error: cloudSyncStatus.error };
  } catch (err) {
    if (timer) clearTimeout(timer);
    const friendlyErr = err?.name === 'AbortError'
      ? 'O Google Drive demorou mais de 25s para responder. Tente novamente em alguns segundos.'
      : err.message;
    cloudSyncStatus.error = friendlyErr;
    return { success: false, error: friendlyErr };
  }
}

function saveDb(data) {
  saveLocalDb(data);
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    syncDbToCloud(data).catch(() => {});
  }, 400);
}

async function saveDbAndSync(data) {
  saveLocalDb(data);
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  await syncDbToCloud(data);
}

async function loadDbFromCloud() {
  const local = getDb();
  const webhookUrl = local?.settings?.stockWebhookUrl || defaultDb.settings.stockWebhookUrl;
  if (!webhookUrl) return;
  let timer = null;
  try {
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 15000);
    const url = `${webhookUrl}?action=loadDb&key=${encodeURIComponent(CLOUD_DB_SECRET)}`;
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      cloudSyncStatus.enabled = false;
      cloudSyncStatus.error = 'Apps Script ainda não atualizado para Banco na Nuvem';
      return;
    }

    if (parsed && parsed.success) {
      cloudSyncStatus.enabled = true;
      cloudSyncStatus.lastLoadAt = new Date().toISOString();
      cloudSyncStatus.error = null;

      if (parsed.empty) {
        // First initialization: push local DB to Google Drive
        await syncDbToCloud(local);
        return;
      }

      if (parsed.db && typeof parsed.db === 'object') {
        const cloudDb = parsed.db;
        const merged = { ...local };
        if (Array.isArray(cloudDb.reviews)) merged.reviews = cloudDb.reviews;
        if (Array.isArray(cloudDb.orders)) merged.orders = cloudDb.orders;
        if (Array.isArray(cloudDb.contacts)) merged.contacts = cloudDb.contacts;
        if (Array.isArray(cloudDb.emailLogs)) merged.emailLogs = cloudDb.emailLogs;
        if (cloudDb.admin && cloudDb.admin.passwordHash) merged.admin = cloudDb.admin;
        if (cloudDb.settings && typeof cloudDb.settings === 'object') {
          merged.settings = {
            ...local.settings,
            ...cloudDb.settings,
            addons: Array.isArray(cloudDb.settings.addons) ? cloudDb.settings.addons : []
          };
        }
        saveLocalDb(merged);
        console.log('☁️ Banco de dados restaurado da nuvem (Google Drive) com sucesso!');
      }
    } else {
      cloudSyncStatus.error = parsed?.error || 'Erro ao carregar da nuvem';
    }
  } catch (err) {
    cloudSyncStatus.error = err.message;
  }
}

function ensureCloudLoaded() {
  if (!cloudLoadPromise) {
    cloudLoadPromise = loadDbFromCloud();
  }
  return cloudLoadPromise;
}

// Kick off cloud load immediately on boot
ensureCloudLoaded().catch(() => {});

// Security Middlewares (Strict CSP & Headers)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https:", "https://www.googletagmanager.com", "https://www.google-analytics.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "https://images.unsplash.com", "https://kmpersonalisados.art", "https://*.onrender.com", "https://*.vercel.app", "https://*.google-analytics.com", "https://*.googletagmanager.com"],
      connectSrc: ["'self'", "https://kmpersonalisados.art", "https://*.onrender.com", "https://*.vercel.app", "https://docs.google.com", "https://sheets.googleapis.com", "https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com", "data:", "blob:"],
      frameSrc: ["'self'", "https://www.googletagmanager.com"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  },
  xContentTypeOptions: true,
  xFrameOptions: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));
// Serve public assets statically (logo, banner, sample photos)
app.use('/assets', express.static(path.join(rootDir, 'public', 'assets')));

// Helper to sanitize text (anti-XSS)
function sanitizeText(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function parseStockQuantity(val) {
  if (val === '' || val === null || val === undefined || val === 'null') return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.floor(num));
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function phonesMatch(a, b) {
  const da = normalizePhoneDigits(a);
  const dbDigits = normalizePhoneDigits(b);
  if (!da || !dbDigits || da.length < 6 || dbDigits.length < 6) return false;
  if (da === dbDigits) return true;
  return da.slice(-9) === dbDigits.slice(-9);
}

function generateUnsubToken() {
  return crypto.randomBytes(18).toString('hex');
}

function getPublicSiteUrl(db) {
  const raw = db?.settings?.siteUrl || defaultDb.settings.siteUrl || 'https://kmpersonalisados.art';
  return String(raw).replace(/\/+$/, '');
}

function getBackendPublicUrl(req) {
  if (process.env.RENDER_EXTERNAL_URL) {
    return String(process.env.RENDER_EXTERNAL_URL).replace(/\/+$/, '');
  }
  const host = req?.get?.('host');
  if (host) {
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    return `${proto}://${host}`;
  }
  return 'https://loja-km-personalizados.onrender.com';
}

function upsertContact(db, payload) {
  if (!Array.isArray(db.contacts)) db.contacts = [];
  const cleanEmail = normalizeEmail(payload.email);
  if (!isValidEmail(cleanEmail)) return null;

  const cleanName = sanitizeText(payload.name || '');
  const cleanPhone = sanitizeText(payload.phone || '');
  const now = new Date().toISOString();

  let existing = db.contacts.find(c => normalizeEmail(c.email) === cleanEmail);
  if (existing) {
    if (cleanName) existing.name = cleanName;
    if (cleanPhone) existing.phone = cleanPhone;
    if (payload.lastOrderCode) existing.lastOrderCode = sanitizeText(payload.lastOrderCode);
    if (!existing.unsubscribeToken) existing.unsubscribeToken = generateUnsubToken();

    if (payload.forceMarketingConsent === true) {
      existing.marketingConsent = Boolean(payload.marketingConsent);
      if (existing.marketingConsent) {
        existing.marketingConsentAt = now;
        existing.unsubscribed = false;
        existing.unsubscribedAt = null;
      }
    } else if (payload.marketingConsent === true) {
      existing.marketingConsent = true;
      existing.marketingConsentAt = now;
      existing.unsubscribed = false;
      existing.unsubscribedAt = null;
    }

    if (payload.unsubscribed === true) {
      existing.unsubscribed = true;
      existing.marketingConsent = false;
      existing.unsubscribedAt = now;
    }

    existing.updatedAt = now;
    return existing;
  }

  const marketingAccepted = payload.marketingConsent === true && payload.unsubscribed !== true;
  const created = {
    id: `cnt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    name: cleanName || 'Cliente',
    email: cleanEmail,
    phone: cleanPhone,
    marketingConsent: marketingAccepted,
    marketingConsentAt: marketingAccepted ? now : null,
    unsubscribed: Boolean(payload.unsubscribed),
    unsubscribedAt: payload.unsubscribed ? now : null,
    unsubscribeToken: generateUnsubToken(),
    lastOrderCode: payload.lastOrderCode ? sanitizeText(payload.lastOrderCode) : '',
    source: sanitizeText(payload.source || 'checkout'),
    createdAt: now,
    updatedAt: now
  };
  db.contacts.unshift(created);
  return created;
}

function syncOrderContacts(db) {
  if (!Array.isArray(db.contacts)) db.contacts = [];
  if (!Array.isArray(db.orders)) return false;
  let changed = false;

  for (const ord of db.orders) {
    if (!ord.customerEmail || !isValidEmail(ord.customerEmail)) continue;
    const cleanEmail = normalizeEmail(ord.customerEmail);
    const existing = db.contacts.find(c => normalizeEmail(c.email) === cleanEmail);
    if (!existing) {
      upsertContact(db, {
        name: ord.customerName,
        email: cleanEmail,
        phone: ord.customerPhone,
        marketingConsent: ord.marketingConsent === true,
        lastOrderCode: ord.code,
        source: 'order-sync'
      });
      changed = true;
    } else if (!existing.lastOrderCode && ord.code) {
      existing.lastOrderCode = ord.code;
      changed = true;
    }
  }
  return changed;
}

function buildEmailHtml({ storeName, siteUrl, title, bodyText, extraBoxHtml = '', unsubscribeUrl = '' }) {
  const safeStore = sanitizeText(storeName || 'KM Personalizados');
  const safeTitle = sanitizeText(title || storeName || 'KM Personalizados');
  const safeBodyHtml = sanitizeText(bodyText || '').replace(/\r?\n/g, '<br/>');
  const cleanSiteUrl = String(siteUrl || 'https://kmpersonalisados.art').replace(/\/+$/, '');

  return `
    <div style="font-family: Arial, Helvetica, sans-serif; background:#f8f5f2; padding:24px 12px; color:#2b211f;">
      <div style="max-width:580px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #eadfd9; overflow:hidden;">
        <div style="background:#5c2d3b; color:#fffaf7; padding:20px 24px;">
          <div style="font-size:12px; letter-spacing:1.2px; text-transform:uppercase; opacity:0.85;">${safeStore}</div>
          <h1 style="margin:6px 0 0; font-size:20px; line-height:1.3; font-weight:bold;">${safeTitle}</h1>
        </div>
        <div style="padding:24px; font-size:14px; line-height:1.65; color:#3b2f2d;">
          <p style="margin:0 0 16px;">${safeBodyHtml}</p>
          ${extraBoxHtml}
          <div style="margin-top:22px; padding-top:16px; border-top:1px solid #f0e6e0; font-size:12px; color:#776865;">
            Acompanhe a sua encomenda ou visite a loja:
            <a href="${cleanSiteUrl}" style="color:#8b4256; font-weight:bold; text-decoration:none;">${cleanSiteUrl}</a>
          </div>
        </div>
        ${unsubscribeUrl ? `
        <div style="background:#faf7f5; padding:14px 24px; border-top:1px solid #f0e6e0; font-size:11px; color:#857774; text-align:center;">
          Recebeu este e-mail porque autorizou novidades e promoções na ${safeStore}.
          <a href="${unsubscribeUrl}" style="color:#8b4256; text-decoration:underline;">Cancelar subscrição com 1 clique</a>
        </div>` : ''}
      </div>
    </div>
  `;
}

async function sendEmailViaAppsScript(db, { to, subject, textBody, htmlBody, replyTo }) {
  const webhookUrl = db?.settings?.stockWebhookUrl || defaultDb.settings.stockWebhookUrl;
  if (!webhookUrl) {
    return { success: false, needsScriptUpdate: true, error: 'URL do Google Apps Script não configurada.' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sendEmail',
        key: CLOUD_DB_SECRET,
        to,
        subject,
        textBody,
        htmlBody,
        senderName: db?.settings?.storeName || 'KM Personalizados',
        replyTo: replyTo || db?.settings?.email || defaultDb.settings.email
      }),
      redirect: 'follow',
      signal: controller.signal
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      return {
        success: false,
        needsScriptUpdate: true,
        error: 'Atualize e publique o novo Código.gs no Google Apps Script para ativar o envio de e-mails.'
      };
    }

    if (parsed && parsed.success) {
      return {
        success: true,
        sentAt: parsed.sentAt || new Date().toISOString(),
        remainingDailyQuota: typeof parsed.remainingDailyQuota === 'number' ? parsed.remainingDailyQuota : null
      };
    }

    const rawErr = String(parsed?.error || 'Erro ao enviar e-mail pelo Apps Script.');
    const needsUpdate = /item não encontrado|ação desconhecida|mailapp|autoriza|permission/i.test(rawErr);
    return {
      success: false,
      needsScriptUpdate: needsUpdate,
      error: needsUpdate
        ? `${rawErr} (Verifique se atualizou o Apps Script para a versão com sendEmail e autorizou o envio de e-mails.)`
        : rawErr
    };
  } catch (err) {
    return { success: false, error: err.message || 'Falha de rede ao contactar Apps Script.' };
  }
}

async function fetchEmailQuotaFromAppsScript(db) {
  const webhookUrl = db?.settings?.stockWebhookUrl || defaultDb.settings.stockWebhookUrl;
  if (!webhookUrl) return { enabled: false, remainingDailyQuota: null, error: 'Webhook não configurado.' };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${webhookUrl}?action=emailQuota&key=${encodeURIComponent(CLOUD_DB_SECRET)}`, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal
    });
    clearTimeout(timer);
    const text = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch {}
    if (parsed && parsed.success) {
      return {
        enabled: true,
        remainingDailyQuota: typeof parsed.remainingDailyQuota === 'number' ? parsed.remainingDailyQuota : null,
        error: null
      };
    }
    return {
      enabled: false,
      remainingDailyQuota: null,
      error: parsed?.error || 'Apps Script ainda sem suporte de envio de e-mails (atualize o Código.gs).'
    };
  } catch (err) {
    return { enabled: false, remainingDailyQuota: null, error: err.message };
  }
}

// Helper to safely accept Data URLs, relative asset paths, or http(s) URLs without corrupting base64
function sanitizeImageUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\/(uploads|assets)\/[A-Za-z0-9._\-\/]+$/.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\/[^\s<>"']+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

// Convert uploaded disk files to persistent base64 Data URLs (for reviews & addons)
function filesToPersistentDataUrls(files) {
  const result = [];
  for (const f of files || []) {
    try {
      const buf = fs.readFileSync(f.path);
      const mime = f.mimetype || 'image/jpeg';
      result.push(`data:${mime};base64,${buf.toString('base64')}`);
      try { fs.unlinkSync(f.path); } catch {}
    } catch (e) {
      console.warn('Could not convert uploaded file to Data URL:', e.message);
    }
  }
  return result;
}

// Multer Storage Configuration with strict validation
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `img_${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    cb(null, safeName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Formato inválido. Apenas imagens JPEG, PNG e WEBP são permitidas.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024, fieldSize: 20 * 1024 * 1024 } // 15MB file, 20MB field
});

const uploadMulti = upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'photos', maxCount: 3 },
  { name: 'image', maxCount: 1 }
]);

// Ensure Cloud DB is restored once on cold-start before serving API routes
app.use('/api', async (req, res, next) => {
  try {
    await ensureCloudLoaded();
  } catch {}
  next();
});

// Admin Auth Middleware
function authAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acesso não autorizado. Faça login primeiro.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.adminUser = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
  }
}

// ======================== API ROUTES ========================

// 1. Settings (Public Read)
app.get('/api/settings', (req, res) => {
  const db = getDb();
  res.json({
    storeName: db.settings.storeName,
    country: db.settings.country || 'Portugal',
    currency: db.settings.currency || '€',
    whatsapp: db.settings.whatsapp || '351965639401',
    email: db.settings.email || 'kmpersonalisados@gmail.com',
    instagram: db.settings.instagram,
    tiktok: db.settings.tiktok,
    facebook: db.settings.facebook,
    domain: db.settings.domain,
    siteUrl: db.settings.siteUrl,
    productionDays: db.settings.productionDays,
    shippingInfoText: db.settings.shippingInfoText,
    careInstructions: db.settings.careInstructions,
    googleSheetsCsvUrl: db.settings.googleSheetsCsvUrl,
    googleAnalyticsId: db.settings.googleAnalyticsId || 'GTM-NLJPFJV8',
    kits: db.settings.kits,
    shippingMethods: db.settings.shippingMethods,
    upcomingProducts: db.settings.upcomingProducts
  });
});

// 2. Settings (Admin Update)
app.put('/api/admin/settings', authAdmin, async (req, res) => {
  const db = getDb();
  const {
    whatsapp,
    email,
    instagram,
    tiktok,
    facebook,
    productionDays,
    shippingInfoText,
    careInstructions,
    googleSheetsCsvUrl,
    stockWebhookUrl,
    googleAnalyticsId,
    kits,
    shippingMethods,
    newUsername,
    newPassword
  } = req.body;

  if (whatsapp !== undefined) db.settings.whatsapp = sanitizeText(whatsapp);
  if (email !== undefined) db.settings.email = sanitizeText(email);
  if (instagram !== undefined) db.settings.instagram = instagram.trim();
  if (tiktok !== undefined) db.settings.tiktok = tiktok.trim();
  if (facebook !== undefined) db.settings.facebook = facebook.trim();
  if (productionDays !== undefined) db.settings.productionDays = Number(productionDays) || 2;
  if (shippingInfoText !== undefined) db.settings.shippingInfoText = sanitizeText(shippingInfoText);
  if (careInstructions !== undefined) db.settings.careInstructions = sanitizeText(careInstructions);
  if (googleSheetsCsvUrl !== undefined) db.settings.googleSheetsCsvUrl = googleSheetsCsvUrl.trim();
  if (stockWebhookUrl !== undefined && stockWebhookUrl.trim()) db.settings.stockWebhookUrl = stockWebhookUrl.trim();
  if (googleAnalyticsId !== undefined) db.settings.googleAnalyticsId = googleAnalyticsId.trim();
  if (Array.isArray(kits)) db.settings.kits = kits;
  if (Array.isArray(shippingMethods)) db.settings.shippingMethods = shippingMethods;

  if (newUsername && newUsername.trim()) {
    db.admin.username = sanitizeText(newUsername);
  }
  if (newPassword && newPassword.length >= 6) {
    db.admin.passwordHash = bcrypt.hashSync(newPassword, 10);
  }

  await saveDbAndSync(db);
  res.json({ success: true, settings: db.settings, adminUser: db.admin.username });
});

// 3. Admin Login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const db = getDb();

  if (username !== db.admin.username) {
    return res.status(401).json({ error: 'Utilizador ou palavra-passe incorretos.' });
  }

  const isMatch = bcrypt.compareSync(password || '', db.admin.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Utilizador ou palavra-passe incorretos.' });
  }

  const token = jwt.sign({ username: db.admin.username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ success: true, token, username: db.admin.username });
});

// 4. Admin Verify Session
app.get('/api/admin/me', authAdmin, (req, res) => {
  res.json({ success: true, user: req.adminUser });
});

// 5. Image Upload Endpoint
app.post('/api/upload', upload.array('photos', 50), (req, res) => {
  try {
    const files = req.files || [];
    const urls = files.map(f => `/uploads/${f.filename}`);
    res.json({ success: true, urls });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Orders: Create Order (No login required, generates #BOT-XXXX)
app.post('/api/orders', (req, res) => {
  try {
    const db = getDb();
    const {
      customerName,
      customerPhone,
      customerEmail,
      marketingConsent,
      kitId,
      kitName,
      quantity,
      subtotal,
      shippingFee,
      shippingType,
      estimatedDays,
      address,
      items,
      packaging,
      selectedAddons
    } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ error: 'Nenhum item adicionado ao pedido.' });
    }

    const normalizedEmail = normalizeEmail(customerEmail);
    if (customerEmail && !isValidEmail(normalizedEmail)) {
      return res.status(400).json({ error: 'Por favor, informe um endereço de e-mail válido.' });
    }

    // Generate unique code #BOT-XXXX
    let code;
    let attempts = 0;
    do {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      code = `#BOT-${randNum}`;
      attempts++;
    } while (db.orders.some(o => o.code === code) && attempts < 100);

    const normalizedAddons = Array.isArray(selectedAddons) && selectedAddons.length > 0
      ? selectedAddons.map((a) => ({
          id: sanitizeText(a.id),
          name: sanitizeText(a.name),
          category: sanitizeText(a.category || 'caixas'),
          price: Number(a.price) || 0,
          quantity: Math.max(1, Math.floor(Number(a.quantity) || 1)),
          sheetItemName: a.sheetItemName ? sanitizeText(a.sheetItemName) : ''
        }))
      : (packaging ? [{
          id: sanitizeText(packaging.id),
          name: sanitizeText(packaging.name),
          category: sanitizeText(packaging.category || 'caixas'),
          price: Number(packaging.price) || 0,
          quantity: Math.max(1, Math.floor(Number(packaging.quantity) || 1)),
          sheetItemName: packaging.sheetItemName ? sanitizeText(packaging.sheetItemName) : ''
        }] : []);

    // Validate stock for addons that have controlled stockQuantity
    const dbAddons = Array.isArray(db.settings?.addons) ? db.settings.addons : [];
    for (const addonItem of normalizedAddons) {
      const dbAddon = dbAddons.find(a => a.id === addonItem.id);
      if (dbAddon && typeof dbAddon.stockQuantity === 'number') {
        if (dbAddon.stockQuantity < addonItem.quantity) {
          return res.status(400).json({
            error: dbAddon.stockQuantity <= 0
              ? `O item "${dbAddon.name}" acabou de esgotar. Remova-o ou escolha outra opção.`
              : `Estoque insuficiente para "${dbAddon.name}" (disponível: ${dbAddon.stockQuantity} un.). Ajuste a quantidade e tente novamente.`
          });
        }
      }
    }

    // Deduct stockQuantity on controlled addons
    for (const addonItem of normalizedAddons) {
      const dbAddon = dbAddons.find(a => a.id === addonItem.id);
      if (dbAddon && typeof dbAddon.stockQuantity === 'number') {
        dbAddon.stockQuantity = Math.max(0, dbAddon.stockQuantity - addonItem.quantity);
      }
    }

    const packagingFee = normalizedAddons.reduce(
      (sum, a) => sum + (Number(a.price) || 0) * (Number(a.quantity) || 1),
      0
    );
    const grandTotal = (Number(subtotal) || 0) + (Number(shippingFee) || 0) + packagingFee;
    const nowIso = new Date().toISOString();
    const consentBool = Boolean(marketingConsent) && isValidEmail(normalizedEmail);

    const newOrder = {
      id: `ord_${Date.now()}`,
      code,
      customerName: sanitizeText(customerName) || 'Cliente',
      customerPhone: sanitizeText(customerPhone) || '',
      customerEmail: isValidEmail(normalizedEmail) ? normalizedEmail : '',
      marketingConsent: consentBool,
      marketingConsentAt: consentBool ? nowIso : null,
      trackingCode: '',
      kitId: kitId || 'personalizado',
      kitName: kitName || `${items.length} Bótons Ímãs`,
      quantity: Number(quantity) || items.length,
      subtotal: Number(subtotal) || 0,
      selectedAddons: normalizedAddons,
      packaging: normalizedAddons.length > 0 ? {
        id: normalizedAddons.map(a => a.id).join(','),
        name: normalizedAddons.map(a => (a.quantity > 1 ? `${a.quantity}x ${a.name}` : a.name)).join(' + '),
        price: packagingFee,
        sheetItemName: normalizedAddons[0]?.sheetItemName || ''
      } : null,
      packagingFee,
      shippingFee: Number(shippingFee) || 0,
      shippingType: sanitizeText(shippingType) || 'CTT Correio Verde',
      estimatedDays: Number(estimatedDays) || db.settings.productionDays || 2,
      total: grandTotal,
      currency: '€',
      address: address ? {
        postalCode: sanitizeText(address.postalCode || address.cep),
        street: sanitizeText(address.street),
        number: sanitizeText(address.number),
        concelho: sanitizeText(address.concelho || address.neighborhood),
        district: sanitizeText(address.district || address.city),
        complement: sanitizeText(address.complement)
      } : null,
      items: items.map((it, idx) => ({
        index: idx + 1,
        imageUrl: it.imageUrl || it.url || it.src,
        previewUrl: it.previewUrl || it.imageUrl || it.url,
        zoom: it.zoom || 1,
        panX: it.panX || 0,
        panY: it.panY || 0,
        blur: it.blur || 8,
        resolution: it.resolution || null,
        qualityBadge: it.qualityBadge || 'good'
      })),
      status: 'Pendente',
      statusHistory: [
        { status: 'Pendente', date: nowIso, note: 'Pedido criado no site' }
      ],
      createdAt: nowIso
    };

    db.orders.unshift(newOrder);
    if (isValidEmail(normalizedEmail)) {
      upsertContact(db, {
        name: newOrder.customerName,
        email: normalizedEmail,
        phone: newOrder.customerPhone,
        marketingConsent: consentBool,
        lastOrderCode: newOrder.code,
        source: 'checkout'
      });
    }
    saveDb(db);

    // Baixa automática no Estoque (Google Sheets) via Apps Script Webhook
    const webhookUrl = db.settings?.stockWebhookUrl || 'https://script.google.com/macros/s/AKfycbzHDz-ph4CPy65wZhTW8wBM6K4bJjhRb1cPl3JAmSOFaI3K77rMn7_G2Mtda8LUNfnx/exec';
    const totalUnits = Number(newOrder.quantity) || newOrder.items.length || 2;
    
    // Insumos e Plástico Laminador têm baixa equivalente ao número de bótons
    const itemsToDeduct = [
      { item: 'Insumos', quantity: totalUnits },
      { item: 'Plástico Laminador', quantity: totalUnits }
    ];

    // Se o cliente escolheu embalagens/itens adicionais (Caixa, Saca, Enfeite), dá baixa da quantidade escolhida na planilha
    for (const addonItem of normalizedAddons) {
      if (addonItem.sheetItemName) {
        itemsToDeduct.push({
          item: addonItem.sheetItemName,
          quantity: Math.max(1, Number(addonItem.quantity) || 1)
        });
      }
    }

    (async () => {
      for (const d of itemsToDeduct) {
        try {
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ item: d.item, quantity: d.quantity }),
            redirect: 'follow'
          });
        } catch (e) {
          console.warn(`[Estoque Webhook] Erro ao dar baixa em ${d.item}:`, e.message);
        }
      }
    })();

    // Envio automático opcional de confirmação de encomenda por e-mail (não bloqueia o pedido)
    if (isValidEmail(normalizedEmail)) {
      const siteUrl = getPublicSiteUrl(db);
      const storeName = db.settings?.storeName || 'KM Personalizados';
      const subject = `Encomenda ${newOrder.code} registada - ${storeName}`;
      const addonsTextLines = normalizedAddons.length > 0
        ? `Itens Adicionais:\n${normalizedAddons.map(a => `  - ${a.quantity}x ${a.name} (+${((Number(a.price) || 0) * a.quantity).toFixed(2).replace('.', ',')} €)`).join('\n')}\n`
        : '';
      const addonsHtmlBlock = normalizedAddons.length > 0
        ? `<div style="margin-top:8px; padding-top:8px; border-top:1px dashed #e2c5ce; font-size:12px; color:#5c2d3b;">
             <strong>Embalagens & Extras:</strong><br/>
             ${normalizedAddons.map(a => `• <strong>${a.quantity}×</strong> ${sanitizeText(a.name)} (+${((Number(a.price) || 0) * a.quantity).toFixed(2).replace('.', ',')} €)`).join('<br/>')}
           </div>`
        : '';
      const textBody =
        `Olá ${newOrder.customerName}!\n\n` +
        `A sua encomenda ${newOrder.code} foi registada com sucesso na ${storeName}.\n` +
        `Resumo: ${newOrder.quantity} un. (${newOrder.kitName})\n` +
        addonsTextLines +
        `Total: ${newOrder.total.toFixed(2).replace('.', ',')} €\n` +
        `Envio: ${newOrder.shippingType}\n\n` +
        `Pode acompanhar o estado da encomenda em ${siteUrl} usando o código ${newOrder.code} ou o seu e-mail e telemóvel.`;
      const extraBoxHtml = `
        <div style="background:#faf5f6; border:1px solid #ead4da; border-radius:12px; padding:14px 16px; margin:12px 0;">
          <div style="font-size:12px; color:#775c64;">Código da Encomenda</div>
          <div style="font-size:20px; font-weight:bold; font-family:monospace; color:#5c2d3b;">${sanitizeText(newOrder.code)}</div>
          <div style="font-size:12px; color:#5a4a48; margin-top:6px;">
            Total: <strong>${newOrder.total.toFixed(2).replace('.', ',')} €</strong> • ${sanitizeText(newOrder.shippingType)}
          </div>
          ${addonsHtmlBlock}
        </div>
      `;
      const htmlBody = buildEmailHtml({
        storeName,
        siteUrl,
        title: `Encomenda ${newOrder.code} Registada`,
        bodyText: `Olá ${newOrder.customerName}!\n\nAs suas fotografias foram recebidas com segurança no nosso ateliê. Guarde o código abaixo para acompanhar a produção e o envio:`,
        extraBoxHtml
      });
      sendEmailViaAppsScript(db, {
        to: normalizedEmail,
        subject,
        textBody,
        htmlBody
      }).catch(() => {});
    }

    res.json({ success: true, order: newOrder });
  } catch (err) {
    console.error('Error creating order:', err);
    res.status(500).json({ error: 'Erro ao registar encomenda.' });
  }
});

// 7. Orders: Track Order by Code (Public)
app.get('/api/orders/:code', (req, res) => {
  const rawCode = req.params.code.trim();
  const cleanCode = rawCode.startsWith('#') ? rawCode : `#${rawCode}`;
  const db = getDb();

  const order = db.orders.find(o => o.code.toUpperCase() === cleanCode.toUpperCase());
  if (!order) {
    return res.status(404).json({ error: 'Encomenda não encontrada. Verifique o código digitado.' });
  }

  res.json({
    code: order.code,
    customerName: order.customerName,
    kitName: order.kitName,
    quantity: order.quantity,
    status: order.status,
    statusHistory: order.statusHistory,
    trackingCode: order.trackingCode || '',
    shippingType: order.shippingType || '',
    total: order.total,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    currency: '€',
    createdAt: order.createdAt,
    itemsCount: order.items.length,
    items: order.items.map(it => ({
      previewUrl: it.previewUrl || it.imageUrl,
      qualityBadge: it.qualityBadge
    }))
  });
});

// 7b. Orders: Lookup by Email + Phone (Public, privacy-protected requiring both)
app.post('/api/orders/lookup', (req, res) => {
  const cleanEmail = normalizeEmail(req.body?.email);
  const phoneInput = String(req.body?.phone || '').trim();

  if (!isValidEmail(cleanEmail) || normalizePhoneDigits(phoneInput).length < 6) {
    return res.status(400).json({ error: 'Informe um e-mail válido e o telemóvel usado no pedido.' });
  }

  const db = getDb();
  const matches = (db.orders || [])
    .filter(o => normalizeEmail(o.customerEmail) === cleanEmail && phonesMatch(o.customerPhone, phoneInput))
    .map(order => ({
      code: order.code,
      customerName: order.customerName,
      kitName: order.kitName,
      quantity: order.quantity,
      status: order.status,
      statusHistory: order.statusHistory,
      trackingCode: order.trackingCode || '',
      shippingType: order.shippingType || '',
      total: order.total,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      currency: '€',
      createdAt: order.createdAt,
      itemsCount: (order.items || []).length,
      items: (order.items || []).map(it => ({
        previewUrl: it.previewUrl || it.imageUrl,
        qualityBadge: it.qualityBadge
      }))
    }));

  if (matches.length === 0) {
    return res.status(404).json({ error: 'Nenhuma encomenda encontrada para este e-mail e telemóvel.' });
  }

  res.json({ orders: matches });
});

// 7c. RGPD: 1-Click Unsubscribe Endpoint (Public)
app.get('/api/newsletter/unsubscribe', async (req, res) => {
  const tokenParam = String(req.query?.token || '').trim();
  const db = getDb();
  const siteUrl = getPublicSiteUrl(db);
  const contact = (db.contacts || []).find(c => c.unsubscribeToken && c.unsubscribeToken === tokenParam);

  if (!contact) {
    return res.status(404).send(`
      <!doctype html><html lang="pt"><meta charset="utf-8"/><title>Descadastro</title>
      <body style="font-family:sans-serif;background:#f8f5f2;padding:40px;text-align:center;color:#332624;">
        <div style="max-width:460px;margin:0 auto;background:#fff;padding:28px;border-radius:16px;border:1px solid #eadfd9;">
          <h2>Link inválido ou já expirado</h2>
          <p>Não encontramos esta subscrição ativa.</p>
          <a href="${siteUrl}" style="color:#5c2d3b;font-weight:bold;">Voltar à loja</a>
        </div>
      </body></html>
    `);
  }

  contact.marketingConsent = false;
  contact.unsubscribed = true;
  contact.unsubscribedAt = new Date().toISOString();
  contact.updatedAt = new Date().toISOString();
  await saveDbAndSync(db);

  res.send(`
    <!doctype html><html lang="pt"><meta charset="utf-8"/><title>Subscrição Cancelada</title>
    <body style="font-family:sans-serif;background:#f8f5f2;padding:40px;text-align:center;color:#332624;">
      <div style="max-width:460px;margin:0 auto;background:#fff;padding:28px;border-radius:16px;border:1px solid #eadfd9;">
        <h2 style="color:#5c2d3b;">Subscrição cancelada com sucesso</h2>
        <p>O e-mail <strong>${sanitizeText(contact.email)}</strong> foi removido da lista de promoções e novidades.</p>
        <p style="font-size:13px;color:#6f5f5c;">Continuará a poder consultar as suas encomendas normalmente pelo site.</p>
        <a href="${siteUrl}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#5c2d3b;color:#fff;border-radius:10px;text-decoration:none;font-weight:bold;">Voltar à KM Personalizados</a>
      </div>
    </body></html>
  `);
});

// 8. Orders: Admin List & Search
app.get('/api/admin/orders', authAdmin, (req, res) => {
  const db = getDb();
  res.json(db.orders);
});

// 9. Orders: Admin Update Status
app.patch('/api/admin/orders/:code/status', authAdmin, (req, res) => {
  const { status, note } = req.body;
  const db = getDb();
  const order = db.orders.find(o => o.code.toUpperCase() === req.params.code.toUpperCase());

  if (!order) {
    return res.status(404).json({ error: 'Encomenda não encontrada.' });
  }

  const validStatuses = ['Pendente', 'Em Produção', 'Pronto', 'Enviado', 'Concluído', 'Cancelado'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }

  order.status = status;
  order.statusHistory.push({
    status,
    date: new Date().toISOString(),
    note: sanitizeText(note) || `Status alterado para ${status}`
  });

  saveDb(db);
  res.json({ success: true, order });
});

// 10. Orders: Admin Delete Order
app.delete('/api/admin/orders/:code', authAdmin, (req, res) => {
  const db = getDb();
  const initialLen = db.orders.length;
  db.orders = db.orders.filter(o => o.code.toUpperCase() !== req.params.code.toUpperCase());

  if (db.orders.length === initialLen) {
    return res.status(404).json({ error: 'Encomenda não encontrada.' });
  }

  saveDb(db);
  res.json({ success: true });
});

// 10b. Orders: Admin Update Tracking Code & Optional Direct Email Notification
app.patch('/api/admin/orders/:code/tracking', authAdmin, async (req, res) => {
  const db = getDb();
  const order = db.orders.find(o => o.code.toUpperCase() === req.params.code.toUpperCase());

  if (!order) {
    return res.status(404).json({ error: 'Encomenda não encontrada.' });
  }

  const trackingCode = sanitizeText(String(req.body?.trackingCode || ''));
  const nextStatus = req.body?.status;
  const shouldSendEmail = Boolean(req.body?.sendEmail);

  order.trackingCode = trackingCode;
  if (nextStatus && ['Pendente', 'Em Produção', 'Pronto', 'Enviado', 'Concluído', 'Cancelado'].includes(nextStatus)) {
    order.status = nextStatus;
  }

  order.statusHistory.push({
    status: order.status,
    date: new Date().toISOString(),
    note: trackingCode ? `Código de rastreio atualizado: ${trackingCode}` : 'Código de rastreio atualizado'
  });

  let emailSent = false;
  let emailError = null;
  let remainingDailyQuota = null;

  if (shouldSendEmail) {
    if (!order.customerEmail || !isValidEmail(order.customerEmail)) {
      emailError = 'Esta encomenda não tem e-mail associado.';
    } else {
      const storeName = db.settings?.storeName || 'KM Personalizados';
      const siteUrl = getPublicSiteUrl(db);
      const subject = trackingCode
        ? `Rastreio da Encomenda ${order.code} - ${storeName}`
        : `Atualização da Encomenda ${order.code} - ${storeName}`;
      const textBody =
        `Olá ${order.customerName}!\n\n` +
        `A sua encomenda ${order.code} está no estado: ${order.status}.\n` +
        (trackingCode ? `Código de rastreio (${order.shippingType || 'CTT'}): ${trackingCode}\n` : '') +
        `\nPode acompanhar também pelo site ${siteUrl} com o código ${order.code}.`;
      const extraBoxHtml = trackingCode
        ? `<div style="background:#eef7f2; border:1px solid #bfe3cd; border-radius:12px; padding:14px 16px; margin:12px 0;">
             <div style="font-size:12px; color:#2b6344;">Código de Rastreio (${sanitizeText(order.shippingType || 'CTT / InPost')})</div>
             <div style="font-size:20px; font-weight:bold; font-family:monospace; color:#18472e;">${trackingCode}</div>
           </div>`
        : '';
      const htmlBody = buildEmailHtml({
        storeName,
        siteUrl,
        title: `Atualização da Encomenda ${order.code}`,
        bodyText: `Olá ${order.customerName}!\n\nA sua encomenda ${order.code} encontra-se agora no estado: ${order.status}.`,
        extraBoxHtml
      });

      const sendRes = await sendEmailViaAppsScript(db, {
        to: order.customerEmail,
        subject,
        textBody,
        htmlBody
      });

      emailSent = sendRes.success;
      emailError = sendRes.error || null;
      remainingDailyQuota = sendRes.remainingDailyQuota;

      if (!Array.isArray(db.emailLogs)) db.emailLogs = [];
      db.emailLogs.unshift({
        id: `mail_${Date.now()}`,
        mode: 'single',
        subject,
        recipientsCount: emailSent ? 1 : 0,
        failedCount: emailSent ? 0 : 1,
        toPreview: order.customerEmail,
        orderCode: order.code,
        trackingCode,
        sentAt: new Date().toISOString(),
        error: emailError
      });
      db.emailLogs = db.emailLogs.slice(0, 50);
    }
  }

  await saveDbAndSync(db);
  res.json({ success: true, order, emailSent, emailError, remainingDailyQuota });
});

// 10c. Contacts & Email Marketing (Admin)
app.get('/api/admin/contacts', authAdmin, async (req, res) => {
  const db = getDb();
  const changed = syncOrderContacts(db);
  if (changed) saveDb(db);

  const contacts = Array.isArray(db.contacts) ? db.contacts : [];
  const subscribed = contacts.filter(c => c.marketingConsent === true && c.unsubscribed !== true).length;
  const unsubscribed = contacts.filter(c => c.unsubscribed === true).length;
  const quotaInfo = await fetchEmailQuotaFromAppsScript(db);

  res.json({
    contacts,
    emailLogs: Array.isArray(db.emailLogs) ? db.emailLogs : [],
    quota: quotaInfo,
    summary: {
      total: contacts.length,
      subscribed,
      unsubscribed
    }
  });
});

app.post('/api/admin/contacts', authAdmin, async (req, res) => {
  const db = getDb();
  const cleanEmail = normalizeEmail(req.body?.email);
  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ error: 'Informe um e-mail válido.' });
  }

  const contact = upsertContact(db, {
    name: req.body?.name || 'Cliente',
    email: cleanEmail,
    phone: req.body?.phone || '',
    marketingConsent: req.body?.marketingConsent === true,
    forceMarketingConsent: true,
    lastOrderCode: req.body?.lastOrderCode || '',
    source: 'admin-manual'
  });

  await saveDbAndSync(db);
  res.json({ success: true, contact });
});

app.patch('/api/admin/contacts/:id', authAdmin, async (req, res) => {
  const db = getDb();
  if (!Array.isArray(db.contacts)) db.contacts = [];
  const contact = db.contacts.find(c => c.id === req.params.id);
  if (!contact) {
    return res.status(404).json({ error: 'Contacto não encontrado.' });
  }

  if (req.body?.name !== undefined) contact.name = sanitizeText(req.body.name) || 'Cliente';
  if (req.body?.phone !== undefined) contact.phone = sanitizeText(req.body.phone);
  if (req.body?.marketingConsent !== undefined) {
    const allowed = Boolean(req.body.marketingConsent);
    contact.marketingConsent = allowed;
    contact.unsubscribed = !allowed;
    if (allowed) {
      contact.marketingConsentAt = new Date().toISOString();
      contact.unsubscribedAt = null;
    } else {
      contact.unsubscribedAt = new Date().toISOString();
    }
  }
  contact.updatedAt = new Date().toISOString();

  await saveDbAndSync(db);
  res.json({ success: true, contact });
});

app.delete('/api/admin/contacts/:id', authAdmin, async (req, res) => {
  const db = getDb();
  const before = (db.contacts || []).length;
  db.contacts = (db.contacts || []).filter(c => c.id !== req.params.id);
  if (db.contacts.length === before) {
    return res.status(404).json({ error: 'Contacto não encontrado.' });
  }
  await saveDbAndSync(db);
  res.json({ success: true });
});

// 10d. Admin Direct Email Composer ('single' or 'all')
app.post('/api/admin/email/send', authAdmin, async (req, res) => {
  const db = getDb();
  syncOrderContacts(db);

  const mode = req.body?.mode === 'all' ? 'all' : 'single';
  const subject = sanitizeText(String(req.body?.subject || '')).trim();
  const message = String(req.body?.message || '').trim();
  const orderCode = sanitizeText(String(req.body?.orderCode || '')).trim();
  const trackingCode = sanitizeText(String(req.body?.trackingCode || '')).trim();
  const recipientEmail = normalizeEmail(req.body?.recipientEmail);

  if (!subject || !message) {
    return res.status(400).json({ error: 'Preencha o assunto e a mensagem do e-mail.' });
  }

  const storeName = db.settings?.storeName || 'KM Personalizados';
  const siteUrl = getPublicSiteUrl(db);
  const backendUrl = getBackendPublicUrl(req);

  let targets = [];
  if (mode === 'single') {
    if (!isValidEmail(recipientEmail)) {
      return res.status(400).json({ error: 'Selecione ou digite um e-mail válido para o envio particular.' });
    }
    const known = (db.contacts || []).find(c => normalizeEmail(c.email) === recipientEmail);
    targets = [
      known || {
        name: sanitizeText(req.body?.recipientName || 'Cliente'),
        email: recipientEmail,
        unsubscribeToken: ''
      }
    ];
  } else {
    targets = (db.contacts || []).filter(
      c => isValidEmail(c.email) && c.marketingConsent === true && c.unsubscribed !== true
    );
    if (targets.length === 0) {
      return res.status(400).json({
        error: 'Ainda não há clientes que autorizaram promoções/novidades (RGPD).'
      });
    }
  }

  let sentCount = 0;
  let failedCount = 0;
  let remainingDailyQuota = null;
  let needsScriptUpdate = false;
  const errors = [];

  for (const target of targets) {
    const firstName = String(target.name || 'Cliente').split(' ')[0];
    const personalizedMsg = message
      .replace(/\{nome\}/gi, firstName)
      .replace(/\{codigo\}/gi, orderCode || target.lastOrderCode || '')
      .replace(/\{rastreio\}/gi, trackingCode || '');

    let extraBoxHtml = '';
    if (orderCode || trackingCode) {
      extraBoxHtml = `
        <div style="background:#faf5f6; border:1px solid #ead4da; border-radius:12px; padding:12px 16px; margin:14px 0; font-size:13px;">
          ${orderCode ? `<div><strong>Encomenda:</strong> <span style="font-family:monospace;">${orderCode}</span></div>` : ''}
          ${trackingCode ? `<div style="margin-top:4px;"><strong>Código de Rastreio:</strong> <span style="font-family:monospace;color:#18472e;font-weight:bold;">${trackingCode}</span></div>` : ''}
        </div>
      `;
    }

    const unsubscribeUrl = (mode === 'all' && target.unsubscribeToken)
      ? `${backendUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(target.unsubscribeToken)}`
      : '';

    const textBody = unsubscribeUrl
      ? `${personalizedMsg}\n\n---\nCancelar subscrição de novidades: ${unsubscribeUrl}`
      : personalizedMsg;

    const htmlBody = buildEmailHtml({
      storeName,
      siteUrl,
      title: subject,
      bodyText: personalizedMsg,
      extraBoxHtml,
      unsubscribeUrl
    });

    const sendRes = await sendEmailViaAppsScript(db, {
      to: target.email,
      subject,
      textBody,
      htmlBody
    });

    if (sendRes.success) {
      sentCount++;
      if (typeof sendRes.remainingDailyQuota === 'number') {
        remainingDailyQuota = sendRes.remainingDailyQuota;
      }
    } else {
      failedCount++;
      if (sendRes.needsScriptUpdate) needsScriptUpdate = true;
      errors.push(`${target.email}: ${sendRes.error}`);
      if (sendRes.needsScriptUpdate) break;
    }
  }

  if (!Array.isArray(db.emailLogs)) db.emailLogs = [];
  db.emailLogs.unshift({
    id: `mail_${Date.now()}`,
    mode,
    subject,
    recipientsCount: sentCount,
    failedCount,
    toPreview: mode === 'all' ? `Todos os inscritos (${targets.length})` : recipientEmail,
    orderCode: orderCode || '',
    trackingCode: trackingCode || '',
    sentAt: new Date().toISOString(),
    error: errors[0] || null
  });
  db.emailLogs = db.emailLogs.slice(0, 50);

  await saveDbAndSync(db);

  if (sentCount === 0 && failedCount > 0) {
    return res.status(502).json({
      success: false,
      needsScriptUpdate,
      error: errors[0] || 'Não foi possível enviar o e-mail.',
      sentCount,
      failedCount
    });
  }

  res.json({
    success: true,
    sentCount,
    failedCount,
    remainingDailyQuota,
    errors
  });
});

// 11. Reviews: Submit Review (Public, enters as pending)
app.post('/api/reviews', uploadMulti, async (req, res) => {
  try {
    const db = getDb();
    const { name, rating, comment, photoDataUrls } = req.body;

    if (!name || !rating || !comment) {
      return res.status(400).json({ error: 'Preencha o seu nome, classificação e comentário.' });
    }

    let photos = [];
    if (photoDataUrls) {
      try {
        const parsed = typeof photoDataUrls === 'string' ? JSON.parse(photoDataUrls) : photoDataUrls;
        if (Array.isArray(parsed)) {
          photos = parsed.map(sanitizeImageUrl).filter(Boolean).slice(0, 3);
        }
      } catch {}
    }

    const uploadedFiles = (req.files?.photos || []).concat(req.files?.photo || []).concat(req.files?.image || []);
    if (req.file) uploadedFiles.push(req.file);
    if (uploadedFiles.length > 0) {
      photos = [...photos, ...filesToPersistentDataUrls(uploadedFiles)].slice(0, 3);
    }

    const photoUrl = photos[0] || null;

    const newReview = {
      id: `rev_${Date.now()}`,
      name: sanitizeText(name),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: sanitizeText(comment),
      photoUrl,
      photos,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    db.reviews.unshift(newReview);
    await saveDbAndSync(db);

    res.json({
      success: true,
      message: 'Obrigado pela sua avaliação! Ela será publicada após validação da nossa equipa.'
    });
  } catch (err) {
    console.error('Error submitting review:', err);
    res.status(500).json({ error: 'Erro ao enviar avaliação.' });
  }
});

// 12. Reviews: Public Approved Reviews
app.get('/api/reviews', (req, res) => {
  const db = getDb();
  const approved = db.reviews.filter(r => r.status === 'approved');
  res.json(approved);
});

// 13. Reviews: Admin List All (Pending + Approved)
app.get('/api/admin/reviews', authAdmin, (req, res) => {
  const db = getDb();
  res.json(db.reviews);
});

// 14. Reviews: Admin Moderate Review
app.patch('/api/admin/reviews/:id/status', authAdmin, async (req, res) => {
  const { status } = req.body;
  const db = getDb();
  const review = db.reviews.find(r => r.id === req.params.id);

  if (!review) {
    return res.status(404).json({ error: 'Avaliação não encontrada.' });
  }

  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }

  review.status = status;
  await saveDbAndSync(db);
  res.json({ success: true, review });
});

// 15. Reviews: Admin Create Pre-Approved Review (e.g. from Google Reviews)
app.post('/api/admin/reviews', authAdmin, uploadMulti, async (req, res) => {
  try {
    const db = getDb();
    const { name, rating, comment, origin, badge, photoUrl: directPhotoUrl, photoDataUrls } = req.body;

    if (!name || !rating || !comment) {
      return res.status(400).json({ error: 'Preencha o nome do cliente, classificação e comentário.' });
    }

    let photos = [];
    if (photoDataUrls) {
      try {
        const parsed = typeof photoDataUrls === 'string' ? JSON.parse(photoDataUrls) : photoDataUrls;
        if (Array.isArray(parsed)) {
          photos = parsed.map(sanitizeImageUrl).filter(Boolean).slice(0, 3);
        }
      } catch {}
    }

    const uploadedFiles = (req.files?.photos || []).concat(req.files?.photo || []).concat(req.files?.image || []);
    if (req.file) uploadedFiles.push(req.file);
    if (uploadedFiles.length > 0) {
      photos = [...photos, ...filesToPersistentDataUrls(uploadedFiles)].slice(0, 3);
    }

    if (directPhotoUrl && !photos.length) {
      const clean = sanitizeImageUrl(directPhotoUrl);
      if (clean) photos.push(clean);
    }
    const photoUrl = photos[0] || null;

    const newReview = {
      id: `rev_${Date.now()}`,
      name: sanitizeText(name),
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: sanitizeText(comment),
      photoUrl,
      photos,
      origin: origin ? sanitizeText(origin) : 'google', // 'google' | 'loja'
      badge: badge ? sanitizeText(badge) : (origin === 'google' ? 'Avaliação no Google' : 'Compra Verificada'),
      status: 'approved',
      createdAt: new Date().toISOString()
    };

    db.reviews.unshift(newReview);
    await saveDbAndSync(db);

    res.json({
      success: true,
      review: newReview,
      message: 'Avaliação adicionada e publicada com sucesso!'
    });
  } catch (err) {
    console.error('Error adding admin review:', err);
    res.status(500).json({ error: 'Erro ao registar avaliação.' });
  }
});

// 16. Reviews: Admin Delete Review
app.delete('/api/admin/reviews/:id', authAdmin, async (req, res) => {
  const db = getDb();
  db.reviews = db.reviews.filter(r => r.id !== req.params.id);
  await saveDbAndSync(db);
  res.json({ success: true });
});

// 16b. Reviews: Admin Edit Review & Manage Photos
app.put('/api/admin/reviews/:id', authAdmin, uploadMulti, async (req, res) => {
  try {
    const db = getDb();
    const review = db.reviews.find(r => r.id === req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Avaliação não encontrada.' });
    }

    const { name, rating, comment, origin, badge, existingPhotos, photoDataUrls } = req.body;

    if (name) review.name = sanitizeText(name);
    if (rating !== undefined) review.rating = Math.min(5, Math.max(1, Number(rating) || 5));
    if (comment) review.comment = sanitizeText(comment);
    if (origin) {
      review.origin = sanitizeText(origin);
      review.badge = badge ? sanitizeText(badge) : (review.origin === 'google' ? 'Avaliação no Google' : 'Compra Verificada');
    } else if (badge) {
      review.badge = sanitizeText(badge);
    }

    // Parse existing photos to keep
    let keptPhotos = [];
    if (existingPhotos !== undefined) {
      if (typeof existingPhotos === 'string') {
        try {
          keptPhotos = JSON.parse(existingPhotos);
        } catch {
          keptPhotos = existingPhotos ? [existingPhotos] : [];
        }
      } else if (Array.isArray(existingPhotos)) {
        keptPhotos = existingPhotos;
      }
      keptPhotos = keptPhotos.map(sanitizeImageUrl).filter(Boolean);
    } else {
      keptPhotos = review.photos || (review.photoUrl ? [review.photoUrl] : []);
    }

    // Newly submitted compressed data URLs
    let newPhotos = [];
    if (photoDataUrls) {
      try {
        const parsed = typeof photoDataUrls === 'string' ? JSON.parse(photoDataUrls) : photoDataUrls;
        if (Array.isArray(parsed)) {
          newPhotos = parsed.map(sanitizeImageUrl).filter(Boolean);
        }
      } catch {}
    }

    // Fallback: multipart files converted to persistent Data URLs
    const uploadedFiles = (req.files?.photos || []).concat(req.files?.photo || []).concat(req.files?.image || []);
    if (req.file) uploadedFiles.push(req.file);
    if (uploadedFiles.length > 0) {
      newPhotos = [...newPhotos, ...filesToPersistentDataUrls(uploadedFiles)];
    }

    const allPhotos = [...keptPhotos, ...newPhotos].slice(0, 3);
    review.photos = allPhotos;
    review.photoUrl = allPhotos[0] || null;

    await saveDbAndSync(db);
    res.json({ success: true, review, message: 'Avaliação atualizada com sucesso!' });
  } catch (err) {
    console.error('Error updating review:', err);
    res.status(500).json({ error: 'Erro ao atualizar avaliação: ' + err.message });
  }
});

// 16c. Reviews: Admin Sync / Restore Reviews from Admin Backup
app.post('/api/admin/reviews/sync', authAdmin, async (req, res) => {
  try {
    const { backupReviews } = req.body;
    if (!Array.isArray(backupReviews)) {
      return res.status(400).json({ error: 'backupReviews must be an array' });
    }
    const db = getDb();
    let updated = false;
    for (const bRev of backupReviews) {
      if (!bRev || !bRev.id) continue;
      if (['rev-1', 'rev-2', 'rev-3'].includes(bRev.id)) continue;
      const existing = db.reviews.find(r => r.id === bRev.id);
      if (!existing) {
        db.reviews.unshift(bRev);
        updated = true;
      } else {
        // If existing review on server had broken /uploads/ while backup has data URLs, restore them
        const existingHasData = (existing.photos || []).some(p => p && p.startsWith('data:image/'));
        const backupHasData = (bRev.photos || []).some(p => p && p.startsWith('data:image/'));
        if (!existingHasData && backupHasData) {
          existing.photos = bRev.photos;
          existing.photoUrl = bRev.photoUrl || bRev.photos[0] || null;
          updated = true;
        }
      }
    }
    if (updated) {
      await saveDbAndSync(db);
    }
    res.json({ success: true, reviews: db.reviews });
  } catch (err) {
    console.error('Error syncing reviews:', err);
    res.status(500).json({ error: 'Erro ao sincronizar avaliações.' });
  }
});

// 17. Stock: Admin Google Sheets Live Stock Sync
app.get('/api/admin/stock', authAdmin, async (req, res) => {
  try {
    const sheetId = '1e4iCyvMsLaz2zGzrW0mqcosvbHDLmhwdpnbuXzeoSxo';
    const gvizUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=Estoque`;

    const response = await fetch(gvizUrl);
    if (!response.ok) {
      return res.status(502).json({ error: 'Não foi possível aceder à folha de cálculo do Google Sheets.' });
    }

    const text = await response.text();
    const jsonStr = text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1);
    const parsed = JSON.parse(jsonStr);

    const rows = parsed.table?.rows || [];
    
    // Row 0 has summary metrics
    const summaryRow = rows[0]?.c || [];
    const summary = {
      totalItems: summaryRow[1]?.v || '34',
      availableItems: summaryRow[4]?.v != null ? summaryRow[4]?.v : '33',
      lowOrOutOfStockItems: summaryRow[7]?.v != null ? summaryRow[7]?.v : '13',
      totalStockValue: summaryRow[10]?.f || summaryRow[10]?.v || '€497,55'
    };

    // Rows 2 onwards are inventory items
    const items = rows.slice(2).map((r, idx) => {
      const c = r.c || [];
      const name = c[1] ? (c[1].v || '') : '';
      if (!name) return null;

      return {
        id: `item_${idx + 1}`,
        name: String(name).trim(),
        category: c[2] ? String(c[2].v || 'Outro').trim() : 'Outro',
        initialStock: c[3] ? (c[3].v != null ? c[3].v : c[3].f) : 0,
        outputs: c[4] ? (c[4].v != null ? c[4].v : c[4].f) : 0,
        losses: c[5] ? (c[5].v != null ? c[5].v : c[5].f) : 0,
        currentStock: c[7] ? (c[7].v != null ? c[7].v : c[7].f) : 0,
        minStock: c[8] ? (c[8].v != null ? c[8].v : c[8].f) : 0,
        unitValue: c[9] ? (c[9].f || c[9].v || '0,00 €') : '0,00 €',
        status: c[10] ? String(c[10].v || 'Em Estoque').trim() : 'Em Estoque',
        availableInStore: c[11] ? Boolean(c[11].v) : true
      };
    }).filter(Boolean);

    res.json({
      success: true,
      sheetId,
      sheetTitle: 'Gastos Fotos imãs',
      tabName: 'Estoque',
      summary,
      items,
      lastSync: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error fetching stock from Google Sheets:', err);
    res.status(500).json({ error: 'Erro ao carregar estoque do Google Sheets: ' + err.message });
  }
});

// 18. Stock: Admin Manual Deduction via Webhook
app.post('/api/admin/stock/deduct', authAdmin, async (req, res) => {
  try {
    const { item, quantity } = req.body;
    const db = getDb();
    const webhookUrl = db.settings?.stockWebhookUrl || 'https://script.google.com/macros/s/AKfycbzHDz-ph4CPy65wZhTW8wBM6K4bJjhRb1cPl3JAmSOFaI3K77rMn7_G2Mtda8LUNfnx/exec';

    if (!item || !quantity) {
      return res.status(400).json({ error: 'Informe o item e a quantidade para dar baixa.' });
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: String(item).trim(), quantity: Number(quantity) }),
      redirect: 'follow'
    });

    const result = await response.json();
    res.json({ success: true, result });
  } catch (err) {
    console.error('Erro ao dar baixa manual no estoque:', err);
    res.status(500).json({ error: 'Erro ao comunicar com o Google Apps Script: ' + err.message });
  }
});

// 19. Addons: Get Active Addons (Public)
app.get('/api/addons', (req, res) => {
  const db = getDb();
  const addons = (db.settings?.addons || []).filter(
    a => a.active !== false && (typeof a.stockQuantity !== 'number' || a.stockQuantity > 0)
  );
  res.json(addons);
});

// 19b. Addons: Get ALL Addons for Admin (Active + Paused)
app.get('/api/admin/addons', authAdmin, (req, res) => {
  const db = getDb();
  res.json(db.settings?.addons || []);
});

// 20. Addons: Admin Add New Addon / Packaging
app.post('/api/admin/addons', authAdmin, upload.single('image'), async (req, res) => {
  try {
    const db = getDb();
    const { name, price, category, sheetItemName, description, stockQuantity, imageUrl: directImageUrl, imageDataUrl } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ error: 'Informe o nome e o preço do produto adicional.' });
    }

    const allowedCategories = ['caixas', 'sacas', 'enfeites'];
    const safeCategory = allowedCategories.includes(category) ? category : 'caixas';

    let imageUrl = '';
    if (imageDataUrl) {
      imageUrl = sanitizeImageUrl(imageDataUrl);
    } else if (req.file) {
      const converted = filesToPersistentDataUrls([req.file]);
      imageUrl = converted[0] || '';
    } else if (directImageUrl) {
      imageUrl = sanitizeImageUrl(directImageUrl);
    }

    if (!db.settings.addons) db.settings.addons = [];

    const newAddon = {
      id: `addon_${Date.now()}`,
      name: sanitizeText(name),
      price: Number(price) || 0,
      category: safeCategory,
      imageUrl,
      sheetItemName: sheetItemName ? sanitizeText(sheetItemName) : '',
      description: description ? sanitizeText(description) : '',
      stockQuantity: parseStockQuantity(stockQuantity),
      active: true,
      createdAt: new Date().toISOString()
    };

    db.settings.addons.push(newAddon);
    await saveDbAndSync(db);

    res.json({ success: true, addon: newAddon, message: 'Produto adicional cadastrado com sucesso!' });
  } catch (err) {
    console.error('Error adding addon:', err);
    res.status(500).json({ error: 'Erro ao cadastrar produto adicional.' });
  }
});

// 21. Addons: Admin Delete Addon
app.delete('/api/admin/addons/:id', authAdmin, async (req, res) => {
  const db = getDb();
  if (db.settings.addons) {
    db.settings.addons = db.settings.addons.filter(a => a.id !== req.params.id);
    await saveDbAndSync(db);
  }
  res.json({ success: true });
});

// 22. Addons: Admin Toggle / Update Addon
app.patch('/api/admin/addons/:id', authAdmin, upload.single('image'), async (req, res) => {
  const db = getDb();
  const addon = (db.settings?.addons || []).find(a => a.id === req.params.id);
  if (!addon) {
    return res.status(404).json({ error: 'Item não encontrado.' });
  }

  const allowedCategories = ['caixas', 'sacas', 'enfeites'];
  if (req.body.active !== undefined) addon.active = String(req.body.active) === 'true' || req.body.active === true;
  if (req.body.name) addon.name = sanitizeText(req.body.name);
  if (req.body.price !== undefined) addon.price = Number(req.body.price);
  if (req.body.category !== undefined && allowedCategories.includes(req.body.category)) {
    addon.category = req.body.category;
  }
  if (req.body.sheetItemName !== undefined) addon.sheetItemName = sanitizeText(req.body.sheetItemName);
  if (req.body.description !== undefined) addon.description = sanitizeText(req.body.description);
  if (req.body.stockQuantity !== undefined) addon.stockQuantity = parseStockQuantity(req.body.stockQuantity);

  if (req.body.imageDataUrl) {
    const clean = sanitizeImageUrl(req.body.imageDataUrl);
    if (clean) addon.imageUrl = clean;
  } else if (req.file) {
    const converted = filesToPersistentDataUrls([req.file]);
    if (converted[0]) addon.imageUrl = converted[0];
  } else if (req.body.removeImage === 'true' || req.body.removeImage === true) {
    addon.imageUrl = '';
  } else if (req.body.imageUrl !== undefined) {
    addon.imageUrl = sanitizeImageUrl(req.body.imageUrl);
  }

  await saveDbAndSync(db);
  res.json({ success: true, addon, message: 'Produto adicional atualizado com sucesso!' });
});

// 22a. Addons: Admin Quick Manual Stock Adjust (-1 / +1 / Set) & Optional Sheet Deduction
app.post('/api/admin/addons/:id/stock', authAdmin, async (req, res) => {
  const db = getDb();
  const addon = (db.settings?.addons || []).find(a => a.id === req.params.id);
  if (!addon) {
    return res.status(404).json({ error: 'Item não encontrado.' });
  }

  const delta = req.body?.delta !== undefined ? Math.trunc(Number(req.body.delta)) : null;
  const setQuantity = req.body?.setQuantity !== undefined ? parseStockQuantity(req.body.setQuantity) : undefined;
  const deductFromSheet = Boolean(req.body?.deductFromSheet);

  if (setQuantity !== undefined) {
    addon.stockQuantity = setQuantity;
  } else if (delta !== null && Number.isFinite(delta)) {
    const current = typeof addon.stockQuantity === 'number' ? addon.stockQuantity : 0;
    addon.stockQuantity = Math.max(0, current + delta);
  } else {
    return res.status(400).json({ error: 'Informe delta ou setQuantity.' });
  }

  let sheetDeducted = false;
  if (deductFromSheet && delta !== null && delta < 0 && addon.sheetItemName) {
    const webhookUrl = db.settings?.stockWebhookUrl || defaultDb.settings.stockWebhookUrl;
    if (webhookUrl) {
      try {
        const resp = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item: addon.sheetItemName, quantity: Math.abs(delta) }),
          redirect: 'follow'
        });
        if (resp.ok) sheetDeducted = true;
      } catch (e) {
        console.warn(`[Addon Stock Manual] Erro ao dar baixa em ${addon.sheetItemName}:`, e.message);
      }
    }
  }

  await saveDbAndSync(db);
  res.json({ success: true, addon, sheetDeducted });
});

// 22b. Addons: Admin Sync / Restore Addons from Admin Backup
app.post('/api/admin/addons/sync', authAdmin, async (req, res) => {
  try {
    const { backupAddons } = req.body;
    if (!Array.isArray(backupAddons)) {
      return res.status(400).json({ error: 'backupAddons must be an array' });
    }
    const db = getDb();
    let updated = false;

    // If cloud persistence isn't active yet and server started empty while admin has saved addons, restore them
    const current = db.settings.addons || [];
    for (const bAdd of backupAddons) {
      if (!bAdd || !bAdd.id) continue;
      if (['addon-caixa-rosa', 'addon-sacola-rosa', 'addon-saco-organza'].includes(bAdd.id)) continue;
      const existing = current.find(a => a.id === bAdd.id);
      if (!existing) {
        current.push(bAdd);
        updated = true;
      } else if (!existing.imageUrl?.startsWith('data:image/') && bAdd.imageUrl?.startsWith('data:image/')) {
        existing.imageUrl = bAdd.imageUrl;
        updated = true;
      }
    }

    if (updated) {
      db.settings.addons = current;
      await saveDbAndSync(db);
    }
    res.json({ success: true, addons: db.settings.addons || [] });
  } catch (err) {
    console.error('Error syncing addons:', err);
    res.status(500).json({ error: 'Erro ao sincronizar embalagens.' });
  }
});

// 23. Cloud Database Status & Manual Sync (Google Drive via Apps Script)
app.get('/api/admin/cloud-status', authAdmin, async (req, res) => {
  const db = getDb();
  const webhookUrl = db?.settings?.stockWebhookUrl || defaultDb.settings.stockWebhookUrl;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const ping = await fetch(`${webhookUrl}?action=status&key=${encodeURIComponent(CLOUD_DB_SECRET)}`, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal
    });
    clearTimeout(timer);
    const text = await ping.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch {}
    if (parsed && parsed.success) {
      cloudSyncStatus.enabled = true;
      cloudSyncStatus.error = null;
    } else {
      cloudSyncStatus.enabled = false;
      cloudSyncStatus.error = 'Apps Script ainda não atualizado para o Banco na Nuvem.';
    }
  } catch (err) {
    cloudSyncStatus.error = err.message;
  }
  res.json(cloudSyncStatus);
});

app.post('/api/admin/cloud-sync', authAdmin, async (req, res) => {
  const db = getDb();
  const result = await syncDbToCloud(db);
  res.json({ ...result, status: cloudSyncStatus });
});

// 16. Portugal CTT & Google Sheets Shipping Calculator
app.get('/api/shipping/calculate', async (req, res) => {
  const { postalCode, methodId } = req.query;
  const db = getDb();
  const methods = db.settings.shippingMethods || [];

  // Default method if none chosen: CTT Correio Verde (2,70 €)
  let chosenMethod = methods.find(m => m.id === methodId) || methods[0];

  res.json({
    found: true,
    currency: '€',
    fee: chosenMethod.fee,
    days: chosenMethod.days,
    methodName: chosenMethod.name,
    desc: chosenMethod.desc,
    availableMethods: methods
  });
});

// Production fallback: serve built client
const distPath = path.join(rootDir, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`✨ Servidor KM Personalizados Portugal rodando na porta ${PORT}`);
});
