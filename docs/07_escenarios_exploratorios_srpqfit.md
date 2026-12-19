# Fase 4: Escenarios Exploratorios (SBTM) — SRPQ Fit Store

**Skill aplicada:** `exploratory-testing-sbtm` (agente `qa-pipeline-agent`, Fase 4)
**Fecha:** 19 de diciembre de 2026
**Base:** áreas P1 y P2 de `06_estrategia_rbt_srpqfit.md` y edge cases de `03_auditoria_fase1_srpqfit.md`
**Presupuesto:** 1.5 h dentro de la ventana de 20 h: 2 sesiones de 45 min.

## 1. Test Charters

- **Charter 01 (45 min) — Checkout bajo presión:** Explorar el checkout y el pago **con** la persona *"Cliente impaciente con red inestable"* (doble clic, recargar, botón Atrás, dos pestañas) **para descubrir** pedidos duplicados, stock descontado sin pedido o pedidos sin stock descontado. Áreas A y D.
- **Charter 02 (45 min) — Cazador de ofertas:** Explorar el carrito, los cupones y el cálculo del total **con** las personas *"Cazador de ofertas"* (combina cupones, ajusta cantidades para rozar los mínimos) y *"Usuario malicioso"* (edita peticiones en las DevTools) **para descubrir** descuentos o envíos gratis indebidos y totales manipulables. Áreas B, C, E y F.

## 2. Hipótesis de prueba (matriz SFDPOT)

| ID | Dimensión | Hipótesis | Experimento concreto | Señal de fallo (oráculo) | Charter |
|---|---|---|---|---|---|
| HYP-01 | T - Tiempo | Si doy doble clic en "Pagar" antes de que se deshabilite el botón, se podrían crear dos pedidos. | Doble clic muy rápido con red lenta simulada (DevTools → Slow 3G) | Dos pedidos en "Mis pedidos" o stock descontado dos veces | 01 |
| HYP-02 | O - Operación | Si recargo la página (F5) justo después de pagar, el navegador podría reenviar el pago con una clave nueva. | Pagar y presionar F5 al instante; aceptar el reenvío | Segundo pedido con otro número | 01 |
| HYP-03 | O - Operación | Si pago en una pestaña y luego pago en otra con el mismo carrito, el carrito ya vacío podría generar un pedido en cero. | Abrir el carrito en 2 pestañas, pagar en la primera y luego en la segunda | Pedido de S/ 0.00 o pedido duplicado en vez de ERR-CARRITO-VACIO | 01 |
| HYP-04 | S - Estructura | Si el pago falla a mitad (servidor detenido), el stock podría quedar descontado sin pedido. | Detener el servidor justo tras clic en "Pagar" y volver a iniciarlo | Stock menor al inicial sin pedido asociado | 01 |
| HYP-05 | O - Operación | Si vuelvo con el botón Atrás a la pantalla de pago, podría pagar un pedido ya pagado. | Pagar, presionar Atrás y volver a pagar | Segundo pedido o cobro | 01 |
| HYP-06 | F - Función | Si aplico SRPQ10 y luego subo las cantidades, el descuento podría quedarse con el monto antiguo. | Subtotal S/ 150 con cupón y luego subir a S/ 300 | Descuento S/ 15.00 en vez de S/ 30.00 | 02 |
| HYP-07 | F - Función | Si el cupón deja el subtotal neto cerca de S/ 300.00, el envío gratis podría evaluarse antes del descuento. | Con SRPQ10: P03 + P01 (S/ 330.00 → neto S/ 297.00) y P09 × 2 + P07 (S/ 336.10 → neto S/ 302.49) | Envío distinto de S/ 15.00 en el primero o de S/ 0.00 en el segundo | 02 |
| HYP-08 | D - Datos | Los decimales podrían sumarse con error de punto flotante (0.1 + 0.2). | Combinar P04 (49.90), P08 (45.50) y P10 (99.99) en varias cantidades | Totales con más de 2 decimales o céntimos de diferencia | 02 |
| HYP-09 | S - Estructura | Si edito la petición en las DevTools, podría cambiar el precio, el descuento o el ID de otro cliente. | Reenviar `POST /api/cart/items` con `price`, `POST /api/orders` con `total` y `GET /api/orders/{id ajeno}` | El servidor acepta el valor manipulado o devuelve datos ajenos | 02 |
| HYP-10 | D - Datos | Cupones con caracteres raros podrían romper la validación. | `SRPQ10%`, `SRPQ10'--`, 500 caracteres, emoji 💪 | Error 500, traza técnica o cupón aplicado | 02 |
| HYP-11 | P - Plataforma | Con zoom al 200 % el botón "Pagar" o el resumen del total podrían quedar ocultos. | Zoom 200 % en Chromium, ancho 375 px | Botón o total no visibles | 02 |
| HYP-12 | T - Tiempo | Si la sesión expira con el carrito armado, el carrito podría perderse. | Armar carrito, adelantar reloj 30 min, volver a iniciar sesión | Carrito vacío tras el login | 01 |

## 3. Hoja de sesión SBTM (plantilla)

Se completa al ejecutar cada charter en la Fase 5.

- **ID sesión:** `SBTM-00X` | **Tester:** `[Nombre]` | **Fecha:** `[AAAA-MM-DD]` | **Entorno:** `http://localhost:3000`
- **Charter ejecutado:** `[Charter 01 / 02]`
- **Distribución TBS:** Testing `__ %` | Bug investigation `__ %` | Setup `__ %`

### Notas cronológicas
| Minuto | Acción | Observación |
|---|---|---|
| | | |

### Hallazgos
| ID | Tipo (Bug / Duda / UX) | Severidad | Descripción | Pasos de reproducción | Evidencia |
|---|---|---|---|---|---|
| FIND-01 | | | | | `evidencias/exploratoria/SBTM-00X/...` |

### Preguntas y riesgos abiertos
- 

### Próximos charters sugeridos
- **Reserva 03:** Administración concurrente (dos admins cambiando el mismo pedido).
- **Reserva 04:** Accesibilidad con solo teclado en el flujo de compra.
