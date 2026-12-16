"use client";
import { useRef, useState } from "react";
import { matcher, weights } from "@exportara/matching";
import { Account, State, sectors, english } from "@/model";
import {
  ArrowRight,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import Ring from "./ui/Ring";
import { EmptyState } from "./ui/States";

const LABELS = ["HS code", "Description", "Capacity", "Certificates", "FOB price"];

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function sectorName(id: string) {
  const i = sectors.findIndex((s) => s.id === id);
  return i === -1 ? id : english[i];
}

type Row = {
  account: Account;
  total: number;
  points: number[];
  missing: string[];
};

export default function SupplierCatalog({
  state,
  consult,
  busy,
}: {
  state: State;
  consult: (id: string) => void;
  busy: boolean;
}) {
  const p = state.me.profile!;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score" | "name" | "price">("score");
  const [filters, setFilters] = useState<string[]>([]);
  const [shown, setShown] = useState(6);
  const [picked, setPicked] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  const compare = matcher(
    state.members.filter((x) => x.profile).map((x) => x.profile!),
  );
  const rows: Row[] = state.members
    .filter((x) => x.role !== state.me.role && x.profile)
    .map((account) => ({ account, ...compare(account.profile!, p) }));

  const chips = [
    { id: "verified", label: "Verified" },
    { id: "sector", label: "Same sector" },
    { id: "price", label: `FOB ≤ $${p.maxPrice}` },
    { id: "certs", label: "Has certificates" },
  ];

  function toggleFilter(id: string) {
    setShown(6);
    setFilters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  const filtered = rows
    .filter(({ account }) => {
      const q = account.profile!;
      if (filters.includes("verified") && account.source) return false;
      if (filters.includes("sector") && q.sector !== p.sector) return false;
      if (filters.includes("price") && q.price > p.maxPrice) return false;
      if (filters.includes("certs") && !q.certifications.trim()) return false;
      if (query.trim()) {
        const hay = [account.name, q.product, q.hs, q.country]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === "name") return a.account.name.localeCompare(b.account.name);
      if (sort === "price")
        return a.account.profile!.price - b.account.profile!.price;
      return (
        b.total - a.total || a.account.name.localeCompare(b.account.name)
      );
    });
  const visible = filtered.slice(0, shown);
  const chosen = picked
    .map((id) => rows.find((r) => r.account.id === id))
    .filter((r): r is Row => Boolean(r));
  const best = chosen.length ? Math.max(...chosen.map((r) => r.total)) : 0;
  const compareRows: [string, (r: Row) => string][] = [
    ["HS code", (r) => r.account.profile!.hs],
    ["Location", (r) => r.account.profile!.country],
    ["Capacity", (r) => `${r.account.profile!.volume} ${r.account.profile!.unit}`],
    ["FOB", (r) => `USD ${r.account.profile!.price}/${r.account.profile!.unit}`],
    ["Certificates", (r) => r.account.profile!.certifications || "None listed"],
    [
      "Match score",
      (r) =>
        `${r.total}${r.total === best ? " · best" : ` (−${(best - r.total).toFixed(1)})`}`,
    ],
  ];

  function clear() {
    setFilters([]);
    setQuery("");
    setShown(6);
  }

  function togglePick(id: string) {
    setPicked((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? prev
          : [...prev, id],
    );
  }

  function sourceBadge(account: Account) {
    if (!account.source)
      return <span className="source-badge verified">VERIFIED</span>;
    if (account.source === "simulasi")
      return <span className="source-badge simulation">SIMULATION</span>;
    return <span className="source-badge reference">REFERENCE</span>;
  }

  return (
    <div className="catalog">
      <div className="brief-strip">
        <span className="eyebrow">Your brief</span>
        <div className="brief-items">
          <span>
            <b>HS</b> {p.hs}
          </span>
          <span>
            <b>Need</b> {p.volume} {p.unit}
          </span>
          <span>
            <b>Budget</b> USD {p.price}–{p.maxPrice}/{p.unit}
          </span>
          <span>
            <b>Ship to</b> {p.country}
          </span>
        </div>
        <a href="/buyer/brief" className="text-link">
          Edit brief <span aria-hidden="true">→</span>
        </a>
      </div>

      <div className="catalog-toolbar">
        <div className="search">
          <Search aria-hidden="true" />
          <input
            aria-label="Search suppliers"
            placeholder="Search supplier, product or HS…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(6);
            }}
          />
        </div>
        <label className="sort" htmlFor="supplier-sort">
          <SlidersHorizontal aria-hidden="true" />
          <span className="sr-only">Sort suppliers</span>
          <select
            id="supplier-sort"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "score" | "name" | "price")
            }
          >
            <option value="score">Best match</option>
            <option value="name">Name A–Z</option>
            <option value="price">Lowest FOB</option>
          </select>
        </label>
      </div>

      <div className="filter-chips" role="group" aria-label="Supplier filters">
        <button
          type="button"
          className="filter-chip"
          aria-pressed={!filters.length}
          onClick={() => {
            setFilters([]);
            setShown(6);
          }}
        >
          All suppliers
        </button>
        {chips.map((c) => (
          <button
            type="button"
            key={c.id}
            className="filter-chip"
            aria-pressed={filters.includes(c.id)}
            onClick={() => toggleFilter(c.id)}
          >
            {c.label}
          </button>
        ))}
        {(filters.length > 0 || query) && (
          <button type="button" className="filter-chip clear" onClick={clear}>
            Clear all
          </button>
        )}
      </div>

      {!rows.length && (
        <EmptyState
          icon={<Search />}
          title="No supplier has listed a product yet"
          action={
            <a className="btn" href="/buyer/brief">
              Update brief <ArrowRight />
            </a>
          }
        >
          Your brief is saved. Suppliers appear here as soon as they publish a
          product.
        </EmptyState>
      )}

      {rows.length > 0 && !filtered.length && (
        <EmptyState
          icon={<Search />}
          title="No supplier matches these filters"
          action={
            <button type="button" className="btn" onClick={clear}>
              Clear filters
            </button>
          }
        >
          Try removing a filter or searching for a different HS code.
        </EmptyState>
      )}

      <div className="supplier-grid">
        {visible.map(({ account, total, points }, i) => {
          const q = account.profile!;
          const checked = picked.includes(account.id);
          const rating = state.ratings?.find((x) => x.id === account.id);
          return (
            <article className="supplier-card" key={account.id}>
              <div className="supplier-top">
                <span
                  className={"mono " + (i % 2 ? "mono-b" : "mono-a")}
                  aria-hidden="true"
                >
                  {initials(account.name)}
                </span>
                <div className="supplier-id">
                  <div className="supplier-name">
                    <h3>{account.name}</h3>
                    {sourceBadge(account)}
                  </div>
                  <p>
                    {q.country} · {sectorName(q.sector)}
                  </p>
                </div>
                <Ring
                  value={total}
                  size={64}
                  stroke={6}
                  suffix=""
                  caption="score"
                  ariaLabel={`Match score ${total} of 100`}
                />
              </div>
              <h4 className="supplier-product">{q.product}</h4>
              <p className="supplier-desc">{q.description}</p>
              <p
                className="supplier-rating"
                aria-label={
                  rating
                    ? `Rated ${rating.average} of 5 from ${rating.count} reviews`
                    : "No reviews yet"
                }
              >
                <Star aria-hidden="true" />
                {rating ? (
                  <>
                    <b>{rating.average.toFixed(1)}</b>
                    <span>
                      ({rating.count}{" "}
                      {rating.count === 1 ? "review" : "reviews"})
                    </span>
                  </>
                ) : (
                  <span>No reviews yet</span>
                )}
              </p>
              <div className="component-bars">
                {points.map((x, j) => (
                  <div key={LABELS[j]}>
                    <span className="bar-label">{LABELS[j]}</span>
                    <span className="bar-track" aria-hidden="true">
                      <i style={{ width: `${(x / weights[j]) * 100}%` }} />
                    </span>
                    <b>
                      {x}/{weights[j]}
                    </b>
                  </div>
                ))}
              </div>
              <div className="supplier-foot">
                <span>
                  <b>FOB</b> USD {q.price}/{q.unit}
                </span>
                <span>
                  <b>Capacity</b> {q.volume} {q.unit}
                </span>
              </div>
              <div className="supplier-actions">
                <label className="compare-check">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && picked.length >= 3}
                    onChange={() => togglePick(account.id)}
                  />
                  Compare
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => consult(account.id)}
                >
                  Consult <ArrowRight />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length > 0 && (
        <div className="catalog-foot">
          <p>
            Showing {visible.length} of {filtered.length} suppliers
          </p>
          {shown < filtered.length && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShown(shown + 6)}
            >
              Load more
            </button>
          )}
        </div>
      )}

      {picked.length > 0 && (
        <div className="compare-tray" role="region" aria-label="Compare suppliers">
          <div className="tray-chips">
            {chosen.map((r) => (
              <span className="tray-chip" key={r.account.id}>
                {r.account.name}
                <button
                  type="button"
                  aria-label={`Remove ${r.account.name}`}
                  onClick={() => togglePick(r.account.id)}
                >
                  <X aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
          <div className="tray-actions">
            <button
              type="button"
              className="tray-clear"
              onClick={() => setPicked([])}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn"
              disabled={picked.length < 2}
              onClick={() => dialog.current?.showModal()}
            >
              Compare ({picked.length}) <ArrowRight />
            </button>
          </div>
        </div>
      )}

      <dialog
        className="compare-dialog"
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="between">
          <h2>Compare suppliers</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Attribute</th>
                {chosen.map((r) => (
                  <th scope="col" key={r.account.id}>
                    {r.account.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareRows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {chosen.map((r) => (
                    <td key={r.account.id}>{value(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </dialog>
    </div>
  );
}
