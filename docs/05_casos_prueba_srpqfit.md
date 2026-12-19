# Fase 2: Casos de Prueba Funcionales — SRPQ Fit Store

**Skill aplicada:** `hu-a-criterios-casos` (agente `qa-pipeline-agent`, Fase 2)  
**Fecha:** 19 de diciembre de 2026  
**Fuente:** `04_hu_refinadas_srpqfit.md` (v2, AC-01 a AC-48). Los criterios de aceptación en Gherkin están en ese documento.  
**Exportable:** `05_casos_prueba_srpqfit.csv` (importable en Jira Xray o TestRail).

Total: **74 casos**. Todos son automatizables con Playwright: la columna *Capa* indica si se prueban por la interfaz (UI) o directamente contra la API.

## 1. Resumen

| Por tipo | Casos |
|---|---|
| Límite | 28 |
| Negativo | 28 |
| Positivo | 18 |

| Por técnica | Casos |
|---|---|
| BVA | 29 |
| EP | 21 |
| Seguridad | 7 |
| Tabla de Decisión | 7 |
| Flujo E2E | 3 |
| Concurrencia | 3 |
| Transición de Estados | 3 |
| No funcional | 1 |

| Por capa | Casos |
|---|---|
| API | 49 |
| UI | 25 |

| HU | Casos |
|---|---|
| HU-01A Registro | 8 |
| HU-01B Inicio y cierre de sesión | 10 |
| HU-02 Catálogo | 7 |
| HU-03 Carrito | 12 |
| HU-04 Cupones | 10 |
| HU-05A Envío y total | 6 |
| HU-05B Checkout y pago | 10 |
| HU-06A Administración de productos | 5 |
| HU-06B Estados del pedido | 3 |
| HU-07 Historial del cliente | 2 |
| RNF No funcionales | 1 |

## 2. Supuestos

- Antes de cada caso se ejecuta `POST /api/test/reset` (datos semilla de la sección 3.2 de las HU refinadas), así cada caso es independiente.
- Los casos de tiempo usan `POST /api/test/clock` para adelantar el reloj del servidor.
- "Sesión de Ana" = `ana.torres@correo.com` / `Cliente123`; "sesión de admin" = `admin@srpqfit.pe` / `Admin12345`.

## 3. Matriz de casos de prueba

### HU-01A: Registro

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-001 | HU-01A / AC-01 | Verificar registro exitoso de cliente | Positivo | EP | UI | Datos semilla cargados (reset) | 1. Abrir /registro<br>2. Completar el formulario<br>3. Clic en Crear cuenta | Nombre: Carla Díaz; correo: carla.diaz@correo.com; contraseña: Srpq2026 | HTTP 201; mensaje de bienvenida; usuario con rol Cliente; la contraseña guardada no es Srpq2026 (hash) |
| TC-002 | HU-01A / AC-02 | Rechazar contraseña de 7 caracteres | Límite | BVA | API | Datos semilla cargados (reset) | 1. POST /api/auth/register | Contraseña: Abc1234 | HTTP 400 ERR-PASSWORD-INVALIDA |
| TC-003 | HU-01A / AC-02 | Aceptar contraseña de 8 caracteres | Límite | BVA | API | Datos semilla cargados (reset) | 1. POST /api/auth/register | Correo: pw8@correo.com; contraseña: Abc12345 | HTTP 201 |
| TC-004 | HU-01A / AC-02 | Aceptar contraseña de 20 caracteres | Límite | BVA | API | Datos semilla cargados (reset) | 1. POST /api/auth/register | Correo: pw20@correo.com; contraseña: Abcdefghij1234567890 | HTTP 201 |
| TC-005 | HU-01A / AC-02 | Rechazar contraseña de 21 caracteres | Límite | BVA | API | Datos semilla cargados (reset) | 1. POST /api/auth/register | Contraseña: Abcdefghij12345678901 | HTTP 400 ERR-PASSWORD-INVALIDA |
| TC-006 | HU-01A / AC-02 | Rechazar contraseña sin número o sin letra | Negativo | EP | API | Datos semilla cargados (reset) | 1. POST /api/auth/register con abcdefgh<br>2. Repetir con 12345678 | abcdefgh; 12345678 | HTTP 400 ERR-PASSWORD-INVALIDA en ambos |
| TC-007 | HU-01A / AC-03 | Rechazar correo duplicado con mayúsculas y espacios | Negativo | EP | API | Datos semilla cargados (reset) | 1. POST /api/auth/register | Correo: ' Ana.Torres@Correo.com ' | HTTP 409 ERR-EMAIL-DUPLICADO |
| TC-008 | HU-01A / AC-04 | Neutralizar script en el nombre | Negativo | Seguridad | UI | Datos semilla cargados (reset) | 1. Registrar el usuario<br>2. Iniciar sesión<br>3. Ver el saludo | Nombre: <script>alert(1)</script>; correo: xss@correo.com; contraseña: Srpq2026 | El nombre se muestra como texto literal; no aparece ningún diálogo |

