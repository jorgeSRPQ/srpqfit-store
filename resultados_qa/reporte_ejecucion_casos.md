# Reporte de ejecución de casos de prueba — SRPQ Fit Store

**Skill aplicada:** `ejecutar-casos-evidencias-ppt` (agente `qa-pipeline-agent`, Fase 5)  
**Fecha de ejecución:** 19/12/2026, 2:07:00 p. m. (hora de Lima)  
**Entorno:** local, `http://localhost:3000` · Node.js v22.23.5 · Playwright 1.66.1 · Chromium  
**Fuente de casos:** `docs/05_casos_prueba_srpqfit.md` (74 casos) priorizados según `docs/06_estrategia_rbt_srpqfit.md`

## 1. Resumen ejecutivo

**Dictamen: GO con observaciones ✅ (7 hallazgos exploratorios de severidad media o baja, ninguno crítico ni alto).** 74 de 74 casos aprobados (100.0 %) en 23.2 s de ejecución automatizada. Todos los casos críticos (P1) pasaron: no se observaron pedidos duplicados, stock negativo ni totales mal calculados.

| Métrica | Valor |
|---|---|
| Casos ejecutados | 74 |
| PASSED | 74 |
| FAILED | 0 |
| BLOCKED / SKIPPED | 0 |
| % de éxito | 100.0 % |
| Duración total | 23.2 s |

### Resultado por área de riesgo

| Área | Prioridad | Casos | PASSED | FAILED |
|---|:-:|:-:|:-:|:-:|
| A. Checkout: idempotencia y concurrencia | P1 | 4 | 4 | 0 |
| B. Cálculo de envío, recargo e IGV | P1 | 6 | 6 | 0 |
| C. Cupones de descuento | P1 | 10 | 10 | 0 |
| D. Pago y rechazos sin efectos | P1 | 6 | 6 | 0 |
| E. Carrito: límites y stock | P2 | 12 | 12 | 0 |
| F. Seguridad y control de acceso | P2 | 5 | 5 | 0 |
| G. Autenticación y bloqueo | P2 | 9 | 9 | 0 |
| H. Estados del pedido | P2 | 3 | 3 | 0 |
| I. Registro | P3 | 7 | 7 | 0 |
| J. Catálogo y búsqueda | P3 | 6 | 6 | 0 |
| K. Administración de productos | P3 | 4 | 4 | 0 |
| L. Historial del cliente | P4 | 1 | 1 | 0 |
| M. Rendimiento del catálogo | P4 | 1 | 1 | 0 |

### Criterios de salida (de la estrategia RBT)

- 100 % de casos P1 ejecutados y aprobados: **Cumple** (26/26).
- 0 defectos críticos o altos abiertos en casos formales: **Cumple**.
- Tasa de aprobación ≥ 95 %: **Cumple** (100.0 %).

## 2. Resultado detallado por caso

Las evidencias de cada caso están en `resultados_qa/evidencias/TC-XXX/`: `resultado.json` (estado, duración, errores), `request_response.json` (peticiones y respuestas anonimizadas) y capturas `.png` en los casos de interfaz. El reporte HTML navegable de Playwright está en `resultados_qa/playwright-report/index.html`.

