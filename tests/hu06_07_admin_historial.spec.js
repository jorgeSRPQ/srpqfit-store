// HU-06A Productos (TC-064 a TC-068), HU-06B Estados (TC-069 a TC-071) y HU-07 Historial (TC-072, TC-073)
const { test, expect, login, placeOrder, adminStock, uiLogin, newContext } = require('./fixtures');

const NEW_PRODUCT = { name: 'Rueda abdominal', category: 'Accesorios', weightKg: 1 };

test.describe('HU-06A Administración de productos', () => {
  test('TC-064 Rechazar precio S/ 0.00', async ({ request, ev }) => {
    await login(ev, request, 'admin');
    const r = await ev.call(request, 'POST', '/api/admin/products', { data: { ...NEW_PRODUCT, price: 0, stock: 10 } });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('ERR-PRECIO-INVALIDO');
  });

  test('TC-065 Aceptar precio S/ 0.01 y stock 999', async ({ request, ev }) => {
    await login(ev, request, 'admin');
    const r = await ev.call(request, 'POST', '/api/admin/products', { data: { ...NEW_PRODUCT, price: 0.01, stock: 999 } });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ price: 0.01, stock: 999 });
  });

  test('TC-066 Rechazar stock -1 y 1000', async ({ request, ev }) => {
    await login(ev, request, 'admin');
    for (const stock of [-1, 1000]) {
      const r = await ev.call(request, 'POST', '/api/admin/products', { data: { ...NEW_PRODUCT, price: 50, stock } });
      expect(r.status, `stock ${stock}`).toBe(400);
      expect(r.body.code).toBe('ERR-STOCK-INVALIDO');
    }
  });

  test('TC-067 Desactivar un producto y ocultarlo del catálogo', async ({ page, ev }) => {
    await uiLogin(page, 'admin');
    await page.goto('/admin');
    await page.getByTestId('toggle-P07').click();
    await expect(page.getByTestId('status-P07')).toHaveText('Inactivo');
    await ev.shot(page, 'admin_p07_inactivo');
    await page.goto('/');
    await expect(page.locator('[data-testid^="product-card-"]')).toHaveCount(10);
    await expect(page.getByTestId('product-card-P07')).toHaveCount(0);
    await ev.shot(page, 'catalogo_sin_p07');
  });

  test('TC-068 Bloquear la administración a un cliente', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await ev.call(request, 'PUT', '/api/admin/products/P01', { data: { price: 1 } });
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('ERR-SIN-PERMISO');
    const pageResp = await request.get('/admin');
    ev.note(`GET /admin con sesión de cliente: HTTP ${pageResp.status()}`);
    expect(pageResp.status()).toBe(403);
    const p = (await ev.call(request, 'GET', '/api/products')).body.products.find((x) => x.id === 'P01');
    expect(p.price).toBe(150);
  });
});

test.describe('HU-06B Estados del pedido', () => {
  test('TC-069 Recorrer el flujo completo de estados', async ({ page, playwright, ev }) => {
    const ana = await newContext(playwright);
    await login(ev, ana, 'ana');
    const order = (await placeOrder(ev, ana, { P07: 1 })).body.number;
    await uiLogin(page, 'admin');
    await page.goto('/admin');
    for (const next of ['PREPARANDO', 'ENVIADO', 'ENTREGADO']) {
      await page.getByTestId(`next-status-${order}`).selectOption(next);
      const [resp] = await Promise.all([page.waitForResponse(`**/api/admin/orders/${order}/status`), page.getByTestId(`apply-status-${order}`).click()]);
      expect(resp.status()).toBe(200);
      await expect(page.getByTestId(`admin-order-status-${order}`)).toHaveText(next);
    }
    await ev.shot(page, 'pedido_entregado');
    await ana.dispose();
  });

  test('TC-070 Rechazar saltos y retrocesos de estado', async ({ playwright, ev }) => {
    const ana = await newContext(playwright);
    const admin = await newContext(playwright);
    await login(ev, ana, 'ana');
    await login(ev, admin, 'admin');
    const paid = (await placeOrder(ev, ana, { P07: 1 })).body.number;
    const shipped = (await placeOrder(ev, ana, { P08: 1 })).body.number;
    await ev.call(admin, 'PATCH', `/api/admin/orders/${shipped}/status`, { data: { status: 'PREPARANDO' } });
    await ev.call(admin, 'PATCH', `/api/admin/orders/${shipped}/status`, { data: { status: 'ENVIADO' } });
    for (const [num, status] of [[paid, 'ENTREGADO'], [shipped, 'PAGADO'], [shipped, 'CANCELADO']]) {
      const r = await ev.call(admin, 'PATCH', `/api/admin/orders/${num}/status`, { data: { status } });
      expect(r.status, `${num} → ${status}`).toBe(422);
      expect(r.body.code).toBe('ERR-TRANSICION-INVALIDA');
    }
    await ana.dispose(); await admin.dispose();
  });

  test('TC-071 Devolver el stock al cancelar una sola vez', async ({ playwright, ev }) => {
    const ana = await newContext(playwright);
    const admin = await newContext(playwright);
    await login(ev, ana, 'ana');
    await login(ev, admin, 'admin');
    const num = (await placeOrder(ev, ana, { P03: 2 })).body.number;
    expect(await adminStock(ev, admin, 'P03')).toBe(8);
    expect((await ev.call(admin, 'PATCH', `/api/admin/orders/${num}/status`, { data: { status: 'CANCELADO' } })).status).toBe(200);
    expect(await adminStock(ev, admin, 'P03')).toBe(10);
    expect((await ev.call(admin, 'PATCH', `/api/admin/orders/${num}/status`, { data: { status: 'CANCELADO' } })).status).toBe(422);
    expect(await adminStock(ev, admin, 'P03')).toBe(10);
    await ana.dispose(); await admin.dispose();
  });
});

test.describe('HU-07 Historial del cliente', () => {
  test('TC-072 Ver mis pedidos con su estado', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    const order = (await placeOrder(ev, page.request, { P09: 1 })).body;
    await page.goto('/pedidos');
    const row = page.getByTestId(`order-row-${order.number}`);
    await expect(row.getByTestId('order-row-number')).toHaveText(/^SRPQ-\d{6}$/);
    await expect(row.getByTestId('order-row-total')).toHaveText('S/ 170.55');
    await expect(row.getByTestId('order-row-status')).toHaveText('PAGADO');
    await expect(row.getByTestId('order-row-date')).not.toBeEmpty();
    await ev.shot(page, 'mis_pedidos');
  });

  test('TC-073 Impedir ver el pedido de otro cliente', async ({ playwright, ev }) => {
    const luis = await newContext(playwright);
    const ana = await newContext(playwright);
    await login(ev, luis, 'luis');
    await login(ev, ana, 'ana');
    const num = (await placeOrder(ev, luis, { P07: 1 })).body.number;
    const r = await ev.call(ana, 'GET', `/api/orders/${num}`);
    expect(r.status).toBe(404);
    expect(r.body.code).toBe('ERR-NO-ENCONTRADO');
    await luis.dispose(); await ana.dispose();
  });
});