### HU-01B: Inicio y cierre de sesión

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-009 | HU-01B / AC-05 | Verificar login exitoso | Positivo | EP | UI | Datos semilla cargados (reset) | 1. Abrir /login<br>2. Ingresar credenciales<br>3. Clic en Ingresar | ana.torres@correo.com / Cliente123 | HTTP 200; se muestra 'Hola, Ana' |
| TC-010 | HU-01B / AC-06 | Mostrar mensaje genérico con contraseña incorrecta y con correo inexistente | Negativo | EP | API | Datos semilla cargados (reset) | 1. POST /api/auth/login con contraseña errada<br>2. POST con correo inexistente | ana.torres@correo.com / Incorrecta1; noexiste@correo.com / Cliente123 | HTTP 401 ERR-CREDENCIALES con el mismo mensaje en ambos |
| TC-011 | HU-01B / AC-07 | Permitir login tras 2 fallos | Límite | BVA | API | Datos semilla cargados (reset) | 1. Fallar 2 veces<br>2. Login correcto | ana.torres@correo.com; Incorrecta1 ×2; Cliente123 | HTTP 200 |
| TC-012 | HU-01B / AC-07 | Bloquear la cuenta al tercer fallo | Límite | BVA | UI | Datos semilla cargados (reset) | 1. Fallar 3 veces en /login<br>2. Ingresar la contraseña correcta | Incorrecta1 ×3; Cliente123 | HTTP 423; mensaje 'Tu cuenta está bloqueada por 15 minutos por intentos fallidos' |
| TC-013 | HU-01B / AC-08 | Mantener el bloqueo a los 14 minutos | Límite | BVA | API | Cuenta de Ana bloqueada | 1. POST /api/test/clock offsetMinutes 14<br>2. Login correcto | offsetMinutes: 14; Cliente123 | HTTP 423 ERR-CUENTA-BLOQUEADA |
| TC-014 | HU-01B / AC-08 | Liberar el bloqueo a los 15 minutos | Límite | BVA | API | Cuenta de Ana bloqueada | 1. POST /api/test/clock offsetMinutes 15<br>2. Login correcto | offsetMinutes: 15; Cliente123 | HTTP 200 |
| TC-015 | HU-01B / AC-09 | Reiniciar el contador tras un login correcto | Positivo | Tabla de Decisión | API | Datos semilla cargados (reset) | 1. Fallar 2 veces<br>2. Login correcto<br>3. Fallar 2 veces<br>4. Login correcto | Incorrecta1; Cliente123 | Paso 4: HTTP 200 (no bloqueada) |
| TC-016 | HU-01B / AC-10 | Expirar la sesión tras 30 minutos de inactividad | Límite | BVA | API | Datos semilla; sesión de Ana | 1. GET /api/cart (200)<br>2. Adelantar reloj 30 min<br>3. GET /api/cart | offsetMinutes: 30 | Paso 3: HTTP 401 ERR-NO-AUTENTICADO |
| TC-017 | HU-01B / AC-10 | Cerrar sesión | Positivo | EP | UI | Datos semilla; sesión de Ana | 1. Clic en Cerrar sesión<br>2. Abrir /carrito | — | Redirige al login; GET /api/cart responde 401 |
| TC-018 | HU-01B / AC-11 | Bloquear inyección SQL en el login | Negativo | Seguridad | API | Datos semilla cargados (reset) | 1. POST /api/auth/login | Correo: ' OR 1=1 --; contraseña: x | HTTP 400 o 401; no se crea sesión; sin traza técnica en la respuesta |

