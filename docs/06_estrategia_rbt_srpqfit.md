# Fase 3: Estrategia de Risk-Based Testing — SRPQ Fit Store

**Skill aplicada:** `estrategia-risk-based-testing` (agente `qa-pipeline-agent`, Fase 3)
**Fecha:** 19 de diciembre de 2026
**Base:** `05_casos_prueba_srpqfit.md` (74 casos, TC-001 a TC-074) y hallazgos de `03_auditoria_fase1_srpqfit.md`
**Modelo:** R = I × P (1 a 25). Impacto (I) y Probabilidad (P) en escala de 1 a 5.

## 1. Contexto y restricciones

- **Sistema / Release:** SRPQ Fit Store v1.0, tienda web local de productos de gimnasio.
- **Objetivos de negocio:** 0 % de sobreventa, 0 % de pedidos duplicados, 100 % de totales correctos, catálogo ≤ 2 s.
- **Ventana de pruebas:** **20 h** `[SUPUESTO]`, que incluyen escribir los scripts de Playwright, ejecutarlos, la exploratoria y el retest.
- **Supuesto de probabilidad:** todo el código es nuevo y fue generado con IA a partir de las HU refinadas, sin pruebas unitarias previas. Las reglas con cálculos, estados y concurrencia tienen más probabilidad de fallar que las pantallas simples.

## 2. Matriz de priorización RBT

Los 74 casos se agrupan en 13 áreas de riesgo; cada caso pertenece a una sola.

| Orden | Área de riesgo | Casos | I | P | R = I×P | Nivel / Prioridad | Horas | Estrategia QA | Justificación |
|:-:|---|---|:-:|:-:|:-:|---|:-:|---|---|
| 1 | **A. Checkout: idempotencia y concurrencia** | TC-059 a 062 | 5 | 5 | **25** | Crítico (P1) | 3.0 | Peticiones en paralelo con Playwright, verificación de stock y número de pedidos | I=5: el caso de negocio nace de pedidos duplicados y sobreventa. P=5: la concurrencia es lo más difícil de programar bien y lo que la IA suele omitir. |
| 2 | **B. Cálculo de envío, recargo e IGV** | TC-048 a 053 | 5 | 4 | **20** | Crítico (P1) | 2.0 | BVA en S/ 300.00 y 50.0 kg, tabla de decisión cupón + envío + peso | I=5: un total mal calculado es pérdida directa o reclamo. P=4: el orden de cálculo (RN-03) y el redondeo son fuente típica de errores. |
| 3 | **C. Cupones de descuento** | TC-038 a 047 | 5 | 4 | **20** | Crítico (P1) | 2.5 | BVA en los mínimos, redondeo, vencimiento con reloj simulado, reemplazo y retiro automático | I=5: descuentos mal aplicados (6 % de errores en la venta manual). P=4: varias reglas que interactúan. |
| 4 | **D. Pago y rechazos sin efectos** | TC-054 a 058, 063 | 5 | 4 | **20** | Crítico (P1) | 2.0 | E2E feliz + negativos verificando que no se cree pedido ni se descuente stock; total manipulado | I=5: flujo central de ingresos. P=4: atomicidad (cobrar sin descontar o viceversa). |
| 5 | **E. Carrito: límites y stock** | TC-026 a 037 | 5 | 3 | **15** | Alto (P2) | 1.5 | BVA de 1/10/11, stock 3/4 y 20/21 unidades; precio manipulado | I=5: es la primera barrera contra la sobreventa. P=3: validaciones simples, pero muchas. |
| 6 | **F. Seguridad y control de acceso** | TC-008, 018, 025, 068, 073 | 5 | 3 | **15** | Alto (P2) | 1.5 | OWASP básico: inyección SQL, XSS, IDOR, acceso a admin con rol cliente | I=5: fuga de datos o cambio de precios por un cliente. P=3: el framework protege parte, el control por rol es propio. |
| 7 | **G. Autenticación y bloqueo** | TC-009 a 017 | 4 | 3 | **12** | Alto (P2) | 1.0 | BVA de 2/3 intentos y 14/15 min con reloj simulado; expiración de sesión | I=4: cuentas tomadas o clientes bloqueados. P=3: lógica conocida con detalles de tiempo. |
| 8 | **H. Estados del pedido y devolución de stock** | TC-069 a 071 | 4 | 3 | **12** | Alto (P2) | 0.5 | Transición de estados válidas e inválidas; cancelación doble | I=4: stock inflado si se devuelve dos veces. P=3: máquina de estados pequeña. |
| 9 | **I. Registro** | TC-001 a 007 | 3 | 2 | **6** | Medio (P3) | 0.5 | Happy path + BVA de contraseña | I=3: impide comprar pero tiene alternativa (reintentar). P=2: validaciones estándar. |
| 10 | **J. Catálogo y búsqueda** | TC-019 a 024 | 3 | 2 | **6** | Medio (P3) | 0.5 | Happy path, filtros y agotado | I=3: afecta la venta, no el dinero. P=2: consultas simples. |
| 11 | **K. Administración de productos** | TC-064 a 067 | 3 | 2 | **6** | Medio (P3) | 0.5 | BVA de precio y stock | I=3: uso interno. P=2: formulario CRUD estándar. |
| 12 | **L. Historial del cliente** | TC-072 | 2 | 2 | **4** | Bajo (P4) | 0.25 | Smoke | I=2: consulta informativa (el IDOR está en F). |
| 13 | **M. Rendimiento del catálogo** | TC-074 | 2 | 2 | **4** | Bajo (P4) | 0.25 | Smoke con 5 mediciones | I=2: ambiente local con 11 productos. P=2: volumen mínimo. |
| — | Exploratoria dirigida (Fase 4) | Charters 01 y 02 | — | — | — | — | 1.5 | 2 sesiones SBTM de 45 min | Busca defectos fuera de los casos formales en áreas A a D. |
| — | Retest y regresión | Todos los P1 | — | — | — | — | 2.5 | Reejecutar la suite completa tras cada corrección | Evita cerrar defectos sin verificar. |
| | **Total** | **74 casos** | | | | | **20.0** | | |

