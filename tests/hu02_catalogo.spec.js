// HU-02 Catálogo (TC-019 a TC-025) y KPI de rendimiento (TC-074)
const { test, expect } = require('./fixtures');

test.describe('HU-02 Catálogo', () => {
  test('TC-019 Listar solo productos activos', async ({ page, ev }) => {
    await page.goto('/');
    await expect(page.locator('[data-testid^="product-card-"]')).toHaveCount(11);
    await expect(page.getByText('Banda elástica de resistencia')).toHaveCount(0);
    await ev.shot(page, 'catalogo');
  });

  test('TC-020 Buscar sin distinguir mayúsculas ni tildes', async ({ page, ev }) => {
    await page.goto('/');
    await page.getByTestId('search-input').fill('MANCUERNA');
    await page.getByTestId('search-button').click();
    await expect(page.locator('[data-testid^="product-card-"]')).toHaveCount(2);
    await expect(page.getByTestId('product-card-P01')).toBeVisible();
    await expect(page.getByTestId('product-card-P02')).toBeVisible();
    await ev.shot(page, 'busqueda_MANCUERNA');
    await page.getByTestId('search-input').fill('proteina');
    await page.getByTestId('search-button').click();
    await expect(page.getByTestId('product-name-P09')).toHaveText('Proteína whey 2 kg');
    await ev.shot(page, 'busqueda_proteina');
  });

  test('TC-021 Incluir los bordes del rango de precio', async ({ request, ev }) => {
    const r = await ev.call(request, 'GET', '/api/products?min=150&max=180');
    const ids = r.body.products.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['P01', 'P09', 'P03']));
    expect(ids).toHaveLength(3);
  });

  test('TC-022 Combinar categoría y rango de precio', async ({ page, ev }) => {
    await page.goto('/');
    await page.getByTestId('category-select').selectOption('Discos');
    await page.getByTestId('min-price').fill('0');
    await page.getByTestId('max-price').fill('100');
    await page.getByTestId('search-button').click();
    await expect(page.locator('[data-testid^="product-card-"]')).toHaveCount(1);
    await expect(page.getByTestId('product-card-P04')).toBeVisible();
    await ev.shot(page, 'filtro_discos_0_100');
  });

  test('TC-023 Mostrar producto agotado sin opción de agregar', async ({ page, ev }) => {
    await page.goto('/');
    await page.getByTestId('search-input').fill('Kettlebell');
    await page.getByTestId('search-button').click();
    await expect(page.getByTestId('soldout-P11')).toHaveText('Agotado');
    await expect(page.getByTestId('add-P11')).toBeDisabled();
    await ev.shot(page, 'producto_agotado');
  });

  test('TC-024 Mostrar estado vacío sin resultados', async ({ page, ev }) => {
    await page.goto('/');
    await page.getByTestId('search-input').fill('caminadora');
    await page.getByTestId('search-button').click();
    await expect(page.getByTestId('empty-state')).toHaveText('No encontramos productos para tu búsqueda');
    await ev.shot(page, 'sin_resultados');
  });

  test('TC-025 Neutralizar inyección en el buscador', async ({ request, ev }) => {
    const r = await ev.call(request, 'GET', `/api/products?q=${encodeURIComponent("'; DROP TABLE productos; --")}`);
    expect(r.status).toBe(200);
    expect(r.body.products).toHaveLength(0);
    const all = await ev.call(request, 'GET', '/api/products');
    expect(all.body.products).toHaveLength(11);
  });
});

test.describe('Requerimientos no funcionales', () => {
  test('TC-074 Cargar el catálogo en 2 s o menos', async ({ page, ev }) => {
    const times = [];
    for (let i = 0; i < 5; i++) {
      const t0 = Date.now();
      await page.goto('/');
      await expect(page.locator('[data-testid^="product-card-"]')).toHaveCount(11);
      times.push(Date.now() - t0);
    }
    ev.note(`Tiempos de carga (ms): ${times.join(', ')}`);
    await ev.shot(page, 'catalogo_cargado');
    for (const t of times) expect(t).toBeLessThanOrEqual(2000);
  });
});
