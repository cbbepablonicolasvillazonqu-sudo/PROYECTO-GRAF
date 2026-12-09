-- =============================================================================
-- AUTOPARTS MARKETPLACE MVP - SCRIPT DE INICIALIZACIÓN MARIADB 11.2
-- Codificación: UTF8MB4 | Motor: InnoDB
-- =============================================================================

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS `autoparts_mvp`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `autoparts_mvp`;

-- =============================================================================
-- 1. CONFIGURACIÓN GLOBAL DE LA PLATAFORMA
-- =============================================================================
CREATE TABLE IF NOT EXISTS `platform_settings` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `commission_rate` DECIMAL(5,2) NOT NULL DEFAULT 10.00,
  `base_shipping_cost` DECIMAL(10,2) NOT NULL DEFAULT 15.00,
  `tax_rate` DECIMAL(5,2) NOT NULL DEFAULT 19.00,
  `support_email` VARCHAR(150) DEFAULT 'soporte@autopartsmvp.com',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 2. USUARIOS (COMPRADORES, VENDEDORES Y ADMINISTRADORES)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('BUYER', 'SELLER', 'ADMIN') NOT NULL DEFAULT 'BUYER',
  `status` ENUM('ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION') NOT NULL DEFAULT 'ACTIVE',
  `shop_name` VARCHAR(150) NULL,
  `tax_id` VARCHAR(50) NULL,
  `phone` VARCHAR(40) NULL,
  `city` VARCHAR(100) NULL,
  `warranty_policy` TEXT NULL,
  `verified_seller` TINYINT(1) NOT NULL DEFAULT 0,
  `balance` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 3. DIRECCIONES DE DESPACHO
-- =============================================================================
CREATE TABLE IF NOT EXISTS `addresses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  `recipient_name` VARCHAR(120) NOT NULL,
  `street` VARCHAR(200) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `zip_code` VARCHAR(30) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `is_default` TINYINT(1) DEFAULT 0,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 4. CATEGORÍAS TÉCNICAS DE REPUESTOS
-- =============================================================================
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL UNIQUE,
  `parent_id` INT NULL,
  `description` VARCHAR(255) NULL,
  `icon` VARCHAR(60) DEFAULT 'cog',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 5. CATÁLOGO MAESTRO DE VEHÍCULOS (FITMENT / COMPATIBILIDAD)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `vehicles_master` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `make` VARCHAR(80) NOT NULL,
  `model` VARCHAR(80) NOT NULL,
  `year_from` INT NOT NULL,
  `year_to` INT NOT NULL,
  `engine` VARCHAR(80) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 6. MI GARAJE (VEHÍCULOS GUARDADOS POR EL COMPRADOR)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `user_garage` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `vehicle_id` INT NOT NULL,
  `nickname` VARCHAR(100) NULL,
  `vin` VARCHAR(30) NULL,
  `is_primary` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles_master`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 7. REPUESTOS AUTOMOTRICES (CATÁLOGO DE PUBLICACIONES)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `parts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `seller_id` INT NOT NULL,
  `category_id` INT NOT NULL,
  `sku` VARCHAR(60) NOT NULL,
  `oem_number` VARCHAR(80) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `condition_type` ENUM('NEW_OEM', 'NEW_AFTERMARKET', 'USED') NOT NULL DEFAULT 'NEW_OEM',
  `brand` VARCHAR(100) NOT NULL,
  `price` DECIMAL(12,2) NOT NULL,
  `discount_percent` INT NOT NULL DEFAULT 0,
  `stock` INT NOT NULL DEFAULT 0,
  `min_stock_alert` INT NOT NULL DEFAULT 3,
  `image_url` VARCHAR(500) NULL,
  `weight_kg` DECIMAL(6,2) DEFAULT 1.50,
  `dimensions` VARCHAR(80) DEFAULT '25x20x15 cm',
  `status` ENUM('ACTIVE', 'PAUSED', 'BANNED') NOT NULL DEFAULT 'ACTIVE',
  `warranty_months` INT NOT NULL DEFAULT 6,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 8. TABLA DE COMPATIBILIDAD REPUESTO <-> VEHÍCULO
-- =============================================================================
CREATE TABLE IF NOT EXISTS `part_compatibility` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `part_id` INT NOT NULL,
  `vehicle_id` INT NOT NULL,
  `notes` VARCHAR(200) NULL,
  UNIQUE KEY `uk_part_vehicle` (`part_id`, `vehicle_id`),
  FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles_master`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 9. FAVORITOS DEL COMPRADOR
