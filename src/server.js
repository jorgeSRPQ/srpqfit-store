// SRPQ Fit Store: tienda web local de productos de gimnasio.
// Construida a partir de docs/04_hu_refinadas_srpqfit.md.
// Todo el manejo de pedidos es síncrono: Node atiende una petición a la vez dentro
// de cada handler, así el descuento de stock y la creación del pedido son atómicos.
const express = require('express');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const {
  seed, hashPassword, verifyPassword, CATEGORIES, LIMA_DISTRICTS, COUPONS, COUPON_VALID_UNTIL,
} = require('./seed');

const PORT = process.env.PORT || 3000;
const DB_FILE = process.env.DB_FILE || path.join(__dirname, '..', 'data', 'db.json');
const TEST_MODE = process.env.NODE_ENV !== 'production';

const MAX_QTY_PER_PRODUCT = 10;
const MAX_UNITS_PER_CART = 20;
const FREE_SHIPPING_CENTS = 30000;
const SHIPPING_CENTS = 1500;
const HEAVY_LIMIT_GRAMS = 50000;
const HEAVY_SURCHARGE_CENTS = 2000;
const LOCK_FAILURES = 3;
const LOCK_MINUTES = 15;
const SESSION_IDLE_MINUTES = 30;

// ---------- Estado y persistencia ----------
let db = loadDb();
let sessions = {};            // token -> { userId, lastActivity }
let idempotency = {};         // userId:key -> { status, body }
let clockOffsetMs = 0;

function loadDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return seed();
  }
}
function saveDb() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}
function now() {
  return Date.now() + clockOffsetMs;
}

// ---------- Utilidades ----------
const ERRORS = {
  'ERR-DATOS-INVALIDOS': [400, 'Revisa los datos ingresados'],
  'ERR-PASSWORD-INVALIDA': [400, 'La contraseña debe tener entre 8 y 20 caracteres, con al menos una letra y un número'],
  'ERR-EMAIL-DUPLICADO': [409, 'Ya existe una cuenta con este correo'],
  'ERR-CREDENCIALES': [401, 'Correo o contraseña incorrectos'],
  'ERR-CUENTA-BLOQUEADA': [423, 'Tu cuenta está bloqueada por 15 minutos por intentos fallidos'],
  'ERR-NO-AUTENTICADO': [401, 'Inicia sesión para continuar'],
  'ERR-SIN-PERMISO': [403, 'No tienes permiso para realizar esta acción'],
  'ERR-NO-ENCONTRADO': [404, 'El recurso solicitado no existe'],
  'ERR-PRODUCTO-AGOTADO': [409, 'Producto agotado'],
  'ERR-STOCK-INSUFICIENTE': [409, 'Solo quedan {n} unidades de {producto}'],
  'ERR-CANTIDAD-INVALIDA': [400, 'La cantidad debe ser un número entero entre 1 y 10'],
  'ERR-LIMITE-CARRITO': [422, 'El carrito admite como máximo 20 unidades'],
  'ERR-CUPON-INVALIDO': [404, 'El cupón no existe'],
  'ERR-CUPON-VENCIDO': [422, 'El cupón ha vencido'],
  'ERR-CUPON-MINIMO': [422, 'Este cupón requiere una compra mínima de S/ {monto}'],
  'ERR-CARRITO-VACIO': [422, 'Tu carrito está vacío'],
  'ERR-DISTRITO-NO-CUBIERTO': [422, 'Por ahora solo enviamos a Lima Metropolitana'],
  'ERR-TARJETA-INVALIDA': [400, 'La tarjeta no es válida'],
  'ERR-PAGO-RECHAZADO': [402, 'El pago fue rechazado. Prueba con otra tarjeta'],
  'ERR-PRECIO-INVALIDO': [400, 'El precio debe ser mayor a S/ 0.00'],
  'ERR-STOCK-INVALIDO': [400, 'El stock debe ser un número entero entre 0 y 999'],
  'ERR-TRANSICION-INVALIDA': [422, 'No se puede cambiar el pedido de {origen} a {destino}'],
};

function fail(res, code, params = {}) {
  const [status, template] = ERRORS[code];
  const message = template.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
  return res.status(status).json({ code, message });
}

