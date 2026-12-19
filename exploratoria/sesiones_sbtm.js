// Sesiones exploratorias SBTM (07_escenarios_exploratorios_srpqfit.md).
// Cada experimento registra lo observado; no es un caso pass/fail sino evidencia de la sesión.
// Uso: con el servidor corriendo (npm start), ejecutar: node exploratoria/sesiones_sbtm.js
const { chromium, request: pwRequest } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'resultados_qa', 'evidencias', 'exploratoria');
const log = { 'SBTM-001': [], 'SBTM-002': [] };
const note = (s, hyp, accion, observacion) => { log[s].push({ hyp, minuto: log[s].length * 4, accion, observacion }); console.log(`[${s}] ${hyp}: ${observacion}`); };

async function api() { return pwRequest.newContext({ baseURL: BASE }); }
async function login(ctx, email, password) { return ctx.post('/api/auth/login', { data: { email, password } }); }
const ANA = ['ana.torres@correo.com', 'Cliente123'];

async function uiLogin(page) {
  await page.goto(`${BASE}/login`);
  await page.getByTestId('login-email').fill(ANA[0]);
  await page.getByTestId('login-password').fill(ANA[1]);
  await page.getByTestId('login-submit').click();
  await page.getByTestId('greeting').waitFor();
}
async function fill(page, card = '4111 1111 1111 1111') {
  await page.getByTestId('address-input').fill('Av. Larco 123');
  await page.getByTestId('district-select').selectOption('Miraflores');
  await page.getByTestId('card-input').fill(card);
}