-- =============================================================================
CREATE TABLE IF NOT EXISTS `favorites` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `part_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_user_part` (`user_id`, `part_id`),
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 10. PREGUNTAS TÉCNICAS Y RESPUESTAS EN PUBLICACIONES
-- =============================================================================
CREATE TABLE IF NOT EXISTS `questions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `part_id` INT NOT NULL,
  `buyer_id` INT NOT NULL,
  `question_text` TEXT NOT NULL,
  `answer_text` TEXT NULL,
  `answered_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`buyer_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 11. ÓRDENES DE COMPRA (CABECERA)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_number` VARCHAR(40) NOT NULL UNIQUE,
  `buyer_id` INT NOT NULL,
  `shipping_address_json` TEXT NOT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL,
  `tax_amount` DECIMAL(12,2) NOT NULL,
  `shipping_cost` DECIMAL(12,2) NOT NULL,
  `platform_fee` DECIMAL(12,2) NOT NULL,
  `total_amount` DECIMAL(12,2) NOT NULL,
  `status` ENUM('PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'DISPUTED', 'REFUNDED') NOT NULL DEFAULT 'PAID',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`buyer_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 12. ÍTEMS DE ÓRDENES DE COMPRA (DETALLE Y LOGÍSTICA POR VENDEDOR)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `part_id` INT NOT NULL,
  `seller_id` INT NOT NULL,
  `part_name` VARCHAR(180) NOT NULL,
  `oem_number` VARCHAR(80) NOT NULL,
  `quantity` INT NOT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL,
  `item_status` ENUM('PAID', 'PREPARING', 'SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'RETURN_REQUESTED', 'REFUNDED') NOT NULL DEFAULT 'PAID',
  `tracking_number` VARCHAR(80) NULL,
  `carrier_name` VARCHAR(80) NULL,
  `shipped_at` TIMESTAMP NULL,
  `delivered_at` TIMESTAMP NULL,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`),
  FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 13. PAGOS Y TRANSACCIONES FINANCIERAS
-- =============================================================================
CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `transaction_code` VARCHAR(60) NOT NULL UNIQUE,
  `payment_method` ENUM('CREDIT_CARD', 'DEBIT_CARD', 'BANK_TRANSFER') NOT NULL DEFAULT 'CREDIT_CARD',
  `card_holder` VARCHAR(120) NULL,
  `card_last4` VARCHAR(4) NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `status` ENUM('APPROVED', 'REJECTED', 'REFUNDED') NOT NULL DEFAULT 'APPROVED',
  `invoice_number` VARCHAR(60) NOT NULL,
  `paid_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 14. RESEÑAS Y CALIFICACIONES POST-VENTA
-- =============================================================================
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `part_id` INT NOT NULL,
  `buyer_id` INT NOT NULL,
  `seller_id` INT NOT NULL,
  `rating` INT NOT NULL,
  `comment` TEXT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`part_id`) REFERENCES `parts`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`buyer_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 15. DISPUTAS, DEVOLUCIONES Y RECLAMOS DE GARANTÍA
-- =============================================================================
CREATE TABLE IF NOT EXISTS `disputes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `order_item_id` INT NULL,
  `buyer_id` INT NOT NULL,
  `seller_id` INT NOT NULL,
  `reason` VARCHAR(150) NOT NULL,
  `description` TEXT NOT NULL,
  `seller_response` TEXT NULL,
  `status` ENUM('OPEN', 'SELLER_RESPONDED', 'RESOLVED_REFUND', 'RESOLVED_RELEASED') NOT NULL DEFAULT 'OPEN',
  `admin_resolution_notes` TEXT NULL,
  `resolved_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` TIMESTAMP NULL,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`buyer_id`) REFERENCES `users`(`id`),
  FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 16. SOLICITUDES DE RETIRO DE FONDOS (PAYOUTS VENDEDOR)
-- =============================================================================
CREATE TABLE IF NOT EXISTS `payout_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `seller_id` INT NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `bank_info` VARCHAR(200) NOT NULL,
  `status` ENUM('PENDING', 'PAID', 'REJECTED') NOT NULL DEFAULT 'PAID',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`seller_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- DATOS SEMILLA (SEED DATA) PARA EL MVP
-- =============================================================================

-- 1. Configuración inicial de la plataforma
INSERT IGNORE INTO `platform_settings` (`id`, `commission_rate`, `base_shipping_cost`, `tax_rate`, `support_email`)
VALUES (1, 10.00, 15.00, 19.00, 'soporte@autopartsmvp.com');

