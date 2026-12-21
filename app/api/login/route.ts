import { db } from "@/app/lib/db";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { buatToken, NAMA_COOKIE, MASA_BERLAKU } from "@/app/lib/sesi";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const username = body?.username;
  const password = body?.password;

  // Aturan: username 1-20 karakter, password 1-8 angka
  if (
    typeof username !== "string" ||
    username.length < 1 ||
    username.length > 20
  ) {
    return Response.json(
      { pesan: "Username maksimal 20 karakter" },
      { status: 400 },
    );
  }
  if (typeof password !== "string" || !/^[0-9]{1,8}$/.test(password)) {
    return Response.json(
      { pesan: "Password harus angka, maksimal 8 digit" },
      { status: 400 },
    );
  }

  const [rows]: any = await db.query(
    `SELECT a.password, ad.id_admin, ad.nama
     FROM akun a JOIN admin ad ON ad.id_akun = a.id_akun
     WHERE a.username = ?`,
    [username],
  );
  const akun = rows[0];

  if (!akun || !(await bcrypt.compare(password, akun.password))) {
    return Response.json(
      { pesan: "Username atau password salah" },
      { status: 401 },
    );
  }

  // Login benar -> buat cookie sesi supaya dashboard mau dibuka
  const toko = await cookies();
  toko.set(NAMA_COOKIE, buatToken(username), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MASA_BERLAKU,
    path: "/",
  });

  return Response.json({ pesan: "Login berhasil", nama: akun.nama });
}
