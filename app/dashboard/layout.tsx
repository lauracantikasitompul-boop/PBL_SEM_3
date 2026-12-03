import Sidebar from "../components/Sidebar";

// Layout = "pembungkus" semua halaman di folder /dashboard.
// Latar putih polos (bg-white), sidebar navy ada di komponen Sidebar.
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar />
      {children}
    </div>
  );
}