-- 2. Usuarios de prueba (Contraseña universal demo: 123456)
INSERT IGNORE INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `status`, `shop_name`, `tax_id`, `phone`, `city`, `warranty_policy`, `verified_seller`, `balance`, `created_at`) VALUES
(1, 'Admin Principal', 'admin@autoparts.com', '$2a$10$YrJ2wYC8uiro/jKhI3lAe.rEAEnvcnC7lKFID.EWbQE.7Hs84LFH6', 'ADMIN', 'ACTIVE', 'Administración Central AutoParts', '76.000.001-0', '+56 9 8000 1000', 'Santiago', 'Supervisión integral de garantías y arbitraje del marketplace.', 1, 0.00, '2026-01-10 09:00:00'),
(2, 'Carlos Mendoza (ProMotor)', 'vendedor@autoparts.com', '$2a$10$1kk/WxUflKQaNGvPMVxcbOjORmiRgnyPlmGNP1h3/RQLr42IW4o.2', 'SELLER', 'ACTIVE', 'Repuestos ProMotor Chile & Latam', '76.543.210-K', '+56 9 9123 4567', 'Santiago', 'Garantía directa de 6 a 12 meses por defectos de fábrica presentando número de serie o factura. Cambio inmediato en 48h por incompatibilidad verificada por VIN.', 1, 845.50, '2026-01-15 10:30:00'),
(3, 'Nicolás Rojas (Comprador)', 'comprador@autoparts.com', '$2a$10$kz0ZGphFhyO6EBF5r4HGH.N8cXW9dGyWTB4DKEsvxQuuqygTuhHuS', 'BUYER', 'ACTIVE', NULL, '18.456.789-2', '+56 9 7654 3210', 'Providencia, Santiago', NULL, 0, 0.00, '2026-02-01 14:20:00'),
(4, 'Roberto San Martín', 'desarmaduria@autoparts.com', '$2a$10$HPHMq36WRkMqpoo6FSdmVexBbyHJlqBZCZSSOI/7aEkuDhVqOVBTK', 'SELLER', 'PENDING_VERIFICATION', 'Desarmaduría & Importadora San Martín', '77.888.999-1', '+56 9 6543 9876', 'Concepción', 'Garantía de funcionamiento de 90 días en repuestos usados seleccionados e importados desde Japón.', 0, 210.00, '2026-03-05 11:15:00'),
(5, 'Taller Mecánico Multiservicio Sur', 'taller.mecanico@autoparts.com', '$2a$10$nUsljyNug/BiNkJVLDpV5OOgGlRJoZIAbb.P1sCHD/F0KwGG7RPwK', 'BUYER', 'ACTIVE', 'Servicio Automotriz Multiservicio Sur', '78.111.222-3', '+56 9 5432 1098', 'Temuco', NULL, 0, 0.00, '2026-03-12 16:40:00');

-- 3. Direcciones de envío
INSERT IGNORE INTO `addresses` (`id`, `user_id`, `label`, `recipient_name`, `street`, `city`, `state`, `zip_code`, `phone`, `is_default`) VALUES
(1, 3, 'Casa / Garaje Personal', 'Nicolás Rojas', 'Av. Nueva Providencia 1860, Depto 704', 'Santiago', 'Región Metropolitana', '7500000', '+56 9 7654 3210', 1),
(2, 3, 'Taller Mecánico de Confianza', 'Nicolás Rojas (Recepción Taller MasterAuto)', 'Av. 10 de Julio Huamachuco 645, Local B', 'Santiago Centro', 'Región Metropolitana', '8330000', '+56 9 8877 6655', 0),
(3, 5, 'Bodega Recepción Repuestos', 'Jefe de Taller - Multiservicio Sur', 'Av. Caupolicán 1420, Galpón 3', 'Temuco', 'Región de La Araucanía', '4780000', '+56 9 5432 1098', 1);

-- 4. Categorías principales
INSERT IGNORE INTO `categories` (`id`, `name`, `slug`, `parent_id`, `description`, `icon`, `is_active`) VALUES
(1, 'Frenos', 'frenos', NULL, 'Pastillas cerámicas, discos ventilados, cálipers, bombas de freno y sensores ABS', 'disc', 1),
(2, 'Motor y Distribución', 'motor-distribucion', NULL, 'Kits de distribución, bombas de agua, correas, empaquetaduras, filtros e inyectores', 'cog', 1),
(3, 'Suspensión y Dirección', 'suspension-direccion', NULL, 'Amortiguadores a gas, bandejas, axiales, terminales de dirección y rodamientos de masa', 'sliders', 1),
(4, 'Sistema Eléctrico', 'sistema-electrico', NULL, 'Alternadores, motores de partida, bujías de iridio, bobinas de encendido y sensores OEM', 'zap', 1),
(5, 'Transmisión y Embrague', 'transmision-embrague', NULL, 'Kits de embrague completos, volantes bimasa, homocinéticas y retenes de caja', 'settings', 1),
(6, 'Carrocería y Refrigeración', 'carroceria-refrigeracion', NULL, 'Radiadores de aluminio, electroventiladores, termostatos, ópticos y parachoques', 'shield', 1);

