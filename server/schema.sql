-- Hostinger MySQL / MariaDB schema for barber studio & reservations
-- Safe to run multiple times (uses IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS studio_config (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  config_json LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservations (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  code VARCHAR(24) NOT NULL UNIQUE,
  service_id VARCHAR(64) NOT NULL,
  addon_ids_json TEXT NOT NULL,
  barber_id VARCHAR(64) NOT NULL,
  assigned_barber_id VARCHAR(64) NOT NULL,
  date VARCHAR(10) NOT NULL,
  time VARCHAR(8) NOT NULL,
  duration_min INT UNSIGNED NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  customer_name VARCHAR(160) NOT NULL,
  customer_phone VARCHAR(64) NOT NULL,
  customer_email VARCHAR(190) NOT NULL,
  drink VARCHAR(80) NOT NULL DEFAULT 'Espresso',
  notes TEXT NOT NULL,
  admin_note TEXT NULL,
  sms_reminder TINYINT(1) NOT NULL DEFAULT 1,
  email_reminder TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('pending', 'confirmed', 'rejected', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_res_date_barber (date, assigned_barber_id),
  INDEX idx_res_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blocked_slots (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  barber_id VARCHAR(64) NOT NULL,
  date VARCHAR(10) NOT NULL,
  time VARCHAR(8) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_block_date (date, barber_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
