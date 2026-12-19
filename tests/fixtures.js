// Fixtures compartidos: reinicio de datos antes de cada caso y registro de evidencias
// en resultados_qa/evidencias/TC-XXX/ (skill ejecutar-casos-evidencias-ppt).
const base = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EVID_DIR = path.join(__dirname, '..', 'resultados_qa', 'evidencias');
const stripAnsi = (s) => String(s || '').replace(/\u001b\[[0-9;]*m/g, '');

// Anonimización: nunca se guardan contraseñas, tarjetas completas ni cookies de sesión.
function mask(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(mask);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (/password/i.test(k)) out[k] = '***';
    else if (k === 'cardNumber' && typeof v === 'string') out[k] = `**** **** **** ${v.replace(/\s/g, '').slice(-4)}`;
    else out[k] = mask(v);
  }
  return out;
}

const test = base.test.extend({
  // Reinicia los datos semilla antes de cada caso para que sean independientes.
  resetData: [async ({ request }, use) => {
    await request.post('/api/test/reset');
    await use();
  }, { auto: true }],

  ev: async ({}, use, testInfo) => {
    const id = (testInfo.title.match(/^TC-\d{3}/) || ['SIN-ID'])[0];
    const dir = path.join(EVID_DIR, id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const ev = {
      id,
      dir,
      calls: [],
      notes: [],
      async call(ctx, method, url, { data, headers } = {}) {
        const t0 = Date.now();
        const res = await ctx.fetch(url, { method, data, headers });
        const text = await res.text();
        let body;
        try { body = JSON.parse(text); } catch { body = text.slice(0, 500); }
        ev.calls.push({
          method, url, headers: headers || undefined, request: mask(data),
          status: res.status(), response: mask(body), ms: Date.now() - t0,
        });
        return { status: res.status(), body };
      },
      async shot(page, name) {
        await page.screenshot({ path: path.join(dir, `${name}.png`), fullPage: true });
      },
      note(text) { ev.notes.push(text); },
    };
    await use(ev);
    fs.writeFileSync(path.join(dir, 'request_response.json'), JSON.stringify(ev.calls, null, 2));
    fs.writeFileSync(path.join(dir, 'resultado.json'), JSON.stringify({
      id,
      titulo: testInfo.title,
      estado: testInfo.status === 'passed' ? 'PASSED' : testInfo.status === 'skipped' ? 'SKIPPED' : 'FAILED',
      duracionMs: testInfo.duration,
      errores: testInfo.errors.map((e) => stripAnsi(e.message)),
      notas: ev.notes,
    }, null, 2));
  },
});

const USERS = {
  ana: { email: 'ana.torres@correo.com', password: 'Cliente123' },
  luis: { email: 'luis.rojas@correo.com', password: 'Cliente456' },
  admin: { email: 'admin@srpqfit.pe', password: 'Admin12345' },
};
const APPROVED = '4111 1111 1111 1111';
const REJECTED = '4000 0000 0000 0002';

async function login(ev, ctx, who) {
  const r = await ev.call(ctx, 'POST', '/api/auth/login', { data: USERS[who] });
  base.expect(r.status, `login de ${who}`).toBe(200);
  return r;
}

async function newContext(playwright) {
  return playwright.request.newContext({ baseURL: 'http://localhost:3000' });
}

async function addItems(ev, ctx, items) {
  for (const [productId, quantity] of Object.entries(items)) {
    const r = await ev.call(ctx, 'POST', '/api/cart/items', { data: { productId, quantity } });
    base.expect(r.status, `agregar ${productId}`).toBe(200);
  }
}

async function placeOrder(ev, ctx, items, extra = {}) {
  if (items) await addItems(ev, ctx, items);
  return ev.call(ctx, 'POST', '/api/orders', {
    data: { address: 'Av. Larco 123', district: 'Miraflores', cardNumber: APPROVED, ...extra },
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  });
}

async function product(ev, ctx, id) {
  const r = await ev.call(ctx, 'GET', '/api/products');
  return r.body.products.find((p) => p.id === id);
}

async function adminStock(ev, ctx, id) {
  const r = await ev.call(ctx, 'GET', '/api/admin/products');
  return r.body.products.find((p) => p.id === id).stock;
}

async function uiLogin(page, who) {
  await page.goto('/login');
  await page.getByTestId('login-email').fill(USERS[who].email);
  await page.getByTestId('login-password').fill(USERS[who].password);
  await page.getByTestId('login-submit').click();
  await base.expect(page.getByTestId('greeting')).toBeVisible();
}

module.exports = {
  test, expect: base.expect, USERS, APPROVED, REJECTED, login, newContext, addItems, placeOrder, product, adminStock, uiLogin,
};