### HU-02: Catálogo

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-019 | HU-02 / AC-12 | Listar solo productos activos | Positivo | EP | UI | Datos semilla cargados (reset) | 1. Abrir el catálogo | — | 11 tarjetas de producto; no aparece 'Banda elástica de resistencia' |
| TC-020 | HU-02 / AC-13 | Buscar sin distinguir mayúsculas ni tildes | Positivo | EP | UI | Datos semilla cargados (reset) | 1. Buscar MANCUERNA<br>2. Buscar proteina | MANCUERNA; proteina | Paso 1: P01 y P02; paso 2: 'Proteína whey 2 kg' |
| TC-021 | HU-02 / AC-14 | Incluir los bordes del rango de precio | Límite | BVA | API | Datos semilla cargados (reset) | 1. GET /api/products?min=150&max=180 | min 150.00; max 180.00 | Incluye P01 (150.00), P09 (155.55) y P03 (180.00) |
| TC-022 | HU-02 / AC-15 | Combinar categoría y rango de precio | Positivo | Tabla de Decisión | UI | Datos semilla cargados (reset) | 1. Elegir categoría Discos<br>2. Rango 0 a 100 | Discos; 0.00–100.00 | Solo 'Disco olímpico 5 kg' |
| TC-023 | HU-02 / AC-16 | Mostrar producto agotado sin opción de agregar | Negativo | EP | UI | Datos semilla cargados (reset) | 1. Buscar Kettlebell | Kettlebell 16 kg (stock 0) | Etiqueta 'Agotado'; botón Agregar deshabilitado |
| TC-024 | HU-02 / AC-17 | Mostrar estado vacío sin resultados | Negativo | EP | UI | Datos semilla cargados (reset) | 1. Buscar caminadora | caminadora | Mensaje 'No encontramos productos para tu búsqueda' |
| TC-025 | HU-02 / RF-03 | Neutralizar inyección en el buscador | Negativo | Seguridad | API | Datos semilla cargados (reset) | 1. GET /api/products?q=<payload> | q: '; DROP TABLE productos; -- | HTTP 200 con lista vacía; el catálogo sigue con 11 productos |

