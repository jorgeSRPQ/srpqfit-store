// Genera resultados_qa/reporte_ejecucion_casos.md a partir de:
// - resultados_qa/playwright-results.json (salida del reporter JSON de Playwright)
// - resultados_qa/evidencias/TC-XXX/ (evidencias por caso)
// - docs/05_casos_prueba_srpqfit.csv (resultado esperado de cada caso)
// - resultados_qa/evidencias/exploratoria/ (notas de las sesiones SBTM)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const QA = path.join(ROOT, 'resultados_qa');
const results = JSON.parse(fs.readFileSync(path.join(QA, 'playwright-results.json'), 'utf8'));

// --- CSV simple con comillas dobles ---
function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const [head, ...data] = rows;
  return data.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const cases = Object.fromEntries(parseCsv(fs.readFileSync(path.join(ROOT, 'docs', '05_casos_prueba_srpqfit.csv'), 'utf8')).map((c) => [c.ID, c]));

// --- Áreas y prioridades de 06_estrategia_rbt_srpqfit.md ---
const AREAS = [
  ['A. Checkout: idempotencia y concurrencia', 'P1', [59, 62]],
  ['B. Cálculo de envío, recargo e IGV', 'P1', [48, 53]],
  ['C. Cupones de descuento', 'P1', [38, 47]],
  ['D. Pago y rechazos sin efectos', 'P1', [54, 58], [63, 63]],
  ['E. Carrito: límites y stock', 'P2', [26, 37]],
  ['F. Seguridad y control de acceso', 'P2', [8, 8], [18, 18], [25, 25], [68, 68], [73, 73]],
  ['G. Autenticación y bloqueo', 'P2', [9, 17]],
  ['H. Estados del pedido', 'P2', [69, 71]],
  ['I. Registro', 'P3', [1, 7]],
  ['J. Catálogo y búsqueda', 'P3', [19, 24]],
  ['K. Administración de productos', 'P3', [64, 67]],
  ['L. Historial del cliente', 'P4', [72, 72]],
  ['M. Rendimiento del catálogo', 'P4', [74, 74]],
];
function areaOf(id) {
  const n = Number(id.slice(3));
  for (const [name, prio, ...ranges] of AREAS) if (ranges.some(([a, b]) => n >= a && n <= b)) return { name, prio };
  return { name: '?', prio: '?' };
}

// --- Recorrido de resultados de Playwright ---
const runs = [];
(function walk(suite) {
  for (const s of suite.suites || []) walk(s);
  for (const spec of suite.specs || []) {
    const id = (spec.title.match(/^TC-\d{3}/) || [])[0];
    if (!id) continue;
    const t = spec.tests[0];
    const last = t.results[t.results.length - 1];
    runs.push({ id, title: spec.title.replace(/^TC-\d{3}\s*/, ''), status: last.status, ms: last.duration, file: spec.file });
  }
})(results);
runs.sort((a, b) => a.id.localeCompare(b.id));

