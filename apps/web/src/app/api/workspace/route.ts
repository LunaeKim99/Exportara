import { NextRequest, NextResponse } from "next/server";
import {
  createHash,
  scrypt,
  scryptSync,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { transaction, Query } from "@/server/db";
import { references } from "@/server/references";
import { sample } from "@/server/demo";
import { questions, sectors, Account, Role, Proposal } from "@/model";

export const runtime = "nodejs";
const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
// Simple per-process throttle for credential endpoints. Not shared across
// instances, but stops trivial brute force in a single deployment.
const attempts = new Map<string, { count: number; reset: number }>();
const WINDOW = 60_000,
  MAX_ATTEMPTS = 10,
  DUMMY_SALT = "00000000-0000-4000-8000-000000000000",
  DUMMY_HASH = Buffer.alloc(64);
function limit(key: string) {
  const now = Date.now();
  if (attempts.size > 5000)
    for (const [k, v] of attempts) if (v.reset < now) attempts.delete(k);
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + WINDOW });
    return;
  }
  if (++entry.count > MAX_ATTEMPTS)
    throw new Problem(
      "Terlalu banyak percobaan. Coba lagi nanti / Too many attempts. Try again later.",
      429,
    );
}
const short = z.string().trim().min(1).max(120);
const sector = z.string().refine((id) => sectors.some((s) => s.id === id));
const role = z.enum(["umkm", "buyer"]);
const units = z.number().int().positive().max(1e8);
const price = z
  .number()
  .positive()
  .max(1e8)
  .refine((n) => Number(n.toFixed(2)) === n);
