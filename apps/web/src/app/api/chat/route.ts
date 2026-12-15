import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { transaction, Query } from "@/server/db";
import { references } from "@/server/references";
import {
  Account,
  ChatDetail,
  ChatMessage,
  ChatRoom,
  Role,
} from "@/model";

export const runtime = "nodejs";

type Row = Record<string, string>;
const MESSAGE_LIMIT = 1000;
const HISTORY_LIMIT = 200;
const id = z.string().trim().min(1).max(120);
const text = z.string().trim().min(1).max(MESSAGE_LIMIT);

class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

// Per-process throttle, same trade-off as the workspace endpoint: it stops
// trivial flooding in one deployment but is not shared across instances.
const posts = new Map<string, { count: number; reset: number }>();
const WINDOW = 60_000,
  MAX_POSTS = 20;
function limit(key: string) {
  const now = Date.now();
  if (posts.size > 5000)
    for (const [k, v] of posts) if (v.reset < now) posts.delete(k);
  const entry = posts.get(key);
  if (!entry || entry.reset < now) {
    posts.set(key, { count: 1, reset: now + WINDOW });
    return;
  }
  if (++entry.count > MAX_POSTS)
    throw new Problem("Terlalu banyak pesan. Tunggu sebentar / Too many messages. Slow down.", 429);
}

function account(row: Row): Account {
  return {
    id: row.id,
    name: row.name,
    role: row.role as Role,
    updated: row.updated,
    profile: row.profile ? JSON.parse(row.profile) : null,
  };
}

function counterpart(room: Row, me: Account) {
  return room.buyer === me.id ? room.supplier : room.buyer;
}

function roomView(
  room: Row,
  me: Account,
  directory: Map<string, Account>,
  accounts: Set<string>,
  unread = 0,
  last = "",
): ChatRoom {
  const other = counterpart(room, me);
  const found = directory.get(other);
  return {
    id: room.id,
    counterpart: {
      id: other,
      name: found?.name ?? (me.role === "buyer" ? "Pemasok" : "Pembeli"),
      role: found?.role ?? (me.role === "buyer" ? "umkm" : "buyer"),
      // Reference contacts have no account and can never sign in, so their
      // side of the conversation is simulated and labelled as such in the UI.
      simulated: !accounts.has(other),
    },
    updated: room.updated,
    unread,
    last,
  };
}

function messageView(row: Row): ChatMessage {
  return {
    id: row.id,
    sender: row.sender,
    role: row.role as Role,
    body: row.body,
    created: row.created,
    simulated: row.simulated === "1",
  };
}

async function history(q: Query, room: string): Promise<ChatMessage[]> {
  const rows = await q(
    "SELECT * FROM chat_messages WHERE room=? ORDER BY created DESC, id DESC LIMIT " +
      HISTORY_LIMIT,
    room,
  );
  return rows.reverse().map(messageView);
}

function simulatedReply(role: Role): string {
  return role === "buyer"
    ? "Thank you for reaching out. This is a simulated buyer reply: your message was received and the product details will be reviewed. Please send a formal offer for documents and pricing."
    : "Terima kasih sudah menghubungi kami. Ini balasan simulasi pemasok: pesan Anda sudah diterima dan akan ditinjau. Untuk dokumen dan harga resmi, silakan gunakan alur penawaran.";
}

