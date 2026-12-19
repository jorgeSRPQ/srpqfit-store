// Configuración de Playwright para SRPQ Fit Store.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  // Los casos comparten la misma base de datos local: se ejecutan uno por uno.
  workers: 1,
  fullyParallel: false,
  timeout: 30000,
  reporter: [
    ['list'],
    ['json', { outputFile: 'resultados_qa/playwright-results.json' }],
    ['html', { outputFolder: 'resultados_qa/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'node src/server.js',
    url: 'http://localhost:3000/api/products',
    reuseExistingServer: true,
    env: { DB_FILE: 'data/db-test.json' },
  },
});
