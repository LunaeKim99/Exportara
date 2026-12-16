"use client";
import {
  Fragment,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Star,
} from "lucide-react";
import { matcher } from "@exportara/matching";
import {
  chatAgree,
  chatReview,
  chatRoom,
  chatRooms,
  chatSend,
  ChatDetail,
  ChatRoom,
  State,
} from "@/model";
import Ring from "./ui/Ring";
import { EmptyState, Skeleton } from "./ui/States";

const POLL_ROOM_MS = 3000;
const POLL_LIST_MS = 8000;
const SUGGESTIONS = {
  buyer: [
    "Can you share the specs and MOQ?",
    "What is your monthly capacity?",
    "Can you send a sample?",
  ],
  umkm: [
    "Bisa kirim spesifikasi lengkap?",
    "Berapa kapasitas per bulan?",
    "Apakah ada syarat sertifikat?",
  ],
};
const STATUS_ID: Record<string, string> = {
  Sent: "Terkirim",
  Reviewed: "Ditinjau",
  "Sample requested": "Sampel diminta",
  "Revision requested": "Revisi diminta",
  Declined: "Ditolak",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function when(iso: string, lang: string) {
  if (!iso) return "";
  const date = new Date(iso);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString(lang, { day: "2-digit", month: "short" });
}

export default function Consultations({ state }: { state: State }) {
  const en = state.me.role === "buyer";
  const lang = en ? "en" : "id";
  const [rooms, setRooms] = useState<ChatRoom[]>();
  const [room, setRoom] = useState<string>();
  const [detail, setDetail] = useState<ChatDetail>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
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
    setDraft("");
    setRooms((list) =>
      list?.map((x) => (x.id === id ? { ...x, unread: 0 } : x)),
    );
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!room || busy || !body) return;
    setBusy(true);
    setError("");
    try {
      const data = await chatSend(room, body);
      setDetail(data);
      shown.current = data.messages.length;
      end.current?.scrollIntoView({ block: "nearest" });
      setDraft("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function agree() {
    if (!room || busy) return;
    setBusy(true);
    setError("");
    try {
      setDetail(await chatAgree(room));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!room || busy || !rating) return;
    setBusy(true);
    setError("");
    try {
      const data = await chatReview(room, rating, reviewText.trim());
      setDetail(data);
      setRating(0);
      setReviewText("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const me = state.me;
  const counterpartAccount = detail
    ? state.members.find((m) => m.id === detail.room.counterpart.id)
    : undefined;
  const counterpartProfile = counterpartAccount?.profile;
  const compare = matcher(
    state.members.filter((m) => m.profile).map((m) => m.profile!),
  );
  const score =
    detail && counterpartProfile && me.profile
      ? me.role === "buyer"
        ? compare(counterpartProfile, me.profile)
        : compare(me.profile, counterpartProfile)
      : undefined;
  const offer = detail
    ? state.offers.find(
        (o) =>
          (o.seller === detail.room.counterpart.id && o.buyer === me.id) ||
          (o.buyer === detail.room.counterpart.id && o.seller === me.id),
      )
    : undefined;
  const filteredRooms = rooms?.filter((x) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      x.counterpart.name.toLowerCase().includes(q) ||
      x.last.toLowerCase().includes(q)
    );
  });
  const listHref = en ? "/buyer/suppliers" : "/dashboard/pembeli";
  const offersHref = en ? "/buyer/proposals" : "/dashboard/penawaran";
  const briefHref = en ? "/buyer/brief" : "/dashboard/kesiapan";
  const deal = detail?.deal;
  const buyerName = detail
    ? en
      ? me.name
      : detail.room.counterpart.name
    : "";
  const supplierName = detail
    ? en
      ? detail.room.counterpart.name
      : me.name
    : "";
  const mineAgreed = deal
    ? en
      ? deal.buyerAgreed
      : deal.supplierAgreed
    : false;
  const dealLabel = deal?.review
    ? en
      ? "Review sent"
      : "Ulasan terkirim"
    : deal?.status === "agreed"
      ? en
        ? "Agreed by both sides"
        : "Disetujui kedua pihak"
      : deal
        ? en
          ? "Waiting for agreement"
          : "Menunggu kesepakatan"
        : en
          ? "No agreement yet"
          : "Belum ada kesepakatan";

  return (
    <div className="consult" data-open={room ? "true" : undefined}>
      <section
        className="consult-list"
        aria-label={en ? "Consultations" : "Konsultasi"}
      >
        <label className="consult-search" htmlFor="room-search">
          <Search aria-hidden="true" />
          <span className="sr-only">
            {en ? "Search conversations" : "Cari percakapan"}
          </span>
          <input
            id="room-search"
            placeholder={en ? "Search conversations…" : "Cari percakapan…"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert">
            {error}{" "}
            <button aria-label="Reload" onClick={() => location.reload()}>
              <RefreshCw />
            </button>
          </p>
        )}
        {!rooms && <Skeleton lines={4} />}
        {rooms && !rooms.length && (
          <EmptyState
            icon={<MessageSquare />}
            title={en ? "No consultation yet" : "Belum ada konsultasi"}
            action={
              <a className="btn" href={listHref}>
                {en ? "Find suppliers" : "Cari pembeli"} <ArrowRight />
              </a>
            }
          >
            {en
              ? "Open a supplier from the matching list and press Consult."
              : "Buka daftar pembeli, lalu tekan Konsultasi pada salah satu pembeli."}
          </EmptyState>
        )}
        {rooms?.length && !filteredRooms?.length ? (
          <p className="hint">
            {en ? "No conversation matches." : "Tidak ada percakapan yang cocok."}
          </p>
        ) : null}
        {filteredRooms?.map((x) => (
          <button
            type="button"
            key={x.id}
            className="consult-room"
            aria-current={room === x.id ? "true" : undefined}
            onClick={() => open(x.id)}
          >
            <span className="avatar" aria-hidden="true">
              {initials(x.counterpart.name)}
            </span>
            <span className="room-main">
              <span className="room-top">
                <strong>{x.counterpart.name}</strong>
                <time dateTime={x.updated}>{when(x.updated, lang)}</time>
              </span>
              <span className="room-meta">
                {x.counterpart.role === "buyer"
                  ? en
                    ? "Buyer"
                    : "Pembeli"
                  : en
                    ? "Supplier"
                    : "Pemasok"}
                {x.counterpart.simulated && (
                  <span className="chip">
                    {en ? "Simulated" : "Simulasi"}
                  </span>
                )}
              </span>
              <span className="chat-preview">
                {x.last || (en ? "No message yet" : "Belum ada pesan")}
              </span>
            </span>
            {x.unread > 0 && (
              <span
                className="chat-unread"
                aria-label={
                  en ? `${x.unread} new` : `${x.unread} pesan baru`
                }
              >
                {x.unread}
              </span>
            )}
          </button>
        ))}
      </section>

      <section
        className="consult-thread"
        aria-label={en ? "Room" : "Ruang chat"}
      >
        {!room && (
          <div className="consult-placeholder">
            <MessageSquare aria-hidden="true" />
            <p>
              {en
                ? "Select a conversation on the left."
                : "Pilih salah satu percakapan di kiri."}
            </p>
          </div>
        )}
        {room && !detail && (
          <div className="consult-loading">
            <Skeleton lines={6} />
          </div>
        )}
        {room && detail && (
          <>
            <header className="consult-head">
              <button
                type="button"
                className="icon-btn"
                aria-label={en ? "Back" : "Kembali"}
                onClick={() => setRoom(undefined)}
              >
                <ArrowLeft />
              </button>
              <span className="avatar" aria-hidden="true">
                {initials(detail.room.counterpart.name)}
              </span>
              <div className="consult-id">
                <h2>{detail.room.counterpart.name}</h2>
                <span>
                  {detail.room.counterpart.role === "buyer"
                    ? en
                      ? "Buyer"
                      : "Pembeli"
                    : en
                      ? "Supplier"
                      : "Pemasok"}
                  {counterpartProfile?.country
                    ? " · " + counterpartProfile.country
                    : ""}
                  {detail.room.counterpart.simulated
                    ? en
                      ? " · Simulated replies"
                      : " · Balasan simulasi"
                    : ""}
                </span>
              </div>
            </header>

            {counterpartProfile && (
              <div className="product-context">
                <span className="ctx-dot" aria-hidden="true" />
                <span>
                  {counterpartProfile.product} ·{" "}
                  {counterpartProfile.volume} {counterpartProfile.unit} · USD{" "}
                  {counterpartProfile.price}
                  {counterpartProfile.maxPrice > counterpartProfile.price
                    ? "–" + counterpartProfile.maxPrice
                    : ""}
                  /{counterpartProfile.unit} · HS {counterpartProfile.hs}
                </span>
              </div>
            )}
            {detail.room.counterpart.simulated && (
              <p className="chat-note">
                {en
                  ? "This contact is a reference profile without an account. Replies are simulated and clearly labelled."
                  : "Kontak ini adalah profil referensi tanpa akun. Balasannya disimulasikan dan diberi label jelas."}
              </p>
            )}

            <ul className="consult-messages">
              {!detail.messages.length && (
                <li className="thread-empty">
                  {en ? "No message yet. Say hello." : "Belum ada pesan. Mulai sapa."}
                </li>
              )}
              {detail.messages.map((m, i) => {
                const day = new Date(m.created).toLocaleDateString(lang, {
                  day: "numeric",
                  month: "short",
                });
                const prev = i
                  ? new Date(detail.messages[i - 1].created).toLocaleDateString(
                      lang,
                      { day: "numeric", month: "short" },
                    )
                  : "";
                return (
                  <Fragment key={m.id}>
                    {day !== prev && (
                      <li className="day-sep" aria-hidden="true">
                        {day}
                      </li>
                    )}
                    <li className={m.sender === me.id ? "mine" : ""}>
                      <div className="chat-meta">
                        <span>
                          {m.sender === me.id
                            ? en
                              ? "You"
                              : "Anda"
                            : detail.room.counterpart.name}
                        </span>
                        <time dateTime={m.created}>
                          {new Date(m.created).toLocaleTimeString(lang, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                        {m.simulated && (
                          <span className="chip">
                            {en ? "Simulated" : "Simulasi"}
                          </span>
                        )}
                      </div>
                      <p>{m.body}</p>
                    </li>
                  </Fragment>
                );
              })}
            </ul>
            <div ref={end} />

            <section
              className="deal-card"
              aria-label={en ? "Deal agreement" : "Kesepakatan deal"}
            >
              <div className="deal-card-top">
                <span className="eyebrow">
                  {en ? "Deal" : "Kesepakatan"}
                </span>
                <b
                  className={
                    "deal-status " +
                    (deal?.review
                      ? "reviewed"
                      : deal?.status === "agreed"
                        ? "agreed"
                        : "pending")
                  }
                >
                  {dealLabel}
                </b>
              </div>
              {deal ? (
                <>
                  <ul className="deal-sides">
                    <li>
                      <span>
                        {buyerName} · {en ? "Buyer" : "Pembeli"}
                      </span>
                      <b aria-label={deal.buyerAgreed ? "agreed" : "waiting"}>
                        {deal.buyerAgreed ? <Check /> : "…"}
                      </b>
                    </li>
                    <li>
                      <span>
                        {supplierName} · {en ? "Supplier" : "Pemasok"}
                      </span>
                      <b
                        aria-label={
                          deal.supplierAgreed ? "agreed" : "waiting"
                        }
                      >
                        {deal.supplierAgreed ? <Check /> : "…"}
                      </b>
                    </li>
                  </ul>
                  {deal.simulated && (
                    <p className="hint">
                      {en
                        ? "The other side is a reference profile without an account; its agreement is simulated and labelled."
                        : "Pihak lain adalah profil referensi tanpa akun; persetujuannya disimulasikan dan diberi label."}
                    </p>
                  )}
                  {deal.status !== "agreed" && (
                    <button
                      type="button"
                      className="btn"
                      disabled={busy || mineAgreed}
                      onClick={agree}
                    >
                      {mineAgreed
                        ? en
                          ? "Waiting for the other side"
                          : "Menunggu pihak lain"
                        : en
                          ? "Agree to the deal"
                          : "Setujui Deal"}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p className="hint">
                    {en
                      ? "No cart or checkout: agree here once you and the supplier have settled the details in this chat."
                      : "Tanpa keranjang atau checkout: sepakati di sini setelah Anda dan pemasok menyetujui detail lewat chat ini."}
                  </p>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={agree}
                  >
                    {en ? "Agree to the deal" : "Setujui Deal"}
                  </button>
                </>
              )}
              {deal?.status === "agreed" && !deal.review && (
                en ? (
                  <form className="deal-review-form" onSubmit={review}>
                    <div
                      className="stars"
                      role="group"
                      aria-label={en ? "Rate this supplier" : "Beri rating pemasok"}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          type="button"
                          key={n}
                          aria-label={`${n} / 5`}
                          aria-pressed={rating === n}
                          onClick={() => setRating(n)}
                        >
                          <Star
                            aria-hidden="true"
                            fill={n <= rating ? "currentColor" : "none"}
                          />
                        </button>
                      ))}
                    </div>
                    <label className="sr-only" htmlFor="review-body">
                      {en ? "Review" : "Ulasan"}
                    </label>
                    <textarea
                      id="review-body"
                      rows={3}
                      maxLength={1000}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder={
                        en
                          ? "How was the product, price and communication?"
                          : "Bagaimana produk, harga dan komunikasinya?"
                      }
                    />
                    <button className="btn" disabled={busy || !rating}>
                      {en ? "Send review" : "Kirim ulasan"}
                    </button>
                  </form>
                ) : (
                  <p className="hint">
                    {en
                      ? "Waiting for the buyer's review."
                      : "Menunggu ulasan buyer."}
                  </p>
                )
              )}
              {deal?.review && (
                <div className="deal-review">
                  <span
                    className="stars-read"
                    aria-label={`${deal.review.rating} / 5`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        aria-hidden="true"
                        fill={
                          n <= deal.review!.rating ? "currentColor" : "none"
                        }
                      />
                    ))}
                  </span>
                  {deal.review.body && <p>{deal.review.body}</p>}
                </div>
              )}
            </section>

            {offer && (
              <div className="offer-card">
                <div className="offer-card-top">
                  <span className="eyebrow">
                    {en ? "Offer" : "Penawaran"} #{offer.id.slice(0, 8)}
                  </span>
                  <b className="badge">
                    {en
                      ? offer.status
                      : (STATUS_ID[offer.status] ?? offer.status)}
                  </b>
                </div>
                <h3>{offer.snapshot.product}</h3>
                <p>
                  {offer.quantity} {offer.snapshot.unit} · USD{" "}
                  {offer.snapshot.price.toFixed(2)}/{offer.snapshot.unit} · FOB{" "}
                  {offer.snapshot.port}
                </p>
                <div className="offer-card-actions">
                  <a className="btn" href={offersHref}>
                    {en ? "Review proposal" : "Lihat penawaran"} <ArrowRight />
                  </a>
                </div>
              </div>
            )}

            <form className="consult-composer" onSubmit={send}>
              <label className="sr-only" htmlFor="message-body">
                {en ? "Message" : "Pesan"}
              </label>
              <textarea
                id="message-body"
                ref={input}
                name="body"
                rows={3}
                required
                maxLength={1000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  en
                    ? "Ask about product, capacity, price or samples…"
                    : "Tanya soal produk, kapasitas, harga atau sampel…"
                }
              />
              <div className="suggestions">
                {SUGGESTIONS[me.role].map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => {
                      setDraft(s);
                      input.current?.focus();
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="composer-row">
                <small className="hint">
                  {en
                    ? "Example sentences, edit before sending."
                    : "Kalimat contoh, sesuaikan sebelum dikirim."}
                </small>
                <button className="btn" disabled={busy || !draft.trim()}>
                  {en ? "Send" : "Kirim"} <Send />
                </button>
              </div>
            </form>
          </>
        )}
      </section>

      <aside
        className="consult-rail"
        aria-label={en ? "Conversation context" : "Konteks percakapan"}
      >
        {detail ? (
          <>
            <section className="rail-card">
              <div className="rail-person">
                <span className="avatar" aria-hidden="true">
                  {initials(detail.room.counterpart.name)}
                </span>
                <div>
                  <strong>{detail.room.counterpart.name}</strong>
                  <small>
                    {detail.room.counterpart.role === "buyer"
                      ? en
                        ? "Buyer"
                        : "Pembeli"
                      : en
                        ? "Supplier"
                        : "Pemasok"}
                    {counterpartProfile?.country
                      ? " · " + counterpartProfile.country
                      : ""}
                  </small>
                </div>
              </div>
              {score !== undefined && (
                <div className="rail-score">
                  <Ring
                    value={score.total}
                    size={72}
                    stroke={7}
                    suffix=""
                    caption="skor"
                    ariaLabel={`${
                      en ? "Match score" : "Skor kecocokan"
                    } ${score.total}`}
                  />
                  <span>
                    {en ? "Match with your brief" : "Kecocokan dengan brief"}
                  </span>
                </div>
              )}
            </section>
            <section className="rail-card">
              <h3>{en ? "Brief" : "Profil produk"}</h3>
              {counterpartProfile ? (
                <p>
                  {counterpartProfile.product} · {counterpartProfile.volume}{" "}
                  {counterpartProfile.unit} · USD {counterpartProfile.price}–
                  {counterpartProfile.maxPrice}/{counterpartProfile.unit} · HS{" "}
                  {counterpartProfile.hs}
                </p>
              ) : (
                <p className="hint">
                  {en ? "Profile not available." : "Profil belum tersedia."}
                </p>
              )}
            </section>
            <section className="rail-card">
              <h3>{en ? "Quick actions" : "Aksi cepat"}</h3>
              <ul className="rail-links">
                <li>
                  <a href={listHref}>
                    {en ? "Browse suppliers" : "Lihat daftar pembeli"}{" "}
                    <ArrowRight aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a href={offersHref}>
                    {en ? "Proposals" : "Penawaran"}{" "}
                    <ArrowRight aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a href={briefHref}>
                    {en ? "Edit brief" : "Edit profil"}{" "}
                    <ArrowRight aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </section>
            <section className="rail-card tip">
              <h3>{en ? "Negotiation tip" : "Tips negosiasi"}</h3>
              <p>
                {en
                  ? "Ask about MOQ, lead time and certificates before agreeing on price."
                  : "Tanyakan MOQ, waktu produksi dan syarat sertifikat sebelum menyepakati harga."}
              </p>
            </section>
            <p className="privacy-note">
              {en
                ? "Only the two accounts in this room can read this conversation."
                : "Percakapan hanya terlihat oleh dua akun di ruang ini."}
            </p>
          </>
        ) : (
          <p className="hint">
            {en
              ? "Select a conversation to see its context."
              : "Pilih percakapan untuk melihat konteksnya."}
          </p>
        )}
      </aside>
    </div>
  );
}
