import { db } from "@/app/lib/db";

export async function POST(request: Request) {
  const form = await request.formData();
  const nomor = String(form.get("nomor") ?? "").trim();
  const judul = String(form.get("judul") ?? "").trim();
  const terbit = String(form.get("tanggal") ?? "");
  // Tanggal berlaku boleh kosong; kalau kosong dianggap sama dengan tanggal terbit
  const berlaku = String(form.get("tanggal_berlaku") ?? "") || terbit;
  const kategori = Number(form.get("kategori"));
  const file = form.get("file");

  if (!nomor || !judul || !terbit || !kategori || !(file instanceof File)) {
    return Response.json({ pesan: "Semua kolom wajib diisi" }, { status: 400 });
  }
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) {
    return Response.json({ pesan: "File harus PDF, maksimal 10 MB" }, { status: 400 });
  }

  // Isi PDF disimpan langsung di database (kolom isi_file)
  const isi = Buffer.from(await file.arrayBuffer());

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // id_admin sementara 1, sampai sesi login dibuat
    const [hasil]: any = await conn.query(
      `INSERT INTO peraturan
         (nomor_peraturan, judul, tanggal_terbit, tanggal_berlaku, id_kategori, id_admin)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [nomor, judul, terbit, berlaku, kategori]
    );
    const [dokumen]: any = await conn.query(
      "INSERT INTO dokumen_peraturan (id_peraturan, nama_file, path, isi_file) VALUES (?, ?, '', ?)",
      [hasil.insertId, file.name, isi]
    );
    await conn.query(
      "UPDATE dokumen_peraturan SET path = CONCAT('/api/dokumen/', id_dokumen) WHERE id_dokumen = ?",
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