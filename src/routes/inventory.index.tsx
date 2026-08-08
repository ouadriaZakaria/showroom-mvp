import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { VehiclePhoto } from "@/components/VehiclePhoto";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { formatDZD } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/inventory/")({
  head: () => ({
    meta: [
      { title: "Stock véhicules — Showroom DZ" },
      { name: "description", content: "Liste et filtres du stock véhicules: statut, marque, modèle, prix." },
      { property: "og:title", content: "Stock véhicules — Showroom DZ" },
      { property: "og:description", content: "Liste et filtres du stock véhicules de la concession." },
    ],
  }),
  component: InventoryPage,
});

const statuses = ["all", "in_stock", "reserved", "sold", "delivered"] as const;

function InventoryPage() {
  const { t, lang } = useI18n();
  const { canWrite } = useAuth();
  const [status, setStatus] = useState<(typeof statuses)[number]>("all");
  const [q, setQ] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [view, setView] = useState<"table" | "grid">("table");

  const { data, isLoading } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data ?? []).filter((v) => {
      if (status !== "all" && v.status !== status) return false;
      if (min && Number(v.sale_price) < Number(min)) return false;
      if (max && Number(v.sale_price) > Number(max)) return false;
      if (!term) return true;
      return `${v.make} ${v.model} ${v.vin} ${v.color}`.toLowerCase().includes(term);
    });
  }, [data, status, q, min, max]);

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">{t("inventory")}</h1>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border p-0.5 text-xs">
            {(["table", "grid"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setView(m)}
                className={`rounded px-2 py-1 ${view === m ? "bg-accent text-accent-foreground" : "text-muted-foreground"}`}
              >
                {m === "table" ? "☰" : "▦"}
              </button>
            ))}
          </div>
          {canWrite && (
            <Button asChild size="sm">
              <Link to="/inventory/new">
                <Plus className="size-4" /> {t("add_vehicle")}
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          placeholder={t("search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-9 w-full sm:w-56"
        />
        <div className="flex flex-wrap gap-1">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`rounded-md border px-2.5 py-1.5 text-xs ${
                status === s ? "border-primary bg-accent text-accent-foreground" : "text-muted-foreground"
              }`}
            >
              {t(s === "all" ? "all" : s)}
            </button>
          ))}
        </div>
        <Input
          type="number"
          placeholder={t("price_min")}
          value={min}
          onChange={(e) => setMin(e.target.value)}
          className="h-9 w-28"
        />
        <Input
          type="number"
          placeholder={t("price_max")}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          className="h-9 w-28"
        />
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("no_results")}</p>
      ) : view === "table" ? (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr>
                {["vin", "make", "model", "year", "color", "sale_price", "margin", "status"].map((h) => (
                  <th key={h} className="data-cell text-start font-medium">
                    {t(h as never)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="border-t hover:bg-secondary/40">
                  <td className="data-cell font-mono text-xs">
                    <Link to="/inventory/$id" params={{ id: v.id }} className="text-primary hover:underline">
                      {v.vin}
                    </Link>
                  </td>
                  <td className="data-cell">{v.make}</td>
                  <td className="data-cell">{v.model}</td>
                  <td className="data-cell">{v.year}</td>
                  <td className="data-cell">{v.color}</td>
                  <td className="data-cell font-medium">{formatDZD(v.sale_price, lang)}</td>
                  <td className="data-cell text-muted-foreground">
                    {formatDZD(Number(v.sale_price) - Number(v.cost_price), lang)}
                  </td>
                  <td className="data-cell">
                    <StatusBadge value={v.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((v) => (
            <Link
              key={v.id}
              to="/inventory/$id"
              params={{ id: v.id }}
              className="overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-sm"
            >
              <VehiclePhoto path={v.photos?.[0] ?? null} alt={`${v.make} ${v.model}`} className="h-36 w-full" />
              <div className="space-y-1 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {v.make} {v.model}
                  </span>
                  <StatusBadge value={v.status} />
                </div>
                <div className="text-xs text-muted-foreground">
                  {v.year} · {v.color}
                </div>
                <div className="text-sm font-semibold">{formatDZD(v.sale_price, lang)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
