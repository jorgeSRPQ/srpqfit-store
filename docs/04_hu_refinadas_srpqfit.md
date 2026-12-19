# Historias de Usuario Refinadas: SRPQ Fit Store

**Versión:** 2.0 (refinada tras la auditoría de la Fase 1)
**Fecha:** 19 de diciembre de 2026
**Documentos base:** `01_requerimientos_srpqfit.md`, `02_hu_base_srpqfit.md` (v1, se conserva sin cambios) y `03_auditoria_fase1_srpqfit.md`
**Objetivo:** servir como especificación de construcción del sistema y como base de los casos de prueba.

---

## 1. Resumen de cambios respecto a la v1

| Aspecto | v1 | v2 |
|---|---|---|
| Historias | 6 HU, dos de ellas mezclaban funcionalidades | 10 HU: HU-01 se divide en 01A y 01B, HU-05 en 05A y 05B, HU-06 en 06A y 06B, y se agrega HU-07 (historial del cliente) |
| Reglas | "Contraseña segura", "muchas veces", "productos pesados", "monto mínimo" | Valores exactos con operadores (≥, >, ≤) y orden de cálculo |
| Errores | "Sale un mensaje" | Catálogo de errores con código, HTTP y texto exacto (sección 4) |
| Concurrencia | No existía | Doble clic, reintento y última unidad con resultado determinista |
| Criterios | Frases ambiguas | Escenarios Gherkin con oráculos exactos (AC-01 a AC-44) |

## 2. Decisiones del Product Owner (Quality Gate 1, 19/12/2026)

| ID | Decisión |
|---|---|
| D-01 | El correo se compara sin distinguir mayúsculas y quitando espacios al inicio y al final. |
| D-02 | Un intento con un correo inexistente también cuenta como fallido. El mensaje es siempre "Correo o contraseña incorrectos". Un login correcto reinicia el contador. |
| D-03 | La búsqueda es parcial e ignora mayúsculas y tildes. El rango de precio incluye los bordes (precio ≥ mín y ≤ máx). |
| D-04 | Bajar la cantidad a 0 quita el producto. El carrito se guarda por cliente y se conserva al cerrar sesión. El stock no se reserva: se valida al agregar y de nuevo al pagar. |
| D-05 | Un segundo cupón reemplaza al primero. Si el subtotal baja del mínimo, el cupón se quita y se avisa. El código ignora mayúsculas y espacios. Ambos cupones valen hasta el 31/03/2027 23:59:59 (hora de Lima). |
| D-06 | La dirección se valida contra una lista cerrada de distritos de Lima Metropolitana. |
| D-07 | Tarjeta de prueba `4111 1111 1111 1111` aprueba; `4000 0000 0000 0002` rechaza. Cualquier otra se rechaza como inválida. |
| D-08 | Al dar clic en "Pagar" el botón se deshabilita. Cada intento de pago lleva una `Idempotency-Key`; la misma clave devuelve el mismo pedido y nunca crea otro. |
| D-09 | HU-06 se divide en productos (06A) y estados de pedido (06B). El historial del cliente es la HU-07. Un pedido solo se cancela desde `PAGADO`. |

## 3. Reglas transversales

### 3.1 Cálculo del total (RN-01 a RN-03)

```text
subtotal          = Σ (precio × cantidad)
descuento         = cupón aplicado (SRPQ10: 10 % del subtotal | VERANO50: S/ 50.00)
subtotal_neto     = subtotal − descuento            (nunca < 0.00)
envío             = 0.00 si subtotal_neto ≥ 300.00; si no, 15.00
recargo_peso      = 20.00 si peso_total > 50.0 kg; si no, 0.00
total             = subtotal_neto + envío + recargo_peso
IGV (informativo) = total − (total / 1.18)
```

Todos los montos se redondean a 2 decimales, mitad hacia arriba.

### 3.2 Datos semilla del ambiente de pruebas

El sistema carga estos datos al iniciar y al llamar `POST /api/test/reset`.

**Usuarios**