## 3. Distribución del esfuerzo y riesgo residual

| Prioridad | Áreas | Casos | Horas | % de la ventana |
|---|---|:-:|:-:|:-:|
| P1 Crítico | A, B, C, D | 26 | 9.5 | 47.5 % |
| P2 Alto | E, F, G, H | 29 | 4.5 | 22.5 % |
| P3 Medio | I, J, K | 17 | 1.5 | 7.5 % |
| P4 Bajo | L, M | 2 | 0.5 | 2.5 % |
| Exploratoria + retest | — | — | 4.0 | 20.0 % |

- **Cobertura P1 + P2:** 14.0 h de 20.0 h (**70 %**), dentro del rango recomendado de 65 % a 80 %.
- **Orden de ejecución:** P1 → P2 → P3 → P4. La suite automatizada se ejecuta completa en cada corrida porque es rápida; el orden importa para decidir qué corregir primero.
- **Riesgo residual asumido:**
  - Rendimiento solo se mide en local con 11 productos; no hay prueba de carga.
  - No se prueban navegadores distintos de Chromium ni dispositivos móviles.
  - La pasarela de pago es simulada: no se prueban fallos reales de un banco.

## 4. Criterios de salida (Go / No-Go)

- **GO:** 100 % de los casos P1 ejecutados y aprobados; 0 defectos críticos o altos abiertos; tasa de aprobación total ≥ 95 %.
- **NO-GO:** cualquier caso P1 fallido, cualquier pedido duplicado o stock negativo observado, o tasa de fallo > 10 % en P2.

## 5. Mensaje ejecutivo para stakeholders

> Para el lanzamiento de SRPQ Fit Store v1.0 concentraremos el 70 % de las 20 horas de QA en los riesgos que motivaron el proyecto: pedidos duplicados, sobreventa y totales mal calculados (checkout, cupones, envío y carrito). Los 74 casos se ejecutarán de forma automatizada con Playwright, priorizados por riesgo. Quedan fuera las pruebas de carga y en navegadores móviles, que recomendamos para la siguiente versión. Saldremos a producción solo si todos los casos críticos pasan y no se observa ningún pedido duplicado ni stock negativo.