| ID | Título | Prioridad | Capa | Estado | Tiempo (ms) | Resultado esperado | Resultado obtenido | Evidencia |
|---|---|:-:|:-:|:-:|--:|---|---|---|
| TC-038 | Rechazar SRPQ10 con subtotal S/ 149.99 | P1 | API | PASSED | 137 | HTTP 422 ERR-CUPON-MINIMO 'Este cupón requiere una compra mínima de S/ 150.00' | POST /api/cart/coupon → 422 ERR-CUPON-MINIMO | `evidencias/TC-038/` |
| TC-039 | Aplicar SRPQ10 con subtotal S/ 150.00 | P1 | UI | PASSED | 581 | Descuento S/ 15.00; subtotal neto S/ 135.00 | Pantalla verificada (1 captura) | `evidencias/TC-039/` |
| TC-040 | Redondear el 10 % hacia arriba | P1 | API | PASSED | 130 | Descuento S/ 15.56; neto S/ 139.99 | POST /api/cart/coupon → 200 subtotal 155.55, desc. 15.56, envío 15, recargo 0, total 154.99 | `evidencias/TC-040/` |
| TC-041 | Rechazar VERANO50 con subtotal S/ 399.99 | P1 | API | PASSED | 125 | HTTP 422 ERR-CUPON-MINIMO 'Este cupón requiere una compra mínima de S/ 400.00' | POST /api/cart/coupon → 422 ERR-CUPON-MINIMO | `evidencias/TC-041/` |
| TC-042 | Aplicar VERANO50 con subtotal S/ 400.00 | P1 | API | PASSED | 122 | Descuento S/ 50.00; neto S/ 350.00; envío S/ 0.00 | POST /api/cart/coupon → 200 subtotal 400, desc. 50, envío 0, recargo 0, total 350 | `evidencias/TC-042/` |
| TC-043 | Aceptar código en minúsculas y con espacios | P1 | API | PASSED | 130 | Cupón SRPQ10 aplicado; descuento S/ 30.00 | POST /api/cart/coupon → 200 subtotal 300, desc. 30, envío 15, recargo 0, total 285 | `evidencias/TC-043/` |
| TC-044 | Rechazar cupón inexistente | P1 | UI | PASSED | 618 | Mensaje 'El cupón no existe' (HTTP 404) | Pantalla verificada (1 captura) | `evidencias/TC-044/` |
| TC-045 | Rechazar cupón vencido | P1 | API | PASSED | 137 | HTTP 422 ERR-CUPON-VENCIDO | POST /api/cart/coupon → 422 ERR-CUPON-VENCIDO | `evidencias/TC-045/` |
| TC-046 | Reemplazar el primer cupón por el segundo | P1 | API | PASSED | 140 | Un solo cupón: VERANO50; descuento S/ 50.00 | POST /api/cart/coupon → 200 subtotal 400, desc. 40, envío 0, recargo 0, total 360<br>POST /api/cart/coupon → 200 subtotal 400, desc. 50, envío 0, recargo 0, total 350<br>GET /api/cart → 200 subtotal 400, desc. 50, envío 0, recargo 0, total 350 | `evidencias/TC-046/` |
| TC-047 | Quitar el cupón al bajar del mínimo | P1 | UI | PASSED | 617 | Sin cupón; aviso 'Se quitó el cupón SRPQ10 porque tu compra ya no alcanza el mínimo' | POST /api/cart/coupon → 200 subtotal 150, desc. 15, envío 15, recargo 0, total 150<br>Pantalla verificada (1 captura) | `evidencias/TC-047/` |
| TC-048 | Cobrar envío con subtotal neto S/ 299.99 | P1 | API | PASSED | 152 | Envío S/ 15.00; total S/ 314.99 | GET /api/cart → 200 subtotal 299.99, desc. 0, envío 15, recargo 0, total 314.99 | `evidencias/TC-048/` |
| TC-049 | Envío gratis con subtotal neto S/ 300.00 | P1 | API | PASSED | 143 | Envío S/ 0.00; total S/ 300.00 | GET /api/cart → 200 subtotal 300, desc. 0, envío 0, recargo 0, total 300 | `evidencias/TC-049/` |
| TC-050 | Perder envío gratis al aplicar cupón | P1 | UI | PASSED | 653 | Neto S/ 270.00; envío S/ 15.00; total S/ 285.00; IGV incluido S/ 43.47 | Pantalla verificada (1 captura) | `evidencias/TC-050/` |
| TC-051 | Sin recargo con peso exacto de 50.0 kg | P1 | API | PASSED | 142 | Recargo S/ 0.00; total S/ 459.80 | GET /api/cart → 200 subtotal 459.8, desc. 0, envío 0, recargo 0, total 459.8 | `evidencias/TC-051/` |
| TC-052 | Recargo con peso de 50.3 kg | P1 | API | PASSED | 140 | Recargo S/ 20.00; total S/ 504.80 | GET /api/cart → 200 subtotal 484.8, desc. 0, envío 0, recargo 20, total 504.8 | `evidencias/TC-052/` |
| TC-053 | Combinar envío gratis y recargo por peso | P1 | API | PASSED | 139 | Envío S/ 0.00; recargo S/ 20.00; total S/ 680.00 | GET /api/cart → 200 subtotal 660, desc. 0, envío 0, recargo 20, total 680 | `evidencias/TC-053/` |
| TC-054 | Completar una compra de punta a punta | P1 | UI | PASSED | 911 | Pedido SRPQ-###### en PAGADO; total S/ 170.55; stock P09 de 25 a 24; carrito vacío | GET /api/products → 200 11 productos<br>GET /api/cart → 200 subtotal 0, desc. 0, envío 0, recargo 0, total 0<br>Pantalla verificada (2 capturas) | `evidencias/TC-054/` |
| TC-055 | Rechazar distrito fuera de Lima | P1 | API | PASSED | 141 | HTTP 422 ERR-DISTRITO-NO-CUBIERTO; sin pedido; stock P09 sigue en 25 | POST /api/orders → 422 ERR-DISTRITO-NO-CUBIERTO<br>GET /api/products → 200 11 productos | `evidencias/TC-055/` |
| TC-056 | Rechazar pago con tarjeta de rechazo | P1 | UI | PASSED | 708 | Mensaje 'El pago fue rechazado. Prueba con otra tarjeta'; sin pedido; stock P09 en 25; el carrito se conserva | GET /api/products → 200 11 productos<br>GET /api/cart → 200 subtotal 155.55, desc. 0, envío 15, recargo 0, total 170.55<br>Pantalla verificada (1 captura) | `evidencias/TC-056/` |
| TC-057 | Rechazar tarjeta no válida | P1 | API | PASSED | 159 | HTTP 400 ERR-TARJETA-INVALIDA; sin pedido | POST /api/orders → 400 ERR-TARJETA-INVALIDA<br>GET /api/orders → 200 0 pedido(s) | `evidencias/TC-057/` |
| TC-058 | Rechazar pago con carrito vacío | P1 | API | PASSED | 136 | HTTP 422 ERR-CARRITO-VACIO | POST /api/orders → 422 ERR-CARRITO-VACIO | `evidencias/TC-058/` |
| TC-059 | Crear un solo pedido con la misma Idempotency-Key | P1 | API | PASSED | 151 | Mismo número de pedido en ambas respuestas; 1 pedido; stock P09 en 24 | POST /api/orders → 201 pedido SRPQ-000001, total S/ 170.55<br>POST /api/orders → 200 pedido SRPQ-000001, total S/ 170.55<br>GET /api/products → 200 11 productos | `evidencias/TC-059/` |
| TC-060 | Deshabilitar el botón Pagar tras el primer clic | P1 | UI | PASSED | 674 | El botón queda deshabilitado; 1 solo pedido en Mis pedidos | GET /api/orders → 200 1 pedido(s)<br>GET /api/products → 200 11 productos<br>Peticiones POST /api/orders enviadas por la pantalla: 1<br>Pantalla verificada (1 captura) | `evidencias/TC-060/` |
| TC-061 | Vender la última unidad a un solo cliente | P1 | API | PASSED | 204 | Un HTTP 201 y un HTTP 409 ERR-STOCK-INSUFICIENTE; stock final 0 | POST /api/orders → 201 pedido SRPQ-000001, total S/ 114.99<br>POST /api/orders → 409 ERR-STOCK-INSUFICIENTE<br>GET /api/products → 200 11 productos | `evidencias/TC-061/` |
| TC-062 | Rechazar el pago si el stock bajó después de agregar | P1 | API | PASSED | 197 | HTTP 409 'Solo quedan 2 unidades de Banca plegable ajustable'; sin pedido | PUT /api/admin/products/P06 → 200<br>POST /api/orders → 409 ERR-STOCK-INSUFICIENTE<br>GET /api/admin/products → 200 12 productos | `evidencias/TC-062/` |
| TC-063 | Ignorar total manipulado en el pago | P1 | API | PASSED | 143 | Pedido con total S/ 420.00 calculado por el servidor (envío gratis, sin recargo) | POST /api/orders → 201 pedido SRPQ-000001, total S/ 420.00 | `evidencias/TC-063/` |
| TC-008 | Neutralizar script en el nombre | P2 | UI | PASSED | 503 | El nombre se muestra como texto literal; no aparece ningún diálogo | POST /api/auth/register → 201<br>Pantalla verificada (1 captura) | `evidencias/TC-008/` |
| TC-009 | Verificar login exitoso | P2 | UI | PASSED | 466 | HTTP 200; se muestra 'Hola, Ana' | Pantalla verificada (1 captura) | `evidencias/TC-009/` |
| TC-010 | Mostrar mensaje genérico con contraseña incorrecta y con correo inexistente | P2 | API | PASSED | 127 | HTTP 401 ERR-CREDENCIALES con el mismo mensaje en ambos | — | `evidencias/TC-010/` |
| TC-011 | Permitir login tras 2 fallos | P2 | API | PASSED | 181 | HTTP 200 | — | `evidencias/TC-011/` |
| TC-012 | Bloquear la cuenta al tercer fallo | P2 | UI | PASSED | 587 | HTTP 423; mensaje 'Tu cuenta está bloqueada por 15 minutos por intentos fallidos' | Pantalla verificada (1 captura) | `evidencias/TC-012/` |
| TC-013 | Mantener el bloqueo a los 14 minutos | P2 | API | PASSED | 184 | HTTP 423 ERR-CUENTA-BLOQUEADA | — | `evidencias/TC-013/` |
| TC-014 | Liberar el bloqueo a los 15 minutos | P2 | API | PASSED | 218 | HTTP 200 | — | `evidencias/TC-014/` |
| TC-015 | Reiniciar el contador tras un login correcto | P2 | API | PASSED | 262 | Paso 4: HTTP 200 (no bloqueada) | — | `evidencias/TC-015/` |
| TC-016 | Expirar la sesión tras 30 minutos de inactividad | P2 | API | PASSED | 124 | Paso 3: HTTP 401 ERR-NO-AUTENTICADO | GET /api/cart → 200 subtotal 0, desc. 0, envío 0, recargo 0, total 0<br>GET /api/cart → 401 ERR-NO-AUTENTICADO | `evidencias/TC-016/` |
| TC-017 | Cerrar sesión | P2 | UI | PASSED | 501 | Redirige al login; GET /api/cart responde 401 | GET /api/cart → 401 ERR-NO-AUTENTICADO<br>Pantalla verificada (1 captura) | `evidencias/TC-017/` |
| TC-018 | Bloquear inyección SQL en el login | P2 | API | PASSED | 93 | HTTP 400 o 401; no se crea sesión; sin traza técnica en la respuesta | GET /api/auth/me → 401 ERR-NO-AUTENTICADO | `evidencias/TC-018/` |
| TC-025 | Neutralizar inyección en el buscador | P2 | API | PASSED | 93 | HTTP 200 con lista vacía; el catálogo sigue con 11 productos | GET /api/products → 200 0 productos<br>GET /api/products → 200 11 productos | `evidencias/TC-025/` |
| TC-026 | Pedir login al agregar sin sesión | P2 | UI | PASSED | 386 | Redirige a /login; la API responde 401 ERR-NO-AUTENTICADO | POST /api/cart/items → 401 ERR-NO-AUTENTICADO<br>Pantalla verificada (1 captura) | `evidencias/TC-026/` |
| TC-027 | Agregar al carrito y recalcular subtotal | P2 | UI | PASSED | 637 | Subtotal S/ 300.00 | Pantalla verificada (1 captura) | `evidencias/TC-027/` |
| TC-028 | Eliminar la línea al fijar cantidad 0 | P2 | API | PASSED | 139 | HTTP 200; el carrito ya no tiene P07 | PATCH /api/cart/items/P07 → 200 subtotal 0, desc. 0, envío 0, recargo 0, total 0 | `evidencias/TC-028/` |
| TC-029 | Aceptar cantidad 10 por producto | P2 | API | PASSED | 130 | HTTP 200; línea P07 × 10 | — | `evidencias/TC-029/` |
| TC-030 | Rechazar cantidad 11 por producto | P2 | API | PASSED | 134 | HTTP 400 ERR-CANTIDAD-INVALIDA | POST /api/cart/items → 400 ERR-CANTIDAD-INVALIDA | `evidencias/TC-030/` |
| TC-031 | Rechazar cantidades no válidas | P2 | API | PASSED | 133 | HTTP 400 ERR-CANTIDAD-INVALIDA en los tres | POST /api/cart/items → 400 ERR-CANTIDAD-INVALIDA<br>POST /api/cart/items → 400 ERR-CANTIDAD-INVALIDA | `evidencias/TC-031/` |
| TC-032 | Aceptar cantidad igual al stock | P2 | API | PASSED | 132 | HTTP 200 | — | `evidencias/TC-032/` |
| TC-033 | Rechazar cantidad mayor al stock | P2 | UI | PASSED | 603 | HTTP 409; mensaje 'Solo quedan 3 unidades de Banca plegable ajustable' | Pantalla verificada (1 captura) | `evidencias/TC-033/` |
| TC-034 | Rechazar la unidad 21 del carrito | P2 | API | PASSED | 145 | HTTP 422 ERR-LIMITE-CARRITO | POST /api/cart/items → 422 ERR-LIMITE-CARRITO | `evidencias/TC-034/` |
| TC-035 | Rechazar producto agotado por API | P2 | API | PASSED | 138 | HTTP 409 ERR-PRODUCTO-AGOTADO | POST /api/cart/items → 409 ERR-PRODUCTO-AGOTADO | `evidencias/TC-035/` |
| TC-036 | Ignorar precio manipulado | P2 | API | PASSED | 136 | Subtotal S/ 420.00 | GET /api/cart → 200 subtotal 420, desc. 0, envío 0, recargo 0, total 420 | `evidencias/TC-036/` |
| TC-037 | Conservar el carrito al cerrar y abrir sesión | P2 | UI | PASSED | 788 | P07 × 2 sigue en el carrito | Pantalla verificada (1 captura) | `evidencias/TC-037/` |
| TC-068 | Bloquear la administración a un cliente | P2 | API | PASSED | 150 | HTTP 403 ERR-SIN-PERMISO; el precio de P01 sigue en 150.00 | PUT /api/admin/products/P01 → 403 ERR-SIN-PERMISO<br>GET /api/products → 200 11 productos<br>GET /admin con sesión de cliente: HTTP 403 | `evidencias/TC-068/` |
| TC-069 | Recorrer el flujo completo de estados | P2 | UI | PASSED | 866 | Cada cambio responde 200; estado final ENTREGADO | POST /api/orders → 201 pedido SRPQ-000001, total S/ 40.00<br>Pantalla verificada (1 captura) | `evidencias/TC-069/` |
| TC-070 | Rechazar saltos y retrocesos de estado | P2 | API | PASSED | 272 | HTTP 422 ERR-TRANSICION-INVALIDA en los tres | PATCH /api/admin/orders/SRPQ-000002/status → 422 ERR-TRANSICION-INVALIDA<br>PATCH /api/admin/orders/SRPQ-000002/status → 422 ERR-TRANSICION-INVALIDA | `evidencias/TC-070/` |
| TC-071 | Devolver el stock al cancelar una sola vez | P2 | API | PASSED | 215 | Paso 1: 200 y stock 10; paso 2: 422; stock sigue en 10 | PATCH /api/admin/orders/SRPQ-000001/status → 200 pedido SRPQ-000001, total S/ 360.00<br>PATCH /api/admin/orders/SRPQ-000001/status → 422 ERR-TRANSICION-INVALIDA<br>GET /api/admin/products → 200 12 productos | `evidencias/TC-071/` |
| TC-073 | Impedir ver el pedido de otro cliente | P2 | API | PASSED | 254 | HTTP 404 ERR-NO-ENCONTRADO | POST /api/orders → 201 pedido SRPQ-000001, total S/ 40.00<br>GET /api/orders/SRPQ-000001 → 404 ERR-NO-ENCONTRADO | `evidencias/TC-073/` |
| TC-001 | Verificar registro exitoso de cliente | P3 | UI | PASSED | 641 | HTTP 201; mensaje de bienvenida; usuario con rol Cliente; la contraseña guardada no es Srpq2026 (hash) | Hash guardado (primeros 16 caracteres): 80eced52e0026572…<br>Pantalla verificada (1 captura) | `evidencias/TC-001/` |
| TC-002 | Rechazar contraseña de 7 caracteres | P3 | API | PASSED | 98 | HTTP 400 ERR-PASSWORD-INVALIDA | POST /api/auth/register → 400 ERR-PASSWORD-INVALIDA | `evidencias/TC-002/` |
| TC-003 | Aceptar contraseña de 8 caracteres | P3 | API | PASSED | 135 | HTTP 201 | POST /api/auth/register → 201 | `evidencias/TC-003/` |
| TC-004 | Aceptar contraseña de 20 caracteres | P3 | API | PASSED | 119 | HTTP 201 | POST /api/auth/register → 201 | `evidencias/TC-004/` |
| TC-005 | Rechazar contraseña de 21 caracteres | P3 | API | PASSED | 93 | HTTP 400 ERR-PASSWORD-INVALIDA | POST /api/auth/register → 400 ERR-PASSWORD-INVALIDA | `evidencias/TC-005/` |
| TC-006 | Rechazar contraseña sin número o sin letra | P3 | API | PASSED | 97 | HTTP 400 ERR-PASSWORD-INVALIDA en ambos | POST /api/auth/register → 400 ERR-PASSWORD-INVALIDA<br>POST /api/auth/register → 400 ERR-PASSWORD-INVALIDA | `evidencias/TC-006/` |
| TC-007 | Rechazar correo duplicado con mayúsculas y espacios | P3 | API | PASSED | 93 | HTTP 409 ERR-EMAIL-DUPLICADO | POST /api/auth/register → 409 ERR-EMAIL-DUPLICADO | `evidencias/TC-007/` |
| TC-019 | Listar solo productos activos | P3 | UI | PASSED | 333 | 11 tarjetas de producto; no aparece 'Banda elástica de resistencia' | Pantalla verificada (1 captura) | `evidencias/TC-019/` |
| TC-020 | Buscar sin distinguir mayúsculas ni tildes | P3 | UI | PASSED | 449 | Paso 1: P01 y P02; paso 2: 'Proteína whey 2 kg' | Pantalla verificada (2 capturas) | `evidencias/TC-020/` |
| TC-021 | Incluir los bordes del rango de precio | P3 | API | PASSED | 93 | Incluye P01 (150.00), P09 (155.55) y P03 (180.00) | GET /api/products → 200 3 productos | `evidencias/TC-021/` |
| TC-022 | Combinar categoría y rango de precio | P3 | UI | PASSED | 405 | Solo 'Disco olímpico 5 kg' | Pantalla verificada (1 captura) | `evidencias/TC-022/` |
| TC-023 | Mostrar producto agotado sin opción de agregar | P3 | UI | PASSED | 379 | Etiqueta 'Agotado'; botón Agregar deshabilitado | Pantalla verificada (1 captura) | `evidencias/TC-023/` |
| TC-024 | Mostrar estado vacío sin resultados | P3 | UI | PASSED | 396 | Mensaje 'No encontramos productos para tu búsqueda' | Pantalla verificada (1 captura) | `evidencias/TC-024/` |
| TC-064 | Rechazar precio S/ 0.00 | P3 | API | PASSED | 139 | HTTP 400 ERR-PRECIO-INVALIDO | POST /api/admin/products → 400 ERR-PRECIO-INVALIDO | `evidencias/TC-064/` |
| TC-065 | Aceptar precio S/ 0.01 y stock 999 | P3 | API | PASSED | 141 | HTTP 201 | POST /api/admin/products → 201 | `evidencias/TC-065/` |
| TC-066 | Rechazar stock -1 y 1000 | P3 | API | PASSED | 143 | HTTP 400 ERR-STOCK-INVALIDO en ambos | POST /api/admin/products → 400 ERR-STOCK-INVALIDO<br>POST /api/admin/products → 400 ERR-STOCK-INVALIDO | `evidencias/TC-066/` |
| TC-067 | Desactivar un producto y ocultarlo del catálogo | P3 | UI | PASSED | 817 | P07 ya no aparece; el catálogo muestra 10 productos | Pantalla verificada (2 capturas) | `evidencias/TC-067/` |
| TC-072 | Ver mis pedidos con su estado | P4 | UI | PASSED | 573 | Número SRPQ-######, fecha en hora de Lima, total y estado PAGADO | POST /api/orders → 201 pedido SRPQ-000001, total S/ 170.55<br>Pantalla verificada (1 captura) | `evidencias/TC-072/` |
| TC-074 | Cargar el catálogo en 2 s o menos | P4 | UI | PASSED | 493 | Las 5 mediciones ≤ 2.0 s | Tiempos de carga (ms): 61, 39, 42, 43, 40<br>Pantalla verificada (1 captura) | `evidencias/TC-074/` |