| Rol | Nombre | Correo | Contraseña |
|---|---|---|---|
| Cliente | Ana Torres | `ana.torres@correo.com` | `Cliente123` |
| Cliente | Luis Rojas | `luis.rojas@correo.com` | `Cliente456` |
| Administrador | Admin SRPQ Fit | `admin@srpqfit.pe` | `Admin12345` |

**Productos**

| ID | Producto | Categoría | Precio (S/) | Peso (kg) | Stock | Estado |
|---|---|---|---|---|---|---|
| P01 | Par de mancuernas hexagonales 10 kg | Mancuernas | 150.00 | 20.0 | 15 | Activo |
| P02 | Par de mancuernas hexagonales 5 kg | Mancuernas | 85.00 | 10.0 | 20 | Activo |
| P03 | Disco olímpico 20 kg | Discos | 180.00 | 20.0 | 10 | Activo |
| P04 | Disco olímpico 5 kg | Discos | 49.90 | 5.0 | 30 | Activo |
| P05 | Barra olímpica 20 kg | Barras | 420.00 | 20.0 | 5 | Activo |
| P06 | Banca plegable ajustable | Bancas | 399.99 | 12.0 | 3 | Activo |
| P07 | Cuerda para saltar | Accesorios | 25.00 | 0.3 | 50 | Activo |
| P08 | Guantes de entrenamiento | Accesorios | 45.50 | 0.2 | 40 | Activo |
| P09 | Proteína whey 2 kg | Suplementos | 155.55 | 2.0 | 25 | Activo |
| P10 | Creatina monohidratada 300 g | Suplementos | 99.99 | 0.3 | 1 | Activo |
| P11 | Kettlebell 16 kg | Accesorios | 120.00 | 16.0 | 0 | Activo (agotado) |
| P12 | Banda elástica de resistencia | Accesorios | 30.00 | 0.1 | 10 | Inactivo |

**Cupones:** `SRPQ10` y `VERANO50`, vigentes hasta el 31/03/2027 23:59:59 (America/Lima).

**Distritos con cobertura:** los 43 distritos de la provincia de Lima (por ejemplo Miraflores, San Isidro, Santiago de Surco, Los Olivos, San Juan de Lurigancho). Cualquier otro valor se rechaza.

### 3.3 Soporte para pruebas automatizadas

- `POST /api/test/reset`: restaura los datos semilla.
- `POST /api/test/clock` con `{ "offsetMinutes": n }`: adelanta el reloj del servidor para probar bloqueos, expiración de sesión y vencimiento de cupones.
- Ambos endpoints existen solo en el ambiente de pruebas.
- Los elementos de la interfaz usan atributos `data-testid` estables (RNF-05).

## 4. Catálogo de errores

| Código | HTTP | Mensaje exacto |
|---|---|---|
| `ERR-DATOS-INVALIDOS` | 400 | "Revisa los datos ingresados" |
| `ERR-PASSWORD-INVALIDA` | 400 | "La contraseña debe tener entre 8 y 20 caracteres, con al menos una letra y un número" |
| `ERR-EMAIL-DUPLICADO` | 409 | "Ya existe una cuenta con este correo" |
| `ERR-CREDENCIALES` | 401 | "Correo o contraseña incorrectos" |
| `ERR-CUENTA-BLOQUEADA` | 423 | "Tu cuenta está bloqueada por 15 minutos por intentos fallidos" |
| `ERR-NO-AUTENTICADO` | 401 | "Inicia sesión para continuar" |
| `ERR-SIN-PERMISO` | 403 | "No tienes permiso para realizar esta acción" |
| `ERR-NO-ENCONTRADO` | 404 | "El recurso solicitado no existe" |
| `ERR-PRODUCTO-AGOTADO` | 409 | "Producto agotado" |
| `ERR-STOCK-INSUFICIENTE` | 409 | "Solo quedan {n} unidades de {producto}" |
| `ERR-CANTIDAD-INVALIDA` | 400 | "La cantidad debe ser un número entero entre 1 y 10" |
| `ERR-LIMITE-CARRITO` | 422 | "El carrito admite como máximo 20 unidades" |
| `ERR-CUPON-INVALIDO` | 404 | "El cupón no existe" |
| `ERR-CUPON-VENCIDO` | 422 | "El cupón ha vencido" |
| `ERR-CUPON-MINIMO` | 422 | "Este cupón requiere una compra mínima de S/ {monto}" |
| `ERR-CARRITO-VACIO` | 422 | "Tu carrito está vacío" |
| `ERR-DISTRITO-NO-CUBIERTO` | 422 | "Por ahora solo enviamos a Lima Metropolitana" |
| `ERR-TARJETA-INVALIDA` | 400 | "La tarjeta no es válida" |
| `ERR-PAGO-RECHAZADO` | 402 | "El pago fue rechazado. Prueba con otra tarjeta" |
| `ERR-PRECIO-INVALIDO` | 400 | "El precio debe ser mayor a S/ 0.00" |
| `ERR-STOCK-INVALIDO` | 400 | "El stock debe ser un número entero entre 0 y 999" |
| `ERR-TRANSICION-INVALIDA` | 422 | "No se puede cambiar el pedido de {origen} a {destino}" |

