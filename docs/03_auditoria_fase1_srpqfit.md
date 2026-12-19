# Fase 1: Auditoría de Historias de Usuario y Edge Cases — SRPQ Fit Store

**Skill aplicada:** `auditar-requisitos-edge-cases` (agente `qa-pipeline-agent`, Fase 1)
**Fecha:** 19 de diciembre de 2026
**Entrada:** `02_hu_base_srpqfit.md` (HU-01 a HU-06) contrastada con `01_requerimientos_srpqfit.md` (RF-01 a RF-10, RN-01 a RN-06)

---

## 0. Inventario y diagnóstico global

| HU | Título | RF / RN relacionados | Madurez para QA | INVEST que falla | Hallazgos |
|---|---|---|---|---|---|
| HU-01 | Registro e inicio de sesión | RF-01, RF-02, RNF-02 | Requiere aclaraciones | T, S | 7 |
| HU-02 | Búsqueda y filtrado del catálogo | RF-03 | Requiere aclaraciones | T | 6 |
| HU-03 | Agregar productos al carrito | RF-04, RN-04 | Requiere aclaraciones | T, E | 8 |
| HU-04 | Aplicar cupón de descuento | RF-05, RN-02, RN-03 | Bloqueado | T, E | 8 |
| HU-05 | Checkout y pago | RF-06, RF-07, RN-01 a RN-04 | Bloqueado | T, E, S | 11 |
| HU-06 | Gestión de productos y pedidos | RF-08, RF-09, RF-10, RN-05 | Requiere aclaraciones | S, T, I | 8 |

**Conclusión:** ninguna HU está lista para desarrollo. Las de mayor riesgo son **HU-05** (dinero, stock y duplicidad) y **HU-04** (cálculo del descuento). HU-01 y HU-06 deberían dividirse porque mezclan dos funcionalidades cada una.

### Hallazgos transversales (entre historias)

| ID | Hallazgo | HU afectadas | Severidad |
|---|---|---|---|
| X-01 | El orden de cálculo (RN-03) no aparece en ninguna HU: ¿el envío gratis se evalúa antes o después del cupón? RF-06 dice "subtotal con descuento", pero HU-05 dice "según el monto de la compra". | HU-04, HU-05 | Alta |
| X-02 | El stock se valida al agregar al carrito (HU-03) pero no se reserva. Entre agregar y pagar otro cliente puede comprar la última unidad. No se define qué ve el cliente. | HU-03, HU-05 | Alta |
| X-03 | Si el admin desactiva un producto o baja su precio o stock mientras está en carritos ajenos, no se define qué pasa con esos carritos. | HU-03, HU-06 | Media |
| X-04 | HU-06 CA4 ("los clientes pueden ver el estado") es una funcionalidad del cliente (RF-08) metida en una HU de administrador: rompe la "I" de INVEST. | HU-06 | Media |
| X-05 | La sesión expira a los 30 min (RF-02), pero no se dice qué pasa con el carrito ni con un pago en curso al expirar. | HU-01, HU-03, HU-05 | Media |

---

## HU-01: Registro e inicio de sesión

### 1. Diagnóstico
- **Madurez:** Requiere aclaraciones. **INVEST:** falla **T** (criterios no medibles) y **S** (registro y login son dos funcionalidades).
- **Ambigüedades:**
  - *"una contraseña segura"* → RF-01 exige 8 a 20 caracteres con letra y número; la HU no lo dice.
  - *"se equivoca muchas veces"* → RF-02 define 3 intentos consecutivos.
  - *"se bloquea un tiempo"* → RF-02 define 15 minutos.
  - *"sale un mensaje de error"* → no hay texto ni comportamiento exacto.
- **Omisiones:**
  - **[Alta]** No se dice si el correo es único sin importar mayúsculas (`Ana@x.com` vs `ana@x.com`).
  - **[Media]** No se define si un login exitoso reinicia el contador de intentos fallidos.
  - **[Media]** No hay cierre de sesión ni expiración por inactividad (RF-02).

