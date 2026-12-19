// HU-03 Carrito (TC-026 a TC-037)
const { test, expect, login, addItems, uiLogin } = require('./fixtures');

test.describe('HU-03 Carrito', () => {
  test('TC-026 Pedir login al agregar sin sesión', async ({ page, request, ev }) => {
    await page.goto('/');
    await page.getByTestId('add-P07').click();
    await expect(page).toHaveURL(/\/login/);
    await ev.shot(page, 'redirige_a_login');
    const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P07', quantity: 1 } });
    expect(r.status).toBe(401);
    expect(r.body.code).toBe('ERR-NO-AUTENTICADO');
  });

  test('TC-027 Agregar al carrito y recalcular subtotal', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await page.goto('/');
    await page.getByTestId('add-P01').click();
    await expect(page.getByTestId('toast')).toContainText('agregado al carrito');
    await page.goto('/carrito');
    await page.getByTestId('qty-P01').fill('2');
    await page.getByTestId('qty-P01').press('Tab');
    await expect(page.getByTestId('sum-subtotal')).toHaveText('S/ 300.00');
    await ev.shot(page, 'carrito_300');
  });

  test('TC-028 Eliminar la línea al fijar cantidad 0', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P07: 3 });
    const r = await ev.call(request, 'PATCH', '/api/cart/items/P07', { data: { quantity: 0 } });
    expect(r.status).toBe(200);
    expect(r.body.items.find((i) => i.productId === 'P07')).toBeUndefined();
  });

  test('TC-029 Aceptar cantidad 10 por producto', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P07', quantity: 10 } });
    expect(r.status).toBe(200);
    expect(r.body.items[0]).toMatchObject({ productId: 'P07', quantity: 10 });
  });

  test('TC-030 Rechazar cantidad 11 por producto', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P07', quantity: 11 } });
    expect(r.status).toBe(400);
    expect(r.body).toEqual({ code: 'ERR-CANTIDAD-INVALIDA', message: 'La cantidad debe ser un número entero entre 1 y 10' });
  });

  test('TC-031 Rechazar cantidades no válidas', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    for (const q of [-1, 2.5, 'abc']) {
      const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P07', quantity: q } });
      expect(r.status, `cantidad ${q}`).toBe(400);
      expect(r.body.code).toBe('ERR-CANTIDAD-INVALIDA');
    }
  });

  test('TC-032 Aceptar cantidad igual al stock', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P06', quantity: 3 } });
    expect(r.status).toBe(200);
  });

  test('TC-033 Rechazar cantidad mayor al stock', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P06: 1 });
    await page.goto('/carrito');
    await page.getByTestId('qty-P06').fill('4');
    const [resp] = await Promise.all([page.waitForResponse('**/api/cart/items/P06'), page.getByTestId('qty-P06').press('Tab')]);
    expect(resp.status()).toBe(409);
    await expect(page.getByTestId('cart-message')).toHaveText('Solo quedan 3 unidades de Banca plegable ajustable');
    await ev.shot(page, 'stock_insuficiente');
  });

  test('TC-034 Rechazar la unidad 21 del carrito', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P07: 10, P08: 10 });
    const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P04', quantity: 1 } });
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('ERR-LIMITE-CARRITO');
  });

  test('TC-035 Rechazar producto agotado por API', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    const r = await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P11', quantity: 1 } });
    expect(r.status).toBe(409);
    expect(r.body.code).toBe('ERR-PRODUCTO-AGOTADO');
  });

  test('TC-036 Ignorar precio manipulado', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await ev.call(request, 'POST', '/api/cart/items', { data: { productId: 'P05', quantity: 1, price: 0.01 } });
    const r = await ev.call(request, 'GET', '/api/cart');
    expect(r.body.subtotal).toBe(420);
  });

  test('TC-037 Conservar el carrito al cerrar y abrir sesión', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P07: 2 });
    await page.getByTestId('logout-button').click();
    await expect(page).toHaveURL(/\/login$/);
    await uiLogin(page, 'ana');
    await page.goto('/carrito');
    await expect(page.getByTestId('qty-P07')).toHaveValue('2');
    await ev.shot(page, 'carrito_conservado');
  });
});
