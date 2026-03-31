-- ============================================================
--  VittaCareDB - Sistema Integral de Laboratorio Clínico
--  MySQL 8.0+ / MariaDB 10.6+
-- ============================================================

CREATE DATABASE IF NOT EXISTS VittaCareDB
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE VittaCareDB;

-- ------------------------------------------------------------
-- 1. PACIENTES
-- ------------------------------------------------------------
CREATE TABLE pacientes (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  folio         VARCHAR(20)  NOT NULL UNIQUE,          -- VC-2024-0001
  nombre        VARCHAR(120) NOT NULL,
  edad          TINYINT UNSIGNED NOT NULL,
  sexo          ENUM('M','F','Otro') DEFAULT 'Otro',
  telefono      VARCHAR(20),
  email         VARCHAR(120),
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_folio (folio),
  INDEX idx_nombre (nombre)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. CATEGORÍAS DE ESTUDIOS
-- ------------------------------------------------------------
CREATE TABLE categorias_estudio (
  id            TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(80) NOT NULL UNIQUE           -- Hematología, Química, etc.
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. INVENTARIO DE INSUMOS
-- ------------------------------------------------------------
CREATE TABLE inventario (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(120) NOT NULL,
  descripcion   TEXT,
  unidad        VARCHAR(30) NOT NULL DEFAULT 'pieza',  -- tubo, ml, caja, etc.
  stock_actual  INT NOT NULL DEFAULT 0,
  stock_minimo  INT NOT NULL DEFAULT 5,               -- alerta de bajo stock
  costo_unitario DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. ESTUDIOS
-- ------------------------------------------------------------
CREATE TABLE estudios (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  categoria_id    TINYINT UNSIGNED NOT NULL,
  nombre          VARCHAR(150) NOT NULL,
  descripcion     TEXT,
  precio          DECIMAL(10,2) NOT NULL,
  color_tubo      VARCHAR(50)  NOT NULL,              -- Dorado, Morado, Azul, etc.
  hex_tubo        VARCHAR(7)   NOT NULL DEFAULT '#CCCCCC', -- para UI
  insumo_id       INT UNSIGNED NOT NULL,              -- tubo principal
  cantidad_insumo TINYINT UNSIGNED NOT NULL DEFAULT 1,
  tiempo_entrega  VARCHAR(40)  DEFAULT '24 horas',
  activo          BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (categoria_id) REFERENCES categorias_estudio(id) ON UPDATE CASCADE,
  FOREIGN KEY (insumo_id)    REFERENCES inventario(id)         ON UPDATE CASCADE,
  INDEX idx_nombre (nombre)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. VENTAS (POS)
-- ------------------------------------------------------------
CREATE TABLE ventas (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  folio_venta        VARCHAR(20) NOT NULL UNIQUE,    -- VTA-2024-0001
  paciente_id        INT UNSIGNED NOT NULL,
  total_venta        DECIMAL(10,2) NOT NULL,
  pago_cliente       DECIMAL(10,2) NOT NULL,
  cambio             DECIMAL(10,2) GENERATED ALWAYS AS (pago_cliente - total_venta) STORED,
  metodo_pago        ENUM('efectivo','tarjeta','transferencia') DEFAULT 'efectivo',
  status             ENUM('completada','cancelada','pendiente')  DEFAULT 'completada',
  notas              TEXT,
  cajero             VARCHAR(80),
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON UPDATE CASCADE,
  INDEX idx_fecha (created_at),
  INDEX idx_paciente (paciente_id),
  INDEX idx_folio_venta (folio_venta)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. DETALLE DE VENTAS
-- ------------------------------------------------------------
CREATE TABLE detalle_ventas (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  venta_id      INT UNSIGNED NOT NULL,
  estudio_id    INT UNSIGNED NOT NULL,
  precio_unit   DECIMAL(10,2) NOT NULL,
  cantidad      TINYINT UNSIGNED NOT NULL DEFAULT 1,
  subtotal      DECIMAL(10,2) GENERATED ALWAYS AS (precio_unit * cantidad) STORED,
  FOREIGN KEY (venta_id)   REFERENCES ventas(id)   ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (estudio_id) REFERENCES estudios(id) ON UPDATE CASCADE,
  INDEX idx_venta (venta_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. MOVIMIENTOS DE INVENTARIO (trazabilidad)
-- ------------------------------------------------------------
CREATE TABLE movimientos_inventario (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  insumo_id     INT UNSIGNED NOT NULL,
  venta_id      INT UNSIGNED,                        -- NULL si es entrada manual
  tipo          ENUM('entrada','salida') NOT NULL,
  cantidad      INT NOT NULL,
  stock_antes   INT NOT NULL,
  stock_despues INT NOT NULL,
  referencia    VARCHAR(60),                         -- folio o descripción
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (insumo_id) REFERENCES inventario(id) ON UPDATE CASCADE,
  FOREIGN KEY (venta_id)  REFERENCES ventas(id)     ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- DATOS SEMILLA
-- ============================================================

-- Categorías
INSERT INTO categorias_estudio (nombre) VALUES
  ('Hematología'),
  ('Química Clínica'),
  ('Inmunología'),
  ('Microbiología'),
  ('Hormonas'),
  ('Uroanálisis');

-- Insumos
INSERT INTO inventario (nombre, descripcion, unidad, stock_actual, stock_minimo, costo_unitario) VALUES
  ('Tubo Morado EDTA 3ml',    'Anticoagulante EDTA para hematología',   'tubo',    120, 20, 4.50),
  ('Tubo Dorado Gel 5ml',     'Tubo separador de suero con gel',        'tubo',    100, 20, 6.00),
  ('Tubo Azul Citrato 2.7ml', 'Anticoagulante citrato para coagulación','tubo',     80, 10, 5.00),
  ('Tubo Rojo sin aditivo',   'Sin anticoagulante, para serología',     'tubo',     90, 15, 3.50),
  ('Tubo Gris Fluoruro',      'Inhibidor glucolítico para glucosa',     'tubo',     60, 10, 5.50),
  ('Tubo Verde Heparina',     'Anticoagulante heparina',                'tubo',     70, 10, 5.00),
  ('Tira Reactiva Orina',     'Tira de 10 parámetros para uroanálisis', 'pieza',   200, 30, 2.50),
  ('Reactivo HCG',            'Kit de determinación de Gonadotrofina',  'prueba',   50, 10, 18.00),
  ('Reactivo Glucosa',        'Reactivo enzimático para glucosa',       'ml',      500, 50, 0.80),
  ('Reactivo Colesterol',     'Reactivo enzimático colorimétrico',      'ml',      400, 50, 1.20);

-- Estudios
INSERT INTO estudios (categoria_id, nombre, precio, color_tubo, hex_tubo, insumo_id, cantidad_insumo, tiempo_entrega) VALUES
  (1, 'Biometría Hemática Completa', 180.00, 'Morado',  '#7B2FBE', 1, 1, '2 horas'),
  (2, 'Glucosa en Sangre',           95.00,  'Gris',    '#6B7280', 5, 1, '1 hora'),
  (2, 'Colesterol Total',           110.00,  'Dorado',  '#F59E0B', 2, 1, '2 horas'),
  (2, 'Triglicéridos',              110.00,  'Dorado',  '#F59E0B', 2, 1, '2 horas'),
  (2, 'Panel Metabólico Completo',  420.00,  'Dorado',  '#F59E0B', 2, 1, '4 horas'),
  (3, 'Prueba de Embarazo (HCG)',   120.00,  'Dorado',  '#F59E0B', 8, 1, '30 minutos'),
  (5, 'TSH (Tiroides)',             280.00,  'Rojo',    '#EF4444', 4, 1, '24 horas'),
  (5, 'T4 Libre',                  260.00,  'Rojo',    '#EF4444', 4, 1, '24 horas'),
  (6, 'Examen General de Orina',    80.00,  'Amarillo','#EAB308', 7, 1, '1 hora'),
  (1, 'Tiempo de Protrombina (TP)', 150.00, 'Azul',    '#3B82F6', 3, 1, '2 horas');

-- Pacientes de muestra
INSERT INTO pacientes (folio, nombre, edad, sexo, telefono) VALUES
  ('VC-2024-0001', 'María González López',   35, 'F', '8441234567'),
  ('VC-2024-0002', 'Carlos Hernández Ruiz',  48, 'M', '8449876543'),
  ('VC-2024-0003', 'Ana Martínez Torres',    28, 'F', '8445556677');

-- ============================================================
-- VISTAS PARA REPORTES
-- ============================================================

CREATE OR REPLACE VIEW v_reporte_ventas AS
SELECT
  v.id,
  v.folio_venta,
  p.folio        AS folio_paciente,
  p.nombre       AS paciente,
  v.total_venta,
  v.pago_cliente,
  v.cambio,
  v.metodo_pago,
  v.status,
  v.cajero,
  v.created_at,
  DATE(v.created_at)                          AS fecha,
  WEEK(v.created_at, 1)                       AS semana_iso,
  MONTH(v.created_at)                         AS mes,
  YEAR(v.created_at)                          AS anio
FROM ventas v
JOIN pacientes p ON p.id = v.paciente_id;

CREATE OR REPLACE VIEW v_detalle_completo AS
SELECT
  dv.venta_id,
  v.folio_venta,
  p.nombre       AS paciente,
  e.nombre       AS estudio,
  e.color_tubo,
  dv.precio_unit,
  dv.cantidad,
  dv.subtotal,
  v.created_at
FROM detalle_ventas dv
JOIN ventas   v ON v.id = dv.venta_id
JOIN pacientes p ON p.id = v.paciente_id
JOIN estudios  e ON e.id = dv.estudio_id;

-- ============================================================
-- STORED PROCEDURES PARA REPORTES
-- ============================================================

DELIMITER $$

-- Reporte por rango de fechas
CREATE PROCEDURE sp_reporte_rango(
  IN p_fecha_inicio DATE,
  IN p_fecha_fin    DATE
)
BEGIN
  SELECT
    DATE(created_at)          AS fecha,
    COUNT(*)                  AS total_ventas,
    SUM(total_venta)          AS ingreso_total,
    AVG(total_venta)          AS ticket_promedio,
    SUM(cambio)               AS cambio_total
  FROM ventas
  WHERE DATE(created_at) BETWEEN p_fecha_inicio AND p_fecha_fin
    AND status = 'completada'
  GROUP BY DATE(created_at)
  ORDER BY fecha;
END$$

-- Reporte resumen mensual
CREATE PROCEDURE sp_reporte_mensual(
  IN p_anio INT,
  IN p_mes  INT
)
BEGIN
  SELECT
    DATE(v.created_at)        AS fecha,
    COUNT(v.id)               AS num_ventas,
    SUM(v.total_venta)        AS ingresos,
    GROUP_CONCAT(DISTINCT e.nombre ORDER BY e.nombre SEPARATOR ', ') AS estudios_del_dia
  FROM ventas v
  JOIN detalle_ventas dv ON dv.venta_id = v.id
  JOIN estudios e        ON e.id = dv.estudio_id
  WHERE YEAR(v.created_at) = p_anio
    AND MONTH(v.created_at) = p_mes
    AND v.status = 'completada'
  GROUP BY DATE(v.created_at)
  ORDER BY fecha;
END$$

-- Descontar inventario al confirmar venta
CREATE PROCEDURE sp_descontar_inventario(
  IN p_venta_id INT UNSIGNED
)
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE v_insumo_id INT UNSIGNED;
  DECLARE v_cantidad  INT;
  DECLARE v_stock_act INT;

  DECLARE cur CURSOR FOR
    SELECT e.insumo_id, (e.cantidad_insumo * dv.cantidad)
    FROM detalle_ventas dv
    JOIN estudios e ON e.id = dv.estudio_id
    WHERE dv.venta_id = p_venta_id;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  START TRANSACTION;
  OPEN cur;
  read_loop: LOOP
    FETCH cur INTO v_insumo_id, v_cantidad;
    IF done THEN LEAVE read_loop; END IF;

    SELECT stock_actual INTO v_stock_act FROM inventario WHERE id = v_insumo_id FOR UPDATE;

    UPDATE inventario
      SET stock_actual = stock_actual - v_cantidad
    WHERE id = v_insumo_id;

    INSERT INTO movimientos_inventario
      (insumo_id, venta_id, tipo, cantidad, stock_antes, stock_despues, referencia)
    VALUES
      (v_insumo_id, p_venta_id, 'salida', v_cantidad, v_stock_act, v_stock_act - v_cantidad,
       CONCAT('Venta ID:', p_venta_id));
  END LOOP;
  CLOSE cur;
  COMMIT;
END$$

DELIMITER ;