-- 5. Catálogo Maestro de Vehículos (`vehicles_master`)
INSERT IGNORE INTO `vehicles_master` (`id`, `make`, `model`, `year_from`, `year_to`, `engine`) VALUES
(1, 'Toyota', 'Hilux', 2016, 2024, '2.8L 1GD-FTV Turbo Diesel'),
(2, 'Toyota', 'Corolla', 2018, 2024, '1.8L 2ZR-FE Dual VVT-i'),
(3, 'Chevrolet', 'Silverado', 2017, 2023, '5.3L V8 EcoTec3'),
(4, 'Nissan', 'NP300 Frontier', 2016, 2024, '2.3L YS23DDTT Twin-Turbo Diesel'),
(5, 'Volkswagen', 'Amarok', 2015, 2023, '2.0L BiTDI 4Motion'),
(6, 'Ford', 'Ranger', 2016, 2023, '3.2L Duratorq TDCi Puma'),
(7, 'Hyundai', 'Tucson', 2017, 2023, '2.0L Nu MPI DOHC'),
(8, 'Mazda', 'Mazda 3', 2019, 2024, '2.0L Skyactiv-G'),
(9, 'Chevrolet', 'Sail', 2016, 2023, '1.5L L2B DOHC'),
(10, 'Nissan', 'Versa', 2020, 2024, '1.6L HR16DE');

-- 6. Garaje del Comprador (`user_garage`)
INSERT IGNORE INTO `user_garage` (`id`, `user_id`, `vehicle_id`, `nickname`, `vin`, `is_primary`, `created_at`) VALUES
(1, 3, 1, 'La Indestructible (Hilux 4x4 Trabajo)', '8AJBA3CD601928374', 1, '2026-02-02 10:00:00'),
(2, 3, 2, 'Corolla Familiar Sedán', '9BRBU4EE805647382', 0, '2026-02-10 18:15:00'),
(3, 5, 4, 'Camioneta Asistencia Ruta NP300', '3N6AD33A508172635', 1, '2026-03-14 09:30:00');