### 2. Escenarios alternativos
| ID | Escenario | Disparador | Comportamiento esperado / por definir |
|---|---|---|---|
| ALT-01 | Login durante el bloqueo | Contraseña correcta en el minuto 10 del bloqueo | Debe seguir bloqueado (por confirmar) |
| ALT-02 | Correo inexistente | Login con correo no registrado | ¿Cuenta como intento fallido? ¿Mensaje genérico para no revelar si existe? |

### 3. Edge cases
| ID | Categoría | Caso límite | Datos | Riesgo |
|---|---|---|---|---|
| EC-01 | BVA | Longitud de contraseña | 7, 8, 20 y 21 caracteres | Contraseñas débiles aceptadas |
| EC-02 | Datos | Contraseña sin número / sin letra | `abcdefgh`, `12345678` | Incumple RF-01 |
| EC-03 | Datos | Correo con mayúsculas y espacios | `" Ana@Correo.com "` | Cuentas duplicadas |
| EC-04 | BVA | Intentos fallidos | 2, 3 y 4 intentos | Fuerza bruta |
| EC-05 | Tiempo | Fin del bloqueo | Login a los 14:59 y a los 15:00 min | Bloqueo eterno o corto |
| EC-06 | Seguridad | Inyección SQL en login | `' OR 1=1 --` | Acceso no autorizado |
| EC-07 | Seguridad | XSS en el nombre | `<script>alert(1)</script>` | Script ejecutado en la página |

### 4. Preguntas para el PO
1. ¿El correo se compara sin distinguir mayúsculas y quitando espacios?
2. ¿El intento con un correo inexistente cuenta para el bloqueo? ¿El mensaje de error es igual para correo o contraseña incorrectos?
3. ¿Un login correcto reinicia el contador de intentos fallidos?

---

## HU-02: Búsqueda y filtrado del catálogo

### 1. Diagnóstico
- **Madurez:** Requiere aclaraciones. **INVEST:** falla **T**.
- **Ambigüedades:**
  - *"encontrar rápido"* → el KPI dice ≤ 2 s de carga; la HU no lo cita.
  - *"se muestran de forma diferente"* → RF-03 dice "Agotado" y botón deshabilitado.
  - *"filtrar por precio"* → no dice si el rango es inclusivo.
- **Omisiones:**
  - **[Media]** Búsqueda: ¿distingue mayúsculas y tildes? ¿Busca coincidencia parcial?
  - **[Media]** Mensaje cuando no hay resultados.
  - **[Baja]** La HU menciona "foto", pero RF-03 no; sí pide peso y stock, que la HU omite.

### 2. Escenarios alternativos
| ID | Escenario | Disparador | Comportamiento |
|---|---|---|---|
| ALT-03 | Búsqueda sin resultados | Buscar `"caminadora"` | Mensaje de estado vacío (texto por definir) |
| ALT-04 | Filtros combinados | Categoría + rango de precio + texto | Deben aplicarse todos a la vez |

### 3. Edge cases
| ID | Categoría | Caso límite | Datos | Riesgo |
|---|---|---|---|---|
| EC-08 | BVA | Precio igual al borde del rango | Rango S/ 50–100 con producto de S/ 100.00 | Producto excluido por error |
| EC-09 | Datos | Rango invertido o negativo | Mín S/ 200, máx S/ 100; mín -10 | Error o lista vacía sin aviso |
| EC-10 | Datos | Tildes y mayúsculas | `"BANCA"`, `"banca plegable"`, `"proteína"` vs `"proteina"` | Producto no encontrado |
| EC-11 | Datos | Producto con stock 0 | Disco 20 kg con stock 0 | Se puede agregar un producto agotado |
| EC-12 | Seguridad | Inyección en el buscador | `'; DROP TABLE productos; --`, `<img src=x onerror=alert(1)>` | Daño en datos o XSS |
| EC-13 | Datos | Producto desactivado | Producto con `activo=false` | Aparece en el catálogo |