### HU-03: Carrito

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-026 | HU-03 / AC-18 | Pedir login al agregar sin sesión | Negativo | EP | UI | Datos semilla cargados (reset) | 1. Sin sesión, clic en Agregar de 'Cuerda para saltar' | — | Redirige a /login; la API responde 401 ERR-NO-AUTENTICADO |
| TC-027 | HU-03 / AC-19 | Agregar al carrito y recalcular subtotal | Positivo | EP | UI | Datos semilla; sesión de Ana | 1. Agregar P01<br>2. Fijar cantidad 2<br>3. Abrir el carrito | P01 × 2 | Subtotal S/ 300.00 |
| TC-028 | HU-03 / AC-20 | Eliminar la línea al fijar cantidad 0 | Límite | BVA | API | Datos semilla; sesión de Ana; 3 P07 en el carrito | 1. PATCH /api/cart/items/P07 cantidad 0 | cantidad: 0 | HTTP 200; el carrito ya no tiene P07 |
| TC-029 | HU-03 / AC-20 | Aceptar cantidad 10 por producto | Límite | BVA | API | Datos semilla; sesión de Ana | 1. POST /api/cart/items P07 cantidad 10 | cantidad: 10 | HTTP 200; línea P07 × 10 |
| TC-030 | HU-03 / AC-20 | Rechazar cantidad 11 por producto | Límite | BVA | API | Datos semilla; sesión de Ana | 1. POST /api/cart/items P07 cantidad 11 | cantidad: 11 | HTTP 400 ERR-CANTIDAD-INVALIDA |
| TC-031 | HU-03 / AC-20 | Rechazar cantidades no válidas | Negativo | EP | API | Datos semilla; sesión de Ana | 1. Enviar cada valor a POST /api/cart/items P07 | -1; 2.5; 'abc' | HTTP 400 ERR-CANTIDAD-INVALIDA en los tres |
| TC-032 | HU-03 / AC-21 | Aceptar cantidad igual al stock | Límite | BVA | API | Datos semilla; sesión de Ana | 1. POST /api/cart/items P06 cantidad 3 | P06 stock 3; cantidad 3 | HTTP 200 |
| TC-033 | HU-03 / AC-21 | Rechazar cantidad mayor al stock | Límite | BVA | UI | Datos semilla; sesión de Ana | 1. Agregar P06<br>2. Fijar cantidad 4 | P06 stock 3; cantidad 4 | HTTP 409; mensaje 'Solo quedan 3 unidades de Banca plegable ajustable' |
| TC-034 | HU-03 / AC-22 | Rechazar la unidad 21 del carrito | Límite | BVA | API | Datos semilla; sesión de Ana; P07 × 10 y P08 × 10 | 1. POST /api/cart/items P04 cantidad 1 | Total previo: 20 unidades | HTTP 422 ERR-LIMITE-CARRITO |
| TC-035 | HU-03 / AC-23 | Rechazar producto agotado por API | Negativo | EP | API | Datos semilla; sesión de Ana | 1. POST /api/cart/items P11 cantidad 1 | P11 stock 0 | HTTP 409 ERR-PRODUCTO-AGOTADO |
| TC-036 | HU-03 / AC-24 | Ignorar precio manipulado | Negativo | Seguridad | API | Datos semilla; sesión de Ana | 1. POST /api/cart/items P05 con price 0.01<br>2. GET /api/cart | price: 0.01 | Subtotal S/ 420.00 |
| TC-037 | HU-03 / AC-25 | Conservar el carrito al cerrar y abrir sesión | Positivo | Flujo E2E | UI | Datos semilla; sesión de Ana; P07 × 2 en el carrito | 1. Cerrar sesión<br>2. Iniciar sesión<br>3. Abrir el carrito | — | P07 × 2 sigue en el carrito |

