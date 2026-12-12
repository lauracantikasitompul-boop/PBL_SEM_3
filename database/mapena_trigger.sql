-- Jalankan SEKALI setelah mapena.sql
USE mapena;

-- Tambah jenis 'diubah' untuk perubahan isi peraturan
ALTER TABLE notifikasi
  MODIFY jenis ENUM('ditambahkan','diubah','dicabut','diganti') NOT NULL;

DELIMITER $$

-- 1. Peraturan baru ditambahkan
CREATE TRIGGER trg_peraturan_ditambahkan
AFTER INSERT ON peraturan
FOR EACH ROW
BEGIN
  INSERT INTO notifikasi (peraturan_id, civitas_id, jenis)
  SELECT NEW.id, id, 'ditambahkan' FROM civitas_akademik;
END$$

-- 2. Peraturan diubah, dicabut, atau diganti
CREATE TRIGGER trg_peraturan_diubah
AFTER UPDATE ON peraturan
FOR EACH ROW
BEGIN
  DECLARE v_jenis VARCHAR(20) DEFAULT NULL;

  IF NEW.status <> OLD.status AND NEW.status IN ('dicabut','diganti') THEN
    SET v_jenis = NEW.status;
  ELSEIF NOT (NEW.nomor <=> OLD.nomor
          AND NEW.judul <=> OLD.judul
          AND NEW.subjek <=> OLD.subjek
          AND NEW.deskripsi <=> OLD.deskripsi
          AND NEW.tanggal_ditetapkan <=> OLD.tanggal_ditetapkan
          AND NEW.kategori_id <=> OLD.kategori_id
          AND NEW.status <=> OLD.status) THEN
    SET v_jenis = 'diubah';
  END IF;

  -- jumlah_views sengaja tidak dicek, supaya dilihat saja tidak memicu notifikasi
  IF v_jenis IS NOT NULL THEN
    INSERT INTO riwayat_perubahan (peraturan_id, keterangan)
    VALUES (NEW.id, CONCAT('Peraturan ', NEW.nomor, ' ', v_jenis));

    INSERT INTO notifikasi (peraturan_id, civitas_id, jenis)
    SELECT NEW.id, id, v_jenis FROM civitas_akademik;
  END IF;
END$$

-- 3. Saat peraturan pengganti dicatat, status peraturan lama otomatis 'diganti'
CREATE TRIGGER trg_peraturan_diganti
AFTER INSERT ON hubungan_peraturan
FOR EACH ROW
BEGIN
  UPDATE peraturan SET status = 'diganti'
  WHERE id = NEW.peraturan_lama_id;
END$$

DELIMITER ;
