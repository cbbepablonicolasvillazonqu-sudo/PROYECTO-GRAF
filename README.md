# AutoParts Marketplace MVP — Plataforma E-Commerce de Repuestos Automotrices

Plataforma integral de comercio electrónico B2C/B2B especializada en la compra y venta de **repuestos automotrices (OEM, Aftermarket y Usados Seleccionados)** con motor de validación de compatibilidad vehicular (**Fitment Engine / Mi Garaje**), gestión logística multi-vendedor y sistema de arbitraje de garantías.

---

## 1. Arquitectura del Sistema

El proyecto implementa una arquitectura desacoplada y contenerizada basada en **4 servicios orquestados con Docker Compose**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        DOCKER NETWORK (autoparts-net)                   │
│                                                                         │
│  ┌─────────────────────────┐         ┌───────────────────────────────┐  │
│  │    Frontend Angular     │  HTTP   │     Backend Node.js (MVC)     │  │
│  │   SPA + Nginx (:4200)   │ ──────► │   Express REST API (:3000)    │  │
│  └─────────────────────────┘  JSON   └───────────────┬───────────────┘  │
│                                                      │                  │
│  ┌─────────────────────────┐                         │ mysql2/promise   │
│  │     Adminer (:8080)     │ ────────────────────────┤ Pool Conexiones  │
│  │   Visor Web de BBDD     │                         ▼                  │
│  └─────────────────────────┘         ┌───────────────────────────────┐  │
│                                      │         MariaDB 11.2          │  │
│                                      │   BBDD Relacional (:3306)     │  │
│                                      │    16 Tablas + Seed Data      │  │
│                                      └───────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Componentes Tecnológicos
1. **Capa de Presentación (`frontend/`) — Angular SPA**:
   - Arquitectura reactiva con componentes Standalone, Signals/RxJS, Guards por rol (`BUYER`, `SELLER`, `ADMIN`) e interceptor JWT automático.
   - Selector interactivo **"Mi Garaje"** que verifica en tiempo real si un repuesto calza con el vehículo del usuario.
2. **Capa de Negocio (`backend/`) — Patrón MVC Estricto (Node.js + Express)**:
   - **`models/`**: Acceso a datos estructurado mediante consultas SQL parametrizadas sobre `mysql2/promise` (prevención de inyección SQL y manejo de transacciones en órdenes de compra).
   - **`controllers/`**: Lógica de negocio segregada por dominio (`authController`, `partController`, `garageController`, `orderController`, `sellerController`, `adminController`).
   - **`routes/`**: Definición de endpoints RESTful bajo `/api/*` protegidos por middlewares de autenticación JWT y autorización basada en roles.
   - **`views/`**: Respuestas JSON estandarizadas y generador de comprobantes/facturas electrónicas.
3. **Capa de Persistencia (`database/init.sql`) — MariaDB 11.2**:
   - Codificación `utf8mb4_unicode_ci`, motor transaccional `InnoDB`, claves foráneas con integridad referencial y carga automática de datos semilla al iniciar el contenedor.
4. **Asistente Técnico con IA Local — Ollama** (ver sección 7):
   - Chatbot flotante que responde sobre el catálogo real (precios, stock, OEM, compatibilidad) usando un LLM que corre en tu máquina.

---

## 2. Credenciales de Prueba (Cuentas Demo)

El script `database/init.sql` precarga usuarios listos para probar todos los flujos del MVP desde el primer segundo (contraseña universal: **`123456`**):

### Cuentas Principales (Acceso Rápido)
- **Administrador (`ADMIN`)**
  - **Email:** `admin@autoparts.com`
  - **Contraseña:** `123456`
  - **Capacidades:** Dashboard global de métricas (GMV, comisiones, órdenes), moderación de usuarios/tiendas, aprobación de vendedores, resolución de disputas (reembolso o liberación de fondos), gestión de categorías, catálogo maestro de vehículos y parámetros financieros.

