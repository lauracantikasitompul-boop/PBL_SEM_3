import { db } from "@/app/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [rows]: any = await db.query(
    "SELECT nama_file, isi_file FROM dokumen_peraturan WHERE id_dokumen = ?",
    [id]
  );
  const dokumen = rows[0];

  if (!dokumen?.isi_file) {
    return new Response("Dokumen tidak ditemukan", { status: 404 });
  }

  return new Response(new Uint8Array(dokumen.isi_file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(dokumen.nama_file)}`,
    },
  });
}