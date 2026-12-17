"use client";
import {
  ArrowRight,
  Armchair,
  Coffee,
  Droplet,
  Fish,
  Package,
  Shirt,
  Sparkles,
  Utensils,
} from "lucide-react";
import { matcher, readiness, weights } from "@exportara/matching";
import { State, sectors } from "@/model";
import Ring from "./ui/Ring";

const sectorIcon = {
  food: Utensils,
  agriculture: Coffee,
  furniture: Armchair,
  textiles: Shirt,
  crafts: Sparkles,
  "personal-care": Droplet,
  seafood: Fish,
  other: Package,
};

// Plain-language reason for each readiness question, so the next step is
// actionable instead of just a repeated checklist label.
function reason(q: string): string {
  const s = q.toLowerCase();
  if (s.includes("hs")) return "Kode HS yang benar membuat pencocokan pembeli akurat.";
  if (s.includes("kapasitas")) return "Pembeli melihat kapasitasmu sebelum menawar.";
  if (s.includes("harga") || s.includes("fob"))
    return "Harga FOB dipakai di skor dan setiap penawaran.";
  if (s.includes("pajak") || s.includes("usaha"))
    return "Dokumen dasar untuk transaksi ekspor.";
  if (s.includes("kemasan")) return "Kemasan ekspor menentukan biaya kirim.";
  if (s.includes("label")) return "Label berbahasa Inggris wajib untuk pembeli luar.";
  return "Menambah poin kesiapan dan kepercayaan pembeli.";
}

export default function UmkmSummary({
  state,
  ready,
  href,
  consult,
  busy,
}: {
  state: State;
  ready: ReturnType<typeof readiness>;
  href: (i: number) => string;
  consult: (id: string) => void;
  busy: boolean;
}) {
  const p = state.me.profile!;
  const sector = sectors.find((s) => s.id === p.sector);
  const Icon = sectorIcon[p.sector as keyof typeof sectorIcon] ?? Package;
  const compare = matcher(
    state.members.filter((x) => x.profile).map((x) => x.profile!),
  );
  const matches = state.members
    .filter((x) => x.role !== state.me.role && x.profile)
    .map((account) => ({
      account,
      ...compare(p, account.profile!),
    }))
    .sort(
      (a, b) =>
        b.total - a.total || a.account.name.localeCompare(b.account.name),
    )
    .slice(0, 3);
  const waiting = state.offers.filter((o) =>
    ["Sent", "Reviewed"].includes(o.status),
  );
  const steps = [
    { n: "01", label: "Lengkapi profil", href: href(1) },
    { n: "02", label: "Temukan pembeli", href: href(2) },
    { n: "03", label: "Kelola penawaran", href: href(3) },
    { n: "04", label: "Siapkan dokumen", href: href(4) },
  ];
  return (
    <div className="summary">
      <section className="panel ready-hero">
        <div className="ready-ring">
          <Ring
            value={ready.total}
            size={180}
            stroke={12}
            caption="siap ekspor"
            ariaLabel={`Kesiapan ekspor ${ready.total} persen`}
          />
        </div>
        <div className="ready-copy">
          <p className="eyebrow">Kesiapan ekspor</p>
          <h2>
            {ready.total >= 80
              ? "Hampir siap menjual ke luar negeri."
              : ready.missing.length === 1
                ? "Satu langkah lagi menuju siap ekspor."
                : `${ready.missing.length} langkah lagi menuju siap ekspor.`}
          </h2>
          <p>
            Skor dihitung dari daftar kesiapan profilmu:{" "}
            {ready.missing.length
              ? `${ready.missing.length} langkah belum selesai.`
              : "semua langkah sudah selesai."}
          </p>
          <ol className="next-steps">
            {ready.missing.slice(0, 3).map((q, i) => (
              <li key={q}>
                <span className="step-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <strong>{q}</strong>
                  <small>{reason(q)}</small>
                </div>
              </li>
            ))}
            {!ready.missing.length && (
              <li>
                <span className="step-num done" aria-hidden="true">
                  ✓
                </span>
                <div>
                  <strong>Semua langkah selesai</strong>
                  <small>Tinjau profil lalu kirim penawaran pertamamu.</small>
                </div>
              </li>
            )}
          </ol>
          <div className="cta-row">
            <a className="btn" href={href(1)}>
              Lengkapi profil <ArrowRight />
            </a>
            <a className="text-link" href="/panduan">
              Baca panduan <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      <section className="panel product-tile">
        <div className="tile-art" aria-hidden="true">
          <Icon />
          <span>HS {p.hs}</span>
        </div>
        <div className="tile-copy">
          <p className="eyebrow">Produk unggulan</p>
          <h3>{p.product}</h3>
          <p>
            {p.volume} {p.unit} · USD {p.price}/{p.unit} · FOB{" "}
            {p.port || "belum diisi"}
          </p>
          <div className="chip-row">
            <span className="chip">{sector?.label_id ?? p.sector}</span>
            <span className="chip">HS {p.hs}</span>
          </div>
          <a className="text-link" href={href(1)}>
            Edit profil <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className="panel quick-actions" aria-labelledby="quick-title">
        <h3 id="quick-title">Aksi cepat</h3>
        <ol>
          {steps.map((s) => (
            <li key={s.n}>
              <a href={s.href}>
                <span className="qa-num" aria-hidden="true">
                  {s.n}
                </span>
                <span>{s.label}</span>
                <ArrowRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <div className="summary-lower">
        <section className="panel attention" aria-labelledby="attention-title">
          <div className="panel-head">
            <h3 id="attention-title">Perlu perhatian</h3>
            <span className="chip">
              {ready.missing.length + (waiting.length ? 1 : 0)}
            </span>
          </div>
          <ul>
            {ready.missing.slice(0, 2).map((q) => (
              <li key={q}>
                <span>{q}</span>
                <a href={href(1)}>Lengkapi</a>
              </li>
            ))}
          </ul>
          {waiting.length ? (
            <a className="attention-link" href={href(3)}>
              {waiting.length} penawaran sedang berjalan{" "}
              <span aria-hidden="true">→</span>
            </a>
          ) : (
            <div className="mini-empty">
              <p>Belum ada penawaran terkirim.</p>
              <a className="btn" href={href(2)}>
                Temukan pembeli <ArrowRight />
              </a>
            </div>
          )}
        </section>

        <section className="panel matches-preview" aria-labelledby="match-title">
          <div className="panel-head">
            <h3 id="match-title">Pembeli paling cocok</h3>
            <a className="text-link" href={href(2)}>
              Lihat semua <span aria-hidden="true">→</span>
            </a>
          </div>
          {!matches.length && (
            <div className="mini-empty">
              <p>Belum ada pembeli terdaftar.</p>
            </div>
          )}
          <ol>
            {matches.map(({ account, total, points }) => (
              <li key={account.id}>
                <div className="match-row">
                  <span className="avatar" aria-hidden="true">
                    {account.name
                      .split(/\s+/)
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="match-id">
                    <strong>{account.name}</strong>
                    <small>{account.profile!.country}</small>
                  </div>
                  <b className="match-score">{Math.round(total)}</b>
                </div>
                <div className="match-bars">
                  {points.map((x, i) => (
                    <span key={i}>
                      <i
                        style={{ width: `${(x / weights[i]) * 100}%` }}
                        aria-hidden="true"
                      />
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="text-link"
                  disabled={busy}
                  onClick={() => consult(account.id)}
                >
                  Konsultasi <span aria-hidden="true">→</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