## 3. Defectos encontrados

**Casos formales:** ninguno de los 74 casos falló, por lo que no hay defectos de casos formales.

**Pruebas exploratorias:** los hallazgos de las sesiones SBTM están en la sección 4. Son defectos y dudas que ningún caso formal cubría.

## 4. Pruebas exploratorias (SBTM)

Ejecutadas con `exploratoria/sesiones_sbtm.js` según `docs/07_escenarios_exploratorios_srpqfit.md`. Evidencias en `resultados_qa/evidencias/exploratoria/`.

### SBTM-001 — Charter 01: Checkout bajo presión

| Hipótesis | Acción | Observación |
|---|---|---|
| HYP-01 | Triple clic en Pagar con latencia de 1.5 s | POST enviados por la pantalla: 1; pedidos creados: 1. Sin duplicado. |
| HYP-02 | F5 inmediatamente después de pagar | Pedidos: 1; tras recargar se ve el carrito vacío (true). La confirmación desaparece: el cliente no ve el número de pedido salvo en "Mis pedidos". |
| HYP-03 | Pagar el mismo carrito en dos pestañas | Segunda pestaña: HTTP 422 "Tu carrito está vacío". Sin segundo pedido. |
| HYP-05 | Pagar, ir a Mis pedidos y volver con Atrás | La página del carrito se recarga vacía; pedidos: 1. |
| HYP-12 | Carrito armado, 31 min sin actividad, nuevo login | Al expirar: HTTP 401. Tras el login el carrito conserva 1 línea(s). |
| HYP-04 | Revisión de cómo se guarda la Idempotency-Key | Las claves se guardan solo en memoria: si el servidor se reinicia, un reintento con la misma clave no recupera el pedido original. Hoy no duplica porque el carrito ya quedó vacío (responde ERR-CARRITO-VACIO), pero el cliente recibe un error en vez de su número de pedido. |

