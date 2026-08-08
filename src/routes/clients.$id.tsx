import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import { formatDZD, formatDate } from "@/lib/format";

export const Route = createFileRoute("/clients/$id")({
  head: () => ({
    meta: [
      { title: "Fiche client — Showroom DZ" },
      { name: "description", content: "Coordonnées du client et historique complet de ses affaires." },
      { property: "og:title", content: "Fiche client — Showroom DZ" },
      { property: "og:description", content: "Coordonnées et historique des affaires du client." },
    ],
  }),
  component: ClientDetail,
});

function ClientDetail() {
  const { id } = useParams({ from: "/clients/$id" });
  const { t, lang } = useI18n();

  const { data, isLoading } = useQuery({
    queryKey: ["client", id],
    queryFn: async () => {
      const [client, deals] = await Promise.all([
        supabase.from("clients").select("*").eq("id", id).single(),
        supabase
          .from("deals")
          .select("*, vehicles(make, model, year, vin)")
          .eq("client_id", id)
          .order("created_at", { ascending: false }),
      ]);
      if (client.error) throw client.error;
      return { client: client.data, deals: deals.data ?? [] };
    },
  });

  if (isLoading || !data) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </AppShell>
    );
  }

  const c = data.client;

  return (
    <AppShell>
      <Link to="/clients" className="text-xs text-muted-foreground hover:underline">
        ← {t("clients")}
      </Link>
      <h1 className="mb-4 text-lg font-semibold">{c.name}</h1>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 text-sm">
          <dl className="space-y-3">
            <div>
              <dt className="text-xs text-muted-foreground">{t("phone")}</dt>
              <dd dir="ltr" className="font-medium">
                {c.phone || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("source")}</dt>
              <dd className="font-medium">{c.source || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("notes")}</dt>
              <dd className="whitespace-pre-wrap">{c.notes || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("created")}</dt>
              <dd>{formatDate(c.created_at, lang)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border bg-card p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">{t("deal_history")}</h2>
          {data.deals.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("no_results")}</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="data-cell text-start font-medium">{t("vehicle")}</th>
                  <th className="data-cell text-start font-medium">{t("agreed_price")}</th>
                  <th className="data-cell text-start font-medium">{t("stage")}</th>
                  <th className="data-cell text-start font-medium">{t("created")}</th>
                </tr>
              </thead>
              <tbody>
                {data.deals.map((d) => {
                  const v = d.vehicles as { make: string; model: string; year: number } | null;
                  return (
                    <tr key={d.id} className="border-t">
                      <td className="data-cell">
                        <Link to="/deals/$id" params={{ id: d.id }} className="text-primary hover:underline">
                          {v ? `${v.make} ${v.model} ${v.year}` : "—"}
                        </Link>
                      </td>
                      <td className="data-cell">{formatDZD(d.agreed_price, lang)}</td>
                      <td className="data-cell">
                        {d.cancelled ? (
                          <span className="text-xs text-destructive">{t("cancelled")}</span>
                        ) : (
                          <StatusBadge value={d.stage} />
                        )}
                      </td>
                      <td className="data-cell text-muted-foreground">{formatDate(d.created_at, lang)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}
