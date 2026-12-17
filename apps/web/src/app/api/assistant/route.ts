import guide from "@seed/corpus/guide.json";
import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { transaction } from "@/server/db";
const recent = new Map<string, number>();
export async function POST(r: NextRequest) {
  const reply = (answer: string, status = 200) =>
    Response.json({ answer }, { status });
  if (
    !r.headers.get("content-type")?.includes("application/json") ||
    r.headers.get("sec-fetch-site") === "cross-site"
  )
    return reply("Invalid request", 400);
  const token = createHash("sha256")
    .update(r.cookies.get("session")?.value || "")
    .digest("hex");
  let session: Record<string, string> | undefined;
  try {
    [session] = await transaction((q) =>
      q(
        "SELECT account FROM sessions WHERE token=? AND expiry>?",
        token,
        new Date().toISOString(),
      ),
    );
  } catch (e) {
    console.error(e);
    return reply("Gagal membaca data / Storage error", 500);
  }
  if (!session) return reply("Masuk untuk membuka panduan.", 401);
  const body = await r.json().catch(() => null);
  if (typeof body?.q !== "string" || body.q.length > 300)
    return reply("Pertanyaan tidak valid.", 400);
  const now = Date.now();
  for (const [id, time] of recent) if (now - time > 3000) recent.delete(id);
  if (recent.has(session.account))
    return reply("Tunggu beberapa detik sebelum mencoba lagi.", 429);
  recent.set(session.account, now);
  const words = new Set(body.q.toLowerCase().split(/\W+/));
  const candidates = guide
    .map(([title, terms, text]) => ({
      title,
      text,
      score: terms.split(" ").filter((x) => words.has(x)).length,
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!candidates.length)
    return reply(
      "Topik ini di luar panduan. Coba salah satu topik yang tersedia.",
    );
  let chosen = candidates[0];
  // The optional local model selects a source. Only reviewed corpus text reaches the reader.
  if (process.env.OLLAMA_MODEL && candidates.length > 1) {
    try {
      const response = await fetch("http://127.0.0.1:11434/api/generate", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL,
          stream: false,
          prompt:
            "Return only the best topic title. Topics: " +
            candidates.map((x) => x.title).join(", ") +
            ". Question: " +
            body.q,
        }),
      });
      if (response.ok) {
        const title = (await response.json()).response.trim();
        chosen = candidates.find((x) => x.title === title) || chosen;
      }
    } catch {
      /* Keyword ranking remains available offline. */
    }
  }
  return reply(chosen.text + "\nSumber · Panduan EXPORTARA / " + chosen.title);
}