### 4. Preguntas para el PO
1. ¿La búsqueda ignora mayúsculas y tildes, y busca coincidencias parciales?
2. ¿El rango de precio incluye los bordes (≥ mín y ≤ máx)?

---

## HU-03: Agregar productos al carrito

### 1. Diagnóstico
- **Madurez:** Requiere aclaraciones. **INVEST:** falla **T** y **E**.
- **Ambigüedades:**
  - *"aumentar o disminuir la cantidad"* → no dice los límites (RF-04: 1 a 10 por producto, 20 en total).
  - *"más de lo que hay en stock"* → no dice qué pasa al intentarlo.
- **Omisiones:**
  - **[Alta]** La HU no dice que se necesita sesión iniciada (RF-04).
  - **[Alta]** No define qué pasa al bajar la cantidad a 0: ¿se elimina el producto?
  - **[Media]** Agregar dos veces el mismo producto: ¿suma cantidades o crea otra línea?
  - **[Media]** ¿El carrito se conserva al cerrar sesión?

### 2. Escenarios alternativos
| ID | Escenario | Disparador | Comportamiento |
|---|---|---|---|
| ALT-05 | Visitante sin sesión | Clic en "Agregar" | Redirigir al login (por confirmar) |
| ALT-06 | Stock cambia con el producto en el carrito | El admin baja el stock de 8 a 2 | Por definir (X-02, X-03) |

### 3. Edge cases
| ID | Categoría | Caso límite | Datos | Riesgo |
|---|---|---|---|---|
| EC-14 | BVA | Cantidad por producto | 0, 1, 10 y 11 | Límite no aplicado |
| EC-15 | BVA | Total del carrito | 19, 20 y 21 unidades | Límite de 20 no aplicado |
| EC-16 | BVA | Stock | Stock 3: cantidad 2, 3 y 4 | Sobreventa |
| EC-17 | Datos | Cantidad no válida en la API | -1, 2.5, `"abc"`, vacío | Error 500 o carrito corrupto |
| EC-18 | Concurrencia | Mismo producto en dos pestañas | 2 pestañas suman 6 + 6 con stock 10 | Carrito sobre el stock |
| EC-19 | Seguridad | Manipular el precio en la petición | `price: 0.01` en el POST | Compra a precio falso |

### 4. Preguntas para el PO
1. ¿Bajar la cantidad a 0 elimina el producto del carrito?
2. ¿El carrito se guarda por cliente y se conserva al cerrar sesión?
3. ¿Qué mensaje ve el cliente al superar el stock o los límites de 10 y 20?

---

## HU-04: Aplicar cupón de descuento

### 1. Diagnóstico
- **Madurez:** **Bloqueado**. **INVEST:** falla **T** y **E**; no se puede estimar sin las reglas exactas.
- **Ambigüedades:**
  - *"se aplica el descuento"* → no dice qué cupones existen ni sus valores (RF-05: `SRPQ10` 10 % desde S/ 150; `VERANO50` S/ 50 desde S/ 400).
  - *"un monto mínimo"* → no dice si el mínimo es inclusivo (RF-05 dice "igual o mayor").
  - *"sale un mensaje"* → sin texto ni distinción entre vencido, inexistente o monto insuficiente.
- **Omisiones:**
  - **[Alta]** No dice que solo se acepta un cupón por pedido.
  - **[Alta]** Qué pasa si, con el cupón aplicado, el cliente baja la cantidad y el subtotal queda bajo el mínimo.
  - **[Media]** Si el código distingue mayúsculas y espacios.
  - **[Media]** Fechas de vigencia de cada cupón y si tienen límite de usos.

### 2. Escenarios alternativos
| ID | Escenario | Disparador | Comportamiento |
|---|---|---|---|
| ALT-07 | Segundo cupón | Aplicar `VERANO50` con `SRPQ10` ya aplicado | ¿Rechaza o reemplaza? |
| ALT-08 | Subtotal baja del mínimo | Subtotal S/ 160 con `SRPQ10`, luego baja a S/ 140 | ¿Se quita el cupón automáticamente? |