Las respuestas de error tienen la forma `{ "code": "...", "message": "..." }` y nunca incluyen trazas técnicas (RNF-04).

## 5. Contrato de API

| Método y ruta | Uso | HU |
|---|---|---|
| `POST /api/auth/register` | Registro | HU-01A |
| `POST /api/auth/login` · `POST /api/auth/logout` | Sesión (cookie `HttpOnly`) | HU-01B |
| `GET /api/products?q=&category=&min=&max=` | Catálogo | HU-02 |
| `GET /api/cart` | Carrito con totales calculados | HU-03, HU-05A |
| `POST /api/cart/items` · `PATCH /api/cart/items/:productId` · `DELETE /api/cart/items/:productId` | Líneas del carrito | HU-03 |
| `POST /api/cart/coupon` · `DELETE /api/cart/coupon` | Cupón | HU-04 |
| `POST /api/orders` (cabecera `Idempotency-Key`) | Checkout | HU-05B |
| `GET /api/orders` · `GET /api/orders/:id` | Historial del cliente | HU-07 |
| `POST /api/admin/products` · `PUT /api/admin/products/:id` | Productos | HU-06A |
| `GET /api/admin/orders` · `PATCH /api/admin/orders/:id/status` | Estados de pedido | HU-06B |

El precio y el total **siempre los calcula el servidor**; se ignora cualquier precio o total enviado por el cliente.

---

## 6. Historias de usuario

### HU-01A: Registro de cliente
**Trazabilidad:** RF-01, RNF-02, D-01 · **Prioridad:** Alta

*Como* visitante, *quiero* crear una cuenta con mi nombre, correo y contraseña, *para* poder comprar en la tienda.

**Reglas:** nombre de 2 a 60 caracteres; correo con formato válido y único (D-01); contraseña de 8 a 20 caracteres con al menos una letra y un número; la contraseña se guarda con hash.

```gherkin
# language: es
Característica: Registro de cliente

  Escenario: AC-01 Registro exitoso
    Dado que no existe una cuenta con el correo "carla.diaz@correo.com"
    Cuando me registro con nombre "Carla Díaz", ese correo y contraseña "Srpq2026"
    Entonces el sistema responde HTTP 201
    Y la cuenta queda creada con el rol "Cliente"
    Y la contraseña no se guarda en texto plano

  Esquema del escenario: AC-02 Validación de la contraseña
    Cuando me registro con la contraseña "<password>"
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | password              | resultado                       |
      | Abc1234               | HTTP 400 ERR-PASSWORD-INVALIDA  |
      | Abc12345              | HTTP 201                        |
      | Abcdefghij1234567890  | HTTP 201                        |
      | Abcdefghij12345678901 | HTTP 400 ERR-PASSWORD-INVALIDA  |
      | abcdefgh              | HTTP 400 ERR-PASSWORD-INVALIDA  |
      | 12345678              | HTTP 400 ERR-PASSWORD-INVALIDA  |

  Escenario: AC-03 Correo duplicado sin distinguir mayúsculas ni espacios
    Dado que existe la cuenta "ana.torres@correo.com"
    Cuando me registro con el correo " Ana.Torres@Correo.com "
    Entonces el sistema responde HTTP 409 ERR-EMAIL-DUPLICADO

  Escenario: AC-04 Texto peligroso en el nombre
    Cuando me registro con el nombre "<script>alert(1)</script>"
    Entonces el nombre se muestra como texto y no se ejecuta ningún script
```

