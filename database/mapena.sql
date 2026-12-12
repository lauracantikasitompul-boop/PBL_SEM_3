-- Database MAPENA (Manajemen Peraturan Direktur), untuk MySQL 8
CREATE DATABASE IF NOT EXISTS mapena
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mapena;

-- Akun login (hanya admin)
CREATE TABLE akun (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE admin (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  akun_id INT NOT NULL UNIQUE,
  nama    VARCHAR(100) NOT NULL,
  FOREIGN KEY (akun_id) REFERENCES akun(id) ON DELETE CASCADE
);

CREATE TABLE civitas_akademik (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  nama  VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE
);

CREATE TABLE kategori (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE peraturan (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  nomor             VARCHAR(50)  NOT NULL UNIQUE,
  judul             VARCHAR(255) NOT NULL,
  subjek            VARCHAR(150),
  deskripsi         TEXT,
  tanggal_ditetapkan DATE NOT NULL,
  status            ENUM('aktif','dicabut','diganti') NOT NULL DEFAULT 'aktif',
  jumlah_views      INT UNSIGNED NOT NULL DEFAULT 0,
  kategori_id       INT NOT NULL,
  admin_id          INT NOT NULL,
  FOREIGN KEY (kategori_id) REFERENCES kategori(id),
  FOREIGN KEY (admin_id)    REFERENCES admin(id)
);

CREATE TABLE dokumen_peraturan (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  peraturan_id   INT NOT NULL,
  nama_file      VARCHAR(255) NOT NULL,
  path_file      VARCHAR(500) NOT NULL,
  tanggal_upload DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (peraturan_id) REFERENCES peraturan(id) ON DELETE CASCADE
);

CREATE TABLE riwayat_perubahan (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  peraturan_id INT NOT NULL,
  keterangan   TEXT NOT NULL,
  tanggal      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (peraturan_id) REFERENCES peraturan(id) ON DELETE CASCADE
);

-- "digantikan oleh": satu peraturan bisa digantikan lebih dari satu
CREATE TABLE hubungan_peraturan (
  peraturan_lama_id INT NOT NULL,
  peraturan_baru_id INT NOT NULL,
  tanggal           DATE NOT NULL,
  PRIMARY KEY (peraturan_lama_id, peraturan_baru_id),
  FOREIGN KEY (peraturan_lama_id) REFERENCES peraturan(id) ON DELETE CASCADE,
  FOREIGN KEY (peraturan_baru_id) REFERENCES peraturan(id) ON DELETE CASCADE
);

CREATE TABLE notifikasi (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  peraturan_id INT NOT NULL,
  civitas_id   INT NOT NULL,
  jenis        ENUM('ditambahkan','dicabut','diganti') NOT NULL,
  status_baca  BOOLEAN NOT NULL DEFAULT FALSE,
  dibuat_pada  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (peraturan_id) REFERENCES peraturan(id) ON DELETE CASCADE,
  FOREIGN KEY (civitas_id)   REFERENCES civitas_akademik(id) ON DELETE CASCADE
);

-- Data contoh
-- password_hash di bawah hanya penanda; ganti dengan hasil bcrypt
INSERT INTO akun (username, password_hash) VALUES ('admin', 'GANTI_DENGAN_HASH_BCRYPT');
INSERT INTO admin (akun_id, nama) VALUES (1, 'Admin Hukum');
INSERT INTO civitas_akademik (nama) VALUES ('Laura');
INSERT INTO kategori (nama) VALUES
  ('Kebutuhan Internal'), ('Kebutuhan Eksternal'),
  ('Pedoman Internal'), ('Pedoman Bisnis');
INSERT INTO peraturan (nomor, judul, tanggal_ditetapkan, status, kategori_id, admin_id) VALUES
  ('PD-01/2026', 'Peraturan Akademik', '2026-01-10', 'diganti', 3, 1),
  ('PD-02/2026', 'Akademik Terbaru',   '2026-06-10', 'aktif',   3, 1);
INSERT INTO hubungan_peraturan VALUES (1, 2, '2026-06-10');
INSERT INTO notifikasi (peraturan_id, civitas_id, jenis) VALUES (1, 1, 'diganti');
