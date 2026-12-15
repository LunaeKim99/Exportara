"use client";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowLeftRight, RefreshCw, LogOut } from "lucide-react";
import { readiness } from "@exportara/matching";
import {
  chatConsult,
  request,
  State,
  sectors,
  questions,
  Role,
  demo,
  destination,
} from "@/model";
import Brand from "./ui/Brand";
import Matches from "./Matches";
import Profile from "./Profile";
import Documents from "./Documents";
import Offers from "./Offers";
import Guide from "./Guide";
import Markets from "./Markets";
import Consultations from "./Consultations";
const tabs = {
  umkm: [
    ["", "Ringkasan"],
    ["kesiapan", "Kesiapan & FOB"],
    ["pembeli", "Pembeli"],
    ["penawaran", "Penawaran"],
    ["dokumen", "Dokumen"],
    ["pasar", "Pasar"],
    ["chat", "Konsultasi"],
  ],
  buyer: [
    ["", "Overview"],
    ["brief", "Buyer brief"],
    ["suppliers", "Suppliers"],
    ["proposals", "Incoming proposals"],
    ["samples", "Samples"],
    ["account", "Account"],
    ["chat", "Consultations"],
  ],
};
export default function Workspace({ role, tab }: { role: Role; tab: string }) {
  const en = role === "buyer",
    base = destination(role);
  const [state, setState] = useState<State>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const items = tabs[role],
    index = items.findIndex(([id]) => id === tab);
  const href = (i: number) => base + (i ? "/" + items[i][0] : "");
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/workspace", { cache: "no-store" });
        if (!alive) return;
        if (res.status === 401) {
          location.replace("/login?role=" + role);
          return;
        }
        const data = await res.json();
        if (!res.ok) throw Error(data.error);
        if (data.me.role !== role) {
          location.replace(destination(data.me.role));
          return;
        }
        if (alive) setState(data);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    }
    load();
    const timer =
      index === 3 || index === 0
        ? setInterval(() => {
            if (!document.hidden) load();
          }, 10000)
        : undefined;
    document
      .querySelector("nav [aria-current]")
      ?.scrollIntoView({ inline: "center", block: "nearest" });
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [index, role, en]);
  async function consult(id: string) {
    setBusy(true);
    setError("");
    try {
      const { room } = await chatConsult(id);
      location.assign(base + "/chat?room=" + encodeURIComponent(room));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function submit(data: object, to: string) {
    setBusy(true);
    setError("");
    try {
      await request({ ...data, account: state!.me.id });
      location.assign(to);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  const profile = state?.me.profile;
  const ready = profile && readiness(questions(profile.sector), profile.checks);
  const target = state
    ? sectors.find(
        (x) => x.id === new URLSearchParams(location.search).get("sector"),
      )?.id
    : undefined;
  const setup = (
    <div className="surface">
      <h2>{en ? "What are you looking for?" : "Apa produkmu?"}</h2>
      <p>
        {en
          ? "Add a brief to find matching suppliers."
          : "Isi profil produk untuk memeriksa kesiapan dan mencari pembeli."}
      </p>
      <a className="btn" href={href(1)}>
        {items[1][1]}
        <ArrowRight />
      </a>
    </div>
  );
  return (
    <main className="workspace">
      <header>
        <div className="frame">
          <div className="between">
            <div className="flex gap-3 items-center">
              <Brand />
              <a href="/" className="font-bold">
                EXPORTARA
              </a>
            </div>
            <div className="flex items-center gap-4">
              {state?.demo && (
                <button
                  className="swap"
                  onClick={() => demo(en ? "umkm" : "buyer")}
                >
                  <ArrowLeftRight />
                  {en ? "Demo UMKM" : "Demo Buyer"}
                </button>
              )}
              <button
                aria-label={en ? "Log out" : "Keluar"}
                onClick={() => submit({ action: "logout" }, "/")}
                disabled={busy || !state}
              >
                <LogOut />
              </button>
            </div>
          </div>
          <div className="mt-10 mb-3">
            {state?.me.name}{" "}
            {state?.demo && (en ? "· Sample workspace" : "· Simulasi")}
          </div>
          <h1>{items[index]?.[1] || "404"}</h1>
        </div>
      </header>
      <div className="frame">
        <nav className="tabs">
          {items.map(([id, name], i) => (
            <a
              key={id}
              aria-current={tab === id ? "page" : undefined}
              href={href(i)}
            >
              {name}
            </a>
          ))}
        </nav>
        {error && (
          <p role="alert">
            {error}{" "}
            <button aria-label="Reload" onClick={() => location.reload()}>
              <RefreshCw />
            </button>
          </p>
        )}
        {!state && !error && (
          <div className="surface">{en ? "Loading…" : "Memuat data…"}</div>
        )}
        {state && (
          <>
            {state.referenceError && (
              <p role="alert">
                {en
                  ? "Check the reference CSV file."
                  : "Periksa format CSV profil referensi."}
              </p>
            )}
            {index === 0 &&
              (profile ? (
                <div className="overview surface">
                  <img
                    src={sectors.find((s) => s.id === profile.sector)!.image}
                    alt=""
                  />
                  <div>
                    <div className="eyebrow">
                      {en ? "Your brief" : "Profil produk"}
                    </div>
                    <h2>{profile.product}</h2>
                    <p>
                      {profile.volume} {profile.unit} · USD {profile.price}
                      {en ? "–" + profile.maxPrice : ""} / {profile.unit}
                    </p>
                    {!en && ready && (
                      <>
                        <div className="flex gap-4 items-center">
                          <svg
                            viewBox="0 0 100 60"
                            width="105"
                            height="64"
                            aria-hidden="true"
                          >
                            <path
                              d="M6 53 A44 44 0 0 1 94 53"
                              fill="none"
                              stroke="var(--blue-light)"
                              strokeWidth="10"
                            />
                            <path
                              d="M6 53 A44 44 0 0 1 94 53"
                              fill="none"
                              stroke="var(--navy)"
                              strokeWidth="10"
                              pathLength="100"
                              strokeDasharray={ready.total + " 100"}
                            />
                          </svg>
                          <h3>Kesiapan {ready.total}%</h3>
                        </div>
                        <ul>
                          {ready.missing.map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    <a className="underline" href={href(1)}>
                      {en ? "Edit brief" : "Edit profil"}
                    </a>
                    <p>
                      <a className="btn" href={href(2)}>
                        {en ? "Find suppliers" : "Temukan pembeli"}
                        <ArrowRight />
                      </a>
                    </p>
                    <a href={href(3)} className="underline">
                      {items[3][1]} ({state.offers.length})
                    </a>
                  </div>
                </div>
              ) : (
                setup
              ))}
            {index === 1 && (
              <Profile
                busy={busy}
                state={state}
                sector={target}
                save={(data) => submit(data, base)}
              />
            )}
            {index === 2 &&
              (profile ? (
                <Matches
                  state={state}
                  send={(data) => submit(data, href(3))}
                  consult={consult}
                  busy={busy}
                  error={error}
                />
              ) : (
                setup
              ))}
            {(index === 3 || (index === 4 && en)) && (
              <Offers
                key={state.me.id}
                state={state}
                samples={index === 4}
                reply={(data) => submit(data, href(3))}
                busy={busy}
              />
            )}
            {index === 4 &&
              !en &&
              (profile ? (
                <Documents p={profile} company={state.me.name} />
              ) : (
                setup
              ))}
            {index === 5 &&
              (en ? (
                <div className="surface">
                  <h2>{state.me.name}</h2>
                  <p>Buyer / Importer · {profile?.country}</p>
                  <a href={href(1)} className="btn">
                    Update brief <ArrowRight />
                  </a>
                </div>
              ) : (
                <Markets state={state} />
              ))}
            {index === 6 && <Consultations state={state} />}
            {!en && (index === 0 || index === 5) && <Guide />}
            {!state.demo && index === (en ? 5 : 0) && (
              <details className="surface">
                <summary>{en ? "Delete account" : "Hapus akun"}</summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (
                      confirm(
                        en
                          ? "Permanently remove your account and all related proposals for both parties?"
                          : "Hapus permanen akun dan semua penawaran terkait dari kedua pihak?",
                      )
                    )
                      submit(
                        {
                          action: "erase",
                          password: new FormData(e.currentTarget).get(
                            "password",
                          ),
                        },
                        "/",
                      );
                  }}
                >
                  <label>
                    {en ? "Password" : "Kata sandi"}
                    <input
                      required
                      name="password"
                      type="password"
                      autoComplete="current-password"
                    />
                  </label>
                  <button disabled={busy} className="btn dark">
                    {en ? "Delete permanently" : "Hapus permanen"}
                  </button>
                </form>
              </details>
            )}
          </>
        )}
      </div>
    </main>
  );
}
