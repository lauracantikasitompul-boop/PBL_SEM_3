DROP DATABASE IF EXISTS mapena;
CREATE DATABASE mapena CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mapena;

CREATE TABLE akun (
  id_akun  INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(20)  NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  CONSTRAINT chk_username CHECK (CHAR_LENGTH(username) >= 1)
);

CREATE TABLE admin (
  id_admin INT AUTO_INCREMENT PRIMARY KEY,
  id_akun  INT NOT NULL UNIQUE,
  nip      VARCHAR(30)  NOT NULL UNIQUE,
  nama     VARCHAR(100) NOT NULL,
  email    VARCHAR(100),
  FOREIGN KEY (id_akun) REFERENCES akun(id_akun) ON DELETE CASCADE
);

CREATE TABLE kategori (
  id_kategori   INT AUTO_INCREMENT PRIMARY KEY,
  nama_kategori VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE peraturan (
  id_peraturan    INT AUTO_INCREMENT PRIMARY KEY,
  nomor_peraturan VARCHAR(50)  NOT NULL UNIQUE,
  judul           VARCHAR(255) NOT NULL,
  subjek          VARCHAR(150),
  tanggal_terbit  DATE NOT NULL,
  tanggal_berlaku DATE NOT NULL,
  status          ENUM('aktif','dicabut','diganti') NOT NULL DEFAULT 'aktif',
  jumlah_views    INT UNSIGNED NOT NULL DEFAULT 0,
  id_kategori     INT NOT NULL,
  id_admin        INT NOT NULL,
  FOREIGN KEY (id_kategori) REFERENCES kategori(id_kategori),
  FOREIGN KEY (id_admin)    REFERENCES admin(id_admin)
);

CREATE TABLE dokumen_peraturan (
  id_dokumen   INT AUTO_INCREMENT PRIMARY KEY,
  id_peraturan INT NOT NULL UNIQUE,
  nama_file    VARCHAR(255) NOT NULL,
  path         VARCHAR(500) NOT NULL,
  isi_file     MEDIUMBLOB,
  FOREIGN KEY (id_peraturan) REFERENCES peraturan(id_peraturan) ON DELETE CASCADE
);

CREATE TABLE riwayat_perubahan (
  id_riwayat        INT AUTO_INCREMENT PRIMARY KEY,
  id_peraturan      INT NOT NULL,
  versi             INT NOT NULL,
  tanggal_perubahan DATE NOT NULL,
  keterangan        TEXT,
  status_lama       ENUM('aktif','dicabut','diganti') NULL,
  status_baru       ENUM('aktif','dicabut','diganti') NOT NULL,
  UNIQUE (id_peraturan, versi),
  FOREIGN KEY (id_peraturan) REFERENCES peraturan(id_peraturan) ON DELETE CASCADE
);

CREATE TABLE hubungan_peraturan (
  id_peraturan_lama INT NOT NULL,
  id_peraturan_baru INT NOT NULL,
  jenis_hubungan    VARCHAR(50)  NOT NULL DEFAULT 'digantikan oleh',
  tanggal_efektif   DATE NOT NULL,
  alasan            VARCHAR(255),
  PRIMARY KEY (id_peraturan_lama, id_peraturan_baru),
  FOREIGN KEY (id_peraturan_lama) REFERENCES peraturan(id_peraturan) ON DELETE CASCADE,
  FOREIGN KEY (id_peraturan_baru) REFERENCES peraturan(id_peraturan) ON DELETE CASCADE
);

CREATE TABLE notifikasi (
  id_notifikasi     INT AUTO_INCREMENT PRIMARY KEY,
  id_peraturan      INT NOT NULL,
  jenis             ENUM('ditambahkan','dicabut','diganti') NOT NULL,
  tanggal_notifikasi DATE NOT NULL,
  pesan             VARCHAR(255) NOT NULL,
  FOREIGN KEY (id_peraturan) REFERENCES peraturan(id_peraturan) ON DELETE CASCADE
);

DELIMITER $$

-- 1. Peraturan baru: riwayat versi 1 + notifikasi 'ditambahkan'
CREATE TRIGGER trg_peraturan_ditambahkan
AFTER INSERT ON peraturan
FOR EACH ROW
BEGIN
  INSERT INTO riwayat_perubahan
    (id_peraturan, versi, tanggal_perubahan, keterangan, status_lama, status_baru)
  VALUES
    (NEW.id_peraturan, 1, CURDATE(), 'Peraturan ditambahkan', NULL, NEW.status);

  INSERT INTO notifikasi (id_peraturan, jenis, tanggal_notifikasi, pesan)
  VALUES (NEW.id_peraturan, 'ditambahkan', CURDATE(),
          CONCAT('Peraturan baru: ', NEW.nomor_peraturan, ' - ', NEW.judul));
END$$

-- 2. Peraturan berubah: riwayat versi berikutnya;
--    notifikasi hanya bila status menjadi dicabut atau diganti.
--    jumlah_views tidak dihitung, supaya dilihat saja tidak memicu riwayat.
CREATE TRIGGER trg_peraturan_diubah
AFTER UPDATE ON peraturan
FOR EACH ROW
BEGIN
  IF NOT (NEW.nomor_peraturan <=> OLD.nomor_peraturan
      AND NEW.judul           <=> OLD.judul
      AND NEW.subjek          <=> OLD.subjek
      AND NEW.tanggal_terbit  <=> OLD.tanggal_terbit
      AND NEW.tanggal_berlaku <=> OLD.tanggal_berlaku
      AND NEW.status          <=> OLD.status
      AND NEW.id_kategori     <=> OLD.id_kategori) THEN

    INSERT INTO riwayat_perubahan
      (id_peraturan, versi, tanggal_perubahan, keterangan, status_lama, status_baru)
    SELECT NEW.id_peraturan, COALESCE(MAX(versi), 0) + 1, CURDATE(),
           IF(NEW.status <> OLD.status,
              CONCAT('Status berubah dari ', OLD.status, ' menjadi ', NEW.status),
              'Data peraturan diubah'),
           OLD.status, NEW.status
    FROM riwayat_perubahan
    WHERE id_peraturan = NEW.id_peraturan;
  END IF;

  IF NEW.status <> OLD.status AND NEW.status IN ('dicabut','diganti') THEN
    INSERT INTO notifikasi (id_peraturan, jenis, tanggal_notifikasi, pesan)
    VALUES (NEW.id_peraturan, NEW.status, CURDATE(),
            CONCAT('Peraturan ', NEW.nomor_peraturan,
                   IF(NEW.status = 'dicabut', ' telah dicabut', ' telah diganti')));
  END IF;
END$$

-- 3. Peraturan pengganti dicatat -> status peraturan lama otomatis 'diganti'
CREATE TRIGGER trg_peraturan_diganti
AFTER INSERT ON hubungan_peraturan
FOR EACH ROW
BEGIN
  UPDATE peraturan SET status = 'diganti'
  WHERE id_peraturan = NEW.id_peraturan_lama;
END$$

DELIMITER ;

-- =========================================================
-- DATA CONTOH (sesuai object diagram)
-- Login: username admin, password 12345678 (angka, maksimal 8 digit)
-- =========================================================
INSERT INTO akun (username, password) VALUES
  ('admin', '$2b$10$V5Oy.toHOCC.CvumCOlgjuuqAXrnXs6Dm7jsy38jv.cz3QhQ3kcf6');

INSERT INTO admin (id_akun, nip, nama, email) VALUES
  (1, '198001012010011001', 'Admin Hukum', 'admin@example.com');

INSERT INTO kategori (nama_kategori) VALUES
  ('Kebutuhan Internal'), ('Kebutuhan Eksternal'),
  ('Pedoman Internal'), ('Pedoman Bisnis');

INSERT INTO peraturan
  (nomor_peraturan, judul, subjek, tanggal_terbit, tanggal_berlaku, id_kategori, id_admin)
VALUES
  ('PD-01/2026', 'Peraturan Akademik', 'Akademik', '2026-01-10', '2026-01-10', 3, 1),
  ('PD-02/2026', 'Akademik Terbaru',   'Akademik', '2026-06-10', '2026-06-10', 3, 1);

-- peraturan01 digantikan oleh peraturan02 (status PD-01 otomatis jadi 'diganti')
INSERT INTO hubungan_peraturan
  (id_peraturan_lama, id_peraturan_baru, jenis_hubungan, tanggal_efektif, alasan)
VALUES
  (1, 2, 'digantikan oleh', '2026-06-10', 'Pembaruan aturan akademik');