### HU-01B: Inicio y cierre de sesión
**Trazabilidad:** RF-02, D-02 · **Prioridad:** Alta

*Como* cliente, *quiero* iniciar y cerrar sesión de forma segura, *para* proteger mi cuenta y mis compras.

**Reglas:** 3 intentos fallidos consecutivos bloquean la cuenta 15 minutos; durante el bloqueo incluso la contraseña correcta se rechaza; a los 15:00 min el bloqueo termina; un login correcto reinicia el contador; la sesión expira tras 30 min sin actividad.

```gherkin
# language: es
Característica: Inicio y cierre de sesión

  Escenario: AC-05 Login exitoso
    Cuando inicio sesión con "ana.torres@correo.com" y "Cliente123"
    Entonces el sistema responde HTTP 200
    Y veo el saludo "Hola, Ana"

  Escenario: AC-06 Mensaje genérico de error
    Cuando inicio sesión con "<correo>" y "<password>"
    Entonces el sistema responde HTTP 401 ERR-CREDENCIALES

    Ejemplos:
      | correo                  | password    |
      | ana.torres@correo.com   | Incorrecta1 |
      | noexiste@correo.com     | Cliente123  |

  Esquema del escenario: AC-07 Bloqueo por intentos fallidos
    Dado que fallé el login de "ana.torres@correo.com" <fallos> veces seguidas
    Cuando inicio sesión con la contraseña correcta
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | fallos | resultado                     |
      | 2      | HTTP 200                      |
      | 3      | HTTP 423 ERR-CUENTA-BLOQUEADA |

  Esquema del escenario: AC-08 Fin del bloqueo
    Dado que la cuenta "ana.torres@correo.com" se bloqueó hace <minutos> minutos
    Cuando inicio sesión con la contraseña correcta
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | minutos | resultado                     |
      | 14      | HTTP 423 ERR-CUENTA-BLOQUEADA |
      | 15      | HTTP 200                      |

  Escenario: AC-09 El login correcto reinicia el contador
    Dado que fallé 2 veces y luego inicié sesión correctamente
    Cuando vuelvo a fallar 2 veces
    Entonces la cuenta no está bloqueada

  Escenario: AC-10 Expiración por inactividad y cierre de sesión
    Dado que inicié sesión
    Cuando pasan 30 minutos sin actividad, o cierro sesión
    Entonces cualquier acción protegida responde HTTP 401 ERR-NO-AUTENTICADO

  Escenario: AC-11 Inyección SQL en el login
    Cuando inicio sesión con el correo "' OR 1=1 --" y cualquier contraseña
    Entonces el sistema responde HTTP 401 o 400 y no inicia sesión
```

### HU-02: Búsqueda y filtrado del catálogo
**Trazabilidad:** RF-03, D-03 · **Prioridad:** Alta

*Como* visitante o cliente, *quiero* buscar productos y filtrarlos por categoría y precio, *para* encontrar lo que necesito para entrenar.

**Reglas:** se listan solo productos activos con nombre, categoría, precio, peso y stock; búsqueda parcial que ignora mayúsculas y tildes; rango de precio inclusivo; stock 0 muestra "Agotado" y deshabilita "Agregar"; sin resultados muestra "No encontramos productos para tu búsqueda"; el catálogo carga en ≤ 2 s.

