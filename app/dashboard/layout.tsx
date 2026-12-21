import { redirect } from "next/navigation";
import Sidebar from "../components/Sidebar";
import { ambilSesi } from "../lib/sesi";

// Layout ini membungkus SEMUA halaman di /dashboard (termasuk profil dan folder),
// jadi satu pengecekan di sini mengunci semuanya.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Cek sesi di server SEBELUM halaman dikirim ke browser
  const sesi = await ambilSesi();
  if (!sesi) redirect("/login"); // belum login atau sesi sudah habis -> ke halaman login

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar />
      {children}
    </div>
  );
}
