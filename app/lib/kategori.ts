// File milik ULA. Data kategori yang dipakai bersama oleh halaman daftar
// kategori, halaman sub-folder, dan halaman isi folder.

export type Kategori = {
  nama: string; // nama kategori
  jumlah: number; // jumlah dokumen di kategori itu
};

export type JenisInfo = {
  judul: string; // judul di top bar
  kategori: Kategori[];
};

// Ubah teks jadi alamat URL: "Bagian Umum" -> "bagian-umum"
export function buatSlug(teks: string) {
  return teks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // semua selain huruf/angka jadi tanda "-"
    .replace(/^-|-$/g, ""); // buang "-" di awal dan akhir
}

// Kuncinya = nama folder di app/dashboard (juga bagian dari alamat URL).
// Angka dan nama masih contoh, nanti diganti sesuai Figma / database.
export const dataJenis: Record<string, JenisInfo> = {
  "kebijakan-eksternal": {
    judul: "Kebijakan Eksternal",
    kategori: [
      { nama: "Akademik", jumlah: 3 },
      { nama: "Bagian Umum", jumlah: 3 },
      { nama: "Kepegawaian", jumlah: 4 },
      { nama: "Keuangan", jumlah: 3 },
      { nama: "Penelitian dan Pengabdian Masyarakat", jumlah: 3 },
      { nama: "Pendaftaran", jumlah: 3 },
      { nama: "Perlengkapan", jumlah: 4 },
      { nama: "Perawatan dan Perbaikan", jumlah: 3 },
      { nama: "Kemahasiswaan", jumlah: 3 },
      { nama: "Perpustakaan", jumlah: 4 },
      { nama: "Satuan Pengawasan Internal", jumlah: 3 },
      { nama: "Sistem Informasi", jumlah: 3 },
      { nama: "Lainnya", jumlah: 3 },
    ],
  },
  "kebijakan-internal": {
    judul: "Kebijakan Internal",
    kategori: [
      { nama: "Akademik", jumlah: 3 },
      { nama: "Kepegawaian", jumlah: 4 },
      { nama: "Keuangan", jumlah: 3 },
      { nama: "Kemahasiswaan", jumlah: 3 },
    ],
  },
  "pedoman-internal": {
    judul: "Pedoman Internal",
    kategori: [
      { nama: "Akademik", jumlah: 3 },
      { nama: "Kepegawaian", jumlah: 4 },
      { nama: "Keuangan", jumlah: 3 },
    ],
  },
  "proses-bisnis": {
    judul: "Proses Bisnis",
    kategori: [
      { nama: "Akademik", jumlah: 10 },
      { nama: "Kepegawaian", jumlah: 8 },
      { nama: "Keuangan", jumlah: 12 },
      { nama: "Sistem Informasi", jumlah: 8 },
    ],
  },
}; // <- penutup dataJenis, harus ada SEBELUM kode di bawah ini

// Sub-folder CONTOH yang muncul di dalam setiap kategori.
// Nama dan angka masih contoh, nanti diganti sesuai Figma / database.
export const contohSubFolder: Kategori[] = [
  { nama: "Peraturan", jumlah: 3 },
  { nama: "Surat Keputusan", jumlah: 2 },
  { nama: "Pedoman", jumlah: 2 },
  { nama: "Formulir", jumlah: 1 },
];
// Ubah alamat jadi judul: "peraturan-baru" -> "Peraturan Baru".
// Dipakai untuk folder buatan pengguna (namanya tidak ada di data bawaan).
export function judulDariSlug(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((kata) => kata.charAt(0).toUpperCase() + kata.slice(1))
    .join(" ");
}