```gherkin
# language: es
Característica: Catálogo

  Escenario: AC-12 Listado de productos activos
    Cuando abro el catálogo
    Entonces veo 11 productos
    Y no veo "Banda elástica de resistencia" porque está inactivo

  Esquema del escenario: AC-13 Búsqueda parcial sin mayúsculas ni tildes
    Cuando busco "<texto>"
    Entonces veo el producto "<producto>"

    Ejemplos:
      | texto     | producto                     |
      | MANCUERNA | Par de mancuernas hexagonales 10 kg |
      | proteina  | Proteína whey 2 kg           |
      | banca     | Banca plegable ajustable     |

  Esquema del escenario: AC-14 Rango de precio inclusivo
    Cuando filtro precios entre S/ <min> y S/ <max>
    Entonces "<incluido>" aparece en los resultados

    Ejemplos:
      | min    | max    | incluido                            |
      | 150.00 | 180.00 | Par de mancuernas hexagonales 10 kg |
      | 150.00 | 180.00 | Disco olímpico 20 kg                |

  Escenario: AC-15 Filtros combinados
    Cuando filtro la categoría "Discos" y el rango S/ 0.00 a S/ 100.00
    Entonces veo solo "Disco olímpico 5 kg"

  Escenario: AC-16 Producto agotado
    Cuando veo "Kettlebell 16 kg"
    Entonces muestra la etiqueta "Agotado"
    Y el botón "Agregar" está deshabilitado

  Escenario: AC-17 Búsqueda sin resultados
    Cuando busco "caminadora"
    Entonces veo el mensaje "No encontramos productos para tu búsqueda"
```

### HU-03: Carrito de compras
**Trazabilidad:** RF-04, RN-04, D-04 · **Prioridad:** Crítica

*Como* cliente, *quiero* agregar productos al carrito y cambiar sus cantidades, *para* armar mi compra antes de pagar.

**Reglas:** requiere sesión; de 1 a 10 unidades por producto, enteras; sin superar el stock; máximo 20 unidades en total; agregar un producto que ya está suma cantidades; cantidad 0 elimina la línea; el carrito se guarda por cliente; el precio lo toma el servidor.

```gherkin
# language: es
Característica: Carrito

  Escenario: AC-18 Visitante sin sesión
    Dado que no inicié sesión
    Cuando agrego "Cuerda para saltar"
    Entonces el sistema responde HTTP 401 ERR-NO-AUTENTICADO
    Y la pantalla me lleva al login

  Escenario: AC-19 Agregar y recalcular
    Dado que inicié sesión como Ana
    Cuando agrego 2 "Par de mancuernas hexagonales 10 kg"
    Entonces el subtotal del carrito es S/ 300.00

  Esquema del escenario: AC-20 Cantidad por producto
    Cuando fijo la cantidad de "Cuerda para saltar" en <cantidad>
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | cantidad | resultado                          |
      | 0        | la línea se elimina del carrito    |
      | 1        | HTTP 200                           |
      | 10       | HTTP 200                           |
      | 11       | HTTP 400 ERR-CANTIDAD-INVALIDA     |
      | -1       | HTTP 400 ERR-CANTIDAD-INVALIDA     |
      | 2.5      | HTTP 400 ERR-CANTIDAD-INVALIDA     |

  Esquema del escenario: AC-21 Límite por stock
    Cuando fijo la cantidad de "Banca plegable ajustable" (stock 3) en <cantidad>
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | cantidad | resultado                                                          |
      | 3        | HTTP 200                                                           |
      | 4        | HTTP 409 ERR-STOCK-INSUFICIENTE "Solo quedan 3 unidades de Banca plegable ajustable" |

  Esquema del escenario: AC-22 Límite de 20 unidades por carrito
    Dado que tengo 10 "Cuerda para saltar" y 10 "Guantes de entrenamiento"
    Cuando agrego <extra> "Disco olímpico 5 kg"
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | extra | resultado                      |
      | 1     | HTTP 422 ERR-LIMITE-CARRITO    |

  Escenario: AC-23 Producto agotado
    Cuando agrego "Kettlebell 16 kg" por la API
    Entonces el sistema responde HTTP 409 ERR-PRODUCTO-AGOTADO

  Escenario: AC-24 El precio lo fija el servidor
    Cuando agrego "Barra olímpica 20 kg" enviando "price": 0.01
    Entonces el carrito usa el precio S/ 420.00

  Escenario: AC-25 El carrito se conserva
    Dado que tengo productos en el carrito
    Cuando cierro sesión y vuelvo a iniciar sesión
    Entonces el carrito tiene los mismos productos y cantidades
```