const money = (cents) => Math.round(cents) / 100;
const fmt = (cents) => (cents / 100).toFixed(2);

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}
function normalizeText(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
function isStrictInt(v) {
  return typeof v === 'number' && Number.isInteger(v);
}
function toCents(value) {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  const cents = Math.round(n * 100);
  if (Math.abs(cents - n * 100) > 1e-6) return null; // más de 2 decimales
  return cents;
}

function publicProduct(p) {
  return {
    id: p.id, name: p.name, category: p.category, price: money(p.priceCents),
    weightKg: p.weightGrams / 1000, stock: p.stock, active: p.active, soldOut: p.stock === 0,
  };
}

// ---------- Cálculo del carrito (sección 3.1 de las HU refinadas) ----------
function getCart(userId) {
  if (!db.carts[userId]) db.carts[userId] = { items: {}, coupon: null };
  return db.carts[userId];
}

function couponDiscount(coupon, subtotalCents) {
  if (!coupon) return 0;
  const c = COUPONS[coupon];
  const raw = c.type === 'percent' ? Math.floor((subtotalCents * c.value + 50) / 100) : c.value;
  return Math.min(raw, subtotalCents);
}

function computeCart(userId) {
  const cart = getCart(userId);
  const items = [];
  let subtotal = 0;
  let weight = 0;
  let units = 0;
  for (const [productId, qty] of Object.entries(cart.items)) {
    const p = db.products.find((x) => x.id === productId);
    if (!p) continue;
    const line = p.priceCents * qty;
    subtotal += line;
    weight += p.weightGrams * qty;
    units += qty;
    items.push({ productId, name: p.name, price: money(p.priceCents), quantity: qty, lineTotal: money(line), stock: p.stock });
  }
  const discount = couponDiscount(cart.coupon, subtotal);
  const net = subtotal - discount;
  const shipping = items.length === 0 || net >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_CENTS;
  const surcharge = weight > HEAVY_LIMIT_GRAMS ? HEAVY_SURCHARGE_CENTS : 0;
  const total = net + shipping + surcharge;
  const igv = total - Math.round(total / 1.18);
  return {
    raw: { subtotal, discount, net, shipping, surcharge, total, igv, weight, units },
    view: {
      items, units, coupon: cart.coupon,
      subtotal: money(subtotal), discount: money(discount), net: money(net),
      shipping: money(shipping), weightKg: weight / 1000, surcharge: money(surcharge),
      total: money(total), igv: money(igv),
    },
  };
}

// Si el subtotal baja del mínimo del cupón aplicado, se quita y se avisa (D-05).
function revalidateCoupon(userId) {
  const cart = getCart(userId);
  if (!cart.coupon) return null;
  const { raw } = computeCart(userId);
  if (raw.subtotal < COUPONS[cart.coupon].minCents) {
    const code = cart.coupon;
    cart.coupon = null;
    return `Se quitó el cupón ${code} porque tu compra ya no alcanza el mínimo`;
  }
  return null;
}

function cartResponse(userId, notice = null) {
  return { ...computeCart(userId).view, notice };
}

// ---------- App ----------
const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

// JSON mal formado -> error controlado, sin trazas
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') return fail(res, 'ERR-DATOS-INVALIDOS');
  return next(err);
});

function currentUser(req) {
  const token = req.cookies.sid;
  const s = token && sessions[token];
  if (!s) return null;
  if (now() - s.lastActivity >= SESSION_IDLE_MINUTES * 60000) {
    delete sessions[token];
    return null;
  }
  s.lastActivity = now();
  return db.users.find((u) => u.id === s.userId) || null;
}

function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return fail(res, 'ERR-NO-AUTENTICADO');
  req.user = user;
  return next();
}
function requireAdmin(req, res, next) {
  const user = currentUser(req);
  if (!user) return fail(res, 'ERR-NO-AUTENTICADO');
  if (user.role !== 'Administrador') return fail(res, 'ERR-SIN-PERMISO');
  req.user = user;
  return next();
}

// ---------- HU-01A Registro ----------
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = normalizeEmail(email);
  if (cleanName.length < 2 || cleanName.length > 60 || !EMAIL_RE.test(cleanEmail)) return fail(res, 'ERR-DATOS-INVALIDOS');
  if (typeof password !== 'string' || !PASSWORD_RE.test(password)) return fail(res, 'ERR-PASSWORD-INVALIDA');
  if (db.users.some((u) => u.email === cleanEmail)) return fail(res, 'ERR-EMAIL-DUPLICADO');
  const user = { id: `U${db.nextUserId++}`, name: cleanName, email: cleanEmail, role: 'Cliente', passwordHash: hashPassword(password) };
  db.users.push(user);
  saveDb();
  return res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

