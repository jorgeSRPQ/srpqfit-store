# Requerimientos del sistema: SRPQ Fit Store

**Versión:** 1.0
**Fecha:** 19 de diciembre de 2026
**Tipo de solución:** tienda web local (e-commerce) de productos de gimnasio, con pago simulado

---

## 1. Caso de negocio

### 1.1 Contexto

SRPQ Fit es una tienda peruana que vende equipamiento de gimnasio para casa: mancuernas, discos, barras, bancas, accesorios y suplementos. Hoy vende solo por WhatsApp e Instagram, toma los pedidos a mano en una hoja de cálculo y coordina el pago por transferencia.

Para la campaña de verano quiere lanzar su **tienda web propia**, donde el cliente arme su carrito, aplique cupones y confirme la compra sin intervención del vendedor.

### 1.2 Problema de negocio

En la última campaña (noviembre) la venta manual provocó:

- **Sobreventa:** se vendieron 37 mancuernas que no había en stock, lo que obligó a devolver S/ 4,200 y generó reclamos.
- **Errores de precio:** descuentos mal calculados a mano en el 6 % de los pedidos.
- **Pedidos duplicados:** clientes que confirmaron dos veces por WhatsApp y recibieron dos cobros.

### 1.3 Objetivos (KPIs)

- 0 % de pedidos con productos sin stock (cero sobreventa).
- 0 % de pedidos duplicados por doble confirmación.
- 100 % de totales calculados correctamente (subtotal, descuento, envío e IGV).
- Tiempo de carga del catálogo ≤ 2 s en el ambiente local de pruebas.

### 1.4 Alcance

**Incluido:** registro e inicio de sesión, catálogo con búsqueda y filtros, carrito, cupones de descuento, costo de envío, checkout con pago simulado, historial de pedidos del cliente y administración de productos y pedidos.

**Fuera de alcance:** pasarela de pago real, facturación electrónica, integración con courier, app móvil nativa y programa de puntos.

---

## 2. Actores

| Código | Actor | Responsabilidad |
|---|---|---|
| ACT-01 | Visitante | Navega el catálogo sin iniciar sesión |
| ACT-02 | Cliente | Compra productos y consulta sus pedidos |
| ACT-03 | Administrador | Gestiona productos, stock, cupones y estados de pedido |

---

## 3. Requerimientos funcionales

| ID | Requerimiento | Descripción y reglas de negocio | Prioridad |
|---|---|---|---|
| RF-01 | Registro de cliente | El visitante se registra con nombre, correo y contraseña. El correo es único. La contraseña tiene de 8 a 20 caracteres, con al menos una letra y un número. | Alta |
| RF-02 | Inicio y cierre de sesión | El cliente inicia sesión con correo y contraseña. Tras **3 intentos fallidos consecutivos** la cuenta se bloquea **15 minutos**. La sesión expira tras 30 minutos de inactividad. | Alta |
| RF-03 | Catálogo de productos | Lista los productos activos con nombre, categoría, precio, peso (kg) y stock disponible. Categorías: Mancuernas, Discos, Barras, Bancas, Accesorios y Suplementos. Permite buscar por nombre y filtrar por categoría y rango de precio. Un producto con stock 0 se muestra como "Agotado" y no se puede agregar al carrito. | Alta |
| RF-04 | Carrito de compras | Solo un cliente con sesión iniciada puede agregar productos. Cantidad por producto: de **1 a 10** unidades, sin superar el stock disponible. Máximo **20 unidades** en total por carrito. El carrito recalcula el subtotal en cada cambio. | Crítica |
| RF-05 | Cupones de descuento | Se acepta **un cupón por pedido**. `SRPQ10`: 10 % sobre el subtotal si el subtotal es **igual o mayor a S/ 150.00**. `VERANO50`: S/ 50.00 de descuento fijo si el subtotal es **igual o mayor a S/ 400.00**. Un cupón vencido o inexistente se rechaza. El descuento no puede dejar el subtotal por debajo de S/ 0.00. | Alta |
| RF-06 | Costo de envío | Envío solo a Lima Metropolitana. El envío es **gratis si el subtotal con descuento es igual o mayor a S/ 300.00**; en otro caso cuesta **S/ 15.00**. Si el pedido pesa **más de 50 kg**, se suma un recargo de **S/ 20.00** por carga pesada, aunque el envío sea gratis. | Alta |
| RF-07 | Checkout y pago simulado | El cliente confirma dirección y paga con una tarjeta de prueba. Al confirmar, el sistema descuenta el stock de forma **atómica** y crea el pedido con un número único `SRPQ-XXXXXX`. Un doble clic o un reintento en "Pagar" **no debe crear dos pedidos ni descontar stock dos veces**. Si otro cliente compró la última unidad mientras tanto, el pedido se rechaza sin cobrar. | Crítica |
| RF-08 | Historial de pedidos | El cliente ve sus pedidos con número, fecha, total y estado. Un cliente no puede ver pedidos de otro cliente. | Media |
| RF-09 | Administración de productos | El administrador crea, edita y desactiva productos y actualiza el stock. El precio debe ser mayor a S/ 0.00 y el stock un entero de 0 a 999. | Media |
| RF-10 | Gestión de estados del pedido | El administrador cambia el estado del pedido siguiendo el flujo `PAGADO → PREPARANDO → ENVIADO → ENTREGADO`. Un pedido `PAGADO` puede pasar a `CANCELADO`, y en ese caso el stock se devuelve. No se permiten saltos ni retrocesos. | Media |

---

## 4. Reglas de negocio generales

| ID | Regla |
|---|---|
| RN-01 | Los precios están en soles (S/) y ya incluyen IGV (18 %). El comprobante muestra el IGV desglosado. |
| RN-02 | Todos los montos se redondean a 2 decimales (mitad hacia arriba). |
| RN-03 | El orden de cálculo del total es: subtotal → descuento del cupón → envío → recargo por peso. |
| RN-04 | El stock nunca puede quedar negativo. |
| RN-05 | Solo el administrador puede acceder a las pantallas y endpoints de administración. |
| RN-06 | Los datos de tarjeta no se guardan; el pago es simulado. |

---

## 5. Requerimientos no funcionales

| ID | Requerimiento |
|---|---|
| RNF-01 | La aplicación corre localmente con un solo comando y se usa desde el navegador. |
| RNF-02 | Las contraseñas se guardan cifradas (hash), nunca en texto plano. |
| RNF-03 | Las validaciones de reglas de negocio se hacen en el servidor, no solo en la pantalla. |
| RNF-04 | Los mensajes de error son claros y no muestran detalles técnicos. |
| RNF-05 | Los elementos de la interfaz tienen identificadores estables (`data-testid`) para la automatización de pruebas. |

---

## 6. Arquitectura de referencia

- **Frontend:** HTML, CSS y JavaScript servidos por el backend.
- **Backend:** Node.js con Express y API REST (`/api/...`).
- **Datos:** base de datos local (archivo), con datos de prueba cargados al iniciar.
- **Pruebas automatizadas:** Playwright (UI y API).
