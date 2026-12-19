# Historias de Usuario Base: SRPQ Fit Store

**Versión:** 1.0 (base, sin refinar)
**Fecha:** 19 de diciembre de 2026
**Documento base:** `01_requerimientos_srpqfit.md`

> **Nota:** estas historias se redactaron como las escribiría un Product Owner apurado: criterios incompletos, palabras ambiguas y sin manejo de errores. Son la entrada de la **Fase 1** del agente de QA (auditoría Shift-Left), que debe detectar sus vacíos y refinarlas.

---

### HU-01: Registro e inicio de sesión

* **Historia:**
  *Como* visitante de la tienda,
  *Quiero* crear una cuenta e iniciar sesión,
  *Para* poder comprar y ver mis pedidos.

* **Criterios de aceptación actuales:**
  1. El visitante se registra con su nombre, correo y una contraseña segura.
  2. Si el correo ya existe, sale un mensaje de error.
  3. El cliente inicia sesión con su correo y contraseña.
  4. Si se equivoca muchas veces, la cuenta se bloquea un tiempo.

---

### HU-02: Búsqueda y filtrado del catálogo

* **Historia:**
  *Como* visitante o cliente,
  *Quiero* buscar productos de gimnasio y filtrarlos por categoría y precio,
  *Para* encontrar rápido lo que necesito para entrenar.

* **Criterios de aceptación actuales:**
  1. El catálogo muestra los productos con su foto, nombre y precio.
  2. Puedo buscar por nombre.
  3. Puedo filtrar por categoría y por precio.
  4. Los productos que no hay se muestran de forma diferente.

---

### HU-03: Agregar productos al carrito

* **Historia:**
  *Como* cliente,
  *Quiero* agregar productos al carrito y cambiar las cantidades,
  *Para* armar mi compra antes de pagar.

* **Criterios de aceptación actuales:**
  1. Puedo agregar un producto al carrito desde el catálogo.
  2. Puedo aumentar o disminuir la cantidad de cada producto.
  3. No se puede comprar más de lo que hay en stock.
  4. El carrito muestra el total actualizado.

---

### HU-04: Aplicar cupón de descuento

* **Historia:**
  *Como* cliente,
  *Quiero* aplicar un cupón de descuento en mi carrito,
  *Para* pagar menos en mi compra.

* **Criterios de aceptación actuales:**
  1. Ingreso el código del cupón y se aplica el descuento.
  2. Cada cupón tiene un monto mínimo de compra.
  3. Si el cupón no es válido, sale un mensaje.

---

### HU-05: Checkout y pago

* **Historia:**
  *Como* cliente,
  *Quiero* confirmar mi dirección y pagar mi pedido,
  *Para* recibir mis productos en casa.

* **Criterios de aceptación actuales:**
  1. El sistema calcula el envío según el monto de la compra.
  2. Los productos pesados pagan más de envío.
  3. Al presionar "Pagar", se crea el pedido y se descuenta el stock.
  4. Se muestra una pantalla de confirmación con el número de pedido.
  5. Si hay un problema con el pago, se avisa al cliente.

---

### HU-06: Gestión de productos y pedidos (administrador)

* **Historia:**
  *Como* administrador de la tienda,
  *Quiero* gestionar los productos, el stock y el estado de los pedidos,
  *Para* mantener el catálogo al día y despachar las compras.

* **Criterios de aceptación actuales:**
  1. Puedo crear y editar productos con su precio y stock.
  2. Puedo cambiar el estado de un pedido hasta que se entregue.
  3. Si cancelo un pedido, el stock se arregla.
  4. Los clientes pueden ver el estado de sus pedidos.
