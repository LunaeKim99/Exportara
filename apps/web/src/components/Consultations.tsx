"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, RefreshCw, Send } from "lucide-react";
import {
  chatRoom,
  chatRooms,
  chatSend,
  ChatDetail,
  ChatRoom,
  State,
} from "@/model";

const POLL_ROOM_MS = 3000;
const POLL_LIST_MS = 8000;

export default function Consultations({ state }: { state: State }) {
  const en = state.me.role === "buyer";
  const [rooms, setRooms] = useState<ChatRoom[]>();
  const [room, setRoom] = useState<string>();
  const [detail, setDetail] = useState<ChatDetail>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const shown = useRef(0);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("room");
    if (id) setRoom(id);
  }, []);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const data = await chatRooms();
        if (alive) setRooms(data.rooms);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    }
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, POLL_LIST_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const id = room;
    if (!id) {
      setDetail(undefined);
      return;
    }
    let alive = true;
    let pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const data = await chatRoom(id!);
        if (!alive) return;
        setDetail(data);
        setError("");
      } catch (e) {
        if (alive) setError((e as Error).message);
      } finally {
        pending = false;
      }
    }
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, POLL_ROOM_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [room]);

  useEffect(() => {
    const count = detail?.messages.length ?? 0;
    if (count !== shown.current) {
      shown.current = count;
      end.current?.scrollIntoView({ block: "nearest" });
    }
  }, [detail]);

  function open(id: string) {
    setRoom(id);
    setRooms((list) =>
      list?.map((x) => (x.id === id ? { ...x, unread: 0 } : x)),
    );
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!room || busy) return;
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body") ?? "");
    setBusy(true);
    setError("");
    try {
      const data = await chatSend(room, body);
      setDetail(data);
      shown.current = data.messages.length;
      end.current?.scrollIntoView({ block: "nearest" });
      form.reset();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      <section className="chat-list" aria-label={en ? "Consultations" : "Konsultasi"}>
        <div className="between mb-3">
          <h2 style={{ fontSize: 24 }}>
            {en ? "Consultations" : "Konsultasi"}
          </h2>
        </div>
        {error && (
          <p role="alert">
            {error}{" "}
            <button aria-label="Reload" onClick={() => location.reload()}>
              <RefreshCw />
            </button>
          </p>
        )}
        {!rooms && <p>{en ? "Loading…" : "Memuat data…"}</p>}
        {rooms && !rooms.length && (
          <div className="surface">
            <p>
              {en
                ? "No consultation yet. Open a supplier from the matching list and press Consult."
                : "Belum ada konsultasi. Buka daftar pembeli lalu tekan Konsultasi."}
            </p>
          </div>
        )}
        {rooms?.map((x) => (
          <button
            type="button"
            key={x.id}
            className="chat-room-item"
            aria-current={room === x.id ? "true" : undefined}
            onClick={() => open(x.id)}
          >
            <span className="between">
              <strong>{x.counterpart.name}</strong>
              {x.unread > 0 && (
                <span className="chat-unread" aria-label={`${x.unread} new`}>
                  {x.unread}
                </span>
              )}
            </span>
            <span className="chat-meta">
              {x.counterpart.role === "buyer"
                ? en
                  ? "Buyer"
                  : "Pembeli"
                : en
                  ? "Supplier"
                  : "Pemasok"}
              {x.counterpart.simulated && (
                <span className="chip">{en ? "Simulated" : "Simulasi"}</span>
              )}
            </span>
            {x.last && <span className="chat-preview">{x.last}</span>}
          </button>
        ))}
      </section>

      <section className="chat-thread surface" aria-label={en ? "Room" : "Ruang chat"}>
        {!room && (
          <p>
            {en
              ? "Select a conversation on the left."
              : "Pilih salah satu percakapan di kiri."}
          </p>
        )}
        {room && !detail && <p>{en ? "Loading…" : "Memuat data…"}</p>}
        {room && detail && (
          <>
            <div className="between chat-head">
              <button
                type="button"
                aria-label={en ? "Back" : "Kembali"}
                onClick={() => setRoom(undefined)}
              >
                <ArrowLeft />
              </button>
              <div>
                <strong>{detail.room.counterpart.name}</strong>
                {detail.room.counterpart.simulated && (
                  <span className="chip">
                    {en ? "Simulated replies" : "Balasan simulasi"}
                  </span>
                )}
              </div>
            </div>
            {detail.room.counterpart.simulated && (
              <p className="chat-note">
                {en
                  ? "This contact is a reference profile without an account. Replies are simulated and clearly labelled."
                  : "Kontak ini adalah profil referensi tanpa akun. Balasannya disimulasikan dan diberi label jelas."}
              </p>
            )}
            <ul className="chat-messages">
              {!detail.messages.length && (
                <li>
                  {en
                    ? "No message yet. Say hello."
                    : "Belum ada pesan. Mulai sapa."}
                </li>
              )}
              {detail.messages.map((m) => (
                <li
                  key={m.id}
                  className={m.sender === state.me.id ? "mine" : ""}
                >
                  <div className="chat-meta">
                    <span>
                      {m.sender === state.me.id
                        ? en
                          ? "You"
                          : "Anda"
                        : detail.room.counterpart.name}
                    </span>
                    <time dateTime={m.created}>
                      {new Date(m.created).toLocaleTimeString(
                        en ? "en" : "id",
                        { hour: "2-digit", minute: "2-digit" },
                      )}
                    </time>
                    {m.simulated && (
                      <span className="chip">
                        {en ? "Simulated" : "Simulasi"}
                      </span>
                    )}
                  </div>
                  <p>{m.body}</p>
                </li>
              ))}
            </ul>
            <div ref={end} />
            <form className="chat-composer" onSubmit={send}>
              <label>
                {en ? "Message" : "Pesan"}
                <textarea
                  name="body"
                  rows={3}
                  required
                  maxLength={1000}
                  placeholder={
                    en
                      ? "Ask about product, capacity, price or samples…"
                      : "Tanya soal produk, kapasitas, harga atau sampel…"
                  }
                />
              </label>
              <button className="btn" disabled={busy}>
                {en ? "Send" : "Kirim"} <Send />
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
