"use client"; // Wajib: pakai usePathname dan useRouter (hook yang jalan di browser)

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

// Daftar menu sidebar. Mau tambah menu? Cukup tambah satu baris di sini.
const menu = [
  { nama: "Dashboard", href: "/dashboard" },
  { nama: "Kebijakan Eksternal", href: "/dashboard/kebijakan-eksternal" },
  { nama: "Kebijakan Internal", href: "/dashboard/kebijakan-internal" },
  { nama: "Pedoman Internal", href: "/dashboard/pedoman-internal" },
  { nama: "Proses Bisnis", href: "/dashboard/proses-bisnis" },
];

export default function Sidebar() {
  // pathname = alamat halaman yang sedang dibuka, untuk menandai menu aktif
  const pathname = usePathname();
  const router = useRouter(); // untuk pindah halaman lewat kode

  // BARU: Logout = hapus sesi di server, lalu kembali ke halaman login
  const keluar = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
    router.refresh(); // muat ulang data server supaya status sesi terbaca
  };

  return (
    // bg-[#1e2a78] = warna navy
    <aside className="flex w-72 shrink-0 flex-col bg-[#1e2a78]">
      {/* Logo di dalam kotak putih supaya terlihat di atas latar navy */}
      <div className="flex justify-center border-b border-white/30 py-4">
        <div className="rounded-2xl bg-white p-3">
          <Image
            src="/logo-mapena.png"
            alt="Logo MAPENA"
            width={110}
            height={95}
          />
        </div>
      </div>

      {/* Daftar menu: map() = ulangi untuk tiap item di array */}
      <nav className="mt-2 flex-1">
        {menu.map((item) => {
          const aktif = pathname === item.href; // true kalau menu ini sedang dibuka
          return (
            <Link
              key={item.href} // key wajib saat membuat list di React
              href={item.href}
              // Menu aktif: latar putih + teks navy. Lainnya: teks putih
              className={`block px-6 py-3 text-left text-lg ${
                aktif
                  ? "bg-white text-[#1e2a78]"
                  : "text-white hover:bg-white/10"
              }`}
            >
              {item.nama}
            </Link>
          );
        })}
      </nav>

      {/* Tombol Logout di bawah. BARU: tombol (bukan Link) yang memanggil keluar() */}
      <div className="border-t border-white/30 py-4 text-center">
        <button
          type="button"
          onClick={keluar}
          className="rounded-xl bg-white px-8 py-1.5 text-lg text-[#1e2a78] hover:bg-gray-200"
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
