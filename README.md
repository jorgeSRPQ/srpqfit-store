# SRPQ Fit Store — Proyecto final de QA con IA

Tienda web local de productos de gimnasio construida para aplicar el pipeline de QA asistido por IA del curso *Especialización en QA & Testing Engineering con IA* (DMC Institute): auditoría de historias de usuario, casos de prueba, estrategia basada en riesgos, pruebas exploratorias y **ejecución automatizada con Playwright**.

## Requisitos

- [Node.js](https://nodejs.org) 18 o superior.

## Cómo ejecutar la tienda

```bash
npm install
npm start
```

Abrir http://localhost:3000.

| Rol | Correo | Contraseña |
|---|---|---|
| Cliente | ana.torres@correo.com | Cliente123 |
| Cliente | luis.rojas@correo.com | Cliente456 |
| Administrador | admin@srpqfit.pe | Admin12345 |

Tarjetas de prueba: `4111 1111 1111 1111` (aprueba) y `4000 0000 0000 0002` (rechaza).

## Cómo ejecutar las pruebas automatizadas

```bash
npx playwright install chromium   # solo la primera vez
npm run test:qa                    # ejecuta los 74 casos y genera el reporte
```

- Reporte de ejecución: `resultados_qa/reporte_ejecucion_casos.md`
- Evidencias por caso: `resultados_qa/evidencias/TC-XXX/`
- Reporte HTML de Playwright: `npx playwright show-report resultados_qa/playwright-report`

Sesiones exploratorias (con la tienda corriendo en otra terminal): `npm run exploratoria`.

## Estructura

| Carpeta | Contenido |
|---|---|
| `docs/` | Entregables .md: requerimientos, HU base, auditoría (Fase 1), HU refinadas, casos de prueba (.md y .csv), estrategia RBT y escenarios exploratorios |
| `src/` | Servidor Node.js + Express (API REST y reglas de negocio) |
| `public/` | Pantallas HTML/CSS/JS |
| `tests/` | 74 casos automatizados con Playwright |
| `exploratoria/` | Script de las sesiones SBTM y hallazgos |
| `scripts/` | Generador del reporte de ejecución |
| `resultados_qa/` | Reporte, evidencias y reporte HTML |
| `.claude/` | Las 5 skills y el agente `qa-pipeline-agent` usados en el proyecto |

## Pipeline de QA aplicado

1. **Fase 1** `auditar-requisitos-edge-cases` → `docs/03_auditoria_fase1_srpqfit.md` · Quality Gate 1
2. **HU refinadas** → `docs/04_hu_refinadas_srpqfit.md`
3. **Fase 2** `hu-a-criterios-casos` → `docs/05_casos_prueba_srpqfit.md`
4. **Fase 3** `estrategia-risk-based-testing` → `docs/06_estrategia_rbt_srpqfit.md`
5. **Fase 4** `exploratory-testing-sbtm` → `docs/07_escenarios_exploratorios_srpqfit.md` · Quality Gate 2
6. **Fase 5** `ejecutar-casos-evidencias-ppt` → `resultados_qa/`