// ---------- HU-01B Inicio y cierre de sesión ----------
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const key = normalizeEmail(email);
  if (!key || typeof password !== 'string') return fail(res, 'ERR-DATOS-INVALIDOS');

  const att = db.loginAttempts[key] || { failures: 0, lockedUntil: 0 };
  if (att.lockedUntil && now() < att.lockedUntil) return fail(res, 'ERR-CUENTA-BLOQUEADA');
  if (att.lockedUntil && now() >= att.lockedUntil) { att.failures = 0; att.lockedUntil = 0; }

  const user = db.users.find((u) => u.email === key);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    att.failures += 1;
    if (att.failures >= LOCK_FAILURES) att.lockedUntil = now() + LOCK_MINUTES * 60000;
    db.loginAttempts[key] = att;
    saveDb();
    return att.lockedUntil ? fail(res, 'ERR-CUENTA-BLOQUEADA') : fail(res, 'ERR-CREDENCIALES');
  }
  delete db.loginAttempts[key];
  saveDb();
  const token = crypto.randomBytes(24).toString('hex');
  sessions[token] = { userId: user.id, lastActivity: now() };
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax' });
  return res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

app.post('/api/auth/logout', (req, res) => {
  if (req.cookies.sid) delete sessions[req.cookies.sid];
  res.clearCookie('sid');
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const u = req.user;
  return res.json({ id: u.id, name: u.name, email: u.email, role: u.role });
});

// ---------- HU-02 Catálogo ----------
app.get('/api/products', (req, res) => {
  const q = normalizeText(req.query.q);
  const { category } = req.query;
  const min = req.query.min !== undefined && req.query.min !== '' ? toCents(req.query.min) : null;
  const max = req.query.max !== undefined && req.query.max !== '' ? toCents(req.query.max) : null;
  const list = db.products
    .filter((p) => p.active)
    .filter((p) => !q || normalizeText(p.name).includes(q))
    .filter((p) => !category || p.category === category)
    .filter((p) => min === null || p.priceCents >= min)
    .filter((p) => max === null || p.priceCents <= max)
    .map(publicProduct);
  return res.json({ products: list, categories: CATEGORIES });
});

// ---------- HU-03 Carrito ----------
app.get('/api/cart', requireAuth, (req, res) => res.json(cartResponse(req.user.id)));

function setCartQuantity(req, res, productId, newQty, { allowZero }) {
  const cart = getCart(req.user.id);
  if (allowZero && newQty === 0) {
    delete cart.items[productId];
    const notice = revalidateCoupon(req.user.id);
    saveDb();
    return res.json(cartResponse(req.user.id, notice));
  }
  if (!isStrictInt(newQty) || newQty < 1 || newQty > MAX_QTY_PER_PRODUCT) return fail(res, 'ERR-CANTIDAD-INVALIDA');
  const p = db.products.find((x) => x.id === productId && x.active);
  if (!p) return fail(res, 'ERR-NO-ENCONTRADO');
  if (p.stock === 0) return fail(res, 'ERR-PRODUCTO-AGOTADO');
  if (newQty > p.stock) return fail(res, 'ERR-STOCK-INSUFICIENTE', { n: p.stock, producto: p.name });
  const otherUnits = Object.entries(cart.items).filter(([id]) => id !== productId).reduce((a, [, q]) => a + q, 0);
  if (otherUnits + newQty > MAX_UNITS_PER_CART) return fail(res, 'ERR-LIMITE-CARRITO');
  cart.items[productId] = newQty;
  const notice = revalidateCoupon(req.user.id);
  saveDb();
  return res.json(cartResponse(req.user.id, notice));
}

app.post('/api/cart/items', requireAuth, (req, res) => {
  const { productId, quantity } = req.body || {};
  if (!isStrictInt(quantity) || quantity < 1 || quantity > MAX_QTY_PER_PRODUCT) return fail(res, 'ERR-CANTIDAD-INVALIDA');
  const current = getCart(req.user.id).items[productId] || 0;
  // El precio que envíe el cliente se ignora: siempre se usa el del catálogo.
  return setCartQuantity(req, res, productId, current + quantity, { allowZero: false });
});

app.patch('/api/cart/items/:productId', requireAuth, (req, res) => {
  const { quantity } = req.body || {};
  if (!(req.params.productId in getCart(req.user.id).items)) return fail(res, 'ERR-NO-ENCONTRADO');
  return setCartQuantity(req, res, req.params.productId, quantity, { allowZero: true });
});

app.delete('/api/cart/items/:productId', requireAuth, (req, res) => {
  delete getCart(req.user.id).items[req.params.productId];
  const notice = revalidateCoupon(req.user.id);
  saveDb();
  return res.json(cartResponse(req.user.id, notice));
});

