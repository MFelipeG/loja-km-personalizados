import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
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
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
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
    cloudSyncStatus.error = err.message;
    return { success: false, error: err.message };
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
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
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
          sheetItemName: a.sheetItemName ? sanitizeText(a.sheetItemName) : ''
        }))
      : (packaging ? [{
          id: sanitizeText(packaging.id),
          name: sanitizeText(packaging.name),
          category: sanitizeText(packaging.category || 'caixas'),
          price: Number(packaging.price) || 0,
          sheetItemName: packaging.sheetItemName ? sanitizeText(packaging.sheetItemName) : ''
        }] : []);

    const packagingFee = normalizedAddons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
    const grandTotal = (Number(subtotal) || 0) + (Number(shippingFee) || 0) + packagingFee;

    const newOrder = {
      id: `ord_${Date.now()}`,
      code,
      customerName: sanitizeText(customerName) || 'Cliente',
      customerPhone: sanitizeText(customerPhone) || '',
      kitId: kitId || 'personalizado',
      kitName: kitName || `${items.length} Bótons Ímãs`,
      quantity: Number(quantity) || items.length,
      subtotal: Number(subtotal) || 0,
      selectedAddons: normalizedAddons,
      packaging: normalizedAddons.length > 0 ? {
        id: normalizedAddons.map(a => a.id).join(','),
        name: normalizedAddons.map(a => a.name).join(' + '),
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
        { status: 'Pendente', date: new Date().toISOString(), note: 'Pedido criado no site' }
      ],
      createdAt: new Date().toISOString()
    };

    db.orders.unshift(newOrder);
    saveDb(db);

    // Baixa automática no Estoque (Google Sheets) via Apps Script Webhook
    const webhookUrl = db.settings?.stockWebhookUrl || 'https://script.google.com/macros/s/AKfycbzHDz-ph4CPy65wZhTW8wBM6K4bJjhRb1cPl3JAmSOFaI3K77rMn7_G2Mtda8LUNfnx/exec';
    const totalUnits = Number(newOrder.quantity) || newOrder.items.length || 2;
    
    // Insumos e Plástico Laminador têm baixa equivalente ao número de bótons
    const itemsToDeduct = [
      { item: 'Insumos', quantity: totalUnits },
      { item: 'Plástico Laminador', quantity: totalUnits }
    ];

    // Se o cliente escolheu embalagens/itens adicionais (Caixa, Saca, Enfeite), dá baixa de 1 unidade para cada item vinculado
    for (const addonItem of normalizedAddons) {
      if (addonItem.sheetItemName) {
        itemsToDeduct.push({ item: addonItem.sheetItemName, quantity: 1 });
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
  const addons = (db.settings?.addons || []).filter(a => a.active !== false);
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
    const { name, price, category, sheetItemName, description, imageUrl: directImageUrl, imageDataUrl } = req.body;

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
