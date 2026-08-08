import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { PrintDocument, type DocKind } from "@/components/PrintDocument";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { formatDZD, formatDate, vatOnMargin } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/deals/$id")({
  head: () => ({
    meta: [
      { title: "Détail affaire — Showroom DZ" },
      { name: "description", content: "Gestion de l'affaire: acomptes, étapes et génération de documents." },
      { property: "og:title", content: "Détail affaire — Showroom DZ" },
      { property: "og:description", content: "Acomptes, étapes et documents d'une affaire." },
    ],
  }),
  component: DealDetail,
});

const stages = ["quote", "deposit", "contract", "paid", "delivered"] as const;
const docKinds: DocKind[] = ["devis", "bon_de_commande", "contrat", "recu_acompte", "facture"];

function DealDetail() {
  const { id } = useParams({ from: "/deals/$id" });
  const { t, lang } = useI18n();
  const { canWrite, name, session } = useAuth();
  const qc = useQueryClient();
  const [dep, setDep] = useState({ amount: "", method: "cash", date: new Date().toISOString().slice(0, 10) });
  const [preview, setPreview] = useState<DocKind | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["deal", id],
    queryFn: async () => {
      const deal = await supabase
        .from("deals")
        .select("*, vehicles(*), clients(*)")
        .eq("id", id)
        .single();
      if (deal.error) throw deal.error;
      const [deposits, documents] = await Promise.all([
        supabase.from("deposits").select("*").eq("deal_id", id).order("paid_at", { ascending: false }),
        supabase.from("documents").select("*").eq("deal_id", id).order("created_at", { ascending: false }),
      ]);
      return { deal: deal.data, deposits: deposits.data ?? [], documents: documents.data ?? [] };
    },
  });

  const addDeposit = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("deposits").insert({
        deal_id: id,
        amount: Number(dep.amount),
        method: dep.method,
        paid_at: dep.date,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDep({ ...dep, amount: "" });
      qc.invalidateQueries({ queryKey: ["deal", id] });
      toast.success("OK");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setStage = useMutation({
    mutationFn: async (stage: (typeof stages)[number]) => {
      const { error } = await supabase.from("deals").update({ stage }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deal", id] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleCancel = useMutation({
    mutationFn: async (cancelled: boolean) => {
      const { error } = await supabase.from("deals").update({ cancelled }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["deal", id] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const generate = useMutation({
    mutationFn: async (kind: DocKind) => {
      const { data: row, error } = await supabase
        .from("documents")
        .insert({
          deal_id: id,
          type: kind,
          number: docNumber,
          snapshot: {
            client: c.name,
            vehicle: `${v.make} ${v.model} ${v.year}`,
            vin: v.vin,
            agreed_price: Number(d.agreed_price),
            total_paid: totalPaid,
            remaining,
          },
          created_by: session?.user.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return row;
    },
    onSuccess: (_row, kind) => {
      qc.invalidateQueries({ queryKey: ["deal", id] });
      setPreview(kind);
      toast.success("OK");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !data) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </AppShell>
    );
  }

  const d = data.deal;
  const v = d.vehicles as NonNullable<typeof d.vehicles>;
  const c = d.clients as NonNullable<typeof d.clients>;
  const totalPaid = data.deposits.reduce((s, x) => s + Number(x.amount), 0);
  const remaining = Math.max(0, Number(d.agreed_price) - totalPaid);
  const vat = vatOnMargin(Number(d.agreed_price), Number(v.cost_price));
  const lastDeposit = data.deposits[0]
    ? { amount: Number(data.deposits[0].amount), method: data.deposits[0].method, date: data.deposits[0].paid_at }
    : null;
  const docNumber = `${new Date(d.created_at).getFullYear()}-${d.id.slice(0, 8).toUpperCase()}`;

  return (
    <AppShell>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to="/deals" className="text-xs text-muted-foreground hover:underline">
            ← {t("pipeline")}
          </Link>
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            {v.make} {v.model} {v.year}
            {d.cancelled ? (
              <span className="text-xs text-destructive">{t("cancelled")}</span>
            ) : (
              <StatusBadge value={d.stage} />
            )}
          </h1>
          <Link to="/clients/$id" params={{ id: c.id }} className="text-sm text-primary hover:underline">
            {c.name}
          </Link>
        </div>
        {canWrite && (
          <div className="flex flex-wrap gap-2">
            <select
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={d.stage}
              disabled={d.cancelled}
              onChange={(e) => setStage.mutate(e.target.value as (typeof stages)[number])}
            >
              {stages.map((s) => (
                <option key={s} value={s}>
                  {t(s as TKey)}
                </option>
              ))}
            </select>
            <Button size="sm" variant="outline" onClick={() => toggleCancel.mutate(!d.cancelled)}>
              {d.cancelled ? t("reopen") : t("cancel_deal")}
            </Button>
          </div>
        )}
      </div>

      <div className="no-print grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label={t("agreed_price")} value={formatDZD(d.agreed_price, lang)} />
            <Stat label={t("total_paid")} value={formatDZD(totalPaid, lang)} />
            <Stat label={t("remaining")} value={formatDZD(remaining, lang)} />
            <Stat label={t("vat_margin")} value={v.is_used ? formatDZD(vat.vat, lang) : "—"} />
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t("deposits")}</h2>
            {canWrite && !d.cancelled && (
              <form
                className="mb-4 flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addDeposit.mutate();
                }}
              >
                <div className="space-y-1">
                  <Label className="text-xs">{t("amount")}</Label>
                  <Input
                    type="number"
                    min={1}
                    className="h-9 w-36"
                    value={dep.amount}
                    onChange={(e) => setDep({ ...dep, amount: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("method")}</Label>
                  <select
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    value={dep.method}
                    onChange={(e) => setDep({ ...dep, method: e.target.value })}
                  >
                    {["cash", "bank", "cheque"].map((m) => (
                      <option key={m} value={m}>
                        {t(m as TKey)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("date")}</Label>
                  <Input
                    type="date"
                    className="h-9"
                    value={dep.date}
                    onChange={(e) => setDep({ ...dep, date: e.target.value })}
                  />
                </div>
                <Button size="sm" type="submit" disabled={addDeposit.isPending}>
                  {t("add_deposit")}
                </Button>
              </form>
            )}
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="data-cell text-start font-medium">{t("date")}</th>
                  <th className="data-cell text-start font-medium">{t("method")}</th>
                  <th className="data-cell text-end font-medium">{t("amount")}</th>
                </tr>
              </thead>
              <tbody>
                {data.deposits.map((x) => (
                  <tr key={x.id} className="border-t">
                    <td className="data-cell">{formatDate(x.paid_at, lang)}</td>
                    <td className="data-cell">{t(x.method as TKey)}</td>
                    <td className="data-cell text-end font-medium">{formatDZD(x.amount, lang)}</td>
                  </tr>
                ))}
                {data.deposits.length === 0 && (
                  <tr>
                    <td className="data-cell text-muted-foreground" colSpan={3}>
                      {t("no_results")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t("documents")}</h2>
            <div className="flex flex-col gap-2">
              {docKinds.map((k) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <span className="text-sm">{t(k)}</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setPreview(k)}>
                      <Printer className="size-4" />
                    </Button>
                    {canWrite && (
                      <Button size="sm" variant="outline" onClick={() => generate.mutate(k)}>
                        {t("generate")}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {data.documents.length > 0 && (
              <ul className="mt-3 space-y-1 border-t pt-3 text-xs text-muted-foreground">
                {data.documents.map((doc) => (
                  <li key={doc.id} className="flex justify-between">
                    <span>{t(doc.type as TKey)}</span>
                    <span>{formatDate(doc.created_at, lang)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {preview && (
        <div className="mt-6">
          <div className="no-print mb-2 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setPreview(null)}>
              {t("cancel")}
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-4" /> {t("print")}
            </Button>
          </div>
          <PrintDocument
            doc={{
              kind: preview,
              number: docNumber,
              date: new Date().toISOString(),
              client: { name: c.name, phone: c.phone },
              vehicle: {
                make: v.make,
                model: v.model,
                year: v.year,
                vin: v.vin,
                color: v.color,
                mileage: v.mileage,
                is_used: v.is_used,
                cost_price: Number(v.cost_price),
              },
              agreedPrice: Number(d.agreed_price),
              totalPaid,
              lastDeposit,
              seller: name || "—",
            }}
          />
        </div>
      )}
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  );
}