async function handle(r: NextRequest) {
  try {
    const post = r.method === "POST";
    if (
      post &&
      (!r.headers.get("content-type")?.includes("application/json") ||
        r.headers.get("sec-fetch-site") === "cross-site")
    )
      throw new Problem("Invalid request");
    const raw = post ? await r.json() : {};
    const key = createHash("sha256")
      .update(r.cookies.get("session")?.value || "")
      .digest("hex");
    const now = new Date().toISOString();
    return await transaction(async (q: Query) => {
      const [row] = await q(
        "SELECT a.* FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.token=? AND s.expiry>?",
        key,
        now,
      );
      if (!row) throw new Problem("Masuk kembali / Please sign in", 401);
      const me = account(row);
      const directory = new Map<string, Account>();
      const accountIds = new Set<string>();
      for (const item of await q(
        "SELECT id,name,role,updated,profile FROM accounts WHERE scope=?",
        row.scope,
      )) {
        const value = account(item);
        directory.set(value.id, value);
        accountIds.add(value.id);
      }
      try {
        for (const item of references(row.scope !== "live"))
          directory.set(item.id, item);
      } catch (e) {
        // A broken reference CSV must not take the chat down; reference rooms
        // simply fall back to the generic counterpart label.
        console.error(e);
      }

      if (!post) {
        const roomId = r.nextUrl.searchParams.get("room");
        if (roomId) {
          const [room] = await q(
            "SELECT * FROM chat_rooms WHERE id=? AND (buyer=? OR supplier=?)",
            z.uuid().parse(roomId),
            me.id,
            me.id,
          );
          if (!room) throw new Problem("Room not found", 404);
          // Opening a room marks the other side's messages as read. Polling
          // calls this endpoint, so the update only touches unread rows.
          await q(
            "UPDATE chat_messages SET read_at=? WHERE room=? AND sender<>? AND read_at=''",
            now,
            room.id,
            me.id,
          );
          const detail: ChatDetail = {
            room: roomView(room, me, directory, accountIds),
            messages: await history(q, room.id),
            serverTime: now,
          };
          return NextResponse.json(detail, {
            headers: { "Cache-Control": "private, no-store" },
          });
        }
        const rooms = await q(
          "SELECT * FROM chat_rooms WHERE buyer=? OR supplier=? ORDER BY updated DESC LIMIT 50",
          me.id,
          me.id,
        );
        const counts = new Map(
          (
            await q(
              "SELECT room, COUNT(*) AS n FROM chat_messages WHERE sender<>? AND read_at='' GROUP BY room",
              me.id,
            )
          ).map((x) => [x.room, Number(x.n)]),
        );
        const list: ChatRoom[] = [];
        for (const room of rooms) {
          const [last] = await q(
            "SELECT body FROM chat_messages WHERE room=? ORDER BY created DESC LIMIT 1",
            room.id,
          );
          list.push(
            roomView(
              room,
              me,
              directory,
              accountIds,
              counts.get(room.id) ?? 0,
              last?.body ?? "",
            ),
          );
        }
        return NextResponse.json(
          { rooms: list },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      }

      const action = z.enum(["consult", "message"]).parse(raw.action);

      if (action === "consult") {
        const other = id.parse(raw.counterpart);
        const found = directory.get(other);
        if (!found || found.role === me.role)
          throw new Problem("Kontak tidak ditemukan / Contact not found", 404);
        const [buyer, supplier] =
          me.role === "buyer" ? [me.id, other] : [other, me.id];
        let [room] = await q(
          "SELECT id FROM chat_rooms WHERE buyer=? AND supplier=?",
          buyer,
          supplier,
        );
        if (!room) {
          const roomId = randomUUID();
          await q(
            "INSERT INTO chat_rooms VALUES (?,?,?,?,?)",
            roomId,
            buyer,
            supplier,
            now,
            now,
          );
          room = { id: roomId };
        }
        return NextResponse.json({ room: room.id });
      }

      const roomId = z.uuid().parse(raw.room);
      const [room] = await q(
        "SELECT * FROM chat_rooms WHERE id=? AND (buyer=? OR supplier=?)",
        roomId,
        me.id,
        me.id,
      );
      if (!room) throw new Problem("Room not found", 404);
      limit(me.id);
      const body = text.parse(raw.body);
      await q(
        "INSERT INTO chat_messages VALUES (?,?,?,?,?,?,'','')",
        randomUUID(),
        room.id,
        me.id,
        me.role,
        body,
        now,
      );
      let updated = now;
      const other = counterpart(room, me);
      if (!accountIds.has(other)) {
        updated = new Date(Date.parse(now) + 1).toISOString();
        await q(
          "INSERT INTO chat_messages VALUES (?,?,?,?,?,?,'','1')",
          randomUUID(),
          room.id,
          other,
          me.role === "buyer" ? "umkm" : "buyer",
          simulatedReply(me.role === "buyer" ? "umkm" : "buyer"),
          updated,
        );
      }
      await q("UPDATE chat_rooms SET updated=? WHERE id=?", updated, room.id);
      const detail: ChatDetail = {
        room: roomView(
          { ...room, updated },
          me,
          directory,
          accountIds,
        ),
        messages: await history(q, room.id),
        serverTime: now,
      };
      return NextResponse.json(detail);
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
