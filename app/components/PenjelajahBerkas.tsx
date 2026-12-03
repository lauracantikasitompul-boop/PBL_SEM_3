"use client"; // Wajib: pakai useState, useEffect, dan localStorage (jalan di browser)

import { useEffect, useState } from "react";
import KonfirmasiDialog from "./KonfirmasiDialog";
import { buatSlug, type Kategori } from "../lib/Kategori";

// Satu item di penjelajah: bisa berupa folder, bisa berupa dokumen.
// Semua item disimpan dalam SATU daftar datar; hubungan "folder di dalam folder"
// ditentukan oleh parentId (id folder induknya).
type Berkas = {
  id: string;
  nama: string;
  tipe: "folder" | "dokumen";
  parentId: string | null; // null = ada di tingkat paling atas
  ukuran?: number; // dalam byte (hanya dokumen)
  jenisFile?: string; // "PDF", "DOCX", dst (hanya dokumen)
};

type Props = {
  kunci: string; // penanda tempat menyimpan, misalnya "kebijakan-eksternal"
  judul: string; // nama menu, dipakai di breadcrumb paling kiri
  awal: Kategori[]; // folder bawaan di tingkat paling atas
};

const AWALAN = "mapena-berkas:"; // awalan nama "laci" di localStorage

// Format file yang boleh diupload (PDF, Word, Excel)
const EKSTENSI_BOLEH = ["pdf", "doc", "docx", "xls", "xlsx"];

// Pilihan tombol filter di bawah kolom cari
const opsiFilter = [
  { nilai: "semua", label: "Semua" },
  { nilai: "folder", label: "Folder" },
  { nilai: "dokumen", label: "Dokumen" },
] as const;