### SBTM-002 — Charter 02: Cazador de ofertas y usuario malicioso

| Hipótesis | Acción | Observación |
|---|---|---|
| HYP-06 | SRPQ10 con S/ 150 y luego subir a 2 unidades | Descuento recalculado: S/ 30.00 (esperado 30.00). |
| HYP-07 | SRPQ10 sobre S/ 330.00 | Neto S/ 297.00, envío S/ 15.00. |
| HYP-07 | SRPQ10 sobre S/ 336.10 | Neto S/ 302.49, envío S/ 0.00. |
| HYP-08 | P04 × 3 + P08 × 3 + P10 × 1 | Subtotal S/ 386.19 (esperado 386.19 = 149.70 + 136.50 + 99.99); total 386.19. Sin errores de punto flotante. |
| HYP-09 | Enviar discount, price y total falsos; pedir un pedido inexistente/ajeno | Cupón con carrito vacío: ERR-CUPON-MINIMO. Pedido creado con total S/ 420 (no 1.00). Pedido ajeno: HTTP 404. |
| HYP-10 | Cupones con símbolos, 500 caracteres, emoji, null y número | SRPQ10% → 404; SRPQ10'-- → 404; XXXXXXXXXXXX → 404; 💪SRPQ10 → 404; null → 404; 123 → 404. Ningún 500 ni traza técnica. |
| HYP-11 | Carrito en 375 px de ancho | Botón Pagar visible. La página mide 443 px de ancho en una pantalla de 375 px (tabla de 391 px): hay desplazamiento horizontal y la barra superior no cubre todo el ancho. El resumen con el total aparece debajo del botón Pagar (y=907 vs y=807): en móvil el cliente paga sin ver el total. |
| LIBRE-01 | Borrar el número del campo de cantidad y salir del campo | Líneas en el carrito después: 0. El producto se eliminó sin confirmación ni aviso. |
| LIBRE-02 | El admin desactiva un producto que está en el carrito y el cliente paga | El carrito sigue mostrando el producto (1 línea, total S/ 65). Al pagar: HTTP 404 "El recurso solicitado no existe". El mensaje no dice qué producto quitar. |
| LIBRE-03 | Un tercero escribe 3 contraseñas falsas con el correo de Ana | Ana no puede entrar durante 15 min (HTTP 423). Es lo que pide RF-02, pero permite bloquear cuentas ajenas a propósito. |

