"use client";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Globe,
  RotateCcw,
  Search,
} from "lucide-react";
import exportsData from "@seed/markets/exports.json";
import sectorsData from "@seed/sectors.json";
import { State } from "@/model";
import { EmptyState } from "./ui/States";

// Short labels keyed by HS code, so reordering exports.json cannot silently
// swap labels. The sector link is an editorial grouping for filtering only;
// the market figures themselves come solely from exports.json.
const labels: Record<string, string> = {
  "090111": "Kopi",
  "200899": "Buah olahan",
  "940169": "Kursi",
  "520852": "Kain katun",
  "691200": "Keramik",
  "330129": "Minyak atsiri",
  "121221": "Rumput laut",
  "482010": "Buku catatan",
};
const sectorByCode: Record<string, string> = {
  "090111": "agriculture",
  "200899": "food",
  "940169": "furniture",
  "520852": "textiles",
  "691200": "crafts",
  "330129": "personal-care",
  "121221": "seafood",
  "482010": "other",
};

type MarketRow = (typeof exportsData)[number];
type SortKey = "value" | "top" | "name" | "code";

const usdFull = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usdCompact = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function marketStats(row: MarketRow) {
  const total = row.partners.reduce((s, p) => s + p.usd, 0);
  const top = row.partners[0];
  return {
    total,
    top,
    topShare: total > 0 ? (top.usd / total) * 100 : 0,
  };
}

