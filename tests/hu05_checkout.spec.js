// HU-05A Envío y total (TC-048 a TC-053) y HU-05B Checkout (TC-054 a TC-063)
const crypto = require('crypto');
const { test, expect, login, addItems, placeOrder, product, adminStock, uiLogin, newContext, APPROVED, REJECTED } = require('./fixtures');

test.describe('HU-05A Envío y total', () => {
  const cases = [
    ['TC-048', 'Cobrar envío con subtotal neto S/ 299.99', { P10: 1, P01: 1, P07: 2 }, { net: 299.99, shipping: 15, total: 314.99 }],
    ['TC-049', 'Envío gratis con subtotal neto S/ 300.00', { P01: 2 }, { net: 300, shipping: 0, total: 300 }],
    ['TC-051', 'Sin recargo con peso exacto de 50.0 kg', { P03: 2, P04: 2 }, { weightKg: 50, surcharge: 0, total: 459.8 }],
    ['TC-052', 'Recargo con peso de 50.3 kg', { P03: 2, P04: 2, P07: 1 }, { weightKg: 50.3, surcharge: 20, total: 504.8 }],
    ['TC-053', 'Combinar envío gratis y recargo por peso', { P03: 2, P01: 2 }, { subtotal: 660, shipping: 0, surcharge: 20, total: 680 }],
  ];
  for (const [id, title, items, expected] of cases) {
    test(`${id} ${title}`, async ({ request, ev }) => {
      await login(ev, request, 'ana');
      await addItems(ev, request, items);
      const r = await ev.call(request, 'GET', '/api/cart');
      expect(r.body).toMatchObject(expected);
    });
  }

  test('TC-050 Perder envío gratis al aplicar cupón', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P01: 2 });
    await page.goto('/carrito');
    await expect(page.getByTestId('sum-shipping')).toHaveText('S/ 0.00');
    await page.getByTestId('coupon-input').fill('SRPQ10');
    await page.getByTestId('coupon-apply').click();
    await expect(page.getByTestId('sum-net')).toHaveText('S/ 270.00');
    await expect(page.getByTestId('sum-shipping')).toHaveText('S/ 15.00');
    await expect(page.getByTestId('sum-total')).toHaveText('S/ 285.00');
    await expect(page.getByTestId('sum-igv')).toHaveText('S/ 43.47');
    await ev.shot(page, 'resumen_con_cupon');
  });
});