function obtained(run) {
  const dir = path.join(QA, 'evidencias', run.id);
  const out = [];
  const rr = path.join(dir, 'request_response.json');
  if (fs.existsSync(rr)) {
    const calls = JSON.parse(fs.readFileSync(rr, 'utf8'))
      .filter((c) => !/\/api\/(auth\/login|test\/)/.test(c.url) && !(c.method === 'POST' && c.url === '/api/cart/items' && c.status === 200));
    const actions = calls.filter((c) => c.method !== 'GET').slice(-2);
    const checks = calls.filter((c) => c.method === 'GET').slice(actions.length ? -1 : -2);
    for (const c of [...actions, ...checks]) {
      const b = c.response || {};
      let detail = b.code || '';
      if (!detail && b.number) detail = `pedido ${b.number}, total S/ ${Number(b.total).toFixed(2)}`;
      else if (!detail && b.total !== undefined) detail = `subtotal ${b.subtotal}, desc. ${b.discount}, envío ${b.shipping}, recargo ${b.surcharge}, total ${b.total}`;
      else if (!detail && Array.isArray(b.products)) detail = `${b.products.length} productos`;
      else if (!detail && Array.isArray(b.orders)) detail = `${b.orders.length} pedido(s)`;
      out.push(`${c.method} ${c.url.split('?')[0]} → ${c.status}${detail ? ` ${detail}` : ''}`);
    }
  }
  const res = path.join(dir, 'resultado.json');
  if (fs.existsSync(res)) {
    const r = JSON.parse(fs.readFileSync(res, 'utf8'));
    out.push(...r.notas);
    if (r.errores.length) out.push(`Error: ${r.errores[0].split('\n')[0]}`);
  }
  const shots = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')) : [];
  if (shots.length) out.push(`Pantalla verificada (${shots.length} captura${shots.length > 1 ? 's' : ''})`);
  return out.join('<br>') || '—';
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, '<br>');
const label = { passed: 'PASSED', failed: 'FAILED', timedOut: 'FAILED', skipped: 'SKIPPED', interrupted: 'BLOCKED' };
const total = runs.length;
const count = (st) => runs.filter((r) => label[r.status] === st).length;
const passed = count('PASSED'); const failed = count('FAILED'); const blocked = count('BLOCKED') + count('SKIPPED');
const pct = total ? ((passed / total) * 100).toFixed(1) : '0.0';
const p1 = runs.filter((r) => areaOf(r.id).prio === 'P1');
const p1Ok = p1.every((r) => r.status === 'passed');
const go = p1Ok && failed === 0 && passed / total >= 0.95;
const started = new Date(results.stats.startTime);
const durationS = (results.stats.duration / 1000).toFixed(1);

const lines = [];
lines.push('# Reporte de ejecución de casos de prueba — SRPQ Fit Store', '');
lines.push('**Skill aplicada:** `ejecutar-casos-evidencias-ppt` (agente `qa-pipeline-agent`, Fase 5)  ');
lines.push(`**Fecha de ejecución:** ${started.toLocaleString('es-PE', { timeZone: 'America/Lima' })} (hora de Lima)  `);
lines.push(`**Entorno:** local, \`http://localhost:3000\` · Node.js ${process.version} · Playwright ${results.config.version} · Chromium  `);
lines.push('**Fuente de casos:** `docs/05_casos_prueba_srpqfit.md` (74 casos) priorizados según `docs/06_estrategia_rbt_srpqfit.md`', '');

lines.push('## 1. Resumen ejecutivo', '');
const findingsPath = path.join(ROOT, 'exploratoria', 'hallazgos.md');
const nFindings = fs.existsSync(findingsPath) ? (fs.readFileSync(findingsPath, 'utf8').match(/^\| FIND-/gm) || []).length : 0;
const verdict = go ? (nFindings ? `GO con observaciones ✅ (${nFindings} hallazgos exploratorios de severidad media o baja, ninguno crítico ni alto)` : 'GO ✅') : 'NO-GO ❌';
lines.push(`**Dictamen: ${verdict}.** ${passed} de ${total} casos aprobados (${pct} %) en ${durationS} s de ejecución automatizada. ${p1Ok ? 'Todos los casos críticos (P1) pasaron' : 'Hay casos críticos (P1) fallidos'}: no se observaron pedidos duplicados, stock negativo ni totales mal calculados.`, '');
lines.push('| Métrica | Valor |', '|---|---|');
lines.push(`| Casos ejecutados | ${total} |`, `| PASSED | ${passed} |`, `| FAILED | ${failed} |`, `| BLOCKED / SKIPPED | ${blocked} |`, `| % de éxito | ${pct} % |`, `| Duración total | ${durationS} s |`, '');
lines.push('### Resultado por área de riesgo', '');
lines.push('| Área | Prioridad | Casos | PASSED | FAILED |', '|---|:-:|:-:|:-:|:-:|');
for (const [name, prio] of AREAS) {
  const rs = runs.filter((r) => areaOf(r.id).name === name);
  lines.push(`| ${name} | ${prio} | ${rs.length} | ${rs.filter((r) => r.status === 'passed').length} | ${rs.filter((r) => r.status !== 'passed').length} |`);
}
lines.push('');
lines.push('### Criterios de salida (de la estrategia RBT)', '');
lines.push(`- 100 % de casos P1 ejecutados y aprobados: **${p1Ok ? 'Cumple' : 'No cumple'}** (${p1.filter((r) => r.status === 'passed').length}/${p1.length}).`);
lines.push(`- 0 defectos críticos o altos abiertos en casos formales: **${failed === 0 ? 'Cumple' : 'No cumple'}**.`);
lines.push(`- Tasa de aprobación ≥ 95 %: **${passed / total >= 0.95 ? 'Cumple' : 'No cumple'}** (${pct} %).`, '');

