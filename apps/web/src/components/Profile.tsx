"use client";
import { useState, type FormEvent } from "react";
import { fob, readiness } from "@exportara/matching";
import { Listing, State, questions, sectors, english, empty } from "@/model";
import { ArrowRight, Check } from "lucide-react";
import Ring from "./ui/Ring";

const CERT_SUGGESTIONS = [
  "ISO 9001",
  "HACCP",
  "HALAL",
  "ORGANIC",
  "GAP",
  "PHYTOSANITARY",
];
const STEP_LABELS = ["Produk", "Kapasitas & harga", "Dokumen", "Publikasi"];
const FOB_LABELS = ["HPP", "Kemasan", "Pengiriman", "Margin"];
const FOB_COLORS = ["var(--fob-1)", "var(--fob-2)", "var(--fob-3)", "var(--fob-4)"];

// Split the existing readiness questions into four near-equal steps so the
// stepper never introduces a second source of truth.
function groupQuestions(list: string[]) {
  const base = Math.floor(list.length / STEP_LABELS.length);
  const extra = list.length % STEP_LABELS.length;
  let start = 0;
  return STEP_LABELS.map((label, i) => {
    const size = base + (i < extra ? 1 : 0);
    const items = list.slice(start, start + size);
    start += size;
    return { label, items };
  });
}