### HU-04: Cupón de descuento
**Trazabilidad:** RF-05, RN-02, D-05 · **Prioridad:** Alta

*Como* cliente, *quiero* aplicar un cupón en mi carrito, *para* pagar menos.

**Reglas:** `SRPQ10` = 10 % si subtotal ≥ S/ 150.00; `VERANO50` = S/ 50.00 si subtotal ≥ S/ 400.00; un cupón por pedido y el segundo reemplaza al primero; el código ignora mayúsculas y espacios; vencen el 31/03/2027 23:59:59; si el subtotal baja del mínimo, el cupón se quita y se muestra "Se quitó el cupón {código} porque tu compra ya no alcanza el mínimo".

```gherkin
# language: es
Característica: Cupones

  Esquema del escenario: AC-26 Mínimo de SRPQ10
    Dado un carrito con subtotal S/ <subtotal>
    Cuando aplico "SRPQ10"
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | subtotal | resultado                                         |
      | 149.99   | HTTP 422 ERR-CUPON-MINIMO "…mínima de S/ 150.00"  |
      | 150.00   | descuento S/ 15.00                                |
      | 155.55   | descuento S/ 15.56                                |

  Esquema del escenario: AC-27 Mínimo de VERANO50
    Dado un carrito con subtotal S/ <subtotal>
    Cuando aplico "VERANO50"
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | subtotal | resultado                                         |
      | 399.99   | HTTP 422 ERR-CUPON-MINIMO "…mínima de S/ 400.00"  |
      | 400.00   | descuento S/ 50.00                                |

  Escenario: AC-28 Formato del código
    Cuando aplico " srpq10 " con subtotal S/ 300.00
    Entonces se aplica SRPQ10 con descuento S/ 30.00

  Escenario: AC-29 Cupón inexistente
    Cuando aplico "GRATIS100"
    Entonces el sistema responde HTTP 404 ERR-CUPON-INVALIDO

  Escenario: AC-30 Cupón vencido
    Dado que el reloj del servidor está en el 01/04/2027 00:00:00
    Cuando aplico "SRPQ10" con subtotal S/ 300.00
    Entonces el sistema responde HTTP 422 ERR-CUPON-VENCIDO

  Escenario: AC-31 El segundo cupón reemplaza al primero
    Dado un carrito de S/ 400.00 con "SRPQ10" aplicado
    Cuando aplico "VERANO50"
    Entonces el único cupón aplicado es VERANO50 con descuento S/ 50.00

  Escenario: AC-32 Se quita el cupón al bajar del mínimo
    Dado un carrito de S/ 150.00 con "SRPQ10" aplicado
    Cuando reduzco el carrito a S/ 125.00
    Entonces el cupón se quita
    Y veo "Se quitó el cupón SRPQ10 porque tu compra ya no alcanza el mínimo"
```

### HU-05A: Cálculo de envío y total
**Trazabilidad:** RF-06, RN-01 a RN-03 · **Prioridad:** Crítica

*Como* cliente, *quiero* ver el desglose exacto de mi compra, *para* saber cuánto pagaré antes de confirmar.

**Reglas:** fórmula de la sección 3.1; el resumen muestra subtotal, descuento, envío, recargo por peso, total e IGV incluido.