### 3. Edge cases
| ID | Categoría | Caso límite | Datos | Riesgo |
|---|---|---|---|---|
| EC-20 | BVA | Mínimo de `SRPQ10` | Subtotal S/ 149.99, 150.00 y 150.01 | Descuento indebido |
| EC-21 | BVA | Mínimo de `VERANO50` | Subtotal S/ 399.99, 400.00 y 400.01 | Descuento indebido |
| EC-22 | Redondeo | 10 % con decimales | Subtotal S/ 155.55 → descuento S/ 15.56 (RN-02) | Céntimos mal calculados |
| EC-23 | Datos | Formato del código | `srpq10`, `" SRPQ10 "`, `FUERZA 10` | Cupón válido rechazado |
| EC-24 | Tiempo | Cupón vencido | Fecha fin ayer a las 23:59:59 | Descuento fuera de campaña |
| EC-25 | Seguridad | Fuerza bruta de códigos | 50 códigos aleatorios por minuto | Descubrir cupones internos |

### 4. Preguntas para el PO
1. ¿Un segundo cupón reemplaza al primero o se rechaza?
2. ¿Si el subtotal baja del mínimo, el cupón se quita solo y se avisa?
3. ¿El código ignora mayúsculas y espacios al inicio y al final?
4. ¿Cuáles son las fechas de vigencia de `SRPQ10` y `VERANO50`?

---

## HU-05: Checkout y pago

### 1. Diagnóstico
- **Madurez:** **Bloqueado**. **INVEST:** falla **T**, **E** y **S** (envío, pago, stock y confirmación en una sola HU).
- **Ambigüedades:**
  - *"según el monto de la compra"* → RF-06: gratis si el subtotal **con descuento** es ≥ S/ 300; si no, S/ 15.
  - *"los productos pesados pagan más"* → RF-06: recargo de S/ 20 si el **pedido** pesa más de 50 kg (no cada producto).
  - *"si hay un problema con el pago"* → no define qué problemas ni qué ve el cliente.
- **Omisiones:**
  - **[Alta]** Doble clic o reintento en "Pagar" (RF-07): no se menciona la idempotencia. Es el incidente de pedidos duplicados del caso de negocio.
  - **[Alta]** Última unidad comprada por otro cliente mientras este paga (RF-07).
  - **[Alta]** Atomicidad: si falla a mitad, ¿el stock queda descontado sin pedido?
  - **[Alta]** Validación de dirección: solo Lima Metropolitana, pero no se dice cómo se valida (¿distrito de una lista?).
  - **[Media]** Tarjetas de prueba: cuál aprueba y cuál rechaza.
  - **[Media]** Desglose del IGV en la confirmación (RN-01).

### 2. Escenarios alternativos
| ID | Escenario | Disparador | Comportamiento |
|---|---|---|---|
| ALT-09 | Pago rechazado | Tarjeta de prueba de rechazo | Sin pedido, sin descontar stock, mensaje claro |
| ALT-10 | Stock agotado al pagar | Otro cliente compró la última unidad | Rechazo sin cobro, indicando el producto |
| ALT-11 | Sesión expirada al pagar | 31 min de inactividad y clic en "Pagar" | ¿Pide login y conserva el carrito? |
| ALT-12 | Distrito fuera de Lima | Dirección en Arequipa | Rechazo con mensaje |