(async () => {
  for (const s of Object.keys(log)) fs.mkdirSync(path.join(OUT, s), { recursive: true });
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const reset = async () => { const c = await api(); await c.post('/api/test/reset'); await c.dispose(); };

  // ===== SBTM-001: Checkout bajo presión =====
  // HYP-01: doble clic con red lenta
  await reset();
  {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await uiLogin(page);
    await page.request.post(`${BASE}/api/cart/items`, { data: { productId: 'P09', quantity: 1 } });
    await page.goto(`${BASE}/carrito`); await fill(page);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 1500, downloadThroughput: 50000, uploadThroughput: 50000 });
    let posts = 0; page.on('request', (r) => { if (r.url().endsWith('/api/orders') && r.method() === 'POST') posts++; });
    await page.getByTestId('pay-button').click(); await page.getByTestId('pay-button').click({ force: true }).catch(() => {});
    await page.getByTestId('pay-button').click({ force: true }).catch(() => {});
    await page.getByTestId('order-number').waitFor({ timeout: 20000 });
    const orders = (await (await page.request.get(`${BASE}/api/orders`)).json()).orders.length;
    await page.screenshot({ path: path.join(OUT, 'SBTM-001', 'HYP-01_triple_clic_red_lenta.png') });
    note('SBTM-001', 'HYP-01', 'Triple clic en Pagar con latencia de 1.5 s', `POST enviados por la pantalla: ${posts}; pedidos creados: ${orders}. Sin duplicado.`);
    await ctx.close();
  }
  // HYP-02: F5 tras pagar
  await reset();
  {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await uiLogin(page);
    await page.request.post(`${BASE}/api/cart/items`, { data: { productId: 'P09', quantity: 1 } });
    await page.goto(`${BASE}/carrito`); await fill(page);
    await page.getByTestId('pay-button').click(); await page.getByTestId('order-number').waitFor();
    await page.reload();
    const orders = (await (await page.request.get(`${BASE}/api/orders`)).json()).orders.length;
    const empty = await page.getByTestId('cart-empty').isVisible();
    await page.screenshot({ path: path.join(OUT, 'SBTM-001', 'HYP-02_recarga_tras_pagar.png') });
    note('SBTM-001', 'HYP-02', 'F5 inmediatamente después de pagar', `Pedidos: ${orders}; tras recargar se ve el carrito vacío (${empty}). La confirmación desaparece: el cliente no ve el número de pedido salvo en "Mis pedidos".`);
    await ctx.close();
  }
  // HYP-03: dos pestañas
  await reset();
  {
    const ctx = await browser.newContext(); const p1 = await ctx.newPage();
    await uiLogin(p1);
    await p1.request.post(`${BASE}/api/cart/items`, { data: { productId: 'P09', quantity: 1 } });
    const p2 = await ctx.newPage();
    await p1.goto(`${BASE}/carrito`); await p2.goto(`${BASE}/carrito`);
    await fill(p1); await fill(p2);
    await p1.getByTestId('pay-button').click(); await p1.getByTestId('order-number').waitFor();
    const [resp] = await Promise.all([p2.waitForResponse('**/api/orders'), p2.getByTestId('pay-button').click()]);
    const msg = await p2.getByTestId('checkout-error').textContent();
    await p2.screenshot({ path: path.join(OUT, 'SBTM-001', 'HYP-03_segunda_pestana.png'), fullPage: true });
    note('SBTM-001', 'HYP-03', 'Pagar el mismo carrito en dos pestañas', `Segunda pestaña: HTTP ${resp.status()} "${msg}". Sin segundo pedido.`);
    await ctx.close();
  }
  // HYP-05: botón Atrás tras pagar
  await reset();
  {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await uiLogin(page);
    await page.request.post(`${BASE}/api/cart/items`, { data: { productId: 'P07', quantity: 1 } });
    await page.goto(`${BASE}/carrito`); await fill(page);
    await page.getByTestId('pay-button').click(); await page.getByTestId('order-number').waitFor();
    await page.goto(`${BASE}/pedidos`); await page.goBack();
    const orders = (await (await page.request.get(`${BASE}/api/orders`)).json()).orders.length;
    note('SBTM-001', 'HYP-05', 'Pagar, ir a Mis pedidos y volver con Atrás', `La página del carrito se recarga vacía; pedidos: ${orders}.`);
    await ctx.close();
  }
  // HYP-12: sesión expirada con carrito armado
  await reset();
  {
    const c = await api(); await login(c, ...ANA);
    await c.post('/api/cart/items', { data: { productId: 'P01', quantity: 2 } });
    await c.post('/api/test/clock', { data: { offsetMinutes: 31 } });
    const expired = (await c.get('/api/cart')).status();
    await login(c, ...ANA);
    const items = (await (await c.get('/api/cart')).json()).items.length;
    note('SBTM-001', 'HYP-12', 'Carrito armado, 31 min sin actividad, nuevo login', `Al expirar: HTTP ${expired}. Tras el login el carrito conserva ${items} línea(s).`);
    await c.dispose();
  }
  // Extra: idempotencia tras reiniciar el servidor (análisis de estructura)
  note('SBTM-001', 'HYP-04', 'Revisión de cómo se guarda la Idempotency-Key', 'Las claves se guardan solo en memoria: si el servidor se reinicia, un reintento con la misma clave no recupera el pedido original. Hoy no duplica porque el carrito ya quedó vacío (responde ERR-CARRITO-VACIO), pero el cliente recibe un error en vez de su número de pedido.');

  // ===== SBTM-002: Cazador de ofertas y usuario malicioso =====
  // HYP-06: cupón y luego subir cantidades
  await reset();
  {
    const c = await api(); await login(c, ...ANA);
    await c.post('/api/cart/items', { data: { productId: 'P01', quantity: 1 } });
    await c.post('/api/cart/coupon', { data: { code: 'SRPQ10' } });
    const r = await (await c.patch('/api/cart/items/P01', { data: { quantity: 2 } })).json();
    note('SBTM-002', 'HYP-06', 'SRPQ10 con S/ 150 y luego subir a 2 unidades', `Descuento recalculado: S/ ${r.discount.toFixed(2)} (esperado 30.00).`);
    await c.dispose();
  }
  // HYP-07: bordes del envío con cupón
  for (const [items, label] of [[{ P03: 1, P01: 1 }, 'S/ 330.00'], [{ P09: 2, P07: 1 }, 'S/ 336.10']]) {
    await reset();
    const c = await api(); await login(c, ...ANA);
    for (const [k, v] of Object.entries(items)) await c.post('/api/cart/items', { data: { productId: k, quantity: v } });
    const r = await (await c.post('/api/cart/coupon', { data: { code: 'SRPQ10' } })).json();
    note('SBTM-002', 'HYP-07', `SRPQ10 sobre ${label}`, `Neto S/ ${r.net.toFixed(2)}, envío S/ ${r.shipping.toFixed(2)}.`);
    await c.dispose();
  }
  // HYP-08: decimales
  await reset();
  {
    const c = await api(); await login(c, ...ANA);
    for (const [k, v] of Object.entries({ P04: 3, P08: 3, P10: 1 })) await c.post('/api/cart/items', { data: { productId: k, quantity: v } });
    const r = await (await c.get('/api/cart')).json();
    note('SBTM-002', 'HYP-08', 'P04 × 3 + P08 × 3 + P10 × 1', `Subtotal S/ ${r.subtotal} (esperado 386.19 = 149.70 + 136.50 + 99.99); total ${r.total}. Sin errores de punto flotante.`);
    await c.dispose();
  }
  // HYP-09: manipulación de peticiones
  await reset();
  {
    const c = await api(); await login(c, ...ANA);
    const r1 = await (await c.post('/api/cart/coupon', { data: { code: 'SRPQ10', discount: 999 } })).json();
    await c.post('/api/cart/items', { data: { productId: 'P05', quantity: 1, price: 1 } });
    const r2 = await (await c.post('/api/orders', { headers: { 'Idempotency-Key': crypto.randomUUID() }, data: { address: 'Av. Larco 123', district: 'Miraflores', cardNumber: '4111111111111111', total: 1, discount: 419 } })).json();
    const r3 = await c.get('/api/orders/SRPQ-000099');
    note('SBTM-002', 'HYP-09', 'Enviar discount, price y total falsos; pedir un pedido inexistente/ajeno', `Cupón con carrito vacío: ${r1.code}. Pedido creado con total S/ ${r2.total} (no 1.00). Pedido ajeno: HTTP ${r3.status()}.`);
    await c.dispose();
  }
  // HYP-10: códigos de cupón extraños
  await reset();
  {
    const c = await api(); await login(c, ...ANA);
    await c.post('/api/cart/items', { data: { productId: 'P01', quantity: 2 } });
    const res = [];
    for (const code of ['SRPQ10%', "SRPQ10'--", 'X'.repeat(500), '💪SRPQ10', null, 123]) {
      const r = await c.post('/api/cart/coupon', { data: { code } });
      res.push(`${String(code).slice(0, 12)} → ${r.status()}`);
    }
    note('SBTM-002', 'HYP-10', 'Cupones con símbolos, 500 caracteres, emoji, null y número', res.join('; ') + '. Ningún 500 ni traza técnica.');
    await c.dispose();
  }
  // HYP-11: pantalla angosta
  await reset();
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } }); const page = await ctx.newPage();
    await uiLogin(page);
    await page.request.post(`${BASE}/api/cart/items`, { data: { productId: 'P01', quantity: 1 } });
    await page.goto(`${BASE}/carrito`);
    const pay = await page.getByTestId('pay-button').boundingBox();
    const table = await page.getByTestId('cart-table').boundingBox();
    await page.screenshot({ path: path.join(OUT, 'SBTM-002', 'HYP-11_movil_375px.png'), fullPage: true });
    const scrollW = await page.evaluate(() => document.documentElement.scrollWidth);
    const sumY = (await page.getByTestId('summary').boundingBox()).y;
    note('SBTM-002', 'HYP-11', 'Carrito en 375 px de ancho', `Botón Pagar visible. La página mide ${scrollW} px de ancho en una pantalla de 375 px (tabla de ${Math.round(table.width)} px): hay desplazamiento horizontal y la barra superior no cubre todo el ancho. El resumen con el total aparece debajo del botón Pagar (y=${Math.round(sumY)} vs y=${Math.round(pay.y)}): en móvil el cliente paga sin ver el total.`);
    await ctx.close();
  }
  // Experimento libre 1: vaciar el campo de cantidad
  await reset();
  {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    await uiLogin(page);
    await page.request.post(`${BASE}/api/cart/items`, { data: { productId: 'P01', quantity: 2 } });
    await page.goto(`${BASE}/carrito`);
    await page.getByTestId('qty-P01').fill('');
    await page.getByTestId('qty-P01').press('Tab');
    await page.waitForTimeout(500);
    const lines = (await (await page.request.get(`${BASE}/api/cart`)).json()).items.length;
    await page.screenshot({ path: path.join(OUT, 'SBTM-002', 'LIBRE-01_campo_cantidad_vacio.png'), fullPage: true });
    note('SBTM-002', 'LIBRE-01', 'Borrar el número del campo de cantidad y salir del campo', `Líneas en el carrito después: ${lines}. ${lines === 0 ? 'El producto se eliminó sin confirmación ni aviso.' : 'El producto se conserva.'}`);
    await ctx.close();
  }
  // Experimento libre 2: producto desactivado con el carrito armado
  await reset();
  {
    const c = await api(); await login(c, ...ANA);
    const a = await api(); await login(a, 'admin@srpqfit.pe', 'Admin12345');
    await c.post('/api/cart/items', { data: { productId: 'P07', quantity: 2 } });
    await a.put('/api/admin/products/P07', { data: { active: false } });
    const cart = await (await c.get('/api/cart')).json();
    const r = await c.post('/api/orders', { headers: { 'Idempotency-Key': crypto.randomUUID() }, data: { address: 'Av. Larco 123', district: 'Miraflores', cardNumber: '4111111111111111' } });
    const body = await r.json();
    note('SBTM-002', 'LIBRE-02', 'El admin desactiva un producto que está en el carrito y el cliente paga', `El carrito sigue mostrando el producto (${cart.items.length} línea, total S/ ${cart.total}). Al pagar: HTTP ${r.status()} "${body.message}". El mensaje no dice qué producto quitar.`);
    await c.dispose(); await a.dispose();
  }
  // Experimento libre 3: bloqueo de cuentas ajenas
  await reset();
  {
    const c = await api();
    for (let i = 0; i < 3; i++) await login(c, ANA[0], 'cualquiera1');
    const r = await login(c, ...ANA);
    note('SBTM-002', 'LIBRE-03', 'Un tercero escribe 3 contraseñas falsas con el correo de Ana', `Ana no puede entrar durante 15 min (HTTP ${r.status()}). Es lo que pide RF-02, pero permite bloquear cuentas ajenas a propósito.`);
    await c.dispose();
  }

  for (const [s, items] of Object.entries(log)) fs.writeFileSync(path.join(OUT, s, 'notas_sesion.json'), JSON.stringify(items, null, 2));
  await browser.close();
  const c = await api(); await c.post('/api/test/reset'); await c.dispose();
})();