function FobDonut({ slices, total }: { slices: number[]; total: number }) {
  return (
    <div className="fob-donut">
      <svg
        width="120"
        height="120"
        viewBox="0 0 100 100"
        role="img"
        aria-label="Komposisi estimasi FOB"
      >
        <circle
          cx="50"
          cy="50"
          r="37"
          strokeWidth="16"
          fill="none"
          stroke="var(--blue-light)"
        />
        {total > 0 &&
          slices.map((n, i) => (
            <circle
              key={i}
              cx="50"
              cy="50"
              r="37"
              strokeWidth="16"
              fill="none"
              pathLength="100"
              stroke={FOB_COLORS[i]}
              strokeDasharray={`${(100 * n) / total} 100`}
              strokeDashoffset={
                (-100 * slices.slice(0, i).reduce((sum, x) => sum + x, 0)) /
                total
              }
              transform="rotate(-90 50 50)"
            />
          ))}
      </svg>
      <ul>
        {FOB_LABELS.map((label, i) => (
          <li key={label}>
            <i style={{ background: FOB_COLORS[i] }} aria-hidden="true" />
            <span>{label}</span>
            <b>{total > 0 ? ((100 * slices[i]) / total).toFixed(1) + "%" : "–"}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Profile({
  state,
  sector,
  save,
  busy,
}: {
  state: State;
  sector?: string;
  save: (data: object) => void;
  busy: boolean;
}) {
  const buyer = state.me.role === "buyer";
  const old = state.me.profile;
  const [draft, set] = useState(
    old && (!sector || old.sector === sector) ? old : empty(sector),
  );
  const [numeric, setNumeric] = useState({
    price: String(draft.price || ""),
    maxPrice: String(draft.maxPrice || ""),
    volume: String(draft.volume || ""),
  });
  const [version] = useState(state.me.updated);
  const [costs, setCosts] = useState(["", "0", "0", "1", "0", ""]);
  const [calcOpen, setCalcOpen] = useState(false);

  function amount(key: keyof typeof numeric, value: string) {
    setNumeric({ ...numeric, [key]: value });
    field(key, Number(value));
  }
  const field = (key: keyof Listing, value: string | number | string[]) =>
    set({ ...draft, [key]: value });

  const list = questions(draft.sector);
  const ready = readiness(list, draft.checks);
  const groups = groupQuestions(list);
  const activeStep = groups.findIndex((g) =>
    g.items.some((q) => !draft.checks.includes(q)),
  );

  const [a, b, c, d, e, f] = costs.map(Number);
  const rawTotal = (a + b + c / d) / (1 - e / 100);
  const total = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : 0;
  const slices = [
    a || 0,
    b || 0,
    Number.isFinite(c / d) ? c / d : 0,
    (total * (e || 0)) / 100,
  ];
  const result = costs.includes("") ? null : fob(a, b, c, d, e, f);

  const certList = draft.certifications
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const ownsCert = (cert: string) =>
    certList.some((x) => x.toUpperCase() === cert.toUpperCase());
  function toggleCert(cert: string) {
    const next = ownsCert(cert)
      ? certList.filter((x) => x.toUpperCase() !== cert.toUpperCase())
      : [...certList, cert];
    field("certifications", next.join(", "));
  }

  const number = (
    key: "volume" | "price" | "maxPrice",
    label: string,
    hint?: string,
  ) => (
    <label className="field" htmlFor={"f-" + key}>
      <span>{label}</span>
      <input
        id={"f-" + key}
        type="number"
        step={key === "volume" ? 1 : "0.01"}
        min={key === "volume" ? 1 : 0.01}
        max={1e8}
        required
        value={numeric[key]}
        onChange={(ev) => amount(key, ev.target.value)}
      />
      {hint && <small className="hint">{hint}</small>}
    </label>
  );

  const sectorField = (
    <label className="field" htmlFor="f-sector">
      <span>{buyer ? "Sector" : "Sektor"}</span>
      <select
        id="f-sector"
        value={draft.sector}
        onChange={(ev) =>
          set({ ...draft, sector: ev.target.value, checks: [] })
        }
      >
        {sectors.map((s, i) => (
          <option key={s.id} value={s.id}>
            {buyer ? english[i] : s.name_id}
          </option>
        ))}
      </select>
    </label>
  );
  const productField = (
    <label className="field" htmlFor="f-product">
      <span>{buyer ? "Product" : "Produk (bahasa Inggris)"}</span>
      <input
        id="f-product"
        required
        maxLength={120}
        value={draft.product}
        onChange={(ev) => field("product", ev.target.value)}
      />
      {!buyer && <small className="hint">Tulis dalam bahasa Inggris.</small>}
    </label>
  );
  const hsField = (
    <label className="field" htmlFor="f-hs">
      <span>{buyer ? "HS code (6 digits)" : "Kode HS (6 digit)"}</span>
      <input
        id="f-hs"
        required
        pattern="[0-9]{6}"
        inputMode="numeric"
        maxLength={6}
        value={draft.hs}
        onChange={(ev) => field("hs", ev.target.value)}
      />
      <small className="hint">6 digit, contoh 090111.</small>
    </label>
  );
  const destinationField = (
    <label className="field" htmlFor={buyer ? "f-country" : "f-port"}>
      <span>{buyer ? "Destination country" : "Pelabuhan muat"}</span>
      <input
        id={buyer ? "f-country" : "f-port"}
        required
        maxLength={120}
        value={buyer ? draft.country : draft.port}
        onChange={(ev) =>
          field(buyer ? "country" : "port", ev.target.value)
        }
      />
      {!buyer && <small className="hint">Contoh Tanjung Emas.</small>}
    </label>
  );
  const unitField = (
    <label className="field" htmlFor="f-unit">
      <span>{buyer ? "Unit" : "Satuan"}</span>
      <select
        id="f-unit"
        value={draft.unit}
        onChange={(ev) => field("unit", ev.target.value)}
      >
        {["kg", "pcs", "m", "L"].map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  const descriptionField = (
    <label className="field" htmlFor="f-description">
      <span>{buyer ? "Product requirements" : "Deskripsi produk (bahasa Inggris)"}</span>
      <textarea
        id="f-description"
        required
        maxLength={1200}
        value={draft.description}
        onChange={(ev) => field("description", ev.target.value)}
      />
      <small className="hint">
        Mutu, kemasan, asal bahan dan informasi yang dicari pembeli.
      </small>
    </label>
  );
  const checksField = (
    <fieldset className="readiness-checks">
      <legend>Daftar kesiapan · {ready.total}%</legend>
      <p>
        Centang langkah yang sudah selesai. Setiap langkah berbobot sama.
        Sesuaikan persyaratan dengan produk dan negara tujuan.
      </p>
      {groups.map((g, gi) => (
        <div className="check-group" id={`step-${gi}`} key={g.label}>
          <h4>
            <span className="step-num" aria-hidden="true">
              {gi + 1}
            </span>
            {g.label}
            <small>
              {g.items.filter((q) => draft.checks.includes(q)).length}/
              {g.items.length}
            </small>
          </h4>
          {g.items.length ? (
            g.items.map((q) => (
              <label className="check" key={q}>
                <input
                  type="checkbox"
                  checked={draft.checks.includes(q)}
                  onChange={(ev) =>
                    field(
                      "checks",
                      ev.target.checked
                        ? [...draft.checks, q]
                        : draft.checks.filter((s) => s !== q),
                    )
                  }
                />
                <span>{q}</span>
              </label>
            ))
          ) : (
            <p className="hint">Tidak ada langkah di kelompok ini.</p>
          )}
        </div>
      ))}
    </fieldset>
  );

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (
      old &&
      old.sector !== draft.sector &&
      !confirm(
        buyer ? "Replace your existing brief?" : "Ganti profil produk sebelumnya?",
      )
    )
      return;
    save({
      action: "profile",
      version,
      profile: buyer
        ? draft
        : { ...draft, maxPrice: draft.price, country: "Indonesia" },
    });
  };

  if (buyer)
    return (
      <form className="surface brief-form" onSubmit={onSubmit}>
        <p>
          Your company name and sourcing brief are visible to other accounts.
        </p>
        <div className="formgrid">
          {sectorField}
          {productField}
          {hsField}
          {destinationField}
          {number("volume", "Minimum order (units)")}
          {unitField}
          {number("price", "Min FOB (USD/unit)")}
          {number("maxPrice", "Max FOB (USD/unit)")}
        </div>
        <label className="field" htmlFor="f-certifications">
          <span>Required certificates (comma separated)</span>
          <input
            id="f-certifications"
            maxLength={400}
            value={draft.certifications}
            onChange={(ev) => field("certifications", ev.target.value)}
          />
        </label>
        {descriptionField}
        <button disabled={busy} className="btn">
          Save brief <ArrowRight />
        </button>
      </form>
    );

  return (
    <form className="profile-form" onSubmit={onSubmit}>
      <section className="panel form-head" aria-label="Ringkasan kesiapan">
        <Ring
          value={ready.total}
          size={48}
          stroke={5}
          ariaLabel={`Kesiapan ${ready.total} persen`}
        />
        <div className="form-head-copy">
          <strong>{ready.total}% siap ekspor</strong>
          <span>
            {list.length - ready.missing.length} dari {list.length} langkah
            {ready.missing.length
              ? ` · ${ready.missing.length} tersisa`
              : " · semua selesai"}
          </span>
        </div>
        <ol className="stepper">
          {groups.map((g, i) => {
            const done = g.items.filter((q) =>
              draft.checks.includes(q),
            ).length;
            const complete = g.items.length > 0 && done === g.items.length;
            return (
              <li
                key={g.label}
                aria-current={i === activeStep ? "step" : undefined}
              >
                <a href={`#step-${i}`}>
                  <span className={"step-dot" + (complete ? " done" : "")}>
                    {complete ? <Check aria-hidden="true" /> : i + 1}
                  </span>
                  <span className="step-label">
                    {g.label}
                    <small>
                      {done}/{g.items.length}
                    </small>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="form-layout">
        <div className="form-main">
          <section className="panel form-section" aria-labelledby="section-1">
            <header>
              <span className="section-chip">1 / 3</span>
              <h2 id="section-1">Produk</h2>
              <p>Identitas produk yang dilihat pembeli.</p>
            </header>
            <div className="formgrid">
              {sectorField}
              {productField}
              {hsField}
              {descriptionField}
            </div>
          </section>

          <section className="panel form-section" aria-labelledby="section-2">
            <header>
              <span className="section-chip">2 / 3</span>
              <h2 id="section-2">Kapasitas &amp; harga</h2>
              <p>Angka ini dipakai di skor kecocokan dan penawaran.</p>
            </header>
            <div className="formgrid">
              {number(
                "volume",
                "Kapasitas per bulan (unit)",
                "Jumlah yang bisa kamu kirim tiap bulan.",
              )}
              {unitField}
              {number(
                "price",
                "Harga FOB (USD/unit)",
                "Harga per unit sampai pelabuhan muat.",
              )}
              {destinationField}
            </div>
          </section>

          <section className="fob-strip" aria-labelledby="fob-title">
            <div>
              <span className="eyebrow" id="fob-title">
                Estimasi FOB saat ini
              </span>
              <strong>
                USD {draft.price ? draft.price.toFixed(2) : "0.00"} /{" "}
                {draft.unit}
              </strong>
              <p>
                Dari harga profil. Kalkulator menambahkan HPP, kemasan,
                pengiriman dan margin.
              </p>
            </div>
            <button
              type="button"
              className="btn ghost"
              aria-expanded={calcOpen}
              aria-controls="fob-calc"
              onClick={() => setCalcOpen(!calcOpen)}
            >
              {calcOpen ? "Tutup kalkulator" : "Hitung ulang"}
            </button>
          </section>

          {calcOpen && (
            <section className="panel calc-panel" id="fob-calc">
              <h2>Hitung estimasi FOB</h2>
              <div className="formgrid">
                {[
                  "HPP per unit (Rp)",
                  "Kemasan per unit (Rp)",
                  "Biaya sampai muat kapal per kiriman (Rp)",
                  "Jumlah unit per kiriman",
                  "Margin penjualan (%)",
                  "Kurs (Rp per USD)",
                ].map((label, i) => (
                  <label className="field" key={label} htmlFor={`cost-${i}`}>
                    <span>{label}</span>
                    <input
                      id={`cost-${i}`}
                      type="number"
                      step="any"
                      value={costs[i]}
                      onChange={(ev) =>
                        setCosts(
                          costs.map((x, j) =>
                            j === i ? ev.target.value : x,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
              <p>
                Jumlahkan HPP, kemasan dan biaya kiriman per unit. Bagi dengan
                (1 − margin) dan kurs. Hasil dibulatkan ke atas ke sen terdekat.
              </p>
              {result !== null ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => amount("price", result.toFixed(2))}
                >
                  Gunakan USD {result.toFixed(2)} <ArrowRight />
                </button>
              ) : (
                <p className="hint">
                  Isi biaya, jumlah, dan kurs. Margin harus di bawah 100%.
                </p>
              )}
            </section>
          )}

          <section className="panel form-section" aria-labelledby="section-3">
            <header>
              <span className="section-chip">3 / 3</span>
              <h2 id="section-3">Dokumen &amp; publikasi</h2>
              <p>Sertifikat dan langkah kesiapan sebelum menawarkan produk.</p>
            </header>
            <div className="cert-grid">
              {CERT_SUGGESTIONS.map((cert) => {
                const owned = ownsCert(cert);
                return (
                  <button
                    key={cert}
                    type="button"
                    className={"cert-chip" + (owned ? " owned" : "")}
                    aria-pressed={owned}
                    onClick={() => toggleCert(cert)}
                  >
                    <span>{cert}</span>
                    <small>{owned ? "Dimiliki" : "Belum"}</small>
                  </button>
                );
              })}
            </div>
            <label className="field" htmlFor="f-certifications">
              <span>Sertifikat lain (pisahkan dengan koma)</span>
              <input
                id="f-certifications"
                maxLength={400}
                value={draft.certifications}
                onChange={(ev) =>
                  field("certifications", ev.target.value)
                }
              />
            </label>
            {checksField}
          </section>
        </div>

        <aside className="form-rail" aria-label="Rincian kesiapan dan FOB">
          <section className="panel rail-card">
            <h3>Kesiapan</h3>
            <div className="rail-score">
              <Ring
                value={ready.total}
                size={96}
                stroke={8}
                caption="siap"
                ariaLabel={`Kesiapan ${ready.total} persen`}
              />
            </div>
            <ul className="rail-steps">
              {groups.map((g, i) => {
                const done = g.items.filter((q) =>
                  draft.checks.includes(q),
                ).length;
                return (
                  <li key={g.label}>
                    <a href={`#step-${i}`}>{g.label}</a>
                    <span>
                      {done}/{g.items.length}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="panel rail-card">
            <h3>Kenapa ini penting</h3>
            <p>
              Skor kesiapan dan harga FOB dipakai pembeli untuk menilai
              penawaran. Lengkapi dokumen sebelum mengirim penawaran pertama.
            </p>
          </section>
          <section className="panel rail-card">
            <h3>Komposisi FOB</h3>
            <FobDonut slices={slices} total={total} />
            <p className="hint">
              Hitung ulang untuk melihat pembagian HPP, kemasan, pengiriman dan
              margin.
            </p>
          </section>
        </aside>
      </div>

      <div className="form-actions">
        <button disabled={busy} className="btn">
          Simpan &amp; lanjut <ArrowRight />
        </button>
      </div>
    </form>
  );
}