### 3. Edge cases
| ID | Categoría | Caso límite | Datos | Riesgo |
|---|---|---|---|---|
| EC-26 | BVA | Envío gratis | Subtotal con descuento S/ 299.99, 300.00 y 300.01 | Envío mal cobrado |
| EC-27 | Decisión | Cupón que baja del umbral de envío | Subtotal S/ 320 con `SRPQ10` → S/ 288 → paga envío | Envío gratis indebido (X-01) |
| EC-28 | BVA | Peso del pedido | 49.9, 50.0 y 50.1 kg | Recargo mal aplicado |
| EC-29 | Decisión | Envío gratis + carga pesada | Subtotal S/ 500, 60 kg → envío S/ 0 + recargo S/ 20 | Recargo omitido |
| EC-30 | Concurrencia | Doble clic en "Pagar" | 2 POST con el mismo carrito en < 1 s | Pedido y stock duplicados |
| EC-31 | Concurrencia | Dos clientes, última unidad | Stock 1, dos pagos simultáneos | Stock negativo (RN-04) |
| EC-32 | Red | Respuesta perdida y reintento | Cortar la red tras enviar y reintentar | Pedido duplicado |
| EC-33 | Seguridad | Manipular el total en la petición | `total: 1.00` en el POST | Pago menor al real |
| EC-34 | Redondeo | IGV desglosado | Total S/ 118.00 → base S/ 100.00 + IGV S/ 18.00 | Comprobante incorrecto |

### 4. Preguntas para el PO
1. ¿Cómo se valida "Lima Metropolitana"? Propuesta: lista cerrada de distritos.
2. ¿Qué tarjetas de prueba aprueban y cuáles rechazan?
3. ¿Qué ve el cliente al dar doble clic en "Pagar"? Propuesta: botón deshabilitado y un solo pedido.
4. ¿El stock se reserva al agregar al carrito o solo se descuenta al pagar?

---

## HU-06: Gestión de productos y pedidos (administrador)

### 1. Diagnóstico
- **Madurez:** Requiere aclaraciones. **INVEST:** falla **S** (productos y pedidos son dos HU), **T** e **I** (CA4 pertenece al cliente, X-04).
- **Ambigüedades:**
  - *"hasta que se entregue"* → RF-10 define el flujo `PAGADO → PREPARANDO → ENVIADO → ENTREGADO`, sin saltos ni retrocesos.
  - *"el stock se arregla"* → RF-10: al cancelar se devuelve el stock.
- **Omisiones:**
  - **[Alta]** No dice que solo el admin accede (RN-05) ni qué pasa si un cliente entra a la URL de administración.
  - **[Media]** Validaciones de producto (RF-09): precio > 0, stock entero de 0 a 999.
  - **[Media]** Desactivar productos (RF-09) no aparece.
  - **[Media]** ¿Desde qué estados se puede cancelar? RF-10 dice solo desde `PAGADO`.

### 2. Escenarios alternativos
| ID | Escenario | Disparador | Comportamiento |
|---|---|---|---|
| ALT-13 | Cliente entra a la URL admin | `/admin` con sesión de cliente | Acceso denegado (HTTP 403) |
| ALT-14 | Cancelar pedido ya enviado | Cancelar un pedido `ENVIADO` | Rechazo |

### 3. Edge cases
| ID | Categoría | Caso límite | Datos | Riesgo |
|---|---|---|---|---|
| EC-35 | BVA | Precio | S/ 0.00, 0.01, -5.00 | Producto gratis |
| EC-36 | BVA | Stock | -1, 0, 999, 1000, 2.5 | Stock inválido |
| EC-37 | Estados | Saltos y retrocesos | `PAGADO → ENTREGADO`, `ENVIADO → PAGADO` | Flujo roto |
| EC-38 | Estados | Cancelar dos veces | Cancelar un pedido ya `CANCELADO` | Stock devuelto dos veces |
| EC-39 | Seguridad | IDOR en pedidos | Cliente A pide `/api/pedidos/{id de B}` | Fuga de datos (RF-08) |
| EC-40 | Seguridad | Endpoint admin sin rol | `PUT /api/admin/productos/1` con sesión de cliente | Cambio de precios por un cliente |

### 4. Preguntas para el PO
1. ¿Se divide en HU-06A (productos) y HU-06B (estados de pedido), y el CA4 pasa a una HU de historial del cliente?
2. ¿Solo se cancela desde `PAGADO`, como dice RF-10?

---

## 🛑 QUALITY GATE 1

He completado la **Fase 1**. Antes de pasar a las Fases 2, 3 y 4 hace falta que el Product Owner responda las preguntas o acepte los supuestos propuestos en la respuesta del chat.