const profile = z.object({
  product: short,
  sector,
  hs: z.string().regex(/^\d{6}$/),
  unit: z.enum(["kg", "pcs", "m", "L"]),
  volume: units,
  price,
  maxPrice: price,
  description: z.string().trim().min(1).max(1200),
  country: short,
  port: z.string().trim().max(120),
  certifications: z.string().trim().max(400),
  checks: z.array(z.string()).max(10),
});
const auth = z.object({
  role,
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(8).max(128),
  name: short.optional(),
});
class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
function account(row: Record<string, string>): Account {
  return {
    id: row.id,
    name: row.name,
    role: row.role as Role,
    updated: row.updated,
    profile: row.profile ? JSON.parse(row.profile) : null,
  };
}
const token = () => randomBytes(32).toString("hex");
async function handle(r: NextRequest) {
  try {
    const post = r.method === "POST";
    if (
      post &&
      (!r.headers.get("content-type")?.includes("application/json") ||
        r.headers.get("sec-fetch-site") === "cross-site")
    )
      throw new Problem("Invalid request");
    const body = post ? await r.json() : {};
    const key = digest(r.cookies.get("session")?.value || "");
    const now = new Date().toISOString();
    const cookie = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure:
        r.nextUrl.protocol === "https:" ||
        r.headers.get("x-forwarded-proto") === "https",
      path: "/",
      maxAge: 86400 * 7,
    };
    return await transaction(async (q: Query) => {
      const ok = NextResponse.json({ ok: true });
      async function login(id: string) {
        const secret = token();
        await q("DELETE FROM sessions WHERE expiry<? OR token=?", now, key);
        await q(
          "INSERT INTO sessions VALUES (?,?,?)",
          digest(secret),
          id,
          new Date(Date.now() + cookie.maxAge * 1000).toISOString(),
        );
        ok.cookies.set("session", secret, cookie);
        return ok;
      }
      if (body.action === "demo") {
        const wanted = role.parse(body.role);
        const code = sector.parse(
          body.sector || r.cookies.get("demoSector")?.value || "agriculture",
        );
        const secret = r.cookies.get("sandbox")?.value || token();
        const group = digest(secret) + "-" + code;
        ok.cookies.set("sandbox", secret, cookie);
        ok.cookies.set("demoSector", code, cookie);
        let [row] = await q(
          "SELECT id FROM accounts WHERE scope=? AND role=?",
          group,
          wanted,
        );
        if (!row) {
          for (const side of ["umkm", "buyer"]) {
            const id = randomUUID();
            await q(
              "INSERT INTO accounts VALUES (?,?,?,NULL,NULL,?,?,?)",
              id,
              side === "buyer" ? "Sakura Imports" : "Karya Nusantara",
              side,
              group,
              JSON.stringify(sample(code, side === "buyer")),
              now,
            );
            if (side === wanted) row = { id };
          }
        }
        return login(row.id);
      }
      if (body.action === "register" || body.action === "login") {
        const data = auth.parse(body);
        const ip = (
          r.headers.get("x-forwarded-for")?.split(",")[0] ||
          r.headers.get("x-real-ip") ||
          "local"
        ).trim();
        const limitKey = ip + "|" + data.email;
        limit(limitKey);
        const [saved] = await q(
          "SELECT * FROM accounts WHERE email=?",
          data.email,
        );
        if (body.action === "register") {
          if (saved)
            throw new Problem(
              "Email sudah terdaftar / Email already in use",
              409,
            );
          const id = randomUUID();
          await q(
            "INSERT INTO accounts VALUES (?,?,?,?,?,?,NULL,?)",
            id,
            short.parse(data.name),
            data.role,
            data.email,
            (await scryptAsync(data.password, id, 64)).toString("hex"),
            "live",
            now,
          );
          attempts.delete(limitKey);
          return login(id);
        }
        // Always run scrypt, even for unknown emails, so response timing does
        // not reveal whether an account exists.
        const hash = await scryptAsync(
          data.password,
          saved?.id ?? DUMMY_SALT,
          64,
        );
        const stored = Buffer.from(saved?.password ?? "", "hex");
        const valid =
          stored.length === hash.length && timingSafeEqual(hash, stored);
        if (!saved || saved.role !== data.role || !valid)
          throw new Problem(
            "Periksa email, kata sandi dan peran / Check your credentials and role",
            401,
          );
        attempts.delete(limitKey);
        return login(saved.id);
      }
      const [row] = await q(
        "SELECT a.* FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.token=? AND s.expiry>?",
        key,
        now,
      );
      if (!row) throw new Problem("Masuk kembali / Please sign in", 401);
      const me = account(row);
      const rows = await q(
        "SELECT id,name,role,updated,profile FROM accounts WHERE scope=? AND profile IS NOT NULL",
        row.scope,
      );
      const members = rows.map(account);
      const offers: Proposal[] = (
        await q(
          "SELECT payload FROM offers WHERE seller=? OR buyer=?",
          me.id,
          me.id,
        )
      )
        .map((x) => JSON.parse(x.payload))
        .sort((a, b) => b.created.localeCompare(a.created));
      if (!post) {
        for (const item of members)
          if (item.id !== me.id && item.profile) item.profile.checks = [];
        let referenceError = false;
        try {
          members.push(...references(row.scope !== "live"));
        } catch (e) {
          console.error(e);
          referenceError = true;
        }
        // Review summaries are grouped per supplier; the catalog only shows
        // entries for members visible in this scope.
        const memberIds = new Set(members.map((m) => m.id));
        const ratings = (
          await q(
            "SELECT supplier, COUNT(*) AS n, AVG(rating) AS avg FROM reviews GROUP BY supplier",
          )
        )
          .filter((x) => memberIds.has(x.supplier))
          .map((x) => ({
            id: x.supplier,
            count: Number(x.n),
            average: Math.round(Number(x.avg) * 10) / 10,
          }));
        return NextResponse.json(
          { me, referenceError, demo: row.scope !== "live", members, offers, ratings },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      }
      if (body.account !== me.id)
        throw new Problem(
          "Akun berubah. Muat ulang / Account changed. Reload the page.",
          409,
        );
      if (body.action === "logout") {
        await q("DELETE FROM sessions WHERE token=?", key);
        ok.cookies.delete("session");
        return ok;
      }
      if (body.action === "erase" && row.scope === "live") {
        const password = z.string().max(128).parse(body.password);
        if (
          !timingSafeEqual(
            scryptSync(password, me.id, 64),
            Buffer.from(row.password, "hex"),
          )
        )
          throw new Problem("Kata sandi salah / Incorrect password");
        await q("DELETE FROM offers WHERE buyer=? OR seller=?", me.id, me.id);
        await q("DELETE FROM reviews WHERE buyer=? OR supplier=?", me.id, me.id);
        await q("DELETE FROM deals WHERE buyer=? OR supplier=?", me.id, me.id);
        await q(
          "DELETE FROM chat_messages WHERE room IN (SELECT id FROM chat_rooms WHERE buyer=? OR supplier=?)",
          me.id,
          me.id,
        );
        await q(
          "DELETE FROM chat_rooms WHERE buyer=? OR supplier=?",
          me.id,
          me.id,
        );
        await q("DELETE FROM sessions WHERE account=?", me.id);
        await q("DELETE FROM accounts WHERE id=?", me.id);
        ok.cookies.delete("session");
        return ok;
      }
      if (body.action === "profile") {
        if (me.updated !== body.version)
          throw new Problem(
            "Profil berubah. Muat ulang / Reload to see profile changes.",
            409,
          );
        const p = profile.parse(body.profile);
        if (p.price > p.maxPrice)
          throw new Problem("Maximum price must be at least the minimum.");
        if (me.role === "umkm") {
          p.port = short.parse(p.port);
          p.country = "Indonesia";
          p.maxPrice = p.price;
        }
        p.checks = questions(p.sector).filter((x) => p.checks.includes(x));
        await q(
          "UPDATE accounts SET profile=?,updated=? WHERE id=?",
          JSON.stringify(p),
          new Date(
            Math.max(Date.now(), Date.parse(me.updated) + 1),
          ).toISOString(),
          me.id,
        );
        return ok;
      }
      if (body.action === "offer" && me.role === "umkm" && me.profile) {
        const buyer = members.find(
          (x) => x.role === "buyer" && x.id === body.buyer,
        );
        if (
          !buyer?.profile ||
          me.updated !== body.version ||
          buyer.updated !== body.buyerVersion
        )
          throw new Problem(
            "Profil berubah. Periksa kembali tujuan dan harga.",
            409,
          );
        const id = z.uuid().parse(body.id);
        if (offers.some((x) => x.id === id)) return ok;
        const offer: Proposal = {
          id,
          seller: me.id,
          buyer: buyer.id,
          fromName: me.name,
          toName: buyer.name,
          snapshot: { ...me.profile, checks: [] },
          quantity: units.parse(body.quantity),
          message: z.string().trim().min(1).max(1500).parse(body.message),
          status: "Sent",
          feedback: "",
          created: now,
        };
        await q(
          "INSERT INTO offers VALUES (?,?,?,?)",
          id,
          me.id,
          buyer.id,
          JSON.stringify(offer),
        );
        return ok;
      }
      if (body.action === "reply" && me.role === "buyer") {
        const offer = offers.find((p) => p.id === body.id && p.buyer === me.id);
        if (!offer || !["Sent", "Reviewed"].includes(offer.status))
          throw new Problem("Proposal unavailable or already answered.", 409);
        offer.status = z
          .enum([
            "Reviewed",
            "Sample requested",
            "Revision requested",
            "Declined",
          ])
          .parse(body.status);
        offer.feedback = z.string().trim().max(1200).parse(body.feedback);
        if (!offer.feedback && offer.status === "Revision requested")
          throw new Problem("Describe the requested revision.");
        await q(
          "UPDATE offers SET payload=? WHERE id=?",
          JSON.stringify(offer),
          offer.id,
        );
        return ok;
      }
      throw new Problem("Invalid operation", 403);
    });
  } catch (e) {
    if (e instanceof Problem)
      return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return NextResponse.json(
        {
          error:
            "Periksa isian / Check input: " +
            (e instanceof z.ZodError ? e.issues[0].path.join(".") : "JSON"),
        },
        { status: 400 },
      );
    console.error(e);
    return NextResponse.json(
      { error: "Gagal menyimpan atau membaca data / Storage error" },
      { status: 500 },
    );
  }
}
export { handle as GET, handle as POST };
