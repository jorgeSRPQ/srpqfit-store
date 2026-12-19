// HU-01A Registro y HU-01B Inicio y cierre de sesión (TC-001 a TC-018)
const fs = require('fs');
const path = require('path');
const { test, expect, login, uiLogin } = require('./fixtures');

test.describe('HU-01A Registro', () => {
  test('TC-001 Verificar registro exitoso de cliente', async ({ page, request, ev }) => {
    await page.goto('/registro');
    await page.getByTestId('register-name').fill('Carla Díaz');
    await page.getByTestId('register-email').fill('carla.diaz@correo.com');
    await page.getByTestId('register-password').fill('Srpq2026');
    const [resp] = await Promise.all([
      page.waitForResponse('**/api/auth/register'),
      page.getByTestId('register-submit').click(),
    ]);
    expect(resp.status()).toBe(201);
    expect((await resp.json()).role).toBe('Cliente');
    await expect(page.getByTestId('register-message')).toContainText('Bienvenido(a), Carla Díaz');
    await ev.shot(page, 'registro_exitoso');
    const r = await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'carla.diaz@correo.com', password: 'Srpq2026' } });
    expect(r.status).toBe(200);
    const dbFile = path.join(__dirname, '..', 'data', 'db-test.json');
    if (fs.existsSync(dbFile)) {
      const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
      const u = db.users.find((x) => x.email === 'carla.diaz@correo.com');
      expect(u.passwordHash).not.toContain('Srpq2026');
      ev.note(`Hash guardado (primeros 16 caracteres): ${u.passwordHash.slice(0, 16)}…`);
    }
  });

  for (const [id, pw, status, title] of [
    ['TC-002', 'Abc1234', 400, 'Rechazar contraseña de 7 caracteres'],
    ['TC-003', 'Abc12345', 201, 'Aceptar contraseña de 8 caracteres'],
    ['TC-004', 'Abcdefghij1234567890', 201, 'Aceptar contraseña de 20 caracteres'],
    ['TC-005', 'Abcdefghij12345678901', 400, 'Rechazar contraseña de 21 caracteres'],
  ]) {
    test(`${id} ${title}`, async ({ request, ev }) => {
      const r = await ev.call(request, 'POST', '/api/auth/register', {
        data: { name: 'Prueba BVA', email: `pw${pw.length}@correo.com`, password: pw },
      });
      expect(r.status).toBe(status);
      if (status === 400) expect(r.body.code).toBe('ERR-PASSWORD-INVALIDA');
    });
  }

  test('TC-006 Rechazar contraseña sin número o sin letra', async ({ request, ev }) => {
    for (const pw of ['abcdefgh', '12345678']) {
      const r = await ev.call(request, 'POST', '/api/auth/register', { data: { name: 'Prueba EP', email: 'ep@correo.com', password: pw } });
      expect(r.status).toBe(400);
      expect(r.body.code).toBe('ERR-PASSWORD-INVALIDA');
    }
  });

  test('TC-007 Rechazar correo duplicado con mayúsculas y espacios', async ({ request, ev }) => {
    const r = await ev.call(request, 'POST', '/api/auth/register', {
      data: { name: 'Ana Duplicada', email: ' Ana.Torres@Correo.com ', password: 'Srpq2026' },
    });
    expect(r.status).toBe(409);
    expect(r.body).toEqual({ code: 'ERR-EMAIL-DUPLICADO', message: 'Ya existe una cuenta con este correo' });
  });

  test('TC-008 Neutralizar script en el nombre', async ({ page, request, ev }) => {
    const payload = '<script>alert(1)</script>';
    const r = await ev.call(request, 'POST', '/api/auth/register', { data: { name: payload, email: 'xss@correo.com', password: 'Srpq2026' } });
    expect(r.status).toBe(201);
    let dialog = false;
    page.on('dialog', async (d) => { dialog = true; await d.dismiss(); });
    await page.goto('/login');
    await page.getByTestId('login-email').fill('xss@correo.com');
    await page.getByTestId('login-password').fill('Srpq2026');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('greeting')).toHaveText(`Hola, ${payload}`);
    await ev.shot(page, 'nombre_como_texto');
    expect(dialog).toBe(false);
  });
});

