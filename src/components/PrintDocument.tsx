import { useI18n } from "@/lib/i18n";
import { formatDZD, formatDate, vatOnMargin } from "@/lib/format";

export type DocKind = "devis" | "bon_de_commande" | "contrat" | "recu_acompte" | "facture";

export type DocData = {
  kind: DocKind;
  number: string;
  date: string;
  client: { name: string; phone: string | null };
  vehicle: {
    make: string;
    model: string;
    year: number;
    vin: string;
    color: string | null;
    mileage: number;
    is_used: boolean;
    cost_price: number;
  };
  agreedPrice: number;
  totalPaid: number;
  lastDeposit?: { amount: number; method: string; date: string } | null;
  seller: string;
};

export function PrintDocument({ doc }: { doc: DocData }) {
  const { t, lang } = useI18n();
  const vat = vatOnMargin(doc.agreedPrice, Number(doc.vehicle.cost_price));
  const remaining = Math.max(0, doc.agreedPrice - doc.totalPaid);

  return (
    <div className="print-sheet mx-auto max-w-[210mm] bg-card p-8 text-sm text-foreground">
      <header className="flex items-start justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">{t("app")}</h1>
          <p className="text-xs text-muted-foreground">Alger, Algérie — RC / NIF</p>
        </div>
        <div className="text-end">
          <h2 className="text-lg font-semibold">{t(doc.kind)}</h2>
          <p className="text-xs text-muted-foreground">
            {t("invoice_no")} {doc.number}
          </p>
          <p className="text-xs text-muted-foreground">{formatDate(doc.date, lang)}</p>
        </div>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{t("client")}</h3>
          <p className="font-medium">{doc.client.name}</p>
          {doc.client.phone && <p dir="ltr">{doc.client.phone}</p>}
        </div>
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{t("seller")}</h3>
          <p className="font-medium">{doc.seller}</p>
        </div>
      </section>

      <table className="mt-6 w-full border text-sm">
        <tbody>
          <tr className="border-b">
            <th className="w-1/3 bg-secondary/60 p-2 text-start font-medium">{t("vehicle")}</th>
            <td className="p-2">
              {doc.vehicle.make} {doc.vehicle.model} {doc.vehicle.year}
            </td>
          </tr>
          <tr className="border-b">
            <th className="bg-secondary/60 p-2 text-start font-medium">{t("vin")}</th>
            <td className="p-2 font-mono text-xs">{doc.vehicle.vin}</td>
          </tr>
          <tr className="border-b">
            <th className="bg-secondary/60 p-2 text-start font-medium">{t("color")}</th>
            <td className="p-2">{doc.vehicle.color || "—"}</td>
          </tr>
          <tr>
            <th className="bg-secondary/60 p-2 text-start font-medium">{t("mileage")}</th>
            <td className="p-2">{doc.vehicle.mileage.toLocaleString()} km</td>
          </tr>
        </tbody>
      </table>

      <table className="mt-4 w-full border text-sm">
        <tbody>
          <tr className="border-b">
            <th className="w-1/2 p-2 text-start font-medium">{t("agreed_price")}</th>
            <td className="p-2 text-end">{formatDZD(doc.agreedPrice, lang)}</td>
          </tr>
          {doc.vehicle.is_used && (
            <>
              <tr className="border-b">
                <th className="p-2 text-start font-normal text-muted-foreground">
                  {t("vat_margin")} — {t("tax_base")}
                </th>
                <td className="p-2 text-end">{formatDZD(vat.base, lang)}</td>
              </tr>
              <tr className="border-b">
                <th className="p-2 text-start font-normal text-muted-foreground">TVA 19%</th>
                <td className="p-2 text-end">{formatDZD(vat.vat, lang)}</td>
              </tr>
            </>
          )}
          {doc.kind === "recu_acompte" && doc.lastDeposit && (
            <tr className="border-b">
              <th className="p-2 text-start font-medium">
                {t("deposit")} — {t(doc.lastDeposit.method as never)}
              </th>
              <td className="p-2 text-end">{formatDZD(doc.lastDeposit.amount, lang)}</td>
            </tr>
          )}
          <tr className="border-b">
            <th className="p-2 text-start font-medium">{t("total_paid")}</th>
            <td className="p-2 text-end">{formatDZD(doc.totalPaid, lang)}</td>
          </tr>
          <tr className="bg-secondary/60">
            <th className="p-2 text-start font-semibold">{t("remaining")}</th>
            <td className="p-2 text-end font-semibold">{formatDZD(remaining, lang)}</td>
          </tr>
        </tbody>
      </table>

      <div className="mt-16 grid grid-cols-2 gap-6 text-xs text-muted-foreground">
        <div className="border-t pt-2">{t("seller")}</div>
        <div className="border-t pt-2">{t("client")}</div>
      </div>
    </div>
  );
}
