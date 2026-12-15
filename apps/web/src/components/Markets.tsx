import { useState } from "react";
import exportsData from "@seed/markets/exports.json";
import { State } from "@/model";
// Short labels keyed by HS code, so reordering exports.json cannot silently
// swap labels.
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
export default function Markets({ state }: { state: State }) {
  const members = state.members.filter(
    (a) =>
      !a.source &&
      a.role === "buyer" &&
      (!state.me.profile || state.me.profile.sector === a.profile!.sector),
  );
  const hs = state.me.profile?.hs;
  const [code, set] = useState(
    exportsData.find((x) => x.code === hs)?.code || exportsData[0].code,
  );
  const item = exportsData.find((x) => x.code === code)!;
  return (
    <>
      <div className="surface">
        <h2>Tujuan ekspor Indonesia · {item.year}</h2>
        <p>
          Lima tujuan terbesar menurut nilai ekspor untuk kode HS yang dipilih.
        </p>
        {hs && hs !== code && (
          <p>
            Kode profilmu {hs}. Grafik menampilkan contoh HS {code}.
          </p>
        )}
        <label>
          Kode HS
          <select value={code} onChange={(e) => set(e.target.value)}>
            {exportsData.map((x) => (
              <option key={x.code} value={x.code}>
                {x.code} · {labels[x.code] ?? x.description}
              </option>
            ))}
          </select>
        </label>
        <p lang="en">{item.description}</p>
        {item.partners.map((row) => (
          <div key={row.name} className="my-5">
            <div className="between">
              <b>{row.name}</b>
              <span>USD {Math.round(row.usd).toLocaleString("id-ID")}</span>
            </div>
            <progress value={row.usd} max={item.partners[0].usd} />
          </div>
        ))}
        <a
          className="underline"
          href={item.source}
          target="_blank"
          rel="noreferrer"
        >
          UN Comtrade · diperiksa {item.checked}
        </a>
      </div>
      <div className="surface">
        <h2>Kebutuhan menurut negara tujuan</h2>
        <p>
          Sumber · {state.demo ? "simulasi" : "profil pembeli di EXPORTARA"}.
          Harga dan volume berasal dari masing-masing pembeli.
        </p>
        {!members.length && <p>Belum ada permintaan di sektor ini.</p>}
        {members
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