// ---------- HU-04 Cupones ----------
app.post('/api/cart/coupon', requireAuth, (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const coupon = COUPONS[code];
  if (!coupon) return fail(res, 'ERR-CUPON-INVALIDO');
  if (now() > COUPON_VALID_UNTIL) return fail(res, 'ERR-CUPON-VENCIDO');
  const { raw } = computeCart(req.user.id);
  if (raw.subtotal < coupon.minCents) return fail(res, 'ERR-CUPON-MINIMO', { monto: fmt(coupon.minCents) });
  getCart(req.user.id).coupon = code; // un segundo cupón reemplaza al primero
  saveDb();
  return res.json(cartResponse(req.user.id));
});

app.delete('/api/cart/coupon', requireAuth, (req, res) => {
  getCart(req.user.id).coupon = null;
  saveDb();
  return res.json(cartResponse(req.user.id));
});

// ---------- HU-05B Checkout ----------
const APPROVED_CARD = '4111111111111111';
const REJECTED_CARD = '4000000000000002';

app.get('/api/districts', (req, res) => res.json({ districts: LIMA_DISTRICTS }));

app.post('/api/orders', requireAuth, (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key || key.length > 100) return fail(res, 'ERR-DATOS-INVALIDOS');
  const idemKey = `${req.user.id}:${key}`;
  if (idempotency[idemKey]) return res.status(200).json(idempotency[idemKey]);

  const { address, district, cardNumber } = req.body || {};
  const cart = getCart(req.user.id);
  if (Object.keys(cart.items).length === 0) return fail(res, 'ERR-CARRITO-VACIO');
  if (typeof address !== 'string' || address.trim().length < 5 || address.trim().length > 120) return fail(res, 'ERR-DATOS-INVALIDOS');
  if (!LIMA_DISTRICTS.includes(district)) return fail(res, 'ERR-DISTRITO-NO-CUBIERTO');
  const card = typeof cardNumber === 'string' ? cardNumber.replace(/\s+/g, '') : '';
  if (card !== APPROVED_CARD && card !== REJECTED_CARD) return fail(res, 'ERR-TARJETA-INVALIDA');

  // Se valida otra vez el stock al pagar (D-04)
  for (const [productId, qty] of Object.entries(cart.items)) {
    const p = db.products.find((x) => x.id === productId);
    if (!p || !p.active) return fail(res, 'ERR-NO-ENCONTRADO');
    if (qty > p.stock) return fail(res, 'ERR-STOCK-INSUFICIENTE', { n: p.stock, producto: p.name });
  }
  if (card === REJECTED_CARD) return fail(res, 'ERR-PAGO-RECHAZADO');

  // Transacción: descuento de stock + creación del pedido + vaciado del carrito.
  const { raw, view } = computeCart(req.user.id);
  for (const [productId, qty] of Object.entries(cart.items)) {
    db.products.find((x) => x.id === productId).stock -= qty;
  }
  const order = {
    number: `SRPQ-${String(db.nextOrderNumber++).padStart(6, '0')}`,
    userId: req.user.id,
    createdAt: new Date(now()).toISOString(),
    status: 'PAGADO',
    address: address.trim(),
    district,
    items: view.items.map(({ productId, name, price, quantity, lineTotal }) => ({ productId, name, price, quantity, lineTotal })),
    coupon: cart.coupon,
    subtotal: view.subtotal, discount: view.discount, shipping: view.shipping,
    surcharge: view.surcharge, total: money(raw.total), igv: view.igv,
  };
  db.orders.push(order);
  db.carts[req.user.id] = { items: {}, coupon: null };
  saveDb();
  const body = publicOrder(order);
  idempotency[idemKey] = body;
  return res.status(201).json(body);
});

function publicOrder(o) {
  const { userId, ...rest } = o;
  return rest;
}

// ---------- HU-07 Historial ----------
app.get('/api/orders', requireAuth, (req, res) => {
  const list = db.orders.filter((o) => o.userId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.number.localeCompare(a.number));
  return res.json({ orders: list.map(publicOrder) });
});

app.get('/api/orders/:number', requireAuth, (req, res) => {
  const o = db.orders.find((x) => x.number === req.params.number && x.userId === req.user.id);
  if (!o) return fail(res, 'ERR-NO-ENCONTRADO');
  return res.json(publicOrder(o));
});