```gherkin
# language: es
Característica: Envío y total

  Esquema del escenario: AC-33 Umbral de envío gratis (sobre el subtotal con descuento)
    Dado un carrito cuyo subtotal neto es S/ <neto>
    Entonces el envío es S/ <envio>

    Ejemplos:
      | neto   | envio |
      | 299.99 | 15.00 |
      | 300.00 | 0.00  |

  Escenario: AC-34 El cupón puede hacer perder el envío gratis
    Dado un carrito con 2 "Par de mancuernas hexagonales 10 kg" (S/ 300.00)
    Cuando aplico "SRPQ10"
    Entonces el subtotal neto es S/ 270.00
    Y el envío es S/ 15.00
    Y el total es S/ 285.00

  Esquema del escenario: AC-35 Recargo por peso (> 50 kg)
    Dado un carrito con peso total <peso> kg
    Entonces el recargo por peso es S/ <recargo>

    Ejemplos:
      | peso | recargo |
      | 50.0 | 0.00    |
      | 50.3 | 20.00   |

  Escenario: AC-36 Envío gratis más recargo
    Dado un carrito con 2 "Disco olímpico 20 kg" y 2 "Par de mancuernas hexagonales 10 kg" (S/ 660.00, 80 kg)
    Entonces el envío es S/ 0.00
    Y el recargo por peso es S/ 20.00
    Y el total es S/ 680.00

  Escenario: AC-37 IGV desglosado
    Dado un pedido con total S/ 285.00
    Entonces el resumen muestra "IGV incluido: S/ 43.47"
```

### HU-05B: Checkout y pago simulado
**Trazabilidad:** RF-07, RN-04, RN-06, D-06 a D-08 · **Prioridad:** Crítica

*Como* cliente, *quiero* confirmar mi dirección y pagar, *para* recibir mis productos en casa.

**Reglas:** dirección con distrito de la lista cerrada; tarjetas de prueba según D-07; al aprobar el pago, el stock se descuenta y el pedido se crea con estado `PAGADO` y número `SRPQ-` + 6 dígitos, todo en una sola transacción; si algo falla no se descuenta nada; el carrito se vacía tras el pago; la misma `Idempotency-Key` devuelve el mismo pedido; el stock se valida de nuevo al pagar; los datos de la tarjeta no se guardan.

```gherkin
# language: es
Característica: Checkout

  Escenario: AC-38 Pago exitoso
    Dado que Ana tiene 1 "Proteína whey 2 kg" en el carrito
    Cuando paga con dirección en "Miraflores" y tarjeta "4111 1111 1111 1111"
    Entonces el sistema responde HTTP 201 con un número de pedido "SRPQ-" + 6 dígitos
    Y el pedido queda en estado PAGADO con total S/ 170.55
    Y el stock de la proteína baja de 25 a 24
    Y el carrito queda vacío

  Esquema del escenario: AC-39 Rechazos sin efectos
    Cuando pago con distrito "<distrito>" y tarjeta "<tarjeta>"
    Entonces el sistema responde "<resultado>"
    Y no se crea ningún pedido ni se descuenta stock

    Ejemplos:
      | distrito         | tarjeta             | resultado                         |
      | Arequipa         | 4111 1111 1111 1111 | HTTP 422 ERR-DISTRITO-NO-CUBIERTO |
      | Miraflores       | 4000 0000 0000 0002 | HTTP 402 ERR-PAGO-RECHAZADO       |
      | Miraflores       | 1234 5678 9012 3456 | HTTP 400 ERR-TARJETA-INVALIDA     |

  Escenario: AC-40 Carrito vacío
    Cuando intento pagar con el carrito vacío
    Entonces el sistema responde HTTP 422 ERR-CARRITO-VACIO

  Escenario: AC-41 Doble clic e idempotencia
    Cuando envío dos veces el pago con la misma Idempotency-Key
    Entonces ambas respuestas tienen el mismo número de pedido
    Y existe un solo pedido
    Y el stock se descuenta una sola vez
    Y en la pantalla el botón "Pagar" se deshabilita tras el primer clic

  Escenario: AC-42 Última unidad entre dos clientes
    Dado que Ana y Luis tienen 1 "Creatina monohidratada 300 g" (stock 1) en sus carritos
    Cuando ambos pagan al mismo tiempo
    Entonces solo uno obtiene HTTP 201
    Y el otro obtiene HTTP 409 ERR-STOCK-INSUFICIENTE sin cobro
    Y el stock final es 0, nunca negativo
```

### HU-06A: Administración de productos
**Trazabilidad:** RF-09, RN-05 · **Prioridad:** Media

