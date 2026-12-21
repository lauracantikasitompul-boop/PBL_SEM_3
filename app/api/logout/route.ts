// File milik ULA. Logout: hapus cookie sesi.
import { NextResponse } from "next/server";
import { NAMA_COOKIE } from "@/app/lib/sesi";

export async function POST() {
  const res = NextResponse.json({ pesan: "Logout berhasil" });
  // maxAge 0 = cookie langsung kedaluwarsa, jadi dihapus oleh browser
  res.cookies.set(NAMA_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