test.describe('HU-01B Inicio y cierre de sesión', () => {
  test('TC-009 Verificar login exitoso', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await expect(page.getByTestId('greeting')).toHaveText('Hola, Ana');
    await ev.shot(page, 'login_exitoso');
  });

  test('TC-010 Mostrar mensaje genérico con contraseña incorrecta y con correo inexistente', async ({ request, ev }) => {
    const a = await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Incorrecta1' } });
    const b = await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'noexiste@correo.com', password: 'Cliente123' } });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual({ code: 'ERR-CREDENCIALES', message: 'Correo o contraseña incorrectos' });
    expect(b.body).toEqual(a.body);
  });

  test('TC-011 Permitir login tras 2 fallos', async ({ request, ev }) => {
    for (let i = 0; i < 2; i++) await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Incorrecta1' } });
    const r = await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Cliente123' } });
    expect(r.status).toBe(200);
  });

  test('TC-012 Bloquear la cuenta al tercer fallo', async ({ page, ev }) => {
    await page.goto('/login');
    await page.getByTestId('login-email').fill('ana.torres@correo.com');
    for (let i = 0; i < 3; i++) {
      await page.getByTestId('login-password').fill('Incorrecta1');
      await Promise.all([page.waitForResponse('**/api/auth/login'), page.getByTestId('login-submit').click()]);
    }
    await page.getByTestId('login-password').fill('Cliente123');
    const [resp] = await Promise.all([page.waitForResponse('**/api/auth/login'), page.getByTestId('login-submit').click()]);
    expect(resp.status()).toBe(423);
    await expect(page.getByTestId('login-error')).toHaveText('Tu cuenta está bloqueada por 15 minutos por intentos fallidos');
    await ev.shot(page, 'cuenta_bloqueada');
  });

  for (const [id, minutes, status, title] of [
    ['TC-013', 14, 423, 'Mantener el bloqueo a los 14 minutos'],
    ['TC-014', 15, 200, 'Liberar el bloqueo a los 15 minutos'],
  ]) {
    test(`${id} ${title}`, async ({ request, ev }) => {
      for (let i = 0; i < 3; i++) await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Incorrecta1' } });
      await ev.call(request, 'POST', '/api/test/clock', { data: { offsetMinutes: minutes } });
      const r = await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Cliente123' } });
      expect(r.status).toBe(status);
      if (status === 423) expect(r.body.code).toBe('ERR-CUENTA-BLOQUEADA');
    });
  }

  test('TC-015 Reiniciar el contador tras un login correcto', async ({ request, ev }) => {
    const fail = () => ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Incorrecta1' } });
    await fail(); await fail();
    expect((await login(ev, request, 'ana')).status).toBe(200);
    await fail(); await fail();
    const r = await ev.call(request, 'POST', '/api/auth/login', { data: { email: 'ana.torres@correo.com', password: 'Cliente123' } });
    expect(r.status).toBe(200);
  });

  test('TC-016 Expirar la sesión tras 30 minutos de inactividad', async ({ request, ev }) => {
    await login(ev, request, 'ana');
    expect((await ev.call(request, 'GET', '/api/cart')).status).toBe(200);
    await ev.call(request, 'POST', '/api/test/clock', { data: { offsetMinutes: 30 } });
    const r = await ev.call(request, 'GET', '/api/cart');
    expect(r.status).toBe(401);
    expect(r.body.code).toBe('ERR-NO-AUTENTICADO');
  });

  test('TC-017 Cerrar sesión', async ({ page, ev }) => {
    await uiLogin(page, 'ana');
    await page.getByTestId('logout-button').click();
    await expect(page).toHaveURL(/\/login$/);
    await ev.shot(page, 'sesion_cerrada');
    const r = await ev.call(page.request, 'GET', '/api/cart');
    expect(r.status).toBe(401);
  });

  test('TC-018 Bloquear inyección SQL en el login', async ({ request, ev }) => {
    const r = await ev.call(request, 'POST', '/api/auth/login', { data: { email: "' OR 1=1 --", password: 'x' } });
    expect([400, 401]).toContain(r.status);
    expect(JSON.stringify(r.body)).not.toMatch(/stack|Error:|at /);
    expect((await ev.call(request, 'GET', '/api/auth/me')).status).toBe(401);
  });
});
