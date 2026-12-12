import { db } from "@/app/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const [rows] = await db.query("SELECT * FROM peraturan");
  return Response.json(rows);
}