-- 7. Repuestos (`parts`) - Incluye ítems OEM, Aftermarket, Usados y 2 con Stock Crítico (<= 2)
INSERT IGNORE INTO `parts` (
  `id`, `seller_id`, `category_id`, `sku`, `oem_number`, `name`, `description`,
  `condition_type`, `brand`, `price`, `discount_percent`, `stock`, `min_stock_alert`,
  `image_url`, `weight_kg`, `dimensions`, `status`, `warranty_months`, `created_at`
) VALUES
(
  1, 2, 1, 'BRM-HILUX-04465', '04465-0K360',
  'Juego Pastillas de Freno Delanteras Cerámicas Brembo Heavy Duty',
  'Compuesto cerámico de alto rendimiento diseñado para camionetas de carga y uso mixto. Incluye láminas antirruido (shims) multicapa y sensor acústico de desgaste. Frenado estable en frío y alta temperatura sin cristalización.',
  'NEW_AFTERMARKET', 'Brembo', 68.00, 10, 14, 4,
  '/assets/parts/pastillas-freno.jpg',
  2.10, '18x14x9 cm', 'ACTIVE', 12, '2026-01-20 11:00:00'
),
(
  2, 2, 1, 'BSH-DISC-43512', '43512-0K120',
  'Par Discos de Freno Ventilados Delanteros Bosch High Carbon',
  'Par de discos ventilados con aleación de alto carbono que maximiza la disipación térmica y evita alabeos o vibraciones en el volante. Recubrimiento anticorrosivo Geomet listo para instalar sin necesidad de desengrasado previo.',
  'NEW_OEM', 'Bosch', 125.00, 5, 8, 3,
  '/assets/parts/discos-freno.jpg',
  14.50, '35x35x14 cm', 'ACTIVE', 12, '2026-01-21 12:30:00'
),
(
  3, 2, 2, 'GTS-KIT-1GD28', '13568-09131',
  'Kit Distribución Completo + Tensor Hidráulico + Bomba de Agua Gates',
  'Kit completo de sincronización para motores diésel de alto torque. Incluye correa reforzada con fibra de aramida HNBR, rodamiento tensor japonés NTN, polea guía y bomba de agua con empaque metálico.',
  'NEW_OEM', 'Gates', 189.00, 15, 2, 4,
  '/assets/parts/kit-distribucion.jpg',
  4.20, '32x26x18 cm', 'ACTIVE', 12, '2026-01-24 09:45:00'
),
(
  4, 2, 3, 'KYB-EXCELG-3414', '48510-09A90',
  'Amortiguador Delantero Gas Presurizado KYB Excel-G (Unidad)',
  'Amortiguador bitubo presurizado con nitrógeno que restaura el control original de fábrica del vehículo. Vástago cromado de triple labio y válvulas calibradas para caminos exigentes de Latinoamérica.',
  'NEW_OEM', 'KYB', 94.00, 0, 10, 4,
  '/assets/parts/amortiguador.jpg',
  5.30, '58x16x16 cm', 'ACTIVE', 12, '2026-01-28 15:20:00'
),
(
  5, 2, 4, 'NGK-IRIDIUM-90919', '90919-01275',
  'Set 4 Bujías Iridium IX NGK Japonesas Larga Duración',
  'Electrodo central de iridio soldado por láser de 0.6mm para una chispa concentrada, mejor arranque en frío, menor consumo de combustible y reducción de emisiones. Vida útil estimada de 80.000 km.',
  'NEW_OEM', 'NGK', 52.00, 10, 22, 5,
  '/assets/parts/bujias.jpg',
  0.40, '12x10x5 cm', 'ACTIVE', 6, '2026-02-02 10:10:00'
),
(
  6, 2, 5, 'VAL-CLUTCH-31210', '31210-0K280',
  'Kit de Embrague Reforzado 3 Piezas Valeo (Prensa + Disco + Rodamiento)',
  'Sistema de transmisión de torque original Valeo con forros orgánicos de baja fricción y amortiguador torsional reforzado. Ideal para vehículos sometidos a carga pesada o remolque.',
  'NEW_OEM', 'Valeo', 265.00, 12, 1, 3,
  '/assets/parts/kit-embrague.jpg',
  11.80, '40x40x15 cm', 'ACTIVE', 12, '2026-02-05 16:00:00'
),
(
  7, 2, 4, 'DNS-ALT-27060', '27060-0L190',
  'Alternador Original Denso 12V 130A con Polea Embrague OAP',
  'Alternador genuino Denso de primera monta (OEM). Regulador electrónico integrado y bobinado de alta eficiencia para soportar equipamiento eléctrico adicional sin caída de tensión.',
  'NEW_OEM', 'Denso', 310.00, 0, 5, 2,
  '/assets/parts/alternador.jpg',
  6.70, '26x24x22 cm', 'ACTIVE', 12, '2026-02-09 11:30:00'
),
(
  8, 2, 6, 'DNS-RAD-16400', '16400-0L360',
  'Radiador de Agua Aluminio Brazado Denso Heavy Cooling',
  'Núcleo de aluminio de alta densidad con estanques de poliamida reforzada con fibra de vidrio (PA66-GF30). Sometido a pruebas de estanqueidad a alta presión.',
  'NEW_AFTERMARKET', 'Denso', 175.00, 8, 7, 3,
  '/assets/parts/radiador.jpg',
  6.90, '78x62x14 cm', 'ACTIVE', 12, '2026-02-12 13:15:00'
),
(
  9, 2, 2, 'BSH-FILT-KIT01', '90915-YZZD2',
  'Pack Mantención Filtros Bosch (Aceite + Aire Motor + Combustible + Cabina)',
  'Kit integral de filtración para mantención preventiva de 10.000 o 20.000 km. Papel microporoso impregnado en resina fenólica con retención de partículas del 99.4% y válvula antirretorno de silicona.',
  'NEW_OEM', 'Bosch', 46.00, 5, 30, 6,
  '/assets/parts/filtro-aceite.jpg',
  1.80, '30x25x20 cm', 'ACTIVE', 6, '2026-02-16 09:00:00'
),
(
  10, 4, 4, 'DSM-OPT-81110', '81110-0K610',
  'Foco Óptico Delantero Derecho Original LED Proyector (Usado Seleccionado)',
  'Óptico original Koito desmontado de vehículo con 18.000 km. Todas sus patas de fijación intactas, acrílico pulido con sellador UV y balastro LED probado en banco.',
  'USED', 'Koito OEM Toyota', 215.00, 0, 2, 2,
  '/assets/parts/foco-led.jpg',
  4.10, '64x32x30 cm', 'ACTIVE', 3, '2026-03-06 14:00:00'
),
(
  11, 2, 3, 'KYB-COR-339114', '48520-02E90',
  'Juego 2 Amortiguadores Delanteros KYB Excel-G Sedán Confort',
  'Par de amortiguadores delanteros (izquierdo y derecho) diseñados para sedanes urbanos y de carretera. Elimina el cabeceo en frenadas de emergencia y mejora el agarre en curva.',
  'NEW_OEM', 'KYB', 148.00, 10, 9, 3,
  '/assets/parts/amortiguadores-par.jpg',
  8.40, '56x28x18 cm', 'ACTIVE', 12, '2026-02-20 17:45:00'
),
(
  12, 4, 2, 'BSH-INJ-23670', '23670-0E010',
  'Inyector Common Rail Denso Original Reacondicionado con Carta de Flujo',
  'Inyector diésel piezoeléctrico calibrado en banco oficial con código QR de compensación IMA incluido. Incluye golilla parallamas de cobre nueva y o-ring vitón.',
  'USED', 'Denso', 195.00, 0, 6, 2,
  '/assets/parts/inyector.jpg',
  0.85, '22x10x8 cm', 'ACTIVE', 6, '2026-03-08 10:20:00'
);

