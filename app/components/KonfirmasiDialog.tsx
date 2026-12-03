"use client"; // Wajib: pakai useEffect (mendengarkan tombol Escape)

import { useEffect } from "react";

type KonfirmasiDialogProps = {
  terbuka: boolean; // true = dialog tampil
  judul: string; // pertanyaan, misalnya "Apakah Anda yakin ingin menghapus?"
  pesan: string; // keterangan tambahan di bawah pertanyaan
  teksYa?: string; // tulisan tombol setuju (bawaan: "Ya")
  onYa: () => void; // dijalankan kalau klik tombol setuju
  onBatal: () => void; // dijalankan kalau klik Batal / klik luar kotak / Escape
};

export default function KonfirmasiDialog({
  terbuka,
  judul,
  pesan,
  teksYa = "Ya",
  onYa,
  onBatal,
}: KonfirmasiDialogProps) {
  // Tekan Escape = sama dengan klik Batal
  useEffect(() => {
    if (!terbuka) return;
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBatal();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan); // bersihkan saat ditutup
  }, [terbuka, onBatal]);

  // Kalau tidak terbuka, tidak menggambar apa-apa
  if (!terbuka) return null;

  return (
    // Lapisan gelap menutupi layar. Klik di luar kotak = batal.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onBatal}
    >
      {/* stopPropagation = klik di dalam kotak tidak ikut menutup dialog */}
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="judul-konfirmasi"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="judul-konfirmasi" className="text-lg font-medium text-black">
          {judul}
        </h2>
        <p className="mt-2 text-sm text-gray-600">{pesan}</p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onBatal}
            className="flex-1 rounded-full border border-gray-300 bg-white py-2 text-sm text-black hover:bg-gray-100"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onYa}
            className="flex-1 rounded-full bg-[#1e2a78] py-2 text-sm text-white hover:bg-[#2b3a9a]"
          >
            {teksYa}
          </button>
        </div>
      </div>
    </div>
  );
}
