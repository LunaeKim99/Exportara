"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowLeftRight,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Gauge,
  Globe,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessagesSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Send,
  Store,
  User,
  Users,
} from "lucide-react";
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
import ThemeToggle from "./ui/ThemeToggle";
import Matches from "./Matches";
import Profile from "./Profile";
import Documents from "./Documents";
import Offers from "./Offers";
import Guide from "./Guide";
import Markets from "./Markets";
import Consultations from "./Consultations";
import UmkmSummary from "./UmkmSummary";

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

const tabIcons = {
  umkm: [LayoutGrid, Gauge, Users, Send, FileText, Globe, MessagesSquare],
  buyer: [LayoutDashboard, ClipboardList, Store, Inbox, Package, User, MessagesSquare],
};

const subtitles: Record<Role, Record<string, string>> = {
  umkm: {
    "": "Kelola profil, pembeli dan penawaran ekspor.",
    kesiapan: "Lengkapi data produk dan hitung estimasi FOB.",
    pembeli: "Pembeli yang cocok dengan produkmu.",
    penawaran: "Penawaran yang kamu kirim.",
    dokumen: "Dokumen ekspor siap cetak.",
    pasar: "Data pasar dan kebutuhan pembeli.",
    chat: "Diskusi dengan pembeli.",
  },
  buyer: {
    "": "Your sourcing workspace.",
    brief: "Your company and sourcing brief.",
    suppliers: "Suppliers matched to your brief.",
    proposals: "Incoming proposals.",
    samples: "Requested samples.",
    account: "Account details.",
    chat: "Consultations with suppliers.",
  },
};

export default function Workspace({ role, tab }: { role: Role; tab: string }) {
  const en = role === "buyer",
    base = destination(role);
  const [state, setState] = useState<State>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    // Server and first client render are always expanded; the pre-paint
    // script in the root layout has already applied a saved collapsed
    // preference via <html data-rail>, so syncing here cannot mismatch.
    [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    if (document.documentElement.dataset.rail === "collapsed")
      setCollapsed(true);
  }, []);
  function toggleRail() {
    const next = !collapsed;
    setCollapsed(next);
    document.documentElement.dataset.rail = next ? "collapsed" : "expanded";
    try {
      localStorage.setItem("exportara-rail", next ? "collapsed" : "expanded");
    } catch {
      // Storage may be unavailable; the rail still toggles for this page.
    }
  }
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
  const attention = state
    ? state.offers.filter((o) => o.status !== "Declined").length
    : 0;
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
  const page = items[index]?.[1] || "404";
  return (
    <main className="workspace">
      <aside className="rail" aria-label={en ? "Workspace" : "Ruang kerja"}>
        <div className="rail-brand">
          <Brand />
          <a href="/" className="rail-brand-name" aria-label="Exportara">
            EXPORTARA
          </a>
        </div>
        <button
          type="button"
          className="rail-toggle"
          aria-expanded={!collapsed}
          aria-controls="workspace-rail"
          aria-label={
            collapsed
              ? en
                ? "Expand sidebar"
                : "Perluas bilah sisi"
              : en
                ? "Collapse sidebar"
                : "Ciutkan bilah sisi"
          }
          title={
            collapsed
              ? en
                ? "Expand sidebar"
                : "Perluas bilah sisi"
              : en
                ? "Collapse sidebar"
                : "Ciutkan bilah sisi"
          }
          onClick={toggleRail}
        >
          <PanelLeftClose
            aria-hidden="true"
            className="rail-toggle-icon rail-icon-close"
          />
          <PanelLeftOpen
            aria-hidden="true"
            className="rail-toggle-icon rail-icon-open"
          />
          <span className="rail-toggle-label">
            {en ? "Collapse" : "Ciutkan"}
          </span>
        </button>
        <p className="rail-section">
          {en ? "Buyer workspace" : "Ruang kerja UMKM"}
        </p>
        <nav className="rail-nav" id="workspace-rail" aria-label={en ? "Sections" : "Menu"}>
          {items.map(([id, name], i) => {
            const Icon = tabIcons[role][i];
            const count =
              id === (en ? "proposals" : "penawaran") && attention > 0
                ? attention
                : 0;
            return (
              <a
                key={id}
                aria-current={tab === id ? "page" : undefined}
                aria-label={count ? `${name}, ${count}` : name}
                title={name}
                href={href(i)}
              >
                <Icon aria-hidden="true" />
                <span className="rail-label">{name}</span>
                {count > 0 && <b className="rail-count">{count}</b>}
              </a>
            );
          })}
        </nav>
        <div className="rail-foot">
          <div className="identity">
            <span className="avatar" aria-hidden="true">
              {(state?.me.name ?? "")
                .split(/\s+/)
                .map((w) => w[0])
                .slice(0, 2)
                .join("")
                .toUpperCase() || "EX"}
            </span>
            <div className="rail-id-text">
              <strong>{state?.me.name ?? "Exportara"}</strong>
              <small>
                {en ? "Buyer / Importer" : "UMKM / Eksportir"}
                {state?.demo && (en ? " · Sample" : " · Simulasi")}
              </small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="ws-head">
          <div className="between ws-top">
            <p className="breadcrumb">
              <a href="/">Workspace</a> <span aria-hidden="true">/</span>{" "}
              <span>{page}</span>
            </p>
            <div className="ws-utils">
              <ThemeToggle />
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
                className="icon-btn"
                aria-label={en ? "Log out" : "Keluar"}
                onClick={() => submit({ action: "logout" }, "/")}
                disabled={busy || !state}
              >
                <LogOut />
              </button>
            </div>
          </div>
          <div className="ws-title">
            <h1>{page}</h1>
            <p>{subtitles[role][tab] ?? ""}</p>
          </div>
        </header>
        <div className="ws-body">
          {error && (
            <p role="alert">
              {error}{" "}
              <button aria-label="Reload" onClick={() => location.reload()}>
                <RefreshCw />
              </button>
            </p>
          )}
          {!state && !error && (
            <div className="surface" aria-busy="true">
              <div className="skeleton" aria-hidden="true">
                <span style={{ width: "45%" }} />
                <span style={{ width: "85%" }} />
                <span style={{ width: "70%" }} />
              </div>
            </div>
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
                  en ? (
                    <div className="overview surface">
                      <img
                        src={
                          sectors.find((s) => s.id === profile.sector)!.image
                        }
                        alt=""
                      />
                      <div>
                        <div className="eyebrow">Your brief</div>
                        <h2>{profile.product}</h2>
                        <p>
                          {profile.volume} {profile.unit} · USD {profile.price}–
                          {profile.maxPrice} / {profile.unit}
                        </p>
                        <a className="underline" href={href(1)}>
                          Edit brief
                        </a>
                        <p>
                          <a className="btn" href={href(2)}>
                            Find suppliers <ArrowRight />
                          </a>
                        </p>
                        <a href={href(3)} className="underline">
                          {items[3][1]} ({state.offers.length})
                        </a>
                      </div>
                    </div>
                  ) : (
                    <UmkmSummary
                      state={state}
                      ready={ready!}
                      href={href}
                      consult={consult}
                      busy={busy}
                    />
                  )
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
      </div>
    </main>
  );
}