// ---------- HU-06A Administración de productos ----------
function validateProductFields(body, partial) {
  const out = {};
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 80) return { error: 'ERR-DATOS-INVALIDOS' };
    out.name = body.name.trim();
  }
  if (!partial || body.category !== undefined) {
    if (!CATEGORIES.includes(body.category)) return { error: 'ERR-DATOS-INVALIDOS' };
    out.category = body.category;
  }
  if (!partial || body.price !== undefined) {
    const cents = toCents(body.price);
    if (cents === null || cents <= 0) return { error: 'ERR-PRECIO-INVALIDO' };
    out.priceCents = cents;
  }
  if (!partial || body.stock !== undefined) {
    if (!isStrictInt(body.stock) || body.stock < 0 || body.stock > 999) return { error: 'ERR-STOCK-INVALIDO' };
    out.stock = body.stock;
  }
  if (!partial || body.weightKg !== undefined) {
    const w = Number(body.weightKg ?? 0);
    if (!Number.isFinite(w) || w < 0 || w > 500) return { error: 'ERR-DATOS-INVALIDOS' };
    out.weightGrams = Math.round(w * 1000);
  }
  if (body.active !== undefined) {
    if (typeof body.active !== 'boolean') return { error: 'ERR-DATOS-INVALIDOS' };
    out.active = body.active;
  }
  return { out };
}

app.get('/api/admin/products', requireAdmin, (req, res) => res.json({ products: db.products.map(publicProduct) }));

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const { error, out } = validateProductFields(req.body || {}, false);
  if (error) return fail(res, error);
  const product = { id: `P${String(db.nextProductId++).padStart(2, '0')}`, active: true, ...out };
  db.products.push(product);
  saveDb();
  return res.status(201).json(publicProduct(product));
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const p = db.products.find((x) => x.id === req.params.id);
  if (!p) return fail(res, 'ERR-NO-ENCONTRADO');
  const { error, out } = validateProductFields(req.body || {}, true);
  if (error) return fail(res, error);
  Object.assign(p, out);
  saveDb();
  return res.json(publicProduct(p));
});

// ---------- HU-06B Estados del pedido ----------
const TRANSITIONS = {
  PAGADO: ['PREPARANDO', 'CANCELADO'],
  PREPARANDO: ['ENVIADO'],
  ENVIADO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const list = [...db.orders].sort((a, b) => b.number.localeCompare(a.number)).map((o) => ({
    ...publicOrder(o), customer: db.users.find((u) => u.id === o.userId)?.email,
  }));
  return res.json({ orders: list });
});

app.patch('/api/admin/orders/:number/status', requireAdmin, (req, res) => {
  const o = db.orders.find((x) => x.number === req.params.number);
  if (!o) return fail(res, 'ERR-NO-ENCONTRADO');
  const target = req.body?.status;
  if (!(TRANSITIONS[o.status] || []).includes(target)) {
    return fail(res, 'ERR-TRANSICION-INVALIDA', { origen: o.status, destino: target ?? '' });
  }
  if (target === 'CANCELADO') {
    for (const item of o.items) {
      const p = db.products.find((x) => x.id === item.productId);
      if (p) p.stock += item.quantity;
    }
  }
  o.status = target;
  saveDb();
  return res.json(publicOrder(o));
});

// ---------- Soporte para pruebas (solo ambiente de pruebas) ----------
if (TEST_MODE) {
  app.post('/api/test/reset', (req, res) => {
    db = seed();
    sessions = {};
    idempotency = {};
    clockOffsetMs = 0;
    saveDb();
    return res.json({ ok: true });
  });
  app.post('/api/test/clock', (req, res) => {
    const { offsetMinutes, setNow } = req.body || {};
    if (setNow) {
      const target = Date.parse(setNow);
      if (Number.isNaN(target)) return fail(res, 'ERR-DATOS-INVALIDOS');
      clockOffsetMs = target - Date.now();
    } else if (typeof offsetMinutes === 'number') {
      clockOffsetMs += offsetMinutes * 60000;
    } else {
      return fail(res, 'ERR-DATOS-INVALIDOS');
    }
    return res.json({ now: new Date(now()).toISOString() });
  });
}

// ---------- Páginas ----------
const pub = path.join(__dirname, '..', 'public');
const page = (file) => (req, res) => res.sendFile(path.join(pub, file));
app.get('/', page('index.html'));
app.get('/login', page('login.html'));
app.get('/registro', page('registro.html'));
app.get('/carrito', page('carrito.html'));
app.get('/pedidos', page('pedidos.html'));
app.get('/admin', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.redirect('/login');
  if (user.role !== 'Administrador') return res.status(403).sendFile(path.join(pub, '403.html'));
  return res.sendFile(path.join(pub, 'admin.html'));
});
app.use(express.static(pub));

app.use('/api', (req, res) => fail(res, 'ERR-NO-ENCONTRADO'));

// Error inesperado -> respuesta genérica sin trazas (RNF-04)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ code: 'ERR-INTERNO', message: 'Ocurrió un error inesperado' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`SRPQ Fit Store en http://localhost:${PORT}`));
}

module.exports = app;
