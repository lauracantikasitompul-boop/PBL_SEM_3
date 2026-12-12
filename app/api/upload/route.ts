import { db } from "@/app/lib/db";
import { mkdir, writeFile, unlink } from "fs/promises";
import { randomUUID } from "crypto";
import path from "path";

export async function POST(request: Request) {
  const form = await request.formData();
  const nomor = String(form.get("nomor") ?? "").trim();
  const judul = String(form.get("judul") ?? "").trim();
  const tanggal = String(form.get("tanggal") ?? "");
  const kategori = Number(form.get("kategori"));
  const file = form.get("file");

  if (!nomor || !judul || !tanggal || !kategori || !(file instanceof File)) {
    return Response.json({ pesan: "Semua kolom wajib diisi" }, { status: 400 });
  }
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) {
    return Response.json({ pesan: "File harus PDF, maksimal 10 MB" }, { status: 400 });
  }

  // Simpan file ke public/uploads dengan nama unik
  const folder = path.join(process.cwd(), "public", "uploads");
  const namaSimpan = `${randomUUID()}.pdf`;
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, namaSimpan), Buffer.from(await file.arrayBuffer()));

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // admin_id sementara 1, sampai fitur login dibuat
    const [hasil]: any = await conn.query(
      "INSERT INTO peraturan (nomor, judul, tanggal_ditetapkan, kategori_id, admin_id) VALUES (?, ?, ?, ?, 1)",
      [nomor, judul, tanggal, kategori]
    );
    await conn.query(
      "INSERT INTO dokumen_peraturan (peraturan_id, nama_file, path_file) VALUES (?, ?, ?)",
      [hasil.insertId, file.name, `/uploads/${namaSimpan}`]
    );
    await conn.commit();
    return Response.json({ pesan: "Peraturan berhasil disimpan" });
  } catch (error: any) {
    await conn.rollback();
    await unlink(path.join(folder, namaSimpan));
    const pesan = error.code === "ER_DUP_ENTRY" ? "Nomor peraturan sudah ada" : "Gagal menyimpan";
    console.error(error);
    return Response.json({ pesan }, { status: 500 });
  } finally {
    conn.release();
  }
}