- **Vendedor Verificado (`SELLER`)**
  - **Email:** `vendedor@autoparts.com`
  - **Contraseña:** `123456`
  - **Tienda:** *Repuestos ProMotor Chile & Latam* (`RUT: 76.543.210-K`)
  - **Capacidades:** Publicación y edición de repuestos con códigos OEM y tabla de compatibilidades vehiculares, alertas de stock crítico (`stock <= min_stock_alert`), respuesta a preguntas técnicas de compradores, despacho de pedidos con código de seguimiento/courier y retiro de ganancias (`payout_requests`).

- **Comprador (`BUYER`)**
  - **Email:** `comprador@autoparts.com`
  - **Contraseña:** `123456`
  - **Garaje Precargado:** *Toyota Hilux 2.8L Turbo Diesel (2016-2024)* y *Toyota Corolla 1.8L (2018-2024)*.
  - **Capacidades:** Búsqueda avanzada por código OEM/SKU/Categoría, filtrado automático por vehículos de **"Mi Garaje"**, carrito de compras con cálculo de IVA y despacho, pasarela de pago simulada con emisión de factura, seguimiento de envíos, calificación de productos y apertura de reclamos/garantías.

### Cuentas Secundarias Adicionales
- **Segundo Vendedor (En verificación / Repuestos Usados):** `desarmaduria@autoparts.com` / Contraseña: `123456`
- **Segundo Comprador (Cuenta Taller Mecánico):** `taller.mecanico@autoparts.com` / Contraseña: `123456`

---

## 3. Modelo de Base de Datos (`database/init.sql`)

El esquema relacional en **MariaDB 11.2** consta de **16 tablas interconectadas**:

1. `platform_settings`: Parámetros globales (porcentaje de comisión del marketplace `10%`, costo base de envío `$15.00`, IVA `19%`, correo de soporte).
2. `users`: Registro unificado de compradores, vendedores y administradores, incluyendo datos fiscales de tienda (`shop_name`, `tax_id`), insignia de verificación y billetera (`balance`).
3. `addresses`: Libreta de direcciones de despacho por usuario.
4. `categories`: Árbol de categorías mecánicas (*Frenos*, *Motor y Distribución*, *Suspensión y Dirección*, *Sistema Eléctrico*, *Transmisión y Embrague*, *Carrocería y Refrigeración*).
5. `vehicles_master`: Catálogo maestro de vehículos (Marca, Modelo, Rango de Años y Motorización).
6. `user_garage`: Vehículos registrados por cada comprador (con apodo, VIN y vehículo principal activo).
7. `parts`: Catálogo de repuestos con `sku`, `oem_number`, condición (`NEW_OEM`, `NEW_AFTERMARKET`, `USED`), marca, precio, descuento, stock actual, umbral de alerta (`min_stock_alert`), peso, dimensiones y meses de garantía.
8. `part_compatibility`: Relación N:M entre repuestos (`parts`) y vehículos (`vehicles_master`) con notas técnicas de montaje.
9. `favorites`: Lista de repuestos guardados en favoritos por el comprador.
10. `questions`: Preguntas técnicas de compradores y respuestas oficiales del vendedor en cada publicación.
11. `orders`: Cabecera de órdenes de compra con dirección serializada en JSON, subtotal, impuestos, envío, comisión de plataforma y estado general.
12. `order_items`: Detalle de ítems comprados por vendedor, estado logístico individual (`PAID`, `PREPARING`, `SHIPPED`, `IN_TRANSIT`, `DELIVERED`, `RETURN_REQUESTED`, `REFUNDED`), empresa transportista y número de seguimiento.
13. `payments`: Registro de transacciones financieras aprobadas/reembolsadas y número de factura electrónica (`invoice_number`).
14. `reviews`: Reseñas verificadas con calificación de 1 a 5 estrellas asociadas a compras reales.
15. `disputes`: Casos de garantía y devoluciones entre comprador y vendedor con arbitraje del administrador (`OPEN`, `SELLER_RESPONDED`, `RESOLVED_REFUND`, `RESOLVED_RELEASED`).
16. `payout_requests`: Solicitudes de transferencia de fondos acumulados por los vendedores hacia sus cuentas bancarias.