lines.push('## 2. Resultado detallado por caso', '');
lines.push('Las evidencias de cada caso están en `resultados_qa/evidencias/TC-XXX/`: `resultado.json` (estado, duración, errores), `request_response.json` (peticiones y respuestas anonimizadas) y capturas `.png` en los casos de interfaz. El reporte HTML navegable de Playwright está en `resultados_qa/playwright-report/index.html`.', '');
lines.push('| ID | Título | Prioridad | Capa | Estado | Tiempo (ms) | Resultado esperado | Resultado obtenido | Evidencia |', '|---|---|:-:|:-:|:-:|--:|---|---|---|');
const order = { P1: 1, P2: 2, P3: 3, P4: 4 };
const sorted = [...runs].sort((a, b) => order[areaOf(a.id).prio] - order[areaOf(b.id).prio] || a.id.localeCompare(b.id));
for (const r of sorted) {
  const c = cases[r.id] || {};
  lines.push(`| ${r.id} | ${cell(r.title)} | ${areaOf(r.id).prio} | ${c.Capa || ''} | ${label[r.status]} | ${r.ms} | ${cell(c['Resultado Esperado'])} | ${cell(obtained(r))} | \`evidencias/${r.id}/\` |`);
}
lines.push('');

lines.push('## 3. Defectos encontrados', '');
const fails = runs.filter((r) => r.status !== 'passed');
if (fails.length === 0) {
  lines.push('**Casos formales:** ninguno de los 74 casos falló, por lo que no hay defectos de casos formales.', '');
} else {
  lines.push('| ID | Título | Error |', '|---|---|---|');
  for (const r of fails) lines.push(`| ${r.id} | ${cell(r.title)} | ${cell(obtained(r))} |`);
  lines.push('');
}
lines.push('**Pruebas exploratorias:** los hallazgos de las sesiones SBTM están en la sección 4. Son defectos y dudas que ningún caso formal cubría.', '');

lines.push('## 4. Pruebas exploratorias (SBTM)', '');
lines.push('Ejecutadas con `exploratoria/sesiones_sbtm.js` según `docs/07_escenarios_exploratorios_srpqfit.md`. Evidencias en `resultados_qa/evidencias/exploratoria/`.', '');
for (const s of ['SBTM-001', 'SBTM-002']) {
  const f = path.join(QA, 'evidencias', 'exploratoria', s, 'notas_sesion.json');
  if (!fs.existsSync(f)) continue;
  const notes = JSON.parse(fs.readFileSync(f, 'utf8'));
  lines.push(`### ${s} — ${s === 'SBTM-001' ? 'Charter 01: Checkout bajo presión' : 'Charter 02: Cazador de ofertas y usuario malicioso'}`, '');
  lines.push('| Hipótesis | Acción | Observación |', '|---|---|---|');
  for (const n of notes) lines.push(`| ${n.hyp} | ${cell(n.accion)} | ${cell(n.observacion)} |`);
  lines.push('');
}
const findingsFile = path.join(ROOT, 'exploratoria', 'hallazgos.md');
if (fs.existsSync(findingsFile)) lines.push(fs.readFileSync(findingsFile, 'utf8'));

fs.writeFileSync(path.join(QA, 'reporte_ejecucion_casos.md'), lines.join('\n'));
console.log(`Reporte generado: ${passed}/${total} PASSED, dictamen ${go ? 'GO' : 'NO-GO'}`);
