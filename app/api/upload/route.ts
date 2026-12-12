import { db } from "@/app/lib/db";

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

  // Isi PDF disimpan langsung di database
  const isi = Buffer.from(await file.arrayBuffer());

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // admin_id sementara 1, sampai fitur login dibuat
    const [hasil]: any = await conn.query(
      "INSERT INTO peraturan (nomor, judul, tanggal_ditetapkan, kategori_id, admin_id) VALUES (?, ?, ?, ?, 1)",
      [nomor, judul, tanggal, kategori]
    );
    const [dokumen]: any = await conn.query(
      "INSERT INTO dokumen_peraturan (peraturan_id, nama_file, path_file, isi_file) VALUES (?, ?, '', ?)",
      [hasil.insertId, file.name, isi]
    );
    await conn.query(
      "UPDATE dokumen_peraturan SET path_file = CONCAT('/api/dokumen/', id) WHERE id = ?",
      [dokumen.insertId]
    );
    await conn.commit();
    return Response.json({ pesan: "Peraturan berhasil disimpan" });
  } catch (error: any) {
    await conn.rollback();
    const pesan = error.code === "ER_DUP_ENTRY" ? "Nomor peraturan sudah ada" : "Gagal menyimpan";
    console.error(error);
    return Response.json({ pesan }, { status: 500 });
  } finally {
    conn.release();
  }
}