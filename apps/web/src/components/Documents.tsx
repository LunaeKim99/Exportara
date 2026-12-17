"use client";
import { useRef, useState } from "react";
import { Listing, Proposal } from "@/model";
import { Printer } from "lucide-react";
export default function Documents({
  p,
  company,
  offer,
  en = false,
}: {
  p: Listing;
  company: string;
  offer?: Proposal;
  en?: boolean;
}) {
  const [invoice, setInvoice] = useState(false),
    [quantity, setQuantity] = useState(offer?.quantity || p.volume),
    [to, setTo] = useState(offer?.toName || "");
  const sheet = useRef<HTMLElement>(null);
  const valid =
    !invoice ||
    (Number.isInteger(quantity) &&
      quantity > 0 &&
      quantity <= 1e8 &&
      !!to.trim());
  return (
    <div>
      <div className="flex gap-3 flex-wrap my-5">
        <button
          onClick={() => setInvoice(false)}
          className={"chip " + (!invoice ? "dark" : "")}
        >
          Spec sheet
        </button>
        <button
          onClick={() => setInvoice(true)}
          className={"chip " + (invoice ? "dark" : "")}
        >
          Proforma invoice
        </button>
        <button
          disabled={!valid}
          className="chip"
          onClick={() => {
            const panel = sheet.current;
            if (!panel) return;
            const copy = panel.cloneNode(true) as HTMLElement;
            copy.id = "paper";
            document.body.append(copy);
            let timer: ReturnType<typeof setTimeout> | undefined;
            const cleanup = () => {
              clearTimeout(timer);
              copy.remove();
              window.removeEventListener("afterprint", cleanup);
            };
            window.addEventListener("afterprint", cleanup, { once: true });
            window.print();
            // Fallback for browsers that never fire afterprint.
            timer = setTimeout(cleanup, 60_000);
          }}
        >
          <Printer />
          {en ? "Print / Save PDF" : "Cetak / Simpan PDF"}
        </button>
      </div>
      {invoice && !offer && (
        <div className="formgrid mb-4">
          <label>
            Nama pembeli
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              maxLength={120}
            />
          </label>
          <label>
            Jumlah ({p.unit})
            <input
              type="number"
              min="1"
              max="100000000"
              value={quantity || ""}
              onChange={(e) => setQuantity(+e.target.value)}
            />
          </label>
        </div>
      )}
      <article className="sheet" lang="en" ref={sheet}>
        <div className="eyebrow">{company} · Indonesia</div>
        <h2>
          {invoice ? "Proforma invoice · Draft" : "Product specification"}
        </h2>
        <p>
          {(offer?.created || new Date().toISOString()).slice(0, 10)}{" "}
          {offer && " / Ref " + offer.id.slice(0, 8)}
        </p>
        {invoice && <p>Buyer · {to || "—"}</p>}
        <h3>{p.product}</h3>
        <p>{p.description}</p>
        <dl>
          {[
            ["HS code", p.hs],
            ["Monthly capacity", p.volume + " " + p.unit],
            ["Certificates (self-reported)", p.certifications || "None listed"],
            ["Unit price", "USD " + p.price.toFixed(2) + " / " + p.unit],
            ["Delivery term", "FOB " + p.port],
            ...(invoice
              ? [
                  ["Quantity", quantity + " " + p.unit],
                  ["Total", "USD " + (quantity * p.price).toFixed(2)],
                ]
              : []),
          ].map(([l, v]) => (
            <div key={l}>
              <dt>{l}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {invoice && <p>Payment terms, lead time and validity to be agreed.</p>}
      </article>
    </div>
  );
}
