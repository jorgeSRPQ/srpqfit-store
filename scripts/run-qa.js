// Ejecuta la suite de Playwright y genera el reporte aunque haya casos fallidos (Windows, macOS y Linux).
const { spawnSync } = require('child_process');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const run = spawnSync(npx, ['playwright', 'test'], { stdio: 'inherit', shell: process.platform === 'win32' });
spawnSync(process.execPath, [require('path').join(__dirname, 'generar-reporte.js')], { stdio: 'inherit' });
process.exit(run.status ?? 1);
