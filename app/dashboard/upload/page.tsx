"use client";

import { useState, type FormEvent } from "react";

export default function UploadPeraturan() {
  const [pesan, setPesan] = useState("");

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setPesan("Menyimpan...");
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: new FormData(form),
      });
      const data = await res.json();
      setPesan(data.pesan);
      if (res.ok) form.reset();
    } catch {
      setPesan("Gagal menghubungi server");
    }
  }

  return (
    <form
      onSubmit={simpan}
      style={{ display: "grid", gap: 12, maxWidth: 420, padding: 24 }}
    >
      <h1>Tambah Peraturan</h1>
      <input name="nomor" placeholder="Nomor, mis. PD-03/2026" required />
      <input name="judul" placeholder="Judul peraturan" required />
      <label>
        Tanggal ditetapkan <input type="date" name="tanggal" required />
      </label>
      <select name="kategori" required defaultValue="">
        <option value="" disabled>
          Pilih kategori
        </option>
        <option value="1">Kebutuhan Internal</option>
        <option value="2">Kebutuhan Eksternal</option>
        <option value="3">Pedoman Internal</option>
        <option value="4">Pedoman Bisnis</option>
      </select>
      <input type="file" name="file" accept="application/pdf" required />
      <button type="submit">Simpan</button>
      <p>{pesan}</p>
    </form>
  );
}
