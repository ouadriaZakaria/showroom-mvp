import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n, type TKey } from "@/lib/i18n";
import { formatDZD, formatDate } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — Showroom DZ" },
      {
        name: "description",
        content: "Vue d'ensemble de la concession: valeur du stock, ventes du mois et affaires en cours.",
      },
      { property: "og:title", content: "Tableau de bord — Showroom DZ" },
      { property: "og:description", content: "Valeur du stock, ventes et pipeline des affaires en DZD." },
    ],
  }),
  component: Dashboard,
});

const stages = ["quote", "deposit", "contract", "paid", "delivered"] as const;

function Dashboard() {
  const { t, lang } = useI18n();

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [vehicles, deals] = await Promise.all([
        supabase.from("vehicles").select("id, status, sale_price"),
        supabase
          .from("deals")
          .select("id, stage, agreed_price, cancelled, created_at, vehicles(make, model, year), clients(name)")
          .order("created_at", { ascending: false }),
      ]);
      if (vehicles.error) throw vehicles.error;
      if (deals.error) throw deals.error;
      return { vehicles: vehicles.data ?? [], deals: deals.data ?? [] };
    },
  });

  if (isLoading || !data) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </AppShell>
    );
  }

  const inStock = data.vehicles.filter((v) => v.status === "in_stock");
  const stockValue = inStock.reduce((s, v) => s + Number(v.sale_price), 0);
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 864e5);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const closed = data.deals.filter((d) => !d.cancelled && (d.stage === "paid" || d.stage === "delivered"));
  const salesWeek = closed.filter((d) => new Date(d.created_at) >= weekAgo);
  const salesMonth = closed.filter((d) => new Date(d.created_at) >= monthStart);

  return (
    <AppShell>
      <h1 className="mb-4 text-lg font-semibold">{t("dashboard")}</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("stock_value")} value={formatDZD(stockValue, lang)} />
        <Stat label={t("vehicles_in_stock")} value={String(inStock.length)} />
        <Stat
          label={t("sales_week")}
          value={`${salesWeek.length} · ${formatDZD(
            salesWeek.reduce((s, d) => s + Number(d.agreed_price), 0),
            lang,
          )}`}
        />
        <Stat
          label={t("sales_month")}
          value={`${salesMonth.length} · ${formatDZD(
            salesMonth.reduce((s, d) => s + Number(d.agreed_price), 0),
            lang,
          )}`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold">{t("deals_by_stage")}</h2>
          <ul className="space-y-2 text-sm">
            {stages.map((s) => {
              const n = data.deals.filter((d) => !d.cancelled && d.stage === s).length;
              const max = Math.max(1, ...stages.map((x) => data.deals.filter((d) => d.stage === x).length));
              return (
                <li key={s} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-xs text-muted-foreground">{t(s as TKey)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full bg-primary" style={{ width: `${(n / max) * 100}%` }} />
                  </div>
                  <span className="w-6 text-end text-xs">{n}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-xl border bg-card p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">{t("recent_deals")}</h2>
          <table className="w-full text-sm">
            <tbody>
              {data.deals.slice(0, 8).map((d) => {
                const v = d.vehicles as { make: string; model: string; year: number } | null;
                const c = d.clients as { name: string } | null;
                return (
                  <tr key={d.id} className="border-t first:border-0">
                    <td className="data-cell">
                      <Link to="/deals/$id" params={{ id: d.id }} className="text-primary hover:underline">
                        {v ? `${v.make} ${v.model} ${v.year}` : "—"}
                      </Link>
                    </td>
                    <td className="data-cell text-muted-foreground">{c?.name}</td>
                    <td className="data-cell">{formatDZD(d.agreed_price, lang)}</td>
                    <td className="data-cell">
                      {d.cancelled ? (
                        <span className="text-xs text-destructive">{t("cancelled")}</span>
                      ) : (
                        <StatusBadge value={d.stage} />
                      )}
                    </td>
                    <td className="data-cell text-xs text-muted-foreground">{formatDate(d.created_at, lang)}</td>
                  </tr>
                );
              })}
              {data.deals.length === 0 && (
                <tr>
                  <td className="data-cell text-muted-foreground">{t("no_results")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-base font-semibold">{value}</p>
    </div>
  );
}