test.describe('HU-05B Checkout y pago', () => {
  async function fillCheckout(page, card) {
    await page.getByTestId('address-input').fill('Av. Larco 123');
    await page.getByTestId('district-select').selectOption('Miraflores');
    await page.getByTestId('card-input').fill(card);
  }

  test('TC-054 Completar una compra de punta a punta', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await page.goto('/');
    await page.getByTestId('add-P09').click();
    await expect(page.getByTestId('toast')).toContainText('agregado');
    await page.goto('/carrito');
    await fillCheckout(page, APPROVED);
    await ev.shot(page, 'antes_de_pagar');
    await page.getByTestId('pay-button').click();
    await expect(page.getByTestId('order-number')).toHaveText(/^SRPQ-\d{6}$/);
    await expect(page.getByTestId('order-total')).toHaveText('S/ 170.55');
    await expect(page.getByTestId('order-status')).toHaveText('PAGADO');
    await ev.shot(page, 'confirmacion');
    expect((await product(ev, page.request, 'P09')).stock).toBe(24);
    expect((await ev.call(page.request, 'GET', '/api/cart')).body.items).toHaveLength(0);
  });

  test('TC-055 Rechazar distrito fuera de Lima', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await placeOrder(ev, request, { P09: 1 }, { district: 'Arequipa' });
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('ERR-DISTRITO-NO-CUBIERTO');
    expect((await ev.call(request, 'GET', '/api/orders')).body.orders).toHaveLength(0);
    expect((await product(ev, request, 'P09')).stock).toBe(25);
  });

  test('TC-056 Rechazar pago con tarjeta de rechazo', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P09: 1 });
    await page.goto('/carrito');
    await fillCheckout(page, REJECTED);
    const [resp] = await Promise.all([page.waitForResponse('**/api/orders'), page.getByTestId('pay-button').click()]);
    expect(resp.status()).toBe(402);
    await expect(page.getByTestId('checkout-error')).toHaveText('El pago fue rechazado. Prueba con otra tarjeta');
    await ev.shot(page, 'pago_rechazado');
    expect((await ev.call(page.request, 'GET', '/api/orders')).body.orders).toHaveLength(0);
    expect((await product(ev, page.request, 'P09')).stock).toBe(25);
    expect((await ev.call(page.request, 'GET', '/api/cart')).body.items).toHaveLength(1);
  });

  test('TC-057 Rechazar tarjeta no válida', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await placeOrder(ev, request, { P09: 1 }, { cardNumber: '1234 5678 9012 3456' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('ERR-TARJETA-INVALIDA');
    expect((await ev.call(request, 'GET', '/api/orders')).body.orders).toHaveLength(0);
  });

  test('TC-058 Rechazar pago con carrito vacío', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await placeOrder(ev, request, null);
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('ERR-CARRITO-VACIO');
  });

  test('TC-059 Crear un solo pedido con la misma Idempotency-Key', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P09: 1 });
    const key = crypto.randomUUID();
    const send = () => ev.call(request, 'POST', '/api/orders', {
      data: { address: 'Av. Larco 123', district: 'Miraflores', cardNumber: APPROVED },
      headers: { 'Idempotency-Key': key },
    });
    const [a, b] = await Promise.all([send(), send()]);
    expect([a.status, b.status].sort()).toEqual([200, 201]);
    expect(a.body.number).toBe(b.body.number);
    expect((await ev.call(request, 'GET', '/api/orders')).body.orders).toHaveLength(1);
    expect((await product(ev, request, 'P09')).stock).toBe(24);
  });

  test('TC-060 Deshabilitar el botón Pagar tras el primer clic', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P09: 1 });
    await page.goto('/carrito');
    await fillCheckout(page, APPROVED);
    let orderPosts = 0;
    page.on('request', (r) => { if (r.url().endsWith('/api/orders') && r.method() === 'POST') orderPosts += 1; });
    await page.getByTestId('pay-button').dblclick();
    await expect(page.getByTestId('order-number')).toBeVisible();
    await ev.shot(page, 'doble_clic_un_pedido');
    ev.note(`Peticiones POST /api/orders enviadas por la pantalla: ${orderPosts}`);
    expect((await ev.call(page.request, 'GET', '/api/orders')).body.orders).toHaveLength(1);
    expect((await product(ev, page.request, 'P09')).stock).toBe(24);
  });

  test('TC-061 Vender la última unidad a un solo cliente', async ({ playwright, ev }) => {
    const ana = await newContext(playwright);
    const luis = await newContext(playwright);
    await login(ev, ana, 'ana');
    await login(ev, luis, 'luis');
    await addItems(ev, ana, { P10: 1 });
    await addItems(ev, luis, { P10: 1 });
    const [a, b] = await Promise.all([placeOrder(ev, ana, null), placeOrder(ev, luis, null)]);
    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 409]);
    const loser = a.status === 409 ? a : b;
    expect(loser.body.code).toBe('ERR-STOCK-INSUFICIENTE');
    expect((await product(ev, ana, 'P10')).stock).toBe(0);
    await ana.dispose(); await luis.dispose();
  });

  test('TC-062 Rechazar el pago si el stock bajó después de agregar', async ({ playwright, ev }) => {
    const ana = await newContext(playwright);
    const admin = await newContext(playwright);
    await login(ev, ana, 'ana');
    await login(ev, admin, 'admin');
    await addItems(ev, ana, { P06: 3 });
    expect((await ev.call(admin, 'PUT', '/api/admin/products/P06', { data: { stock: 2 } })).status).toBe(200);
    const r = await placeOrder(ev, ana, null);
    expect(r.status).toBe(409);
    expect(r.body.message).toBe('Solo quedan 2 unidades de Banca plegable ajustable');
    expect((await ev.call(ana, 'GET', '/api/orders')).body.orders).toHaveLength(0);
    expect(await adminStock(ev, admin, 'P06')).toBe(2);
    await ana.dispose(); await admin.dispose();
  });

  test('TC-063 Ignorar total manipulado en el pago', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await placeOrder(ev, request, { P05: 1 }, { total: 1.0 });
    expect(r.status).toBe(201);
    expect(r.body.total).toBe(420);
  });
});
