import TopBar from "../../components/TopBar";
import PenjelajahBerkas from "../../components/penjelajahberkas";
import { dataJenis } from "../../lib/Kategori";

const jenis = "kebijakan-eksternal"; // sama dengan nama folder ini

export default function KebijakanEksternalPage() {
  const info = dataJenis[jenis];
  return (
    <main className="min-w-0 flex-1 p-4">
      <TopBar judul={info.judul} kembaliKe="/dashboard" />
      <PenjelajahBerkas kunci={jenis} judul={info.judul} awal={info.kategori} />
    </main>
  );
}
