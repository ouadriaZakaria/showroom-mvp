import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { useI18n, type TKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { formatDZD } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/deals/")({
  head: () => ({
    meta: [
      { title: "Pipeline des affaires — Showroom DZ" },
      { name: "description", content: "Suivi kanban des affaires: devis, acompte, contrat, payé, livré." },
      { property: "og:title", content: "Pipeline des affaires — Showroom DZ" },
      { property: "og:description", content: "Suivi des affaires par étape, du devis à la livraison." },
    ],
  }),
  component: DealsPage,
});

const stages = ["quote", "deposit", "contract", "paid", "delivered"] as const;

function DealsPage() {
  const { t, lang } = useI18n();
  const { canWrite, session } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vehicle_id: "", client_id: "", agreed_price: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["deals-board"],
    queryFn: async () => {
      const [deals, vehicles, clients, deposits] = await Promise.all([
        supabase
          .from("deals")
          .select("*, vehicles(make, model, year), clients(name)")
          .order("created_at", { ascending: false }),
        supabase.from("vehicles").select("id, make, model, year, sale_price, status").eq("status", "in_stock"),
        supabase.from("clients").select("id, name").order("name"),
        supabase.from("deposits").select("deal_id, amount"),
      ]);
      if (deals.error) throw deals.error;
      return {
        deals: deals.data ?? [],
        vehicles: vehicles.data ?? [],
        clients: clients.data ?? [],
        deposits: deposits.data ?? [],
      };
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("deals").insert({
        vehicle_id: form.vehicle_id,
        client_id: form.client_id,
        agreed_price: Number(form.agreed_price || 0),
        created_by: session?.user.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      setForm({ vehicle_id: "", client_id: "", agreed_price: "" });
      qc.invalidateQueries({ queryKey: ["deals-board"] });
      toast.success("OK");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const paidOf = (dealId: string) =>
    (data?.deposits ?? []).filter((d) => d.deal_id === dealId).reduce((s, d) => s + Number(d.amount), 0);

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">{t("pipeline")}</h1>
        {canWrite && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4" /> {t("new_deal")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("new_deal")}</DialogTitle>
              </DialogHeader>
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  create.mutate();
                }}
              >
                <div className="space-y-1.5">
                  <Label>{t("vehicle")}</Label>
                  <select
                    className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                    value={form.vehicle_id}
                    required
                    onChange={(e) => {
                      const v = data?.vehicles.find((x) => x.id === e.target.value);
                      setForm({
                        ...form,
                        vehicle_id: e.target.value,
                        agreed_price: v ? String(v.sale_price) : form.agreed_price,
                      });
                    }}
                  >
                    <option value="">—</option>
                    {(data?.vehicles ?? []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.make} {v.model} {v.year}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("client")}</Label>
                  <select
                    className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                    value={form.client_id}
                    required
                    onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                  >
                    <option value="">—</option>
                    {(data?.clients ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("agreed_price")}</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.agreed_price}
                    onChange={(e) => setForm({ ...form, agreed_price: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" disabled={create.isPending}>
                  {t("save")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          {stages.map((stage) => {
            const items = (data?.deals ?? []).filter((d) => !d.cancelled && d.stage === stage);
            return (
              <section key={stage} className="rounded-xl border bg-secondary/40 p-2">
                <header className="flex items-center justify-between px-1 pb-2">
                  <h2 className="text-xs font-semibold uppercase text-muted-foreground">{t(stage as TKey)}</h2>
                  <span className="rounded-full bg-card px-1.5 text-[11px]">{items.length}</span>
                </header>
                <div className="space-y-2">
                  {items.map((d) => {
                    const v = d.vehicles as { make: string; model: string; year: number } | null;
                    const c = d.clients as { name: string } | null;
                    const paid = paidOf(d.id);
                    return (
                      <Link
                        key={d.id}
                        to="/deals/$id"
                        params={{ id: d.id }}
                        className="block rounded-lg border bg-card p-2.5 text-sm transition-shadow hover:shadow-sm"
                      >
                        <div className="truncate font-medium">{v ? `${v.make} ${v.model} ${v.year}` : "—"}</div>
                        <div className="truncate text-xs text-muted-foreground">{c?.name}</div>
                        <div className="mt-1.5 flex items-center justify-between text-xs">
                          <span className="font-medium">{formatDZD(d.agreed_price, lang)}</span>
                          <span className="text-muted-foreground">{formatDZD(paid, lang)}</span>
                        </div>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-primary"
                            style={{
                              width: `${Math.min(100, (paid / Math.max(1, Number(d.agreed_price))) * 100)}%`,
                            }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                  {items.length === 0 && <p className="px-1 text-xs text-muted-foreground">—</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