---

## 4. Guía de Instalación y Despliegue con Docker (Recomendado)

### Requisitos Previos
- **Docker Desktop** (o Docker Engine + Docker Compose v2) instalado y en ejecución.
- Puertos locales disponibles: `4200` (Frontend), `3000` (Backend API), `3306` (MariaDB) y `8080` (Adminer).

### Paso 1: Levantar toda la infraestructura
En la raíz del proyecto (`c:\Users\NICO\Desktop\proyecto ANGULAR Y MVC`), ejecuta:

```bash
docker compose up --build -d
```

Docker descargará la imagen oficial de `mariadb:11.2`, ejecutará automáticamente `database/init.sql` con las 16 tablas y todos los datos semilla, compilará el backend MVC en Node.js y servirá la aplicación Angular.

### Paso 2: Acceder a los servicios
- **Aplicación Web (Frontend Angular):** [http://localhost:4200](http://localhost:4200)
- **API REST (Backend Express MVC):** [http://localhost:3000/api/health](http://localhost:3000/api/health)
- **Gestor Visual de Base de Datos (Adminer):** [http://localhost:8080](http://localhost:8080)
  - **Sistema:** `MySQL / MariaDB`
  - **Servidor:** `mariadb`
  - **Usuario:** `autoparts_user` (o `root`)
  - **Contraseña:** `autoparts_pass_2026` (o `root_autoparts_2026`)
  - **Base de datos:** `autoparts_mvp`

### Comandos Útiles de Docker
- Ver logs en tiempo real:
  ```bash
  docker compose logs -f
  ```
- Reiniciar la base de datos desde cero (volver a aplicar `database/init.sql`):
  ```bash
  docker compose down -v
  docker compose up --build -d
  ```

---

## 5. Ejecución en Modo Desarrollo Local (Sin Docker para Backend/Frontend)

Si deseas correr únicamente MariaDB en Docker y ejecutar Node.js + Angular de forma nativa:

1. **Iniciar solo MariaDB y Adminer:**
   ```bash
   docker compose up -d mariadb adminer
   ```
2. **Iniciar Backend MVC (`backend/`):**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   El servidor escuchará en `http://localhost:3000`.
3. **Iniciar Frontend Angular (`frontend/`):**
   ```bash
   cd frontend
   npm install
   npm start
   ```
   La aplicación estará disponible en `http://localhost:4200`.
4. **Asistente IA (opcional):** con Ollama corriendo y el modelo descargado (`ollama pull gemma3`), el chatbot funciona sin configuración adicional. Ver sección 7.

---

## 6. Recorrido Guiado de Prueba (Casos de Uso del MVP)

1. **Prueba de Compatibilidad ("Mi Garaje") como Comprador (`comprador@autoparts.com`):**
   - Inicia sesión como comprador o usa el botón de acceso rápido en la pantalla de Login.
   - En el catálogo principal, activa el filtro **"Compatible con Mi Garaje"** (seleccionando la *Toyota Hilux 2.8L* o el *Toyota Corolla 1.8L*).
   - Observa cómo el sistema filtra instantáneamente los repuestos compatibles y muestra la insignia verde de calce verificado junto con las notas técnicas de montaje.
   - Agrega repuestos al carrito, selecciona una dirección de despacho y completa el Checkout para obtener tu factura electrónica y código de transacción.

2. **Prueba de Gestión de Stock, Alertas y Despacho como Vendedor (`vendedor@autoparts.com`):**
   - Ingresa al panel de Vendedor y revisa los indicadores de ventas, saldo disponible (`$845.50`) y las **Alertas de Stock Bajo** (por ejemplo, el *Kit de Distribución Gates* con 2 unidades y el *Kit de Embrague Valeo* con 1 unidad).
   - Dirígete a la pestaña de **Consultas Técnicas** y responde la pregunta pendiente sobre el kit de embrague Valeo.
   - En **Ventas y Despachos**, toma el pedido en preparación (`ORD-2026-000104`), ingresa la empresa de transporte (ej. *Starken* o *Chilexpress*) y el número de seguimiento para actualizar el estado a `SHIPPED`.

3. **Prueba de Moderación y Arbitraje como Administrador (`admin@autoparts.com`):**
   - Accede al panel de Administración para auditar las ventas globales, comisiones retenidas por la plataforma y el listado de usuarios.
   - En la sección **Vendedores Pendientes**, verifica y aprueba la cuenta de *Desarmaduría & Importadora San Martín* (`desarmaduria@autoparts.com`).
   - En el **Centro de Disputas**, revisa el reclamo activo de la orden `ORD-2026-000103` (conector de óptico LED) y emite el fallo administrativo reembolsando al comprador o liberando los fondos al vendedor.

---

## 7. Asistente Técnico con IA Local (Ollama)

Todas las pantallas incluyen un botón flotante **"Consultar repuesto"** que abre un chat con un LLM local servido por [Ollama](https://ollama.com). El asistente responde con los datos reales del catálogo en MariaDB y la respuesta aparece a medida que se genera (streaming).

### Cómo funciona
1. El widget (`frontend/src/app/components/chatbot/`) envía el historial a `POST /api/v1/chat`, con el JWT si hay sesión iniciada.
2. `ChatModel` busca las piezas relevantes para las últimas consultas (palabras clave, códigos OEM/SKU, marca y modelo de vehículo) y, si el usuario es comprador, su **Mi Garaje**.
3. `ChatPromptBuilder` arma el prompt de sistema con esas fichas (precio final, **precio con IVA ya calculado**, stock y compatibilidades) y las reglas del asistente: no inventar precios, códigos ni compatibilidades.
4. `OllamaService` llama a `/api/chat` de Ollama en streaming y el backend reenvía eventos NDJSON: `meta` (fichas consultadas), `delta` (texto), `done` o `error`.
5. El widget muestra el texto y, debajo, las fichas consultadas como enlaces a su detalle.

### Requisitos
- Ollama instalado y en ejecución (en Windows y macOS la app lo deja corriendo; en Linux `ollama serve`).
- El modelo descargado: `ollama pull gemma3`.

### Configuración (variables de entorno del backend)
| Variable | Por defecto | Descripción |
| :--- | :--- | :--- |
| `OLLAMA_URL` | `http://localhost:11434` (Docker: `http://host.docker.internal:11434`) | URL del servidor Ollama |
| `OLLAMA_MODEL` | `gemma3` | Cualquier modelo instalado (`llama3.2`, `qwen2.5`, …) |
| `OLLAMA_TEMPERATURE` | `0.3` | Menor valor = respuestas más apegadas al catálogo |
| `OLLAMA_NUM_CTX` | `8192` | Ventana de contexto en tokens |
| `OLLAMA_KEEP_ALIVE` | `10m` | Tiempo que el modelo permanece cargado en memoria |

### Endpoints
- `GET /api/v1/chat/status` → `{ "online": true, "model": "gemma3", "modelAvailable": true }`
- `POST /api/v1/chat` → cuerpo `{ "messages": [{ "role": "user" | "assistant", "content": "..." }] }`; responde `application/x-ndjson`. Errores: `400` (mensaje inválido), `503` (Ollama no responde), `502` (modelo no instalado).

### Solución de problemas
- **"OLLAMA SIN CONEXIÓN"**: verifica `curl http://localhost:11434/api/tags`. Con Docker en Linux, Ollama debe escuchar en todas las interfaces: `OLLAMA_HOST=0.0.0.0 ollama serve`.
- **"MODELO … NO INSTALADO"**: ejecuta `ollama pull <modelo>` o cambia `OLLAMA_MODEL`.
- **La primera respuesta tarda**: es la carga del modelo en memoria; las siguientes empiezan en 1 o 2 segundos.

### Pruebas automatizadas
- `cd backend && npm test`: validación de mensajes, búsqueda en catálogo, prompt, cliente de Ollama y token JWT.
- `cd frontend && npm test`: parser del stream NDJSON y render seguro de markdown (requiere Node 22.18 o superior, por el soporte nativo de TypeScript).