export default function Markets({ state }: { state: State }) {
  const profileHs = state.me.profile?.hs ?? "";
  const maxTotal = useMemo(
    () => Math.max(...exportsData.map((r) => marketStats(r).total)),
    [],
  );
  const destinations = useMemo(
    () =>
      [...new Set(exportsData.flatMap((r) => r.partners.map((p) => p.name)))].sort(
        (a, b) => a.localeCompare(b, "id"),
      ),
    [],
  );
  const groups = useMemo(
    () =>
      sectorsData
        .filter((s) => Object.values(sectorByCode).includes(s.id))
        .map((s) => ({ id: s.id, label: s.label_id })),
    [],
  );

  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [destination, setDestination] = useState("");
  const [sort, setSort] = useState<SortKey>("value");
  const [onlyMine, setOnlyMine] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(
    () =>
      new Set(
        profileHs && exportsData.some((r) => r.code === profileHs)
          ? [profileHs]
          : [],
      ),
  );

  const members = useMemo(
    () =>
      state.members.filter(
        (a) =>
          !a.source &&
          a.role === "buyer" &&
          (!state.me.profile || state.me.profile.sector === a.profile!.sector),
      ),
    [state],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = exportsData.filter((row) => {
      if (onlyMine && row.code !== profileHs) return false;
      if (group && sectorByCode[row.code] !== group) return false;
      if (
        destination &&
        !row.partners.some((p) => p.name === destination)
      )
        return false;
      if (!q) return true;
      const hay = [
        row.code,
        labels[row.code] ?? "",
        row.description,
        ...row.partners.map((p) => p.name),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    return [...rows].sort((a, b) => {
      if (sort === "name")
        return (labels[a.code] ?? a.code).localeCompare(
          labels[b.code] ?? b.code,
          "id",
        );
      if (sort === "code") return a.code.localeCompare(b.code);
      if (sort === "top")
        return (
          marketStats(b).top.usd - marketStats(a).top.usd ||
          a.code.localeCompare(b.code)
        );
      return (
        marketStats(b).total - marketStats(a).total ||
        a.code.localeCompare(b.code)
      );
    });
  }, [query, group, destination, sort, onlyMine, profileHs]);

  const hasFilters = Boolean(query || group || destination || onlyMine);
  function reset() {
    setQuery("");
    setGroup("");
    setDestination("");
    setSort("value");
    setOnlyMine(false);
  }
  function toggle(code: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  return (
    <>
      <section className="surface markets-panel" aria-labelledby="markets-title">
        <p className="eyebrow">Riset pasar · ekspor Indonesia {exportsData[0].year}</p>
        <h2 id="markets-title">Pasar berdasarkan kode HS</h2>
        <p>
          Nilai ekspor ke lima tujuan teratas per kode HS dari UN Comtrade
          (data tersimpan, diperiksa {exportsData[0].checked}). Indeks nilai
          membandingkan total lima tujuan dengan produk terbesar di dataset
          ini (0–100) — bukan prediksi permintaan.
        </p>
        {profileHs && !exportsData.some((r) => r.code === profileHs) && (
          <p role="note">
            Kode profilmu {profileHs} belum ada di dataset pasar ini. Cari
            kode lain atau lihat kebutuhan pembeli di bawah.
          </p>
        )}

        <form
          className="markets-filters"
          role="search"
          aria-label="Saring riset pasar"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="market-search">
            <label htmlFor="market-q">Cari produk, kode HS, atau negara</label>
            <div className="market-search-input">
              <Search aria-hidden="true" />
              <input
                id="market-q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="mis. kopi, 0901, USA…"
                autoComplete="off"
              />
            </div>
          </div>
          <div>
            <label htmlFor="market-group">Kelompok produk</label>
            <select
              id="market-group"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="">Semua kelompok</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market-dest">Negara tujuan</label>
            <select
              id="market-dest"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            >
              <option value="">Semua tujuan</option>
              {destinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="market-sort">Urutkan</label>
            <select
              id="market-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="value">Nilai 5 tujuan (terbesar)</option>
              <option value="top">Tujuan teratas (terbesar)</option>
              <option value="name">Nama produk A–Z</option>
              <option value="code">Kode HS</option>
            </select>
          </div>
          <label className="market-mine">
            <input
              type="checkbox"
              checked={onlyMine}
              disabled={!profileHs}
              onChange={(e) => setOnlyMine(e.target.checked)}
            />
            Hanya kode profilku{profileHs ? ` (${profileHs})` : ""}
          </label>
          {hasFilters && (
            <button type="button" className="btn ghost" onClick={reset}>
              <RotateCcw aria-hidden="true" /> Atur ulang saringan
            </button>
          )}
        </form>

        <p className="markets-count" aria-live="polite">
          Menampilkan {filtered.length} dari {exportsData.length} kode HS
          {destination ? ` yang mengekspor ke ${destination}` : ""}
          {group
            ? ` · ${groups.find((g) => g.id === group)?.label ?? group}`
            : ""}
          .
        </p>

        {!filtered.length && (
          <EmptyState
            icon={<Globe aria-hidden="true" />}
            title="Tidak ada pasar yang cocok"
            action={
              <button type="button" className="btn" onClick={reset}>
                Atur ulang saringan
              </button>
            }
          >
            Coba kata kunci lain, atau kosongkan saringan negara dan kelompok
            produk.
          </EmptyState>
        )}

        <div className="market-grid">
          {filtered.map((row) => {
            const { total, top, topShare } = marketStats(row);
            const index = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
            const label = labels[row.code] ?? row.description;
            const sectorId = sectorByCode[row.code];
            const sector = sectorsData.find((s) => s.id === sectorId);
            const isOpen = expanded.has(row.code);
            const maxPartner = row.partners[0].usd;
            return (
              <article className="market-card" key={row.code}>
                <div className="market-card-top">
                  <div>
                    <p className="eyebrow">
                      HS {row.code}
                      {row.code === profileHs && (
                        <span className="chip market-mine-chip">
                          Kode profilmu
                        </span>
                      )}
                    </p>
                    <h3>{label}</h3>
                    <p lang="en" className="market-desc">
                      {row.description}
                    </p>
                  </div>
                  <div className="market-index" aria-label={`Indeks nilai ${index} dari 100`}>
                    <b>{index}</b>
                    <small>indeks nilai</small>
                  </div>
                </div>

                <dl className="market-metrics">
                  <div>
                    <dt>Total 5 tujuan ({row.year})</dt>
                    <dd>
                      USD {usdCompact.format(total)}
                      <small> ({usdFull.format(total)})</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Tujuan teratas</dt>
                    <dd>
                      {top.name}{" "}
                      <small>
                        · {topShare.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%
                        dari total 5 tujuan
                      </small>
                    </dd>
                  </div>
                  {sector && (
                    <div>
                      <dt>Kelompok</dt>
                      <dd>{sector.label_id}</dd>
                    </div>
                  )}
                </dl>

                <div className="market-bars" aria-hidden="true">
                  {row.partners.map((p) => (
                    <span
                      key={p.name}
                      className="market-bar"
                      style={{ width: `${Math.max(3, (p.usd / maxPartner) * 100)}%` }}
                      title={`${p.name} · ${usdFull.format(p.usd)}`}
                    />
                  ))}
                </div>
                <p className="market-bar-caption">
                  {row.partners.map((p) => p.name).join(" · ")}
                </p>

                <div className="market-actions">
                  <button
                    type="button"
                    className="btn ghost"
                    aria-expanded={isOpen}
                    aria-controls={`market-detail-${row.code}`}
                    onClick={() => toggle(row.code)}
                  >
                    {isOpen ? "Tutup rincian" : "Lihat rincian"}{" "}
                    <ChevronDown aria-hidden="true" />
                  </button>
                  {sectorId && (
                    <a
                      className="btn"
                      href={`/dashboard/kesiapan?sector=${sectorId}`}
                    >
                      Pakai untuk profil <ArrowRight aria-hidden="true" />
                    </a>
                  )}
                  <a className="text-link" href="/dashboard/pembeli">
                    Lihat pembeli terkait <span aria-hidden="true">→</span>
                  </a>
                </div>

                {isOpen && (
                  <div className="market-detail" id={`market-detail-${row.code}`}>
                    <h4>Lima tujuan teratas · {row.year}</h4>
                    <div className="table-scroll">
                      <table>
                        <caption className="sr-only">
                          Nilai ekspor Indonesia untuk HS {row.code} ke lima
                          tujuan teratas
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">Negara tujuan</th>
                            <th scope="col">Nilai ekspor</th>
                            <th scope="col">Bagian dari 5 tujuan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {row.partners.map((p) => (
                            <tr key={p.name}>
                              <th scope="row">{p.name}</th>
                              <td>{usdFull.format(p.usd)}</td>
                              <td>
                                {total > 0
                                  ? ((p.usd / total) * 100).toLocaleString(
                                      "id-ID",
                                      { maximumFractionDigits: 1 },
                                    )
                                  : "0"}
                                %
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="market-source">
                      Sumber:{" "}
                      <a href={row.source} target="_blank" rel="noreferrer">
                        UN Comtrade · diperiksa {row.checked}{" "}
                        <ExternalLink aria-hidden="true" />
                      </a>
                      {profileHs && row.code !== profileHs && (
                        <> · Kode profilmu {profileHs} tidak ditampilkan di sini.</>
                      )}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <div className="surface">
        <h2>Kebutuhan menurut negara tujuan</h2>
        <p>
          Sumber · {state.demo ? "simulasi" : "profil pembeli di EXPORTARA"}.
          Harga dan volume berasal dari masing-masing pembeli.
        </p>
        {!members.length && <p>Belum ada permintaan di sektor ini.</p>}
        {[...members]
          .sort((a, b) => a.profile!.country.localeCompare(b.profile!.country))
          .map((m) => (
            <div className="comparison" key={m.id}>
              <h3>
                {m.profile!.country} · {m.name}
              </h3>
              <p>
                {m.profile!.product} · minimal {m.profile!.volume}{" "}
                {m.profile!.unit} · USD {m.profile!.price}–{m.profile!.maxPrice}
                /{m.profile!.unit}
              </p>
              <small>Diperbarui {m.updated.slice(0, 10)}</small>
            </div>
          ))}
      </div>
    </>
  );
}