### HU-04: Cupones

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-038 | HU-04 / AC-26 | Rechazar SRPQ10 con subtotal S/ 149.99 | Límite | BVA | API | Datos semilla; sesión de Ana; P10 × 1 y P07 × 2 | 1. POST /api/cart/coupon | SRPQ10; subtotal 149.99 | HTTP 422 ERR-CUPON-MINIMO 'Este cupón requiere una compra mínima de S/ 150.00' |
| TC-039 | HU-04 / AC-26 | Aplicar SRPQ10 con subtotal S/ 150.00 | Límite | BVA | UI | Datos semilla; sesión de Ana; P01 × 1 | 1. Ingresar el cupón<br>2. Clic en Aplicar | SRPQ10 | Descuento S/ 15.00; subtotal neto S/ 135.00 |
| TC-040 | HU-04 / AC-26 | Redondear el 10 % hacia arriba | Límite | BVA | API | Datos semilla; sesión de Ana; P09 × 1 | 1. POST /api/cart/coupon | SRPQ10; subtotal 155.55 | Descuento S/ 15.56; neto S/ 139.99 |
| TC-041 | HU-04 / AC-27 | Rechazar VERANO50 con subtotal S/ 399.99 | Límite | BVA | API | Datos semilla; sesión de Ana; P06 × 1 | 1. POST /api/cart/coupon | VERANO50; subtotal 399.99 | HTTP 422 ERR-CUPON-MINIMO 'Este cupón requiere una compra mínima de S/ 400.00' |
| TC-042 | HU-04 / AC-27 | Aplicar VERANO50 con subtotal S/ 400.00 | Límite | BVA | API | Datos semilla; sesión de Ana; P01 × 2 y P07 × 4 | 1. POST /api/cart/coupon | VERANO50; subtotal 400.00 | Descuento S/ 50.00; neto S/ 350.00; envío S/ 0.00 |
| TC-043 | HU-04 / AC-28 | Aceptar código en minúsculas y con espacios | Positivo | EP | API | Datos semilla; sesión de Ana; P01 × 2 | 1. POST /api/cart/coupon | ' srpq10 ' | Cupón SRPQ10 aplicado; descuento S/ 30.00 |
| TC-044 | HU-04 / AC-29 | Rechazar cupón inexistente | Negativo | EP | UI | Datos semilla; sesión de Ana; P01 × 1 | 1. Ingresar el cupón<br>2. Aplicar | GRATIS100 | Mensaje 'El cupón no existe' (HTTP 404) |
| TC-045 | HU-04 / AC-30 | Rechazar cupón vencido | Negativo | BVA | API | Datos semilla; sesión de Ana; P01 × 2; reloj en 01/04/2027 00:00:00 | 1. POST /api/test/clock hasta la fecha<br>2. POST /api/cart/coupon | SRPQ10 | HTTP 422 ERR-CUPON-VENCIDO |
| TC-046 | HU-04 / AC-31 | Reemplazar el primer cupón por el segundo | Positivo | Tabla de Decisión | API | Datos semilla; sesión de Ana; carrito S/ 400.00 con SRPQ10 | 1. POST /api/cart/coupon VERANO50<br>2. GET /api/cart | VERANO50 | Un solo cupón: VERANO50; descuento S/ 50.00 |
| TC-047 | HU-04 / AC-32 | Quitar el cupón al bajar del mínimo | Negativo | Tabla de Decisión | UI | Datos semilla; sesión de Ana; P07 × 6 (S/ 150.00) con SRPQ10 | 1. Bajar P07 a 5 unidades | Subtotal nuevo S/ 125.00 | Sin cupón; aviso 'Se quitó el cupón SRPQ10 porque tu compra ya no alcanza el mínimo' |

### HU-05A: Envío y total

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-048 | HU-05A / AC-33 | Cobrar envío con subtotal neto S/ 299.99 | Límite | BVA | API | Datos semilla; sesión de Ana; P10 × 1, P01 × 1, P07 × 2 | 1. GET /api/cart | Neto 299.99 | Envío S/ 15.00; total S/ 314.99 |
| TC-049 | HU-05A / AC-33 | Envío gratis con subtotal neto S/ 300.00 | Límite | BVA | API | Datos semilla; sesión de Ana; P01 × 2 | 1. GET /api/cart | Neto 300.00 | Envío S/ 0.00; total S/ 300.00 |
| TC-050 | HU-05A / AC-34 | Perder envío gratis al aplicar cupón | Positivo | Tabla de Decisión | UI | Datos semilla; sesión de Ana; P01 × 2 | 1. Aplicar SRPQ10<br>2. Ver el resumen | SRPQ10 | Neto S/ 270.00; envío S/ 15.00; total S/ 285.00; IGV incluido S/ 43.47 |
| TC-051 | HU-05A / AC-35 | Sin recargo con peso exacto de 50.0 kg | Límite | BVA | API | Datos semilla; sesión de Ana; P03 × 2 y P04 × 2 | 1. GET /api/cart | Peso 50.0 kg; subtotal 459.80 | Recargo S/ 0.00; total S/ 459.80 |
| TC-052 | HU-05A / AC-35 | Recargo con peso de 50.3 kg | Límite | BVA | API | Datos semilla; sesión de Ana; P03 × 2, P04 × 2 y P07 × 1 | 1. GET /api/cart | Peso 50.3 kg; subtotal 484.80 | Recargo S/ 20.00; total S/ 504.80 |
| TC-053 | HU-05A / AC-36 | Combinar envío gratis y recargo por peso | Positivo | Tabla de Decisión | API | Datos semilla; sesión de Ana; P03 × 2 y P01 × 2 | 1. GET /api/cart | Subtotal 660.00; 80 kg | Envío S/ 0.00; recargo S/ 20.00; total S/ 680.00 |