*Como* administrador, *quiero* crear, editar y desactivar productos y su stock, *para* mantener el catálogo al día.

**Reglas:** solo el rol Administrador; precio > S/ 0.00; stock entero de 0 a 999; un producto desactivado desaparece del catálogo.

```gherkin
# language: es
Característica: Administración de productos

  Esquema del escenario: AC-43 Validaciones de precio y stock
    Cuando guardo un producto con precio <precio> y stock <stock>
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | precio | stock | resultado                       |
      | 0.00   | 10    | HTTP 400 ERR-PRECIO-INVALIDO    |
      | 0.01   | 10    | HTTP 201                        |
      | 50.00  | -1    | HTTP 400 ERR-STOCK-INVALIDO     |
      | 50.00  | 999   | HTTP 201                        |
      | 50.00  | 1000  | HTTP 400 ERR-STOCK-INVALIDO     |

  Escenario: AC-44 Acceso de un cliente a la administración
    Dado que inicié sesión como Ana (Cliente)
    Cuando llamo "PUT /api/admin/products/P01" o abro "/admin"
    Entonces el sistema responde HTTP 403 ERR-SIN-PERMISO
```

### HU-06B: Gestión de estados del pedido
**Trazabilidad:** RF-10, RN-04, D-09 · **Prioridad:** Media

*Como* administrador, *quiero* avanzar el estado de los pedidos, *para* despachar las compras en orden.

**Reglas:** flujo `PAGADO → PREPARANDO → ENVIADO → ENTREGADO`, sin saltos ni retrocesos; `PAGADO → CANCELADO` devuelve el stock una sola vez; desde cualquier otro estado no se puede cancelar.

```gherkin
# language: es
Característica: Estados del pedido

  Esquema del escenario: AC-45 Transiciones
    Dado un pedido en estado <origen>
    Cuando lo cambio a <destino>
    Entonces el resultado es "<resultado>"

    Ejemplos:
      | origen     | destino    | resultado                         |
      | PAGADO     | PREPARANDO | HTTP 200                          |
      | PREPARANDO | ENVIADO    | HTTP 200                          |
      | ENVIADO    | ENTREGADO  | HTTP 200                          |
      | PAGADO     | ENTREGADO  | HTTP 422 ERR-TRANSICION-INVALIDA  |
      | ENVIADO    | PAGADO     | HTTP 422 ERR-TRANSICION-INVALIDA  |
      | ENVIADO    | CANCELADO  | HTTP 422 ERR-TRANSICION-INVALIDA  |

  Escenario: AC-46 Cancelar devuelve el stock una sola vez
    Dado un pedido PAGADO con 2 "Disco olímpico 20 kg" y stock actual 8
    Cuando lo cancelo
    Entonces el stock vuelve a 10
    Y si intento cancelarlo de nuevo obtengo HTTP 422 ERR-TRANSICION-INVALIDA y el stock sigue en 10
```

### HU-07: Historial de pedidos del cliente
**Trazabilidad:** RF-08, D-09 · **Prioridad:** Media

*Como* cliente, *quiero* ver mis pedidos y su estado, *para* saber cuándo llegará mi compra.

**Reglas:** lista número, fecha (hora de Lima), total y estado, del más reciente al más antiguo; un cliente nunca ve pedidos de otro.

```gherkin
# language: es
Característica: Historial de pedidos

  Escenario: AC-47 Ver mis pedidos
    Dado que Ana tiene un pedido PAGADO
    Cuando abro "Mis pedidos"
    Entonces veo su número, fecha, total y estado

  Escenario: AC-48 No ver pedidos ajenos (IDOR)
    Dado que Luis tiene el pedido "SRPQ-000123"
    Cuando Ana pide "GET /api/orders/SRPQ-000123"
    Entonces el sistema responde HTTP 404 ERR-NO-ENCONTRADO
```

---

## 7. Fuera de alcance de esta versión

- Recuperación de contraseña y verificación de correo.
- Reserva de stock en el carrito.
- Varios cupones por pedido y cupones por usuario.
- Envíos fuera de Lima Metropolitana y pasarela de pago real.