-- 8. Compatibilidades Repuesto <-> Vehículo (`part_compatibility`)
INSERT IGNORE INTO `part_compatibility` (`id`, `part_id`, `vehicle_id`, `notes`) VALUES
(1, 1, 1, 'Calce directo cáliper de 4 pistones Hilux 2.8GD 4x2 y 4x4'),
(2, 1, 4, 'Compatible con versión doble cabina freno delantero 320mm'),
(3, 1, 6, 'Aplica para versiones XLT y Limited'),
(4, 2, 1, 'Diámetro 319mm, 6 pernos, ventilado original'),
(5, 2, 6, 'Compatible con maza de 6 pernos estándar'),
(6, 3, 1, 'Motor 1GD-FTV 2.8L y 2GD-FTV 2.4L (incluye tensor hidráulico)'),
(7, 3, 5, 'Compatible con distribución TDI 2.0 BiTurbo'),
(8, 4, 1, 'Suspensión delantera independiente espiral reforzado'),
(9, 4, 4, 'Aplica eje delantero ambos lados (requiere 2 unidades para el eje)'),
(10, 4, 6, 'Calce OEM sin modificaciones'),
(11, 5, 2, 'Juego exacto de 4 bujías para motor 1.8L 2ZR-FE'),
(12, 5, 7, 'Aplica motor 2.0L gasolina multipunto'),
(13, 5, 8, 'Compatible con motor Skyactiv-G 2.0'),
(14, 5, 9, 'Compatible con motor 1.5L DOHC 16V'),
(15, 5, 10, 'Calce original motor HR16DE 1.6L'),
(16, 6, 1, 'Caja manual de 6 velocidades RC60 / RC61F'),
(17, 6, 4, 'Caja manual de 6 marchas diésel'),
(18, 7, 1, 'Conector ovalado de 4 pines regulador inteligente'),
(19, 7, 2, 'Compatible según código OEM de alternador Denso'),
(20, 8, 1, 'Para transmisión manual y automática (incluye enfriador inferior)'),
(21, 8, 5, 'Versión alta capacidad de enfriamiento'),
(22, 9, 1, 'Pack completo 4 filtros para mantención 10.000/20.000 km'),
(23, 9, 2, 'Aplica filtro de aceite y cabina equivalentes OEM'),
(24, 10, 1, 'Lado copiloto (RH) versiones SRV / Conquest con proyector LED'),
(25, 11, 2, 'Eje delantero completo para Corolla 2018-2024'),
(26, 11, 8, 'Compatible con plataforma sedán delantera'),
(27, 11, 10, 'Calce directo suspensión McPherson'),
(28, 12, 1, 'Motor 2.8L 1GD-FTV Euro 5 / Euro 6 con código de calibración');

-- 9. Favoritos (`favorites`)
INSERT IGNORE INTO `favorites` (`id`, `user_id`, `part_id`, `created_at`) VALUES
(1, 3, 1, '2026-03-01 19:00:00'),
(2, 3, 3, '2026-03-02 20:15:00'),
(3, 3, 5, '2026-03-05 11:40:00'),
(4, 3, 11, '2026-03-10 15:10:00');

-- 10. Preguntas Técnicas (`questions`)
INSERT IGNORE INTO `questions` (`id`, `part_id`, `buyer_id`, `question_text`, `answer_text`, `answered_at`, `created_at`) VALUES
(
  1, 1, 3,
  'Hola, ¿estas pastillas Brembo sirven para una Toyota Hilux 2.8 SRV 4x4 año 2021 con freno de disco delantero de 319mm? ¿Incluyen las lainas antirruido?',
  '¡Hola Nicolás! Sí, calzan 100% directo en tu Hilux 2.8 SRV 2021 con cálipers Sumitomo para disco de 319mm. Vienen en caja sellada con sus lainas (shims) térmicas y grasa cerámica de montaje. Tenemos stock para despacho hoy mismo.',
  '2026-02-18 11:25:00', '2026-02-18 10:50:00'
),
(
  2, 3, 5,
  'Estimados, ¿la bomba de agua del kit Gates viene con turbina metálica o plástica? Necesito instalarla en una camioneta de flota minera.',
  'Hola, la bomba de agua incluida en este kit original Gates trae impulsor (turbina) de fundición metálica balanceada y sello mecánico de carburo de silicio, ideal para trabajo pesado en faena.',
  '2026-03-15 16:10:00', '2026-03-15 15:05:00'
),
(
  3, 6, 3,
  'Hola, veo que queda solo 1 unidad del kit de embrague Valeo. ¿Incluye el rodamiento de empuje hidráulico o mecánico para la caja de 6 velocidades?',
  NULL,
  NULL, '2026-04-10 09:30:00'
),
(
  4, 11, 3,
  '¿El valor publicado corresponde al par de amortiguadores delanteros para el Toyota Corolla 2020 o es precio unitario?',
  '¡Hola! En esta publicación (SKU KYB-COR-339114) el valor incluye el PAR completo (mano izquierda + mano derecha) japoneses KYB Excel-G con 12 meses de garantía.',
  '2026-03-22 14:40:00', '2026-03-22 13:15:00'
);