### HU-05B: Checkout y pago

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-054 | HU-05B / AC-38 | Completar una compra de punta a punta | Positivo | Flujo E2E | UI | Datos semilla; sesión de Ana | 1. Agregar P09<br>2. Ir a pagar<br>3. Distrito Miraflores, dirección Av. Larco 123<br>4. Tarjeta 4111 1111 1111 1111<br>5. Pagar | P09 × 1 | Pedido SRPQ-###### en PAGADO; total S/ 170.55; stock P09 de 25 a 24; carrito vacío |
| TC-055 | HU-05B / AC-39 | Rechazar distrito fuera de Lima | Negativo | EP | API | Datos semilla; sesión de Ana; P09 × 1 | 1. POST /api/orders | Distrito: Arequipa; tarjeta 4111 1111 1111 1111 | HTTP 422 ERR-DISTRITO-NO-CUBIERTO; sin pedido; stock P09 sigue en 25 |
| TC-056 | HU-05B / AC-39 | Rechazar pago con tarjeta de rechazo | Negativo | EP | UI | Datos semilla; sesión de Ana; P09 × 1 | 1. Pagar con la tarjeta de rechazo | 4000 0000 0000 0002; Miraflores | Mensaje 'El pago fue rechazado. Prueba con otra tarjeta'; sin pedido; stock P09 en 25; el carrito se conserva |
| TC-057 | HU-05B / AC-39 | Rechazar tarjeta no válida | Negativo | EP | API | Datos semilla; sesión de Ana; P09 × 1 | 1. POST /api/orders | 1234 5678 9012 3456 | HTTP 400 ERR-TARJETA-INVALIDA; sin pedido |
| TC-058 | HU-05B / AC-40 | Rechazar pago con carrito vacío | Negativo | EP | API | Datos semilla; sesión de Ana | 1. POST /api/orders | Carrito vacío | HTTP 422 ERR-CARRITO-VACIO |
| TC-059 | HU-05B / AC-41 | Crear un solo pedido con la misma Idempotency-Key | Negativo | Concurrencia | API | Datos semilla; sesión de Ana; P09 × 1 | 1. Enviar 2 POST /api/orders en paralelo con la misma clave<br>2. GET /api/orders | Idempotency-Key: UUID fijo | Mismo número de pedido en ambas respuestas; 1 pedido; stock P09 en 24 |
| TC-060 | HU-05B / AC-41 | Deshabilitar el botón Pagar tras el primer clic | Negativo | Concurrencia | UI | Datos semilla; sesión de Ana; P09 × 1 | 1. Doble clic rápido en Pagar | — | El botón queda deshabilitado; 1 solo pedido en Mis pedidos |
| TC-061 | HU-05B / AC-42 | Vender la última unidad a un solo cliente | Negativo | Concurrencia | API | Ana y Luis con sesión; P10 × 1 en ambos carritos | 1. Ambos POST /api/orders al mismo tiempo<br>2. Consultar stock P10 | P10 stock 1 | Un HTTP 201 y un HTTP 409 ERR-STOCK-INSUFICIENTE; stock final 0 |
| TC-062 | HU-05B / RF-07 | Rechazar el pago si el stock bajó después de agregar | Negativo | Tabla de Decisión | API | Datos semilla; sesión de Ana; P06 × 3 en el carrito | 1. Admin cambia stock P06 a 2<br>2. Ana paga | Stock nuevo 2 | HTTP 409 'Solo quedan 2 unidades de Banca plegable ajustable'; sin pedido |
| TC-063 | HU-05B / RN-04 | Ignorar total manipulado en el pago | Negativo | Seguridad | API | Datos semilla; sesión de Ana; P05 × 1 | 1. POST /api/orders con total 1.00 | total: 1.00 | Pedido con total S/ 420.00 calculado por el servidor (envío gratis, sin recargo) |

