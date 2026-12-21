// File milik ULA. Membuat dan memeriksa "tiket masuk" (token sesi).
// Token ditandatangani dengan SESSION_SECRET, jadi tidak bisa dipalsukan
// tanpa mengetahui rahasia itu. Hanya dipakai di sisi server.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const NAMA_COOKIE = "mapena_sesi";
export const MASA_BERLAKU = 60 * 60 * 8; // 8 jam (dalam detik)

// Ambil kode rahasia dari .env.local
function rahasia() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error(
      "SESSION_SECRET belum diisi (minimal 32 karakter) di .env.local",
    );
  }
  return s;
}

// Tanda tangan = hasil HMAC-SHA256 dari isi token + rahasia
const tandatangani = (isi: string) =>
  createHmac("sha256", rahasia()).update(isi).digest("base64url");

// Membuat token berbentuk "isi.tandatangan". Isinya username dan waktu kedaluwarsa.
export function buatToken(username: string) {
  const isi = Buffer.from(
    JSON.stringify({
      u: username,
      exp: Math.floor(Date.now() / 1000) + MASA_BERLAKU,
    }),
  ).toString("base64url");
  return `${isi}.${tandatangani(isi)}`;
}

// Memeriksa token. Hasilnya data sesi kalau sah, atau null kalau palsu/kedaluwarsa.
export function periksaToken(token?: string): { username: string } | null {
  if (!token) return null;
  const [isi, tanda] = token.split(".");
  if (!isi || !tanda) return null;

  // Hitung ulang tanda tangan, lalu bandingkan (timingSafeEqual = perbandingan aman)
  const a = Buffer.from(tanda);
  const b = Buffer.from(tandatangani(isi));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(Buffer.from(isi, "base64url").toString());
    if (typeof data.exp !== "number" || data.exp < Date.now() / 1000)
      return null; // kedaluwarsa
    return { username: String(data.u) };
  } catch {
    return null;
  }
}

// Membaca sesi dari cookie permintaan yang sedang berjalan
export async function ambilSesi() {
  const toko = await cookies(); // di Next.js versi baru, cookies() harus di-await
  return periksaToken(toko.get(NAMA_COOKIE)?.value);
}
