-- Migración 001: Esquema relacional inicial del Sistema de Boletería Cultural (ADR-005)
-- Nota ADR-008: Todas las fechas de negocio (creación, vencimiento, emisión, registro)
-- las suministra el núcleo a través del puerto Reloj; no se usa NOW() en reglas de negocio.

CREATE TABLE IF NOT EXISTS organizadores (
  id UUID PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  correo VARCHAR(200) NOT NULL UNIQUE,
  contrasena_hash VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS eventos (
  id UUID PRIMARY KEY,
  organizador_id UUID NOT NULL REFERENCES organizadores(id),
  nombre VARCHAR(200) NOT NULL,
  fecha_hora_inicio TIMESTAMPTZ NOT NULL,
  lugar VARCHAR(200) NOT NULL,
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('BORRADOR', 'PUBLICADO', 'CANCELADO'))
);

CREATE INDEX IF NOT EXISTS idx_eventos_estado_fecha
  ON eventos (estado, fecha_hora_inicio);

CREATE TABLE IF NOT EXISTS localidades (
  id UUID PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  nombre VARCHAR(120) NOT NULL,
  aforo INTEGER NOT NULL CHECK (aforo > 0),
  precio_cop INTEGER NOT NULL CHECK (precio_cop >= 0),
  UNIQUE (evento_id, nombre)
);

CREATE INDEX IF NOT EXISTS idx_localidades_evento
  ON localidades (evento_id);

CREATE TABLE IF NOT EXISTS sia_personas (
  documento VARCHAR(50) PRIMARY KEY,
  nombre_completo VARCHAR(180) NOT NULL,
  es_estudiante BOOLEAN NOT NULL DEFAULT FALSE,
  es_egresado BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS reservas (
  id UUID PRIMARY KEY,
  evento_id UUID NOT NULL REFERENCES eventos(id),
  localidad_id UUID NOT NULL REFERENCES localidades(id),
  comprador_documento VARCHAR(50) NOT NULL,
  comprador_correo VARCHAR(200) NOT NULL,
  comprador_celular VARCHAR(30) NOT NULL,
  tipo_publico VARCHAR(30) NOT NULL CHECK (tipo_publico IN ('ESTUDIANTE', 'EGRESADO', 'PUBLICO_GENERAL')),
  cantidad INTEGER NOT NULL CHECK (cantidad BETWEEN 1 AND 4),
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('VIGENTE', 'CONFIRMADA', 'VENCIDA', 'ANULADA')),
  valor_total_cop INTEGER NOT NULL CHECK (valor_total_cop >= 0),
  descuento_aplicado_cop INTEGER NOT NULL DEFAULT 0 CHECK (descuento_aplicado_cop >= 0),
  uso_descuento_sia BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_creacion TIMESTAMPTZ NOT NULL,
  fecha_vencimiento TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reservas_localidad_estado
  ON reservas (localidad_id, estado, fecha_vencimiento);

CREATE INDEX IF NOT EXISTS idx_reservas_comprador_evento
  ON reservas (evento_id, comprador_documento, estado);

CREATE TABLE IF NOT EXISTS pagos (
  id UUID PRIMARY KEY,
  reserva_id UUID NOT NULL REFERENCES reservas(id),
  proveedor VARCHAR(60) NOT NULL,
  referencia_externa VARCHAR(150) NOT NULL UNIQUE,
  valor_cop INTEGER NOT NULL CHECK (valor_cop >= 0),
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('PENDIENTE', 'APROBADO', 'RECHAZADO', 'REEMBOLSADO')),
  fecha_registro TIMESTAMPTZ NOT NULL,
  fecha_actualizacion TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pagos_reserva_estado
  ON pagos (reserva_id, estado);

CREATE TABLE IF NOT EXISTS boletas (
  id UUID PRIMARY KEY,
  reserva_id UUID NOT NULL REFERENCES reservas(id),
  evento_id UUID NOT NULL REFERENCES eventos(id),
  localidad_id UUID NOT NULL REFERENCES localidades(id),
  comprador_documento VARCHAR(50) NOT NULL,
  codigo_unico VARCHAR(120) NOT NULL UNIQUE,
  qr_data_url TEXT NOT NULL,
  fecha_emision TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_boletas_evento_comprador
  ON boletas (evento_id, comprador_documento);

CREATE INDEX IF NOT EXISTS idx_boletas_localidad
  ON boletas (localidad_id);

CREATE TABLE IF NOT EXISTS reembolsos (
  id UUID PRIMARY KEY,
  pago_id UUID NOT NULL REFERENCES pagos(id),
  proveedor VARCHAR(60) NOT NULL,
  referencia_reembolso VARCHAR(150),
  valor_cop INTEGER NOT NULL CHECK (valor_cop >= 0),
  motivo VARCHAR(120) NOT NULL,
  estado VARCHAR(20) NOT NULL CHECK (estado IN ('SOLICITADO', 'COMPLETADO', 'FALLIDO')),
  fecha_solicitud TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reembolsos_pago
  ON reembolsos (pago_id);