-- 11. Órdenes de Compra (`orders`)
INSERT IGNORE INTO `orders` (
  `id`, `order_number`, `buyer_id`, `shipping_address_json`,
  `subtotal`, `tax_amount`, `shipping_cost`, `platform_fee`, `total_amount`, `status`, `created_at`
) VALUES
(
  1, 'ORD-2026-000101', 3,
  '{"label":"Casa / Garaje Personal","recipient_name":"Nicolás Rojas","street":"Av. Nueva Providencia 1860, Depto 704","city":"Santiago","state":"Región Metropolitana","zip_code":"7500000","phone":"+56 9 7654 3210"}',
  186.20, 35.38, 15.00, 18.62, 236.58, 'DELIVERED', '2026-02-25 14:30:00'
),
(
  2, 'ORD-2026-000102', 3,
  '{"label":"Taller Mecánico de Confianza","recipient_name":"Nicolás Rojas (Recepción Taller MasterAuto)","street":"Av. 10 de Julio Huamachuco 645, Local B","city":"Santiago Centro","state":"Región Metropolitana","zip_code":"8330000","phone":"+56 9 8877 6655"}',
  180.00, 34.20, 15.00, 18.00, 229.20, 'SHIPPED', '2026-04-05 11:15:00'
),
(
  3, 'ORD-2026-000103', 3,
  '{"label":"Taller Mecánico de Confianza","recipient_name":"Nicolás Rojas (Recepción Taller MasterAuto)","street":"Av. 10 de Julio Huamachuco 645, Local B","city":"Santiago Centro","state":"Región Metropolitana","zip_code":"8330000","phone":"+56 9 8877 6655"}',
  215.00, 40.85, 15.00, 21.50, 270.85, 'DISPUTED', '2026-03-28 17:45:00'
),
(
  4, 'ORD-2026-000104', 5,
  '{"label":"Bodega Recepción Repuestos","recipient_name":"Jefe de Taller - Multiservicio Sur","street":"Av. Caupolicán 1420, Galpón 3","city":"Temuco","state":"Región de La Araucanía","zip_code":"4780000","phone":"+56 9 5432 1098"}',
  188.00, 35.72, 15.00, 18.80, 238.72, 'PAID', '2026-04-12 09:20:00'
);

-- 12. Ítems de Órdenes (`order_items`)
INSERT IGNORE INTO `order_items` (
  `id`, `order_id`, `part_id`, `seller_id`, `part_name`, `oem_number`,
  `quantity`, `unit_price`, `subtotal`, `item_status`, `tracking_number`, `carrier_name`, `shipped_at`, `delivered_at`
) VALUES
(
  1, 1, 1, 2,
  'Juego Pastillas de Freno Delanteras Cerámicas Brembo Heavy Duty', '04465-0K360',
  1, 61.20, 61.20, 'DELIVERED', 'CHX-998811223', 'Chilexpress Prioritario',
  '2026-02-26 09:00:00', '2026-02-27 16:40:00'
),
(
  2, 1, 2, 2,
  'Par Discos de Freno Ventilados Delanteros Bosch High Carbon', '43512-0K120',
  1, 125.00, 125.00, 'DELIVERED', 'CHX-998811223', 'Chilexpress Prioritario',
  '2026-02-26 09:00:00', '2026-02-27 16:40:00'
),
(
  3, 2, 5, 2,
  'Set 4 Bujías Iridium IX NGK Japonesas Larga Duración', '90919-01275',
  1, 46.80, 46.80, 'IN_TRANSIT', 'SKN-445566778', 'Starken Cargo Automotriz',
  '2026-04-06 10:30:00', NULL
),
(
  4, 2, 11, 2,
  'Juego 2 Amortiguadores Delanteros KYB Excel-G Sedán Confort', '48520-02E90',
  1, 133.20, 133.20, 'IN_TRANSIT', 'SKN-445566778', 'Starken Cargo Automotriz',
  '2026-04-06 10:30:00', NULL
),
(
  5, 3, 10, 4,
  'Foco Óptico Delantero Derecho Original LED Proyector (Usado Seleccionado)', '81110-0K610',
  1, 215.00, 215.00, 'RETURN_REQUESTED', 'BLU-773311990', 'BlueExpress',
  '2026-03-29 12:00:00', '2026-03-31 15:20:00'
),
(
  6, 4, 4, 2,
  'Amortiguador Delantero Gas Presurizado KYB Excel-G (Unidad)', '48510-09A90',
  2, 94.00, 188.00, 'PREPARING', NULL, NULL,
  NULL, NULL
);

