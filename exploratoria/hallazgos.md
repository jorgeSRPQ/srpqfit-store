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