### Hallazgos consolidados de las sesiones exploratorias

| ID | Tipo | Severidad | Hallazgo | Pasos de reproducción | Evidencia |
|---|---|---|---|---|---|
| FIND-01 | Bug | Media | Al borrar el número del campo de cantidad en el carrito y salir del campo, el producto se elimina sin confirmación ni aviso. La pantalla convierte el campo vacío en cantidad 0. | 1. Iniciar sesión como Ana. 2. Agregar P01 × 2. 3. En /carrito borrar el contenido del campo cantidad. 4. Presionar Tab. | `exploratoria/SBTM-002/LIBRE-01_campo_cantidad_vacio.png` |
| FIND-02 | Bug | Media | Si el administrador desactiva un producto que ya está en un carrito, el carrito lo sigue mostrando y sumando, y al pagar responde HTTP 404 "El recurso solicitado no existe" sin decir qué producto quitar. | 1. Ana agrega P07 × 2. 2. El admin desactiva P07. 3. Ana paga. | `exploratoria/SBTM-002/notas_sesion.json` (LIBRE-02) |
| FIND-03 | UX | Media | En pantallas de 375 px el resumen con el total aparece debajo del botón Pagar: el cliente puede pagar sin ver el total. | 1. Abrir /carrito con ancho 375 px. | `exploratoria/SBTM-002/HYP-11_movil_375px.png` |
| FIND-04 | UX | Baja | En 375 px la página mide 443 px de ancho: hay desplazamiento horizontal y la barra superior no cubre todo el ancho. | Igual que FIND-03. | `exploratoria/SBTM-002/HYP-11_movil_375px.png` |
| FIND-05 | UX | Baja | Tras pagar, si el cliente recarga la página (F5) la confirmación desaparece y ve el carrito vacío; el número de pedido solo queda en "Mis pedidos". | 1. Pagar. 2. Presionar F5. | `exploratoria/SBTM-001/HYP-02_recarga_tras_pagar.png` |
| FIND-06 | Riesgo técnico | Media | Las claves de idempotencia se guardan solo en memoria. Si el servidor se reinicia entre el pago y un reintento, el cliente recibe "Tu carrito está vacío" en vez de su número de pedido. No duplica pedidos. | Revisión del diseño (HYP-04). | `exploratoria/SBTM-001/notas_sesion.json` |
| FIND-07 | Duda | Media | Cualquier persona que conozca un correo puede bloquear esa cuenta 15 minutos escribiendo 3 contraseñas falsas. Cumple RF-02, pero conviene decidir si se acepta. | 1. Sin sesión, 3 logins falsos con el correo de Ana. 2. Ana no puede entrar. | `exploratoria/SBTM-002/notas_sesion.json` (LIBRE-03) |

**Comportamientos confirmados como correctos en la exploración:** triple clic con red lenta (1 pedido), pago desde dos pestañas (la segunda recibe "Tu carrito está vacío"), botón Atrás tras pagar, recálculo del cupón al subir cantidades, bordes del envío con cupón (S/ 297.00 paga envío, S/ 302.49 no), decimales sin errores de punto flotante, montos y totales manipulados ignorados, cupones con caracteres raros rechazados sin errores 500, y carrito conservado tras expirar la sesión.

**Distribución TBS estimada por sesión:** Testing 70 % · Bug investigation 20 % · Setup 10 %.