-- 13. Pagos y Comprobantes (`payments`)
INSERT IGNORE INTO `payments` (
  `id`, `order_id`, `transaction_code`, `payment_method`, `card_holder`, `card_last4`,
  `amount`, `status`, `invoice_number`, `paid_at`
) VALUES
(1, 1, 'TXN-AP-20260225-8821', 'CREDIT_CARD', 'NICOLAS ROJAS', '4532', 236.58, 'APPROVED', 'FAC-EL-000981', '2026-02-25 14:31:00'),
(2, 2, 'TXN-AP-20260405-9104', 'DEBIT_CARD', 'NICOLAS ROJAS', '8819', 229.20, 'APPROVED', 'FAC-EL-001042', '2026-04-05 11:16:00'),
(3, 3, 'TXN-AP-20260328-7740', 'CREDIT_CARD', 'NICOLAS ROJAS', '4532', 270.85, 'APPROVED', 'FAC-EL-001015', '2026-03-28 17:46:00'),
(4, 4, 'TXN-AP-20260412-9932', 'BANK_TRANSFER', 'MULTISERVICIO SUR SPA', '0092', 238.72, 'APPROVED', 'FAC-EL-001089', '2026-04-12 09:22:00');

-- 14. Reseñas Verificadas (`reviews`)
INSERT IGNORE INTO `reviews` (
  `id`, `order_id`, `part_id`, `buyer_id`, `seller_id`, `rating`, `comment`, `created_at`
) VALUES
(
  1, 1, 1, 3, 2, 5,
  'Excelente juego de pastillas Brembo. El filtro por Mi Garaje confirmó compatibilidad exacta con mi Hilux 2.8 2021. Cero ruidos al frenar y despacho rapidísimo en menos de 48 horas.',
  '2026-03-01 18:00:00'
),
(
  2, 1, 2, 3, 2, 5,
  'Discos Bosch High Carbon 100% originales en su caja sellada con holograma. Se instalaron junto con las pastillas y desapareció por completo la vibración del pedal.',
  '2026-03-01 18:05:00'
);

-- 15. Disputas y Garantías (`disputes`)
INSERT IGNORE INTO `disputes` (
  `id`, `order_id`, `order_item_id`, `buyer_id`, `seller_id`,
  `reason`, `description`, `seller_response`, `status`,
  `admin_resolution_notes`, `resolved_by`, `created_at`, `resolved_at`
) VALUES
(
  1, 3, 5, 3, 4,
  'Conector eléctrico incompatible con versión SRV 2021',
  'El óptico llegó en buen estado estético pero el arnés principal trae pinout de 6 pines (versión halógena adaptada) en lugar del conector original de 8 pines para DRL LED de mi Hilux SRV.',
  'Hola Nicolás, revisamos nuestro inventario y efectivamente por error de bodega se despachó el código terminado en 0K590 en vez del 0K610 full LED. Aceptamos devolución inmediata sin costo o reembolso total.',
  'SELLER_RESPONDED',
  NULL, NULL, '2026-04-02 10:15:00', NULL
),
(
  2, 1, 1, 3, 2,
  'Consulta sobre sello de caja abierta en transporte',
  'La caja exterior de transporte llegó con una esquina abollada por el courier, abrí caso preventivo antes de instalar para respaldar garantía.',
  'Estimado cliente, dejamos constancia fotográfica y activamos extensión de garantía directa por 12 meses. Si los sensores y pastillas están intactos puede instalar con total tranquilidad.',
  'RESOLVED_RELEASED',
  'El comprador confirmó tras la instalación que el repuesto funcionó perfectamente y autorizó liberar los fondos al vendedor.',
  1, '2026-02-27 19:00:00', '2026-03-01 12:00:00'
);

-- 16. Solicitudes de Retiro de Fondos (`payout_requests`)
INSERT IGNORE INTO `payout_requests` (`id`, `seller_id`, `amount`, `bank_info`, `status`, `created_at`) VALUES
(1, 2, 450.00, 'Banco de Chile - Cta Cte N° 00-192-83746-09 (Repuestos ProMotor SpA)', 'PAID', '2026-03-15 17:00:00'),
(2, 2, 320.00, 'Banco de Chile - Cta Cte N° 00-192-83746-09 (Repuestos ProMotor SpA)', 'PENDING', '2026-04-11 12:30:00');
