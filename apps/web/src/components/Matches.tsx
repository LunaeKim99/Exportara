"use client";
import { useRef, useState } from "react";
import { Account, State } from "@/model";
import { matcher, weights } from "@exportara/matching";
import { ArrowRight, X } from "lucide-react";
import SupplierCatalog from "./SupplierCatalog";

export default function Matches({
  state,
  send,
  consult,
  busy,
  error,
}: {
  state: State;
  send: (data: object) => void;
  consult: (id: string) => void;
  busy: boolean;
  error: string;
}) {
  const { me, members } = state,
    p = me.profile!,
    buyer = me.role === "buyer";
  const panel = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<{
    recipient: Account;
    id: string;
  }>();
  if (buyer)
    return (
      <SupplierCatalog state={state} consult={consult} busy={busy} />
    );
  const compare = matcher(members.map((x) => x.profile!));
  const matches = members
    .filter((x) => x.role !== me.role)
    .map((account) => {
      const s = buyer ? account.profile! : p,
        b = buyer ? p : account.profile!;
      return { account, s, b, ...compare(s, b) };
    })
    .sort(
      (x, y) =>
        y.total - x.total || x.account.name.localeCompare(y.account.name),
    );
  const labels = buyer
    ? ["HS code", "Description", "Capacity", "Certificates", "FOB price"]
    : ["Kode HS", "Deskripsi", "Kapasitas", "Sertifikasi", "Harga FOB"];
  const simulated =
    !state.demo && members.some((x) => x.source === "simulasi");
  return (
    <>
      {simulated && (
        <div className="surface" role="note">
          {buyer
            ? "No verified supplier profiles are loaded yet, so the list below is clearly labelled simulation data for the demo."
            : "Data pembeli terverifikasi belum tersedia, jadi daftar di bawah adalah data simulasi yang diberi label jelas untuk demo."}
        </div>
      )}
      {!matches.length && (
        <div className="surface">
          {buyer
            ? "No supplier has listed a product yet."
            : "Belum ada pembeli terdaftar."}
        </div>
      )}
      {matches.map(({ account, total, points, missing, s, b }) => (
        <article className="surface" key={account.id}>
          <div className="between">
            <div>
              <div className="eyebrow">
                {account.source
                  ? "Referensi"
                  : state.demo
                    ? "Akun demo"
                    : buyer
                      ? "Registered supplier"
                      : "Akun pembeli"}{" "}
                · {account.profile!.country}
              </div>
              <h2>{account.name}</h2>
            </div>
            <strong className="rating">
              {total}
              <small>/100</small>
            </strong>
          </div>
          <h3>{account.profile!.product}</h3>
          {account.profile!.sector !== p.sector && (
            <p className="eyebrow">
              {buyer ? "Different sector" : "Sektor berbeda"}
            </p>
          )}
          <p>{account.profile!.description}</p>
          <div className="breakdown">
            {points.map((x, i) => (
              <div key={i}>
                <span>{labels[i]}</span>
                <b>
                  {x} / {weights[i]}
                </b>
                <progress value={x} max={weights[i]} />
              </div>
            ))}
          </div>
          <div className="comparison">
            <h3>
              {buyer ? "Supplier → Your brief" : "Produkmu → Kebutuhan pembeli"}
            </h3>
            <p>
              HS {s.hs} → {b.hs}
              <br />
              {s.volume} {s.unit} → {b.volume} {b.unit}
              <br />
              USD {s.price}/{s.unit} → USD {b.price}–{b.maxPrice}/{b.unit}
            </p>
            {s.unit !== b.unit && (
              <p>
                {buyer
                  ? "Different units. Capacity and price receive zero points."
                  : "Satuan berbeda. Poin kapasitas dan harga nol."}
              </p>
            )}
            {missing.length > 0 && (
              <p>
                {buyer ? "Missing certificates" : "Sertifikat belum terpenuhi"}{" "}
                · {missing.join(", ")}
              </p>
            )}
            <details>
              <summary>
                {buyer ? "How scores work" : "Cara menghitung skor"}
              </summary>
              <p>
                {buyer
                  ? "HS earns 30 for six matching digits or 18 for four. Description uses TF-IDF similarity. Capacity and certificates reflect the share covered. With no certificates required, full points apply. Price loses points by distance from the range divided by its upper limit."
                  : "HS mendapat 30 poin bila enam digit sama, atau 18 bila empat digit sama. Deskripsi memakai kemiripan TF-IDF. Kapasitas dan sertifikasi dinilai dari proporsi yang terpenuhi. Tanpa syarat sertifikasi, poin penuh. Poin harga berkurang menurut jarak dari rentang dibagi batas atasnya."}
              </p>
            </details>
          </div>
          {account.source && (
            <p>
              Profil referensi hanya untuk perbandingan.{" "}
              {account.source === "simulasi" ? (
                "Data simulasi."
              ) : (
                <a
                  href={account.source}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Sumber · {account.updated}
                </a>
              )}
            </p>
          )}
          <div className="flex flex-wrap gap-3 mt-4">
            <button
              className="btn"
              disabled={busy}
              onClick={() => consult(account.id)}
            >
              {buyer ? "Consult" : "Konsultasi"} <ArrowRight />
            </button>
            {!buyer && !account.source && (
              <button
                className="btn"
                disabled={busy}
                onClick={() => {
                  setSelected({ recipient: account, id: crypto.randomUUID() });
                  panel.current!.showModal();
                }}
              >
                Ajukan penawaran <ArrowRight />
              </button>
            )}
          </div>
        </article>
      ))}
      <dialog className="offerbox" ref={panel}>
        {selected && (
          <form
            key={selected.id}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              send({
                action: "offer",
                id: selected.id,
                version: me.updated,
                buyer: selected.recipient.id,
                buyerVersion: selected.recipient.updated,
                quantity: Number(d.get("quantity")),
                message: d.get("message"),
              });
            }}
          >
            <div className="between">
              <h2>Penawaran</h2>
              <button
                aria-label="Tutup"
                type="button"
                onClick={() => panel.current!.close()}
              >
                <X />
              </button>
            </div>
            <p>
              Untuk {selected.recipient.name} · {p.product}
              <br />
              USD {p.price.toFixed(2)}/{p.unit} · FOB {p.port}
            </p>
            <label>
              Jumlah ({p.unit})
              <input
                name="quantity"
                type="number"
                min={1}
                max={1e8}
                required
                defaultValue={p.volume}
              />
            </label>
            <label>
              Pesan dalam bahasa Inggris
              <textarea
                name="message"
                rows={5}
                required
                maxLength={1500}
                defaultValue={
                  "Dear " +
                  selected.recipient.name +
                  ", we offer " +
                  p.product +
                  " at USD " +
                  p.price.toFixed(2) +
                  " per " +
                  p.unit +
                  " FOB " +
                  p.port +
                  ". Please review the attached specifications and let us know if you need a sample."
                }
              />
            </label>
            <p>Spesifikasi dan draf faktur disimpan bersama penawaran ini.</p>
            {error && <p role="alert">{error}</p>}
            <button className="btn" disabled={busy}>
              Kirim penawaran <ArrowRight />
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