### HU-06A: Administración de productos

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-064 | HU-06A / AC-43 | Rechazar precio S/ 0.00 | Límite | BVA | API | Sesión de admin | 1. POST /api/admin/products | Precio 0.00; stock 10 | HTTP 400 ERR-PRECIO-INVALIDO |
| TC-065 | HU-06A / AC-43 | Aceptar precio S/ 0.01 y stock 999 | Límite | BVA | API | Sesión de admin | 1. POST /api/admin/products | Precio 0.01; stock 999 | HTTP 201 |
| TC-066 | HU-06A / AC-43 | Rechazar stock -1 y 1000 | Límite | BVA | API | Sesión de admin | 1. POST con stock -1<br>2. POST con stock 1000 | -1; 1000 | HTTP 400 ERR-STOCK-INVALIDO en ambos |
| TC-067 | HU-06A / RF-09 | Desactivar un producto y ocultarlo del catálogo | Positivo | Flujo E2E | UI | Sesión de admin | 1. En /admin desactivar P07<br>2. Abrir el catálogo como visitante | P07 | P07 ya no aparece; el catálogo muestra 10 productos |
| TC-068 | HU-06A / AC-44 | Bloquear la administración a un cliente | Negativo | Seguridad | API | Datos semilla; sesión de Ana | 1. PUT /api/admin/products/P01<br>2. GET /admin | Precio 1.00 | HTTP 403 ERR-SIN-PERMISO; el precio de P01 sigue en 150.00 |

### HU-06B: Estados del pedido

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-069 | HU-06B / AC-45 | Recorrer el flujo completo de estados | Positivo | Transición de Estados | UI | Sesión de admin; pedido PAGADO | 1. Cambiar a PREPARANDO<br>2. A ENVIADO<br>3. A ENTREGADO | — | Cada cambio responde 200; estado final ENTREGADO |
| TC-070 | HU-06B / AC-45 | Rechazar saltos y retrocesos de estado | Negativo | Transición de Estados | API | Sesión de admin; pedidos en PAGADO y en ENVIADO | 1. PAGADO → ENTREGADO<br>2. ENVIADO → PAGADO<br>3. ENVIADO → CANCELADO | — | HTTP 422 ERR-TRANSICION-INVALIDA en los tres |
| TC-071 | HU-06B / AC-46 | Devolver el stock al cancelar una sola vez | Negativo | Transición de Estados | API | Pedido PAGADO con P03 × 2; stock P03 en 8 | 1. Cancelar<br>2. Cancelar otra vez<br>3. Consultar stock | — | Paso 1: 200 y stock 10; paso 2: 422; stock sigue en 10 |

### HU-07: Historial del cliente

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-072 | HU-07 / AC-47 | Ver mis pedidos con su estado | Positivo | EP | UI | Datos semilla; sesión de Ana; 1 pedido pagado | 1. Abrir Mis pedidos | — | Número SRPQ-######, fecha en hora de Lima, total y estado PAGADO |
| TC-073 | HU-07 / AC-48 | Impedir ver el pedido de otro cliente | Negativo | Seguridad | API | Luis con un pedido; sesión de Ana | 1. GET /api/orders/{pedido de Luis} | Número del pedido de Luis | HTTP 404 ERR-NO-ENCONTRADO |

### RNF: No funcionales

| ID | Trazabilidad | Título | Tipo | Técnica | Capa | Precondiciones | Pasos | Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|---|---|---|---|---|
| TC-074 | RNF / KPI | Cargar el catálogo en 2 s o menos | Positivo | No funcional | UI | Datos semilla cargados (reset) | 1. Medir la carga del catálogo 5 veces | — | Las 5 mediciones ≤ 2.0 s |
