// HU-04 Cupones (TC-038 a TC-047)
const { test, expect, login, addItems, uiLogin } = require('./fixtures');

test.describe('HU-04 Cupones', () => {
  test('TC-038 Rechazar SRPQ10 con subtotal S/ 149.99', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P10: 1, P07: 2 });
    const r = await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'SRPQ10' } });
    expect(r.status).toBe(422);
    expect(r.body).toEqual({ code: 'ERR-CUPON-MINIMO', message: 'Este cupón requiere una compra mínima de S/ 150.00' });
  });

  test('TC-039 Aplicar SRPQ10 con subtotal S/ 150.00', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P01: 1 });
    await page.goto('/carrito');
    await page.getByTestId('coupon-input').fill('SRPQ10');
    await page.getByTestId('coupon-apply').click();
    await expect(page.getByTestId('sum-discount')).toHaveText('- S/ 15.00');
    await expect(page.getByTestId('sum-net')).toHaveText('S/ 135.00');
    await ev.shot(page, 'srpq10_aplicado');
  });

  test('TC-040 Redondear el 10 % hacia arriba', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P09: 1 });
    const r = await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'SRPQ10' } });
    expect(r.status).toBe(200);
    expect(r.body.discount).toBe(15.56);
    expect(r.body.net).toBe(139.99);
  });

  test('TC-041 Rechazar VERANO50 con subtotal S/ 399.99', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P06: 1 });
    const r = await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'VERANO50' } });
    expect(r.status).toBe(422);
    expect(r.body.message).toBe('Este cupón requiere una compra mínima de S/ 400.00');
  });

  test('TC-042 Aplicar VERANO50 con subtotal S/ 400.00', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P01: 2, P07: 4 });
    const r = await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'VERANO50' } });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ subtotal: 400, discount: 50, net: 350, shipping: 0 });
  });

  test('TC-043 Aceptar código en minúsculas y con espacios', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P01: 2 });
    const r = await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: ' srpq10 ' } });
    expect(r.status).toBe(200);
    expect(r.body.coupon).toBe('SRPQ10');
    expect(r.body.discount).toBe(30);
  });

  test('TC-044 Rechazar cupón inexistente', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P01: 1 });
    await page.goto('/carrito');
    await page.getByTestId('coupon-input').fill('GRATIS100');
    const [resp] = await Promise.all([page.waitForResponse('**/api/cart/coupon'), page.getByTestId('coupon-apply').click()]);
    expect(resp.status()).toBe(404);
    await expect(page.getByTestId('coupon-message')).toHaveText('El cupón no existe');
    await ev.shot(page, 'cupon_inexistente');
  });

  test('TC-045 Rechazar cupón vencido', async ({ request, ev }) => {
    await ev.call(request, 'POST', '/api/test/clock', { data: { setNow: '2027-04-01T00:00:00-05:00' } });
    await login(ev, request, 'ana');
    await addItems(ev, request, { P01: 2 });
    const r = await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'SRPQ10' } });
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('ERR-CUPON-VENCIDO');
  });

  test('TC-046 Reemplazar el primer cupón por el segundo', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    await addItems(ev, request, { P01: 2, P07: 4 });
    expect((await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'SRPQ10' } })).status).toBe(200);
    await ev.call(request, 'POST', '/api/cart/coupon', { data: { code: 'VERANO50' } });
    const r = await ev.call(request, 'GET', '/api/cart');
    expect(r.body.coupon).toBe('VERANO50');
    expect(r.body.discount).toBe(50);
  });

  test('TC-047 Quitar el cupón al bajar del mínimo', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await addItems(ev, page.request, { P07: 6 });
    await ev.call(page.request, 'POST', '/api/cart/coupon', { data: { code: 'SRPQ10' } });
    await page.goto('/carrito');
    await expect(page.getByTestId('coupon-applied')).toHaveText('Cupón aplicado: SRPQ10');
    await page.getByTestId('qty-P07').fill('5');
    await page.getByTestId('qty-P07').press('Tab');
    await expect(page.getByTestId('cart-message')).toHaveText('Se quitó el cupón SRPQ10 porque tu compra ya no alcanza el mínimo');
    await expect(page.getByTestId('coupon-applied')).toHaveText('');
    await expect(page.getByTestId('sum-subtotal')).toHaveText('S/ 125.00');
    await ev.shot(page, 'cupon_retirado');
  });
});