// Id unik untuk item baru (dari waktu + angka acak)
const idBaru = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Ubah byte jadi tulisan: 2048 -> "2 KB", 3145728 -> "3.0 MB"
function formatUkuran(byte = 0) {
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} KB`;
  return `${(byte / (1024 * 1024)).toFixed(1)} MB`;
}

// Ikon folder (abu-abu), dokumen (navy), upload, dan titik tiga
const IkonFolder = () => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="1"
    strokeLinejoin="round"
    className="h-6 w-6 shrink-0 text-gray-400"
  >
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
  </svg>
);
const IkonDokumen = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-6 w-6 shrink-0 text-[#4a4e75]"
  >
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5" />
  </svg>
);
const IkonUpload = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-7 w-7 text-[#1e2a78]"
  >
    <path d="M12 16V4" />
    <path d="M7 9l5-5 5 5" />
    <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);
const IkonTitikTiga = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

export default function PenjelajahBerkas({ kunci, judul, awal }: Props) {
  // Daftar awal: tiap kategori bawaan menjadi folder di tingkat paling atas
  const [berkas, setBerkas] = useState<Berkas[]>(
    awal.map((k) => ({
      id: `seed-${buatSlug(k.nama)}`,
      nama: k.nama,
      tipe: "folder",
      parentId: null,
    })),
  );
  const [folderId, setFolderId] = useState<string | null>(null); // folder yang sedang dibuka
  const [kata, setKata] = useState(""); // teks pencarian
  const [filterTipe, setFilterTipe] = useState<"semua" | "folder" | "dokumen">(
    "semua",
  );

  // Form tambah: mode = "folder" / "dokumen" / null (form tertutup)
  const [mode, setMode] = useState<"folder" | "dokumen" | null>(null);
  const [namaBaru, setNamaBaru] = useState(""); // nama folder baru
  const [namaDokumen, setNamaDokumen] = useState(""); // nama dokumen baru
  const [tujuanId, setTujuanId] = useState(""); // folder tujuan dokumen ("" = tingkat paling atas)
  const [fileDipilih, setFileDipilih] = useState<File | null>(null);
  const [pesan, setPesan] = useState("");

  // Menu titik tiga (menuId = id item yang menunya sedang terbuka)
  const [menuId, setMenuId] = useState<string | null>(null);

  // Edit nama (idEdit = id item yang sedang diubah namanya)
  const [idEdit, setIdEdit] = useState<string | null>(null);
  const [namaEdit, setNamaEdit] = useState("");
  const [konfirmasiEdit, setKonfirmasiEdit] = useState(false);

  // Hapus (idHapus = id item yang menunggu konfirmasi)
  const [idHapus, setIdHapus] = useState<string | null>(null);

  // Saat halaman dibuka: kalau sudah ada data tersimpan, pakai itu
  useEffect(() => {
    try {
      const mentah = localStorage.getItem(AWALAN + kunci);
      if (mentah) setBerkas(JSON.parse(mentah) as Berkas[]);
    } catch {
      // data rusak / localStorage tidak tersedia: tetap pakai daftar awal
    }
  }, [kunci]);

  // Menu titik tiga bisa ditutup dengan tombol Escape
  useEffect(() => {
    if (!menuId) return;
    const tekan = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuId(null);
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan); // bersihkan saat menu ditutup
  }, [menuId]);

  // Memperbarui tampilan SEKALIGUS menyimpannya ke localStorage
  const ubah = (daftar: Berkas[]) => {
    setBerkas(daftar);
    try {
      localStorage.setItem(AWALAN + kunci, JSON.stringify(daftar));
    } catch {
      // diabaikan kalau penyimpanan penuh atau diblokir
    }
  };

  // ---------- Fungsi bantu ----------

  // Urutan tampil: folder dulu, lalu dokumen, masing-masing urut abjad
  const urut = (a: Berkas, b: Berkas) =>
    a.tipe === b.tipe
      ? a.nama.localeCompare(b.nama)
      : a.tipe === "folder"
        ? -1
        : 1;

  // Jumlah dokumen di dalam satu folder (termasuk di sub-foldernya)
  const hitungDokumen = (id: string): number =>
    berkas
      .filter((b) => b.parentId === id)
      .reduce(
        (jml, b) => jml + (b.tipe === "dokumen" ? 1 : hitungDokumen(b.id)),
        0,
      );

  // Jalur dari paling atas sampai item ini (untuk breadcrumb)
  const jalur = (id: string | null): Berkas[] => {
    const hasil: Berkas[] = [];
    let sekarang = id;
    while (sekarang) {
      const b = berkas.find((x) => x.id === sekarang);
      if (!b) break;
      hasil.unshift(b); // taruh di depan supaya urutannya dari atas ke bawah
      sekarang = b.parentId;
    }
    return hasil;
  };

  // Semua id di bawah satu folder (dipakai saat menghapus folder beserta isinya)
  const turunan = (id: string): string[] =>
    berkas
      .filter((b) => b.parentId === id)
      .flatMap((b) => [b.id, ...turunan(b.id)]);

  // Apakah nama sudah dipakai di folder induk yang sama?
  const sudahAda = (nama: string, induk: string | null, kecuali?: string) =>
    berkas.some(
      (b) =>
        b.parentId === induk &&
        b.id !== kecuali &&
        b.nama.toLowerCase() === nama.toLowerCase(),
    );

  // Daftar semua folder untuk dropdown "Pilih Folder Tujuan".
  // Hasilnya berurutan seperti pohon: induk dulu, lalu anak-anaknya,
  // dan tiap pilihan menampilkan jalur lengkap (Akademik / Perkuliahan).
  const daftarTujuan = () => {
    const hasil: { id: string; label: string }[] = [{ id: "", label: judul }];
    const telusuri = (induk: string | null, awalan: string) => {
      berkas
        .filter((b) => b.parentId === induk && b.tipe === "folder")
        .sort(urut)
        .forEach((f) => {
          const teks = `${awalan} / ${f.nama}`;
          hasil.push({ id: f.id, label: teks });
          telusuri(f.id, teks); // masuk ke sub-folder (rekursif)
        });
    };
    telusuri(null, judul);
    return hasil;
  };

  // ---------- Aksi ----------

  const tutupForm = () => {
    setMode(null);
    setNamaBaru("");
    setNamaDokumen("");
    setFileDipilih(null);
    setPesan("");
  };

  // Buka form tambah dokumen. Folder tujuan awalnya = folder yang sedang dibuka
  const bukaFormDokumen = () => {
    setMode("dokumen");
    setTujuanId(folderId ?? "");
    setNamaDokumen("");
    setFileDipilih(null);
    setIdEdit(null);
    setPesan("");
  };

  // Saat file dipilih: kalau nama dokumen masih kosong, isi otomatis dari nama file
  const pilihFile = (f: File | null) => {
    setFileDipilih(f);
    if (f && !namaDokumen.trim())
      setNamaDokumen(f.name.replace(/\.[^.]+$/, ""));
  };

  // Simpan folder baru di folder yang sedang dibuka
  const simpanFolder = () => {
    const nama = namaBaru.trim();
    if (!nama) return setPesan("Nama folder tidak boleh kosong.");
    if (sudahAda(nama, folderId))
      return setPesan("Nama itu sudah ada di folder ini.");
    ubah([
      ...berkas,
      { id: idBaru(), nama, tipe: "folder", parentId: folderId },
    ]);
    tutupForm();
  };

  // Simpan dokumen baru ke folder tujuan yang dipilih
  const simpanDokumen = () => {
    const nama = namaDokumen.trim();
    if (!nama) return setPesan("Nama dokumen tidak boleh kosong.");
    if (!fileDipilih) return setPesan("Pilih file untuk diupload.");

    // Ambil ekstensi file (pdf, docx, dst) lalu cek termasuk format yang boleh
    const ekstensi = fileDipilih.name.includes(".")
      ? fileDipilih.name.split(".").pop()!.toLowerCase()
      : "";
    if (!EKSTENSI_BOLEH.includes(ekstensi))
      return setPesan("Format file harus PDF, Word, atau Excel.");

    const induk = tujuanId === "" ? null : tujuanId; // "" = tingkat paling atas
    // Nama lengkap = nama + ekstensi (tidak ditambah dua kali kalau sudah diketik)
    const namaLengkap = nama.toLowerCase().endsWith(`.${ekstensi}`)
      ? nama
      : `${nama}.${ekstensi}`;
    if (sudahAda(namaLengkap, induk))
      return setPesan("Dokumen dengan nama itu sudah ada di folder tujuan.");

    ubah([
      ...berkas,
      {
        id: idBaru(),
        nama: namaLengkap,
        tipe: "dokumen",
        parentId: induk,
        ukuran: fileDipilih.size,
        jenisFile: ekstensi.toUpperCase(),
      },
    ]);
    setFolderId(induk); // langsung buka folder tujuan supaya hasilnya kelihatan
    setKata("");
    tutupForm();
  };

  // Mulai mengubah nama satu item
  const mulaiEdit = (b: Berkas) => {
    setMenuId(null);
    setIdEdit(b.id);
    setNamaEdit(b.nama);
    setPesan("");
    setMode(null); // tutup form tambah supaya tidak tumpang tindih
  };

  // Klik Simpan pada form edit: cek dulu, lalu minta konfirmasi
  const ajukanEdit = () => {
    const item = berkas.find((b) => b.id === idEdit);
    const nama = namaEdit.trim();
    if (!item) return;
    if (!nama) return setPesan("Nama tidak boleh kosong.");
    if (sudahAda(nama, item.parentId, item.id))
      return setPesan("Nama itu sudah ada di folder ini.");
    setPesan("");
    setKonfirmasiEdit(true);
  };

  // Setelah pengguna menyetujui dialog: nama benar-benar diubah
  const simpanEdit = () => {
    ubah(
      berkas.map((b) =>
        b.id === idEdit ? { ...b, nama: namaEdit.trim() } : b,
      ),
    );
    setKonfirmasiEdit(false);
    setIdEdit(null);
  };

  // Setelah pengguna menyetujui dialog: hapus item (dan isinya kalau folder)
  const hapus = () => {
    if (!idHapus) return;
    const ikutDihapus = new Set([idHapus, ...turunan(idHapus)]);
    ubah(berkas.filter((b) => !ikutDihapus.has(b.id)));
    // Kalau folder yang sedang dibuka ikut terhapus, kembali ke paling atas
    if (folderId && ikutDihapus.has(folderId)) setFolderId(null);
    setIdHapus(null);
  };

  // ---------- Data yang ditampilkan ----------

  const mencari = kata.trim() !== "";
  // Langkah 1: sumber data. Sedang mencari -> cari di SEMUA folder.
  //            Tidak mencari -> isi folder yang sedang dibuka.
  // Langkah 2: saring jenisnya sesuai tombol filter. Langkah 3: urutkan.
  const tampil = (
    mencari
      ? berkas.filter((b) =>
          b.nama.toLowerCase().includes(kata.trim().toLowerCase()),
        )
      : berkas.filter((b) => b.parentId === folderId)
  )
    .filter((b) => filterTipe === "semua" || b.tipe === filterTipe)
    .sort(urut);

  const itemHapus = berkas.find((b) => b.id === idHapus);
  const lokasi = jalur(folderId); // untuk breadcrumb dan judul folder

  // Gaya yang dipakai berulang di form
  const gayaLabel = "mb-1 mt-3 block text-xs font-medium text-black";
  const gayaInput =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-[#1e2a78]";

  return (
    <section className="mt-4 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
      {/* BREADCRUMB: Kebijakan Eksternal / Akademik / Perkuliahan. Tiap bagian bisa diklik */}
      <nav
        aria-label="Lokasi folder"
        className="flex flex-wrap items-center gap-1 text-xs text-gray-600"
      >
        <button
          type="button"
          onClick={() => {
            setFolderId(null);
            setKata("");
          }}
          className={
            lokasi.length === 0
              ? "font-medium text-[#1e2a78]"
              : "hover:underline"
          }
        >
          {judul}
        </button>
        {lokasi.map((b, i) => (
          <span key={b.id} className="flex items-center gap-1">
            <span>/</span>
            {i === lokasi.length - 1 ? (
              <span className="font-medium text-[#1e2a78]">{b.nama}</span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFolderId(b.id);
                  setKata("");
                }}
                className="hover:underline"
              >
                {b.nama}
              </button>
            )}
          </span>
        ))}
      </nav>

      {/* JUDUL FOLDER yang sedang dibuka (atau nama menu kalau di tingkat paling atas) */}
      <h2 className="mt-2 text-lg font-medium text-black">
        {lokasi.length > 0 ? lokasi[lokasi.length - 1].nama : judul}
      </h2>

      {/* DUA TOMBOL TAMBAH: Tambah Dokumen (utama, biru) di kiri, Tambah Folder di kanan */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={bukaFormDokumen}
          className="rounded-xl bg-[#1e2a78] py-2.5 text-sm text-white hover:bg-[#2b3a9a]"
        >
          + Tambah Dokumen
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("folder");
            setIdEdit(null);
            setPesan("");
          }}
          className="rounded-xl bg-[#e6e8f7] py-2.5 text-sm text-[#1e2a78] hover:bg-[#d8dcf3]"
        >
          + Tambah Folder
        </button>
      </div>

      {/* FORM TAMBAH FOLDER */}
      {mode === "folder" && (
        <form
          onSubmit={(e) => {
            e.preventDefault(); // cegah reload bawaan form
            simpanFolder();
          }}
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-3"
        >
          <input
            type="text"
            value={namaBaru}
            onChange={(e) => setNamaBaru(e.target.value)}
            placeholder="Nama folder baru (dibuat di folder yang sedang dibuka)"
            aria-label="Nama folder baru"
            autoFocus
            className="w-full max-w-md rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-[#1e2a78]"
          />
          <button
            type="button"
            onClick={tutupForm}
            className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs text-black hover:bg-gray-100"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#1e2a78] px-4 py-2 text-xs text-white hover:bg-[#2b3a9a]"
          >
            Simpan
          </button>
          {pesan && <p className="w-full text-xs text-red-700">{pesan}</p>}
        </form>
      )}

      {/* FORM TAMBAH DOKUMEN: nama, folder tujuan (dropdown bertingkat), upload file */}
      {mode === "dokumen" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            simpanDokumen();
          }}
          className="mt-3 rounded-2xl border border-gray-200 bg-gray-50 p-5"
        >
          <h3 className="text-base font-medium text-black">Tambah Dokumen</h3>
          <p className="mt-1 text-xs text-gray-600">
            Masukkan informasi dokumen yang ingin ditambahkan.
          </p>

          {/* 1. Nama dokumen */}
          <label htmlFor="nama-dokumen" className={gayaLabel}>
            Nama Dokumen
          </label>
          <input
            id="nama-dokumen"
            type="text"
            value={namaDokumen}
            onChange={(e) => setNamaDokumen(e.target.value)}
            placeholder="Contoh: Jadwal Kuliah"
            autoFocus
            className={gayaInput}
          />

          {/* 2. Folder tujuan: dropdown berisi jalur folder bertingkat.
              Awalnya terisi folder yang sedang dibuka, tapi bisa diganti. */}
          <label htmlFor="folder-tujuan" className={gayaLabel}>
            Pilih Folder Tujuan
          </label>
          <select
            id="folder-tujuan"
            value={tujuanId}
            onChange={(e) => setTujuanId(e.target.value)}
            className={gayaInput}
          >
            {daftarTujuan().map((o) => (
              <option key={o.id || "atas"} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">
            Lokasi penyimpanan dokumen.
          </p>

          {/* 3. Upload file: seluruh kotak putus-putus bisa diklik */}
          <span className={gayaLabel}>Upload File</span>
          <label
            htmlFor="file-dokumen"
            className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-6 text-center hover:border-[#1e2a78]"
          >
            <IkonUpload />
            <span className="text-sm font-medium text-black">
              {fileDipilih ? fileDipilih.name : "Pilih file untuk diupload"}
            </span>
            <span className="text-xs text-gray-600">
              {fileDipilih
                ? formatUkuran(fileDipilih.size)
                : "PDF, Word, Excel"}
            </span>
          </label>
          {/* Input aslinya disembunyikan (sr-only), yang diklik adalah label di atas */}
          <input
            id="file-dokumen"
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx"
            onChange={(e) => pilihFile(e.target.files?.[0] ?? null)}
            className="sr-only"
          />

          {pesan && <p className="mt-2 text-xs text-red-700">{pesan}</p>}

          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-[#1e2a78] py-2.5 text-sm text-white hover:bg-[#2b3a9a]"
          >
            Simpan Dokumen
          </button>
          <button
            type="button"
            onClick={tutupForm}
            className="mt-2 w-full rounded-xl border border-gray-300 bg-white py-2 text-sm text-black hover:bg-gray-100"
          >
            Batal
          </button>
        </form>
      )}

      {/* FORM EDIT NAMA: tampil kalau menu Edit pada sebuah kartu dipilih */}
      {idEdit && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ajukanEdit();
          }}
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-3"
        >
          <input
            type="text"
            value={namaEdit}
            onChange={(e) => setNamaEdit(e.target.value)}
            aria-label="Nama baru"
            autoFocus
            className="w-full max-w-sm rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-black outline-none focus:border-[#1e2a78]"
          />
          <button
            type="button"
            onClick={() => {
              setIdEdit(null);
              setPesan("");
            }}
            className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs text-black hover:bg-gray-100"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#1e2a78] px-4 py-2 text-xs text-white hover:bg-[#2b3a9a]"
          >
            Simpan
          </button>
          {pesan && <p className="w-full text-xs text-red-700">{pesan}</p>}
        </form>
      )}

      {/* KOLOM CARI */}
      <div className="relative mt-4">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={kata}
          onChange={(e) => setKata(e.target.value)} // daftar ikut tersaring tiap huruf diketik
          placeholder="Cari folder atau dokumen..."
          aria-label="Cari folder atau dokumen"
          className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-black outline-none focus:border-[#1e2a78]"
        />
      </div>

      {/* TOMBOL FILTER: Semua / Folder / Dokumen */}
      <div className="mt-3 flex flex-wrap gap-2">
        {opsiFilter.map((o) => (
          <button
            key={o.nilai}
            type="button"
            onClick={() => setFilterTipe(o.nilai)}
            aria-pressed={filterTipe === o.nilai} // memberi tahu screen reader mana yang aktif
            className={`rounded-lg border px-4 py-1.5 text-xs ${
              filterTipe === o.nilai
                ? "border-[#1e2a78] bg-[#e6e8f7] text-[#1e2a78]" // aktif
                : "border-gray-300 bg-white text-black hover:bg-gray-100" // tidak aktif
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {/* KARTU FOLDER DAN DOKUMEN (2 kolom, 3 kolom di layar besar) */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tampil.length === 0 && (
          <p className="col-span-full py-6 text-center text-xs text-gray-600">
            {mencari || filterTipe !== "semua"
              ? "Tidak ada folder atau dokumen yang cocok."
              : "Folder ini masih kosong."}
          </p>
        )}

        {tampil.map((b) => {
          const adalahFolder = b.tipe === "folder";
          // Saat mencari, tampilkan letak item supaya jelas ada di folder mana
          const letak = mencari
            ? jalur(b.parentId)
                .map((x) => x.nama)
                .join(" / ") || judul
            : "";

          return (
            <div
              key={b.id}
              // Hanya folder yang bisa dibuka (diklik atau Enter)
              role={adalahFolder ? "button" : undefined}
              tabIndex={adalahFolder ? 0 : undefined}
              onClick={
                adalahFolder
                  ? () => {
                      setFolderId(b.id);
                      setKata("");
                    }
                  : undefined
              }
              onKeyDown={
                adalahFolder
                  ? (e) => {
                      if (e.key === "Enter") {
                        setFolderId(b.id);
                        setKata("");
                      }
                    }
                  : undefined
              }
              className={`flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-3 ${
                adalahFolder ? "cursor-pointer hover:bg-gray-50" : ""
              }`}
            >
              {adalahFolder ? <IkonFolder /> : <IkonDokumen />}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-black">
                  {b.nama}
                </p>
                <p className="text-xs text-gray-600">
                  {adalahFolder
                    ? `${hitungDokumen(b.id)} dokumen`
                    : `${b.jenisFile ?? "FILE"} • ${formatUkuran(b.ukuran)}`}
                </p>
                {letak && (
                  <p className="truncate text-[10px] text-gray-500">{letak}</p>
                )}
              </div>

              {/* MENU TITIK TIGA: berisi Edit dan Hapus.
                  stopPropagation = klik di sini tidak ikut membuka folder */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  aria-label={`Menu ${b.nama}`}
                  aria-haspopup="menu"
                  aria-expanded={menuId === b.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuId(menuId === b.id ? null : b.id);
                  }}
                  className="rounded-md p-1 text-gray-600 hover:bg-gray-100"
                >
                  <IkonTitikTiga />
                </button>

                {menuId === b.id && (
                  <>
                    {/* Lapisan transparan: klik di luar menu = menutup menu */}
                    <div
                      className="fixed inset-0 z-10"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuId(null);
                      }}
                    />
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-20 mt-1 w-28 overflow-hidden rounded-lg border border-gray-200 bg-white text-xs shadow-lg"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          mulaiEdit(b);
                        }}
                        className="block w-full px-3 py-2 text-left text-black hover:bg-gray-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(null);
                          setIdHapus(b.id);
                        }}
                        className="block w-full px-3 py-2 text-left text-red-600 hover:bg-gray-100"
                      >
                        Hapus
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dialog konfirmasi hapus */}
      <KonfirmasiDialog
        terbuka={idHapus !== null}
        judul="Apakah Anda yakin ingin menghapus?"
        pesan={
          itemHapus?.tipe === "folder"
            ? "Folder beserta seluruh isinya akan dihapus dan tidak bisa dikembalikan."
            : "Dokumen yang dihapus tidak bisa dikembalikan."
        }
        teksYa="Ya, hapus"
        onYa={hapus}
        onBatal={() => setIdHapus(null)}
      />

      {/* Dialog konfirmasi simpan setelah edit nama */}
      <KonfirmasiDialog
        terbuka={konfirmasiEdit}
        judul="Apakah Anda yakin ingin menyimpan perubahan?"
        pesan="Nama akan diperbarui."
        teksYa="Ya, simpan"
        onYa={simpanEdit}
        onBatal={() => setKonfirmasiEdit(false)}
      />
    </section>
  );